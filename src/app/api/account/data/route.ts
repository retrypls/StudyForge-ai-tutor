import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  attempt,
  material,
  profile,
  worksheet,
} from "@/lib/db/app-schema";
import { requireUser } from "@/lib/session";

export const runtime = "nodejs";

export async function DELETE() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  await db.transaction(async (tx) => {
    await tx.delete(attempt).where(eq(attempt.userId, user.id));
    await tx.delete(worksheet).where(eq(worksheet.userId, user.id));
    await tx.delete(material).where(eq(material.userId, user.id));
    await tx.delete(profile).where(eq(profile.userId, user.id));
  });

  return NextResponse.json({ ok: true });
}
