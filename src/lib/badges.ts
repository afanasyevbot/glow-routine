/** Badge definitions for milestone tracking */
export interface BadgeDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  target: number;
}

export const BADGE_DEFS: BadgeDef[] = [
  { id: "first-glow", name: "First Glow", description: "Complete your first perfect day", icon: "sparkle", color: "#e8b931", target: 1 },
  { id: "week-warrior", name: "Week Warrior", description: "Maintain a 7-day streak", icon: "fire", color: "#e87531", target: 7 },
  { id: "monthly-maven", name: "Monthly Maven", description: "Maintain a 30-day streak", icon: "crown", color: "#a066a0", target: 30 },
  { id: "perfect-week", name: "Perfect Week", description: "7 consecutive perfect days", icon: "star", color: "#c05070", target: 7 },
  { id: "century-club", name: "Century Club", description: "Complete 100 check-ins", icon: "gem", color: "#4a90c4", target: 100 },
  { id: "consistency-queen", name: "Consistency Queen", description: "90%+ avg for 30 days", icon: "heart", color: "#c084a8", target: 90 },
];

export interface BadgeState extends BadgeDef {
  earned: boolean;
  progress: number; // 0-1
}

export function computeBadges(
  streak: number,
  totalPerfectDays: number,
  summaries: { completion_pct: number; is_perfect_day: boolean; completed_items: number }[],
): BadgeState[] {
  const totalCompleted = summaries.reduce((sum, s) => sum + s.completed_items, 0);
  const last30 = summaries.slice(0, 30);
  const avgPct = last30.length > 0 ? last30.reduce((sum, s) => sum + s.completion_pct, 0) / last30.length : 0;

  // Count max consecutive perfect days
  let consecutive = 0;
  let maxConsecutive = 0;
  for (const s of summaries) {
    if (s.is_perfect_day) {
      consecutive++;
      maxConsecutive = Math.max(maxConsecutive, consecutive);
    } else {
      consecutive = 0;
    }
  }

  return BADGE_DEFS.map((def) => {
    let progress = 0;
    let earned = false;

    switch (def.id) {
      case "first-glow":
        progress = Math.min(totalPerfectDays, 1);
        earned = totalPerfectDays >= 1;
        break;
      case "week-warrior":
        progress = Math.min(streak / 7, 1);
        earned = streak >= 7;
        break;
      case "monthly-maven":
        progress = Math.min(streak / 30, 1);
        earned = streak >= 30;
        break;
      case "perfect-week":
        progress = Math.min(maxConsecutive / 7, 1);
        earned = maxConsecutive >= 7;
        break;
      case "century-club":
        progress = Math.min(totalCompleted / 100, 1);
        earned = totalCompleted >= 100;
        break;
      case "consistency-queen":
        progress = Math.min(avgPct / 90, 1);
        earned = last30.length >= 30 && avgPct >= 90;
        break;
    }

    return { ...def, earned, progress };
  });
}
