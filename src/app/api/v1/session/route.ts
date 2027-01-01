import { config } from "@/server/environment";
import { session, opaque, headers, handle } from "@/server/staff";

export const runtime = "nodejs";
export function GET() {
  return handle(async () => {
    const staff = await session();
    return Response.json(
      {
        mode: config.APP_MODE,
        authenticated: !!staff,
        csrfToken: staff?.csrfToken ?? opaque(),
        member: staff?.member,
      },
      { headers },
    );
  });
}
