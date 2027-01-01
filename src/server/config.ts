import { z } from "zod";

// This deployment is TEST-only, including the published demo.
const settings = z.strictObject({ APP_MODE: z.literal("TEST") });

export function parseConfig(env: Record<string, string | undefined>) {
  const result = settings.safeParse({ APP_MODE: env.APP_MODE });
  if (!result.success) throw new Error("APP_MODE must be TEST");
  return result.data;
}
