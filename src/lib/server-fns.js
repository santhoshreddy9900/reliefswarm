import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const AGENTS = {
  sentinel: {
    name: "Sentinel",
    stage: "Monitoring",
    mission:
      "Assess hazard trajectory, exposure and escalation risk from the live incident picture. Quantify how the situation is likely to change in the next 6 hours.",
  },
  atlas: {
    name: "Atlas",
    stage: "Inventory",
    mission:
      "Assess relief supply readiness: stock cover in hours, shortfalls against reorder levels, and which warehouses can serve the affected zones fastest.",
  },
  vector: {
    name: "Vector",
    stage: "Routing",
    mission:
      "Assess transport feasibility: fleet availability, blocked roads, viable detours and whether promised ETAs can be met.",
  },
  dispatch: {
    name: "Dispatch",
    stage: "Allocation",
    mission:
      "Decide which relief orders move first, match them to available vehicles and warehouses, and name the orders at risk of missing their window.",
  },
  relay: {
    name: "Relay",
    stage: "Communications",
    mission:
      "Draft field and public coordination messaging: what responders, shelter staff and affected residents must be told, and in which channels.",
  },
  strategist: {
    name: "Strategist",
    stage: "Command",
    mission:
      "Synthesise every agent's output into one sequenced command plan with a single priority score and the three actions that matter most right now.",
  },
};

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string" },
    summary: { type: "string" },
    findings: { type: "array", items: { type: "string" } },
    actions: { type: "array", items: { type: "string" } },
    confidence: { type: "number" },
    priority: { type: "string", enum: ["critical", "high", "medium", "low"] },
  },
  required: ["headline", "summary", "findings", "actions", "confidence", "priority"],
};

const trim = (rows, mapper, limit = 8) => (rows || []).slice(0, limit).map(mapper);

async function buildSnapshot(base44, disasterId) {
  const [disasterPage, supplyPage, vehiclePage, orderPage, roadPage] = await Promise.all([
    base44.entities.Disaster.list({ sort: "-reported_at", limit: 12 }),
    base44.entities.SupplyItem.list({ sort: "-quantity_available", limit: 24 }),
    base44.entities.Vehicle.list({ sort: "registration", limit: 20 }),
    base44.entities.ReliefOrder.list({ sort: "-created_date", limit: 24 }),
    base44.entities.BlockedRoad.list({ sort: "-reported_at", limit: 10 }),
  ]);

  const disasters = disasterPage?.items ?? disasterPage ?? [];
  const supplies = supplyPage?.items ?? supplyPage ?? [];
  const vehicles = vehiclePage?.items ?? vehiclePage ?? [];
  const orders = orderPage?.items ?? orderPage ?? [];
  const roads = roadPage?.items ?? roadPage ?? [];

  const focus = disasters.find((item) => item.id === disasterId) || disasters[0] || null;

  return {
    focus_incident: focus
      ? {
          name: focus.name,
          type: focus.type,
          severity: focus.severity,
          status: focus.status,
          district: focus.district,
          affected_population: focus.affected_population,
          evacuated: focus.evacuated,
          shelters_open: focus.shelters_open,
          area_radius_km: focus.area_radius_km,
          description: focus.description,
        }
      : null,
    incidents: trim(disasters, (d) => ({
      name: d.name,
      type: d.type,
      severity: d.severity,
      status: d.status,
      district: d.district,
      affected: d.affected_population,
      shelters: d.shelters_open,
    })),
    supplies: trim(supplies, (s) => ({
      item: s.name,
      category: s.category,
      available: s.quantity_available,
      reserved: s.quantity_reserved,
      reorder_level: s.reorder_level,
      unit: s.unit,
      warehouse: s.warehouse,
    }), 16),
    vehicles: trim(vehicles, (v) => ({
      registration: v.registration,
      type: v.type,
      status: v.status,
      capacity_kg: v.capacity_kg,
      depot: v.depot,
      utilization: v.utilization_percent,
    }), 12),
    orders: trim(orders, (o) => ({
      code: o.order_code,
      incident: o.disaster_name,
      priority: o.priority,
      status: o.status,
      destination: o.destination,
      load: o.items_summary,
      eta: o.eta,
    }), 14),
    blocked_roads: trim(roads, (r) => ({
      road: r.road_name,
      status: r.status,
      severity: r.severity,
      reason: r.reason,
      detour: r.alternate_route,
    })),
  };
}

export const runSwarmAgent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      agent: z.enum(["sentinel", "atlas", "vector", "dispatch", "relay", "strategist"]),
      disasterId: z.string().max(64).optional(),
      previous: z
        .array(
          z.object({
            agent: z.string().max(40),
            summary: z.string().max(1200),
            findings: z.array(z.string().max(400)).max(4).optional(),
          })
        )
        .max(6)
        .optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const spec = AGENTS[data.agent];
    const base44 = context.getBase44();
    const snapshot = await buildSnapshot(base44.asServiceRole, data.disasterId);

    const priorText = (data.previous || [])
      .map((step) => `- ${step.agent}: ${step.summary}${step.findings?.length ? ` (${step.findings.join("; ")})` : ""}`)
      .join("\n");

    const prompt = `You are ${spec.name}, one of six specialised agents inside ReliefSwarm, an AI emergency response and supply chain coordination platform operating in Bengaluru, Karnataka, India.

YOUR MISSION: ${spec.mission}

OPERATIONAL SNAPSHOT (live platform database, JSON):
${JSON.stringify(snapshot)}

PRIOR AGENT OUTPUTS IN THIS RUN:
${priorText || "None yet — you are first in the chain."}

Produce your professional operational assessment for the focus incident. Ground every statement in the snapshot numbers. Never invent figures, places or assets that are not in the snapshot. Write like a calm senior operations officer: specific, decisive, no filler.

Rules:
- headline: one short line under 10 words.
- summary: under 45 words, stating the operational judgement.
- findings: 2-3 items, each under 18 words, each carrying a number from the snapshot.
- actions: 2-3 imperative recommendations, each under 16 words, executable by a coordinator today.
- confidence: integer between 55 and 98 reflecting data quality.
- priority: your recommended operating priority.`;

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: RESPONSE_SCHEMA,
    });

    const rawConfidence = Number(result?.confidence);
    const confidence = Number.isFinite(rawConfidence)
      ? Math.round(Math.min(99, Math.max(1, rawConfidence <= 1 ? rawConfidence * 100 : rawConfidence)))
      : 75;

    return {
      agent: data.agent,
      name: spec.name,
      stage: spec.stage,
      headline: result?.headline || `${spec.name} assessment complete`,
      summary: result?.summary || "No assessment returned.",
      findings: Array.isArray(result?.findings) ? result.findings.slice(0, 3) : [],
      actions: Array.isArray(result?.actions) ? result.actions.slice(0, 3) : [],
      confidence,
      priority: ["critical", "high", "medium", "low"].includes(result?.priority) ? result.priority : "high",
      completed_at: new Date().toISOString(),
    };
  });