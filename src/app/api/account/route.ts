import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user as authUser } from "@/lib/db/auth-schema";
import { requireUser } from "@/lib/session";

export const runtime = "nodejs";

export async function DELETE() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  await db.delete(authUser).where(eq(authUser.id, user.id));

  return NextResponse.json({ ok: true });
}
