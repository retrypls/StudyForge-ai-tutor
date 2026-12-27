import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { material } from "@/lib/db/app-schema";
import { requireUser } from "@/lib/session";
import { isUuid } from "@/lib/utils";

export const runtime = "nodejs";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Material not found" }, { status: 404 });
  }

  const deleted = await db
    .delete(material)
    .where(and(eq(material.id, id), eq(material.userId, user.id)))
    .returning({ id: material.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Material not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
