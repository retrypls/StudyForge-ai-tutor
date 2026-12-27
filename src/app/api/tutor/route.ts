import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { attempt, material, profile } from "@/lib/db/app-schema";
import { requireUser } from "@/lib/session";
import { answerTutorWithAi } from "@/lib/ai/tutor";

export const runtime = "nodejs";

const chatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const parsed = chatSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Type your question before sending." },
      { status: 400 },
    );
  }

  const [studentProfile] = await db
    .select()
    .from(profile)
    .where(eq(profile.userId, user.id))
    .limit(1);

  const materials = await db
    .select({ title: material.title, text: material.text })
    .from(material)
    .where(eq(material.userId, user.id))
    .limit(20);

  const attempts = await db
    .select({
      score: attempt.score,
      total: attempt.total,
    })
    .from(attempt)
    .where(eq(attempt.userId, user.id))
    .limit(50);

  const totalQuestions = attempts.reduce((sum, row) => sum + row.total, 0);
  const totalScore = attempts.reduce((sum, row) => sum + row.score, 0);
  const averageScore = totalQuestions
    ? Math.round((totalScore / totalQuestions) * 100)
    : 0;

  const reply = await answerTutorWithAi({
    message: parsed.data.message,
    grade: studentProfile ? Number(studentProfile.grade) : undefined,
    board: studentProfile?.board,
    materials,
    performance: {
      worksheetsCompleted: attempts.length,
      averageScore,
      totalQuestions: Math.round(totalQuestions / 3),
      recentTopics: materials.slice(0, 4).map((row) => row.title),
    },
  });

  return NextResponse.json(reply);
}
