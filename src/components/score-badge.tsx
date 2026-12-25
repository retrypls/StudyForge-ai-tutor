import { Badge } from "@/components/ui/badge";

export function ScoreBadge({ score, total }: { score: number; total: number }) {
  const percentage = total ? Math.round((score / total) * 100) : 0;
  return (
    <Badge
      variant={percentage >= 75 ? "default" : "secondary"}
      className="tabular-nums"
    >
      {percentage}%
    </Badge>
  );
}
