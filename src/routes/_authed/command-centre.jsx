import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Sparkles,
  Radar,
  Package,
  Route as RouteIcon,
  Truck,
  Radio,
  BrainCircuit,
  Loader2,
  CheckCircle2,
  CircleDashed,
  Play,
  ClipboardPlus,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/common/PageHeader";
import Panel from "@/components/common/Panel";
import StatusBadge from "@/components/common/StatusBadge";
import useCollection from "@/hooks/useCollection";
import { useAuth } from "@/lib/AuthContext";
import { runSwarmAgent } from "@/lib/server-fns";
import { fmtCompact, timeAgo } from "@/lib/format";
import { selectClass, primaryButton } from "@/lib/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/command-centre")({
  validateSearch: (search) => ({
    disaster: typeof search.disaster === "string" ? search.disaster : undefined,
  }),
  component: CommandCentrePage,
  head: () => ({ meta: [{ title: "AI Command Centre — ReliefSwarm" }] }),
});

const AGENTS = [
  { key: "sentinel", name: "Sentinel", stage: "Monitoring", icon: Radar, mission: "Hazard trajectory, exposure and escalation risk" },
  { key: "atlas", name: "Atlas", stage: "Inventory", icon: Package, mission: "Stock cover, shortfalls and warehouse proximity" },
  { key: "vector", name: "Vector", stage: "Routing", icon: RouteIcon, mission: "Fleet feasibility, closures and detour planning" },
  { key: "dispatch", name: "Dispatch", stage: "Allocation", icon: Truck, mission: "Order sequencing and vehicle matching" },
  { key: "relay", name: "Relay", stage: "Communications", icon: Radio, mission: "Field and public coordination messaging" },
  { key: "strategist", name: "Strategist", stage: "Command", icon: BrainCircuit, mission: "Synthesis, priority score and command plan" },
];

const SEVERITY_SCORE = { critical: 100, high: 80, moderate: 60, low: 40 };

