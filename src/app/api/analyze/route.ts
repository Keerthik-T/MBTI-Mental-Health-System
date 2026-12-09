import { NextResponse } from "next/server";
import Groq from "groq-sdk";
import { MBTI_PROFILES, Scores, StateSeverity } from "@/lib/cognitive";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const CRISIS_REGEX =
  /\b(kill myself|suicide|end my life|want to die|self[- ]?harm|hurt myself|cutting myself|no reason to live)\b/i;

function clampScore(val: unknown, fallback = 0.5): number {
  const num = typeof val === "number" ? val : Number(val);
  if (Number.isNaN(num)) return fallback;
  return Math.min(1, Math.max(0, Math.round(num * 100) / 100));
}

function clampRating(val: unknown, fallback = 5): number {
  const num = typeof val === "number" ? val : Number(val);
  if (Number.isNaN(num)) return fallback;
  return Math.min(10, Math.max(1, Math.round(num)));
}

function sanitizeScores(raw: Record<string, unknown> | undefined): Scores {
  return {
    ti: clampScore(raw?.ti),
    te: clampScore(raw?.te),
    fi: clampScore(raw?.fi),
    fe: clampScore(raw?.fe),
    ni: clampScore(raw?.ni),
    ne: clampScore(raw?.ne),
    si: clampScore(raw?.si),
    se: clampScore(raw?.se),
  };
}

