import { login } from "@/server/oidc";
import { handle } from "@/server/staff";
export const runtime = "nodejs";
export function GET() {
  return handle(login);
}
