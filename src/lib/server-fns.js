import { base44 } from "@/api/base44Client";

export async function runSwarmAgent({ data }) {
  const result = await base44.functions.invoke("runSwarmAgent", data);
  return result.data;
}