function StepCard({ agent, step }) {
  const Icon = agent.icon;
  const status = step?.status || "queued";
  return (
    <div
      className={cn(
        "relative rounded-2xl border p-4 transition-all duration-300",
        status === "running"
          ? "border-primary/40 bg-primary/[0.06]"
          : status === "completed"
            ? "border-white/[0.08] bg-white/[0.02]"
            : "border-white/[0.05] bg-transparent"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-xl border",
              status === "running"
                ? "border-primary/40 bg-primary/10 text-primary"
                : status === "completed"
                  ? "border-success/30 bg-success/10 text-success"
                  : "border-white/10 bg-white/[0.03] text-slate-500"
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={1.9} />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-slate-100">{agent.name}</p>
            <p className="text-[10.5px] uppercase tracking-[0.1em] text-slate-500">{agent.stage}</p>
          </div>
        </div>
        {status === "running" ? (
          <span className="flex items-center gap-1.5 text-[11px] text-primary">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Analysing
          </span>
        ) : status === "completed" ? (
          <span className="flex items-center gap-1.5 text-[11px] text-success">
            <CheckCircle2 className="h-3.5 w-3.5" /> {step.confidence}% confidence
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <CircleDashed className="h-3.5 w-3.5" /> Queued
          </span>
        )}
      </div>

      {status === "completed" && step ? (
        <div className="mt-3 space-y-3 animate-fade-in">
          <p className="text-[12.5px] leading-relaxed text-slate-300">{step.summary}</p>
          {step.findings?.length ? (
            <ul className="space-y-1">
              {step.findings.map((finding, index) => (
                <li key={index} className="flex gap-2 text-[11.5px] text-slate-400">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                  {finding}
                </li>
              ))}
            </ul>
          ) : null}
          {step.actions?.length ? (
            <div className="flex flex-wrap gap-1.5">
              {step.actions.map((action, index) => (
                <span
                  key={index}
                  className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-[10.5px] text-slate-300"
                >
                  {action}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : status === "running" ? (
        <div className="mt-3 space-y-2">
          <div className="h-2.5 w-full animate-pulse rounded bg-white/[0.06]" />
          <div className="h-2.5 w-4/5 animate-pulse rounded bg-white/[0.05]" />
        </div>
      ) : (
        <p className="mt-2 text-[11.5px] text-slate-500">{agent.mission}</p>
      )}
    </div>
  );
}

function CommandCentrePage() {
  const search = Route.useSearch();
  const { user } = useAuth();
  const runAgentFn = useServerFn(runSwarmAgent);

  const { items: disasters } = useCollection("Disaster", {}, { sort: "-reported_at" });
  const { items: runs, refresh: refreshRuns } = useCollection("AgentRun", {}, { sort: "-created_date" });

  const [disasterId, setDisasterId] = useState(search.disaster || "");
  const [steps, setSteps] = useState([]);
  const [running, setRunning] = useState(false);
  const [activeKey, setActiveKey] = useState(null);
  const [drafting, setDrafting] = useState(false);

  const selectedDisaster = disasters.find((item) => item.id === disasterId);
  const strategistStep = steps.find((step) => step.key === "strategist");
  const stepFor = (key) => steps.find((step) => step.key === key);

  const launch = async () => {
    if (!disasterId) {
      toast.error("Select an incident to brief the swarm");
      return;
    }
    setRunning(true);
    setSteps(AGENTS.map((agent) => ({ key: agent.key, status: "queued" })));

    let runId = null;
    try {
      const run = await base44.entities.AgentRun.create({
        run_code: `SWARM-${Math.floor(3000 + Math.random() * 6999)}`,
        disaster_id: disasterId,
        disaster_name: selectedDisaster?.name,
        status: "running",
        started_by: user?.full_name || user?.email || "Operations desk",
      });
      runId = run.id;

      const completed = [];
      let previous = [];

      for (const agent of AGENTS) {
        setActiveKey(agent.key);
        setSteps((prev) => prev.map((step) => (step.key === agent.key ? { ...step, status: "running" } : step)));

        const result = await runAgentFn({
          data: { agent: agent.key, disasterId, previous },
        });

        const record = { key: agent.key, status: "completed", ...result };
        completed.push(record);
        previous = completed.map((step) => ({
          agent: step.name,
          summary: step.summary,
          findings: step.findings,
        }));

        setSteps((prev) => prev.map((step) => (step.key === agent.key ? record : step)));
      }

      const strategist = completed.find((step) => step.key === "strategist") || completed[completed.length - 1];
      const severity = selectedDisaster?.severity || "high";
      const score = Math.min(
        99,
        Math.round(((strategist?.confidence || 80) + (SEVERITY_SCORE[severity] || 70)) / 2)
      );

      await base44.entities.AgentRun.update(runId, {
        status: "completed",
        steps: completed.map((step) => ({
          agent: step.name,
          stage: step.stage,
          status: "completed",
          summary: step.summary,
          findings: step.findings,
          actions: step.actions,
          confidence: step.confidence,
        })),
        recommendation: strategist?.summary || "",
        recommended_priority: strategist?.priority || severity,
        priority_score: score,
      });

      refreshRuns();
      toast.success("Swarm run complete — plan ready for review");
    } catch (error) {
      if (runId) {
        await base44.entities.AgentRun.update(runId, { status: "failed" }).catch(() => {});
      }
      toast.error(error?.message || "The swarm run could not complete");
    } finally {
      setRunning(false);
      setActiveKey(null);
    }
  };

  const draftOrder = async () => {
    if (!strategistStep || !selectedDisaster) return;
    setDrafting(true);
    try {
      await base44.entities.ReliefOrder.create({
        order_code: `RS-${Math.floor(2000 + Math.random() * 7999)}`,
        disaster_id: selectedDisaster.id,
        disaster_name: selectedDisaster.name,
        priority: strategistStep.priority || "high",
        status: "pending",
        destination: `${selectedDisaster.name} staging point`,
        district: selectedDisaster.district,
        lat: selectedDisaster.lat,
        lng: selectedDisaster.lng,
        items_summary: strategistStep.actions?.[0] || "Swarm-recommended relief load",
        total_units: 800,
        requested_by: user?.full_name || "AI Command Centre",
        assigned_agent: "Strategist",
        notes: strategistStep.summary,
      });
      toast.success("Relief order drafted from the swarm plan");
    } catch (error) {
      toast.error(error?.message || "Could not draft the order");
    } finally {
      setDrafting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Intelligence"
        title="AI Command Centre"
        description="Six specialised agents read the live operational picture in sequence, each building on the last, and return one coordinated command plan."
        actions={
          <>
            <select className={cn(selectClass, "min-w-[220px]")} value={disasterId} onChange={(event) => setDisasterId(event.target.value)}>
              <option value="">Select an incident…</option>
              {disasters.map((disaster) => (
                <option key={disaster.id} value={disaster.id}>
                  {disaster.name}
                </option>
              ))}
            </select>
            <button onClick={launch} disabled={running} className={primaryButton}>
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {running ? "Swarm running" : "Launch swarm"}
            </button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Panel
            title="Agent chain"
            subtitle={selectedDisaster ? `Briefing: ${selectedDisaster.name}` : "Select an incident to brief the swarm"}
            action={
              selectedDisaster ? (
                <div className="flex items-center gap-2">
                  <StatusBadge value={selectedDisaster.severity} />
                  <span className="text-[11px] text-slate-500">{fmtCompact(selectedDisaster.affected_population)} affected</span>
                </div>
              ) : null
            }
          >
            {steps.length ? (
              <div className="space-y-2.5">
                {AGENTS.map((agent) => (
                  <StepCard key={agent.key} agent={agent} step={stepFor(agent.key)} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-14 text-center">
                <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10">
                  <Sparkles className="h-5 w-5 text-primary" />
                </span>
                <p className="text-[13.5px] font-medium text-slate-200">The swarm is standing by</p>
                <p className="mt-1.5 max-w-sm text-[12px] leading-relaxed text-slate-500">
                  Pick an incident and launch the chain. Sentinel opens with the hazard picture, Strategist closes with a
                  single command plan you can convert into a relief order.
                </p>
                <button onClick={launch} disabled={running || !disasterId} className={cn(primaryButton, "mt-5")}>
                  <Play className="h-4 w-4" />
                  Launch swarm
                </button>
              </div>
            )}
          </Panel>
        </div>

        <aside className="space-y-4">
          <Panel title="Command plan" subtitle="Synthesised by Strategist">
            {strategistStep?.status === "completed" ? (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center justify-between">
                  <StatusBadge value={strategistStep.priority} />
                  <div className="text-right">
                    <p className="font-heading text-2xl font-semibold text-slate-50">
                      {Math.min(99, Math.round(((strategistStep.confidence || 80) + (SEVERITY_SCORE[selectedDisaster?.severity] || 70)) / 2))}
                    </p>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Priority score</p>
                  </div>
                </div>

                <p className="text-[12.5px] leading-relaxed text-slate-300">{strategistStep.summary}</p>

                <div>
                  <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.1em] text-slate-500">Sequenced actions</p>
                  <ol className="space-y-2">
                    {strategistStep.actions?.map((action, index) => (
                      <li key={index} className="flex gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                        <span className="font-mono text-[11px] text-primary">{String(index + 1).padStart(2, "0")}</span>
                        <span className="text-[11.5px] leading-relaxed text-slate-300">{action}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <button onClick={draftOrder} disabled={drafting} className={cn(primaryButton, "w-full")}>
                  {drafting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardPlus className="h-4 w-4" />}
                  Draft relief order
                </button>
              </div>
            ) : (
              <p className="py-6 text-center text-[12px] leading-relaxed text-slate-500">
                The command plan appears here once Strategist has synthesised every agent's assessment.
              </p>
            )}
          </Panel>

          <Panel title="Agent roster" subtitle="Always on watch">
            <div className="space-y-2">
              {AGENTS.map((agent) => {
                const step = stepFor(agent.key);
                const Icon = agent.icon;
                return (
                  <div key={agent.key} className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-lg border",
                        activeKey === agent.key
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-white/[0.07] bg-white/[0.02] text-slate-500"
                      )}
                    >
                      <Icon className="h-3 w-3" />
                    </span>
                    <span className="text-[11.5px] text-slate-300">{agent.name}</span>
                    <span className="ml-auto text-[10px] uppercase tracking-[0.08em] text-slate-600">
                      {step?.status === "completed" ? "done" : step?.status === "running" ? "active" : "idle"}
                    </span>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel title="Recent runs" subtitle="Audit trail" bodyClassName="p-0">
            <div className="max-h-[300px] overflow-y-auto">
              {runs.length ? (
                runs.map((run) => (
                  <div key={run.id} className="border-b border-white/[0.04] px-5 py-3 last:border-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[11.5px] text-slate-300">{run.run_code}</p>
                      <StatusBadge value={run.status} />
                    </div>
                    <p className="mt-1 truncate text-[11.5px] text-slate-400">{run.disaster_name}</p>
                    <p className="mt-0.5 text-[10.5px] text-slate-600">
                      {run.priority_score ? `Score ${run.priority_score} · ` : ""}
                      {timeAgo(run.created_date)}
                    </p>
                  </div>
                ))
              ) : (
                <p className="px-5 py-6 text-center text-[12px] text-slate-500">No runs recorded yet.</p>
              )}
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}