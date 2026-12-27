import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { attempt } from "@/lib/db/app-schema";
import { requireUser } from "@/lib/session";

export const runtime = "nodejs";

const idSchema = z.string().uuid();

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { id } = await context.params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  const deleted = await db
    .delete(attempt)
    .where(and(eq(attempt.id, id), eq(attempt.userId, user.id)))
    .returning({ id: attempt.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
