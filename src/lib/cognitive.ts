export type CognitiveFunctionKey = "ti" | "te" | "fi" | "fe" | "ni" | "ne" | "si" | "se";

export type Scores = Record<CognitiveFunctionKey, number>;

export type StateSeverity = "nominal" | "elevated" | "loop" | "grip" | "shadow";

export type SystemLogRecord = {
  id?: string;
  user_id: string;
  rant: string;
  mbti_type: string;
  scores: Scores;
  fault_detected: string;
  state_severity: StateSeverity;
  mood_score: number;
  stress_score: number;
  triggers: string[];
  patch_notes: string;
  grounding_action: string;
  patch_applied: boolean;
  crisis_flagged?: boolean;
  created_at: string;
};

export type MbtiProfile = {
  code: string;
  title: string;
  stack: [string, string, string, string];
  loopName: string;
  gripName: string;
  balanceTip: string;
};

export const MBTI_PROFILES: MbtiProfile[] = [
  { code: "INTJ", title: "Strategist", stack: ["Ni", "Te", "Fi", "Se"], loopName: "Ni-Fi Loop", gripName: "Inferior Se Grip", balanceTip: "Use Te to externalize plans into small concrete steps." },
  { code: "INTP", title: "Architect", stack: ["Ti", "Ne", "Si", "Fe"], loopName: "Ti-Si Loop", gripName: "Inferior Fe Grip", balanceTip: "Engage Ne by exploring one new perspective or physical change." },
  { code: "ENTJ", title: "Commander", stack: ["Te", "Ni", "Se", "Fi"], loopName: "Te-Se Loop", gripName: "Inferior Fi Grip", balanceTip: "Pause with Ni to check long-term alignment before pushing harder." },
  { code: "ENTP", title: "Innovator", stack: ["Ne", "Ti", "Fe", "Si"], loopName: "Ne-Fe Loop", gripName: "Inferior Si Grip", balanceTip: "Use Ti to filter ideas down to one testable hypothesis." },
  { code: "INFJ", title: "Counselor", stack: ["Ni", "Fe", "Ti", "Se"], loopName: "Ni-Ti Loop", gripName: "Inferior Se Grip", balanceTip: "Share what you feel with a trusted person (Fe) instead of over-analyzing." },
  { code: "INFP", title: "Mediator", stack: ["Fi", "Ne", "Si", "Te"], loopName: "Fi-Si Loop", gripName: "Inferior Te Grip", balanceTip: "Engage Ne with gentle curiosity toward possibilities outside past regrets." },
  { code: "ENFJ", title: "Mentor", stack: ["Fe", "Ni", "Se", "Ti"], loopName: "Fe-Se Loop", gripName: "Inferior Ti Grip", balanceTip: "Step back with Ni to reconnect with your deeper personal direction." },
  { code: "ENFP", title: "Advocate", stack: ["Ne", "Fi", "Te", "Si"], loopName: "Ne-Te Loop", gripName: "Inferior Si Grip", balanceTip: "Check in with Fi to ensure your commitments match your core values." },
  { code: "ISTJ", title: "Inspector", stack: ["Si", "Te", "Fi", "Ne"], loopName: "Si-Fi Loop", gripName: "Inferior Ne Grip", balanceTip: "Use Te to build a simple, objective checklist for what you can control." },
  { code: "ISFJ", title: "Protector", stack: ["Si", "Fe", "Ti", "Ne"], loopName: "Si-Ti Loop", gripName: "Inferior Ne Grip", balanceTip: "Connect with supportive people (Fe) rather than catastrophizing alone." },
  { code: "ESTJ", title: "Executive", stack: ["Te", "Si", "Ne", "Fi"], loopName: "Te-Ne Loop", gripName: "Inferior Fi Grip", balanceTip: "Ground yourself in proven Si routines and slow down decision pace." },
  { code: "ESFJ", title: "Caregiver", stack: ["Fe", "Si", "Ne", "Ti"], loopName: "Fe-Ne Loop", gripName: "Inferior Ti Grip", balanceTip: "Return to comforting Si rhythms and set gentle emotional boundaries." },
  { code: "ISTP", title: "Craftsman", stack: ["Ti", "Se", "Ni", "Fe"], loopName: "Ti-Ni Loop", gripName: "Inferior Fe Grip", balanceTip: "Engage Se with hands-on physical movement or sensory focus." },
  { code: "ISFP", title: "Composer", stack: ["Fi", "Se", "Ni", "Te"], loopName: "Fi-Ni Loop", gripName: "Inferior Te Grip", balanceTip: "Use Se to step into the present moment through art, nature, or movement." },
  { code: "ESTP", title: "Dynamo", stack: ["Se", "Ti", "Fe", "Ni"], loopName: "Se-Fe Loop", gripName: "Inferior Ni Grip", balanceTip: "Use Ti to step back and evaluate cause-and-effect objectively." },
  { code: "ESFP", title: "Performer", stack: ["Se", "Fi", "Te", "Ni"], loopName: "Se-Te Loop", gripName: "Inferior Ni Grip", balanceTip: "Slow down and check in with Fi about what genuinely matters to you." },
];

export const COGNITIVE_GLOSSARY: Record<
  CognitiveFunctionKey,
  { name: string; type: "Judging" | "Perceiving"; desc: string; stressed: string }
