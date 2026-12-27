import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/session";
import { getUniversityById } from "@/lib/ai/universities";
import {
  verifyUniversityInfo,
  type UniversityVerificationReport,
} from "@/lib/ai/verify-university";

export const runtime = "nodejs";

const requestSchema = z.object({
  id: z.string().trim().min(1).max(200),
});

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface CacheEntry {
  report: UniversityVerificationReport;
  checkedAt: string;
  expiresAt: number;
}

const globalForCache = globalThis as unknown as {
  universityCheckCache?: Map<string, CacheEntry>;
};
const cache =
  globalForCache.universityCheckCache ??
  (globalForCache.universityCheckCache = new Map<string, CacheEntry>());

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a university first." }, { status: 400 });
  }

  const university = getUniversityById(parsed.data.id);
  if (!university) {
    return NextResponse.json({ error: "University not found" }, { status: 404 });
  }

  const cached = cache.get(university.id);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({
      report: cached.report,
      checkedAt: cached.checkedAt,
      cached: true,
    });
  }

  const report = await verifyUniversityInfo(university);
  if (!report) {
    return NextResponse.json(
      {
        error:
          "The AI double-check is not available right now. Please confirm the details on the official website.",
      },
      { status: 503 },
    );
  }

  const checkedAt = new Date().toISOString();
  cache.set(university.id, {
    report,
    checkedAt,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return NextResponse.json({ report, checkedAt, cached: false });
}
