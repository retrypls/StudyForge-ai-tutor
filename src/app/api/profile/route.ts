import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { profile } from "@/lib/db/app-schema";
import { requireUser } from "@/lib/session";

export const runtime = "nodejs";

const profileSchema = z.object({
  grade: z.coerce.number().int().min(8).max(12),
  board: z.enum(["CBSE", "ICSE"]),
  name: z.string().trim().max(80).optional(),
});

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const [row] = await db
    .select()
    .from(profile)
    .where(eq(profile.userId, user.id))
    .limit(1);

  return NextResponse.json({ profile: row ?? null });
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose a grade between 8 and 12 and a board." },
      { status: 400 },
    );
  }

  const { grade, board, name } = parsed.data;
  const gradeText = String(grade);

  const [row] = await db
    .insert(profile)
    .values({ userId: user.id, grade: gradeText, board, name: name || null })
    .onConflictDoUpdate({
      target: profile.userId,
      set: { grade: gradeText, board, name: name || null, updatedAt: new Date() },
    })
    .returning();

  return NextResponse.json({ profile: row });
}
