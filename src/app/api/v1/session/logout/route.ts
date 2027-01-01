import { NextResponse } from "next/server";
import {
  authenticated,
  flags,
  handle,
  headers,
  staffCookie,
} from "@/server/staff";
import { database } from "@/server/database";

export const runtime = "nodejs";
export function POST(req: Request) {
  return handle(async () => {
    const staff = await authenticated(req);
    await database().staffSession.update({
      where: { id: staff.id },
      data: { revokedAt: new Date() },
    });
    const res = new NextResponse(null, { status: 204, headers });
    res.cookies.set(staffCookie, "", { ...flags, maxAge: 0 });
    return res;
  });
}
