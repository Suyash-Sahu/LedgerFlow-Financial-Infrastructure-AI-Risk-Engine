import "server-only";
import { z } from "zod";
import { database } from "./database";
import { authenticated, fields, hash, headers } from "./staff";
import { Failure, requireOwner, requireOwnerRemaining } from "./policy";

const role = z.enum(["OWNER", "FINANCE", "REVIEWER", "AUDITOR"]);
const add = z.strictObject({
  issuer: z.url(),
  subject: z.string().min(1).max(255),
  role,
});
const change = z
  .strictObject({
    version: z.int().nonnegative(),
    role: role.optional(),
    active: z.boolean().optional(),
  })
  .refine((v) => v.active !== undefined || v.role !== undefined);
const query = z.strictObject({
  role: role.optional(),
  active: z.enum(["true", "false"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  cursor: z.string().max(256).optional(),
});

export async function members(req: Request) {
  const actor = await authenticated(req);
  requireOwner(actor.member.role);
  const q = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  const where = {
    role: q.role,
    active: q.active === undefined ? undefined : q.active === "true",
  };
  const fingerprint = hash(JSON.stringify(where)).toString("base64url");
  let id: string | undefined;
  if (q.cursor) {
    const parts = Buffer.from(q.cursor, "base64url").toString().split(".");
    if (parts.length !== 2 || parts[1] !== fingerprint)
      throw new Failure(400, "INVALID_CURSOR");
    id = z.uuid().parse(parts[0]);
  }
  const rows = await database().member.findMany({
    where,
    select: fields,
    take: q.limit + 1,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...(id ? { cursor: { id }, skip: 1 } : {}),
  });
  const items = rows.slice(0, q.limit);
  const nextCursor =
    rows.length > q.limit
      ? Buffer.from(items.at(-1)!.id + "." + fingerprint).toString("base64url")
      : undefined;
  return Response.json({ items, nextCursor }, { headers });
}

export async function writeMember(req: Request, targetId?: string) {
  const actor = await authenticated(req);
  requireOwner(actor.member.role, actor.authenticatedAt);
  const key = z.uuid().parse(req.headers.get("idempotency-key"));
  const target = targetId === undefined ? "create" : z.uuid().parse(targetId);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
    throw new Failure(400, "INVALID_INPUT");
  const reader = req.body?.getReader();
  if (!reader) throw new Failure(400, "INVALID_INPUT");
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 4096) {
      await reader.cancel();
      throw new Failure(400, "INVALID_INPUT");
    }
    chunks.push(value);
  }
  const body = Buffer.concat(chunks).toString("utf8");
  const input = (targetId ? change : add).parse(JSON.parse(body));
  const digest = hash(JSON.stringify(input));
  const db = database();
  const result = await db.$transaction(async (tx) => {
    // Serialize all membership decisions, including simultaneous owner demotions.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(74031)`;
    const live = await tx.staffSession.findFirst({
      where: {
        id: actor.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        member: { version: actor.member.version, active: true, role: "OWNER" },
      },
    });
    if (!live?.authenticatedAt) throw new Failure(401, "SESSION_EXPIRED");
    requireOwner(actor.member.role, live.authenticatedAt);
    const scope = { actorId: actor.member.id, key, target };
    const prior = await tx.staffCommand.findUnique({
      where: { actorId_target_key: scope },
    });
    if (prior) {
      if (!digest.equals(prior.digest))
        throw new Failure(409, "COMMAND_CONFLICT");
      return prior.result;
    }
    let member;
    if ("issuer" in input) {
      if (input.issuer !== process.env.OIDC_ISSUER)
        throw new Failure(422, "UNKNOWN_ISSUER");
      const identity = { issuer: input.issuer, subject: input.subject };
      const where = { issuer_subject: identity };
      if (await tx.member.findUnique({ where }))
        throw new Failure(409, "ALREADY_ENROLLED");
      const verified = await tx.verifiedStaff.findUnique({ where });
      if (!verified || Date.now() - verified.verifiedAt.getTime() > 86400000)
        throw new Failure(422, "SIGN_IN_FIRST");
      member = await tx.member.create({
        data: { ...input, displayName: verified.displayName },
        select: fields,
      });
    } else {
      const current = await tx.member.findUnique({ where: { id: target } });
      if (!current) throw new Failure(404, "NOT_FOUND");
      if (current.version !== input.version)
        throw new Failure(409, "STALE_VERSION");
      requireOwnerRemaining(
        current,
        input,
        await tx.member.count({ where: { active: true, role: "OWNER" } }),
      );
      member = await tx.member.update({
        where: { id: target, version: input.version },
        data: { ...input, version: { increment: 1 } },
        select: fields,
      });
      await tx.staffSession.updateMany({
        where: { memberId: target, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await tx.auditEvent.create({
      data: {
        actorId: actor.member.id,
        resource: member.id,
        action: targetId ? "MEMBER_CHANGED" : "MEMBER_ADDED",
        outcome: "SUCCESS",
        traceId: crypto.randomUUID(),
        redactedChange: {
          role: member.role,
          active: member.active,
          version: member.version,
        },
      },
    });
    await tx.staffCommand.create({
      data: { ...scope, digest, result: member },
    });
    return member;
  });
  return Response.json(result, { headers, status: targetId ? 200 : 201 });
}