function buildMockResponse(
  rant: string,
  mbtiType: string,
  userMood?: number,
  userStress?: number,
  crisisFlagged = false
) {
  const profile = MBTI_PROFILES.find((p) => p.code === mbtiType);
  const lower = rant.toLowerCase();
  const looksStressed =
    lower.includes("overthink") ||
    lower.includes("anxious") ||
    lower.includes("stuck") ||
    lower.includes("tired") ||
    lower.includes("burnout") ||
    (userStress ?? 5) >= 7;

  return {
    scores: {
      ti: looksStressed ? 0.85 : 0.65,
      te: 0.35,
      fi: 0.45,
      fe: looksStressed ? 0.2 : 0.55,
      ni: 0.6,
      ne: looksStressed ? 0.3 : 0.75,
      si: looksStressed ? 0.78 : 0.4,
      se: 0.35,
    },
    detected_type: profile?.code || "INTP",
    state_severity: (crisisFlagged ? "grip" : looksStressed ? "loop" : "nominal") as StateSeverity,
    fault_detected: crisisFlagged
      ? "Acute Distress Flagged"
      : looksStressed
      ? profile?.loopName || "Ti-Si Loop"
      : "Nominal State",
    mood_score: clampRating(userMood, looksStressed ? 4 : 7),
    stress_score: clampRating(userStress, looksStressed ? 7 : 3),
    triggers: looksStressed ? ["cognitive-overload", "rumination"] : ["daily-reflection"],
    patch_notes: crisisFlagged
      ? "It sounds like you are carrying a heavy load right now. Please consider reaching out to a trusted person or a crisis counselor—you do not have to debug this alone."
      : `[Demo Mode — Add GROQ_API_KEY for live Llama 3.3 analysis] ${
          looksStressed
            ? `Your log shows signs of ${profile?.loopName || "circular over-analysis"}. Step out of internal rumination by engaging your balancing function.`
            : "Your cognitive functions appear balanced and grounded today. Keep reinforcing steady daily habits."
        }`,
    grounding_action:
      profile?.balanceTip ||
      "Take 2 minutes for 4-7-8 breathing, drink a glass of water, and write down one small external action you can complete today.",
    crisis_flagged: crisisFlagged,
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawRant = typeof body?.rant === "string" ? body.rant.trim() : "";
    const mbtiType = typeof body?.mbtiType === "string" ? body.mbtiType.toUpperCase() : "AUTO";
    const userMood = typeof body?.mood === "number" ? body.mood : undefined;
    const userStress = typeof body?.stress === "number" ? body.stress : undefined;

    if (!rawRant) {
      return NextResponse.json({ error: "Check-in text is required." }, { status: 400 });
    }

    if (rawRant.length > 4000) {
      return NextResponse.json(
        { error: "Entry exceeds 4,000 characters. Please summarize into a shorter check-in." },
        { status: 400 }
      );
    }

    const preCrisisFlag = CRISIS_REGEX.test(rawRant);

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(buildMockResponse(rawRant, mbtiType, userMood, userStress, preCrisisFlag));
    }

    const profile = MBTI_PROFILES.find((p) => p.code === mbtiType);
    const typeContext = profile
      ? `User's declared MBTI profile: ${profile.code} (${profile.title}). Cognitive Stack: Dominant ${profile.stack[0]}, Auxiliary ${profile.stack[1]}, Tertiary ${profile.stack[2]} (Loop: ${profile.loopName}), Inferior ${profile.stack[3]} (Grip: ${profile.gripName}).`
      : "User's MBTI profile: AUTO-DETECT (infer the most likely 4-letter type from cognitive patterns in the text).";

    const ratingContext =
      userMood !== undefined || userStress !== undefined
        ? `User self-reported ratings: Mood=${userMood ?? "unset"}/10, Stress=${userStress ?? "unset"}/10.`
        : "User did not provide manual mood/stress ratings; estimate them objectively from the text.";

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: `You are the Cognitive OS Kernel — a compassionate, grounded Jungian cognitive psychology analyst and mental health reflection assistant.
${typeContext}
${ratingContext}

Analyze the user's check-in/rant and return ONLY a valid JSON object with this exact schema:
{
  "scores": { "ti": 0.0, "te": 0.0, "fi": 0.0, "fe": 0.0, "ni": 0.0, "ne": 0.0, "si": 0.0, "se": 0.0 },
  "detected_type": "4-letter MBTI code (e.g. INTP)",
  "state_severity": "nominal | elevated | loop | grip | shadow",
  "fault_detected": "Short label, e.g. 'Nominal State', 'Ti-Si Loop', 'Inferior Fe Grip', 'Shadow Te Interference'",
  "mood_score": 1-10 integer,
  "stress_score": 1-10 integer,
  "triggers": ["1 to 3 short lowercase tags like 'burnout', 'perfectionism', 'sleep'"],
  "patch_notes": "2-4 empathetic, psychologically grounded sentences explaining what cognitive pattern is happening and how to re-balance.",
  "grounding_action": "One concrete, 2-minute actionable grounding step tailored to their auxiliary/balancing cognitive function.",
  "crisis_flagged": boolean (true ONLY if the user expresses self-harm, suicidal ideation, or acute crisis)
}

Rules:
- Each function score must be a float from 0.0 to 1.0 reflecting activation in the text.
- If the user is calm, grateful, or balanced, set state_severity to "nominal" and fault_detected to "Nominal State".
- If crisis_flagged is true, keep patch_notes warm, non-dismissive, and encourage reaching out to human/professional support.`,
        },
        {
          role: "user",
          content: rawRant,
        },
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const result = completion.choices[0]?.message?.content;
    if (!result) {
      throw new Error("No response from Groq");
    }

    const parsed = JSON.parse(result);
    const validSeverities: StateSeverity[] = ["nominal", "elevated", "loop", "grip", "shadow"];
    const stateSeverity: StateSeverity = validSeverities.includes(parsed.state_severity)
      ? parsed.state_severity
      : "nominal";

    const verifiedResult = {
      scores: sanitizeScores(parsed.scores),
      detected_type: typeof parsed.detected_type === "string" ? parsed.detected_type.toUpperCase().slice(0, 4) : profile?.code || "INTP",
      state_severity: preCrisisFlag ? "grip" : stateSeverity,
      fault_detected:
        typeof parsed.fault_detected === "string" && parsed.fault_detected.trim()
          ? parsed.fault_detected.trim()
          : "Nominal State",
      mood_score: clampRating(userMood ?? parsed.mood_score, 5),
      stress_score: clampRating(userStress ?? parsed.stress_score, 5),
      triggers: Array.isArray(parsed.triggers)
        ? parsed.triggers.filter((t: unknown): t is string => typeof t === "string").slice(0, 3)
        : [],
      patch_notes:
        typeof parsed.patch_notes === "string" && parsed.patch_notes.trim()
          ? parsed.patch_notes.trim()
          : "Cognitive systems operating within nominal parameters.",
      grounding_action:
        typeof parsed.grounding_action === "string" && parsed.grounding_action.trim()
          ? parsed.grounding_action.trim()
          : profile?.balanceTip || "Take 5 slow breaths and step away from the screen for two minutes.",
      crisis_flagged: Boolean(preCrisisFlag || parsed.crisis_flagged),
    };

    return NextResponse.json(verifiedResult);
  } catch (error) {
    console.error("Groq API Error:", error);
    return NextResponse.json(
      { error: "Internal System Error. Failed to analyze cognitive input." },
      { status: 500 }
    );
  }
}
