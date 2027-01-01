import { NextRequest, NextResponse } from "next/server";
import { finish } from "@/server/oidc";
import { headers, origin } from "@/server/staff";
import { Failure } from "@/server/policy";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  try {
    return await finish(req);
  } catch (err) {
    const code =
      err instanceof Failure && err.message === "MFA_REQUIRED"
        ? "mfa"
        : err instanceof Failure && err.message === "CANCELLED"
          ? "cancelled"
          : "expired";
    return NextResponse.redirect(origin() + "/login?error=" + code, {
      status: 303,
      headers,
    });
  }
}
