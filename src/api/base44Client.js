import { createClient } from "@base44/sdk";
import { getAppParams } from "@/lib/app-params";

const { appId, token, functionsVersion, appBaseUrl, backendUrl } = getAppParams();

export const base44 = createClient({
  appId,
  token: token ?? undefined,
  functionsVersion,
  serverUrl: backendUrl ?? "",
  appBaseUrl,
});
