import { members, writeMember } from "@/server/members";
import { handle } from "@/server/staff";
export const runtime = "nodejs";
export function GET(req: Request) {
  return handle(() => members(req));
}
export function POST(req: Request) {
  return handle(() => writeMember(req));
}