> = {
  ti: {
    name: "Introverted Thinking (Ti)",
    type: "Judging",
    desc: "Internal logic, precision models, consistency checking, and deep root-cause analysis.",
    stressed: "Analysis paralysis, hyper-critical detachment, or circular mental debugging.",
  },
  te: {
    name: "Extroverted Thinking (Te)",
    type: "Judging",
    desc: "External metrics, efficiency planning, direct execution rules, and structured system building.",
    stressed: "Micromanaging, rigid control, or harshness toward perceived incompetence.",
  },
  fi: {
    name: "Introverted Feeling (Fi)",
    type: "Judging",
    desc: "Core internal values, authenticity, personal alignment, and moral boundary resonance.",
    stressed: "Intense brooding, feeling misunderstood, or rigid emotional withdrawal.",
  },
  fe: {
    name: "Extroverted Feeling (Fe)",
    type: "Judging",
    desc: "Social harmony, emotional attunement, empathy, and collaborative care.",
    stressed: "People-pleasing, absorbing others' distress, or fear of social rejection.",
  },
  ni: {
    name: "Introverted Intuition (Ni)",
    type: "Perceiving",
    desc: "Conceptual synthesis, long-range foresight, and pattern convergence.",
    stressed: "Tunnel vision, fatalistic predictions, or disconnection from physical reality.",
  },
  ne: {
    name: "Extroverted Intuition (Ne)",
    type: "Perceiving",
    desc: "Pattern networking, branching possibilities, brainstorming, and creative exploration.",
    stressed: "Scattered overwhelm, catastrophizing worst-case branches, or restlessness.",
  },
  si: {
    name: "Introverted Sensing (Si)",
    type: "Perceiving",
    desc: "Historical experience archives, structural stability, physical routine, and sensory recall.",
    stressed: "Ruminating on past mistakes, rigidity, or somatic anxiety.",
  },
  se: {
    name: "Extroverted Sensing (Se)",
    type: "Perceiving",
    desc: "Real-time presence, visceral engagement, physical details, and adaptive action.",
    stressed: "Impulsive overindulgence, sensory overload, or reckless escapism.",
  },
};

export type StreakStatus = {
  streakDays: number;
  activeWithin24h: boolean;
  hoursRemaining: number | null;
};

/**
 * Calculates the real 24-hour discipline streak from persisted log timestamps.
 * Resets to 0 if more than 24 hours have elapsed since the latest check-in.
 */
export function calculateStreak(logs: SystemLogRecord[]): StreakStatus {
  if (!logs || logs.length === 0) {
    return { streakDays: 0, activeWithin24h: false, hoursRemaining: null };
  }

  const sortedMs = logs
    .map((l) => new Date(l.created_at).getTime())
    .filter((t) => !Number.isNaN(t))
    .sort((a, b) => b - a);

  if (sortedMs.length === 0) {
    return { streakDays: 0, activeWithin24h: false, hoursRemaining: null };
  }

  const now = Date.now();
  const msSinceLast = now - sortedMs[0];
  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

  if (msSinceLast > TWENTY_FOUR_HOURS) {
    return { streakDays: 0, activeWithin24h: false, hoursRemaining: 0 };
  }

  // Group check-ins by local calendar day (YYYY-MM-DD)
  const uniqueDays = Array.from(
    new Set(
      sortedMs.map((ms) => {
        const d = new Date(ms);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      })
    )
  );

  let streakDays = 1;
  for (let i = 0; i < uniqueDays.length - 1; i++) {
    const curr = new Date(uniqueDays[i] + "T00:00:00");
    const next = new Date(uniqueDays[i + 1] + "T00:00:00");
    const diffDays = Math.round((curr.getTime() - next.getTime()) / TWENTY_FOUR_HOURS);
    if (diffDays === 1) {
      streakDays += 1;
    } else {
      break;
    }
  }

  const hoursRemaining = Math.max(0, Math.round(((TWENTY_FOUR_HOURS - msSinceLast) / (60 * 60 * 1000)) * 10) / 10);

  return {
    streakDays,
    activeWithin24h: true,
    hoursRemaining,
  };
}

export function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function exportLogsAsMarkdown(logs: SystemLogRecord[], mbtiType: string): string {
  const header = `# Cognitive OS Debugger — Mental Health & MBTI Audit Log\nExported: ${new Date().toLocaleString()}\nProfile: ${mbtiType}\nTotal Entries: ${logs.length}\n\n---\n\n`;
  const entries = logs
    .map((log) => {
      const date = new Date(log.created_at).toLocaleString();
      const triggers = log.triggers?.length ? log.triggers.join(", ") : "None";
      return `## [${date}] ${log.fault_detected} (${log.state_severity?.toUpperCase() || "NOMINAL"})
- **Mood:** ${log.mood_score ?? "-"}/10 | **Stress:** ${log.stress_score ?? "-"}/10 | **MBTI:** ${log.mbti_type || mbtiType}
- **Triggers:** ${triggers}
- **Check-in:** "${log.rant}"
- **Patch Notes:** ${log.patch_notes}
- **Grounding Protocol:** ${log.grounding_action || "N/A"} ${log.patch_applied ? "(Completed)" : "(Pending)"}
`;
    })
    .join("\n---\n\n");

  return header + entries;
}
