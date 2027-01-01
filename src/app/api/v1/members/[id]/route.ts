import { writeMember } from "@/server/members";
import { handle } from "@/server/staff";
export const runtime = "nodejs";
export function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return handle(async () => writeMember(req, (await context.params).id));
}
