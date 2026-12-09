"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Terminal as TerminalIcon,
  Activity,
  AlertTriangle,
  ShieldCheck,
  Volume2,
  VolumeX,
  Trash2,
  BookOpen,
  History,
  Settings,
  Sparkles,
  TrendingUp,
  Download,
  CheckCircle2,
  Circle,
  Brain,
  HeartHandshake,
  Search,
  X,
  Clock,
  Send,
} from "lucide-react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { supabase } from "@/lib/supabase";
import {
  COGNITIVE_GLOSSARY,
  CognitiveFunctionKey,
  MBTI_PROFILES,
  Scores,
  StateSeverity,
  SystemLogRecord,
  calculateStreak,
  exportLogsAsMarkdown,
  isValidUuid,
} from "@/lib/cognitive";

type AuditPayload = {
  scores: Scores;
  detected_type: string;
  state_severity: StateSeverity;
  fault_detected: string;
  mood_score: number;
  stress_score: number;
  triggers: string[];
  patch_notes: string;
  grounding_action: string;
  crisis_flagged?: boolean;
};

type Message = {
  id: string;
  sender: "user" | "system";
  text: string;
  timestamp: string;
  audit?: AuditPayload;
  logRef?: string; // created_at or id for patch_applied toggle
  mood?: number;
  stress?: number;
};

const QUICK_PROMPTS = [
  {
    label: "Daily Check-in",
    text: "Checking in for today: my energy feels steady, though I have a lot on my mind about upcoming priorities.",
  },
  {
    label: "Overthinking Loop",
    text: "I keep replaying the same mistake over and over in my head and analyzing every tiny detail until I feel paralyzed.",
  },
  {
    label: "Social Burnout",
    text: "I feel completely drained from trying to manage everyone else's expectations and I just want to shut down.",
  },
  {
    label: "Small Win",
    text: "I handled a stressful situation calmly today, stayed present, and actually followed through on my plan.",
  },
];

const DEFAULT_SCORES: Scores = {
  ti: 0.5,
  te: 0.5,
  fi: 0.5,
  fe: 0.5,
  ni: 0.5,
  ne: 0.5,
  si: 0.5,
  se: 0.5,
};

function getSeverityBadgeStyle(severity: StateSeverity): string {
  switch (severity) {
    case "nominal":
      return "bg-green/15 text-green border-green/40";
    case "elevated":
      return "bg-cyan/15 text-cyan border-cyan/40";
    case "loop":
      return "bg-amber/15 text-amber border-amber/40";
    case "grip":
    case "shadow":
      return "bg-error/15 text-error border-error/40";
    default:
      return "bg-green/15 text-green border-green/40";
  }
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [scores, setScores] = useState<Scores>(DEFAULT_SCORES);
  const [fault, setFault] = useState<string>("Nominal State");
  const [severity, setSeverity] = useState<StateSeverity>("nominal");

  // User Profile & Preferences
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState("matrix");
  const [mbtiType, setMbtiType] = useState("AUTO");
  const [showMbtiModal, setShowMbtiModal] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);

  // Manual Mood/Stress Sliders (optional)
  const [trackVitals, setTrackVitals] = useState(true);
  const [moodInput, setMoodInput] = useState(6);
  const [stressInput, setStressInput] = useState(4);

  // Navigation & Workspace
  const [activeTab, setActiveTab] = useState<"metrics" | "trends" | "history" | "glossary">("metrics");
  const [mobileView, setMobileView] = useState<"terminal" | "analytics">("terminal");
  const [sessionId, setSessionId] = useState("");
  const [historyItems, setHistoryItems] = useState<SystemLogRecord[]>([]);
  const [archiveSearch, setArchiveSearch] = useState("");
  const [hoveredFunction, setHoveredFunction] = useState<CognitiveFunctionKey | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Compute real 24h streak from logs
  const streak = useMemo(() => calculateStreak(historyItems), [historyItems]);

  const activeProfile = useMemo(
    () => MBTI_PROFILES.find((p) => p.code === mbtiType) || null,
    [mbtiType]
  );

  // Initialize Client State, Theme, MBTI, and Valid UUID Session
  useEffect(() => {
    setMounted(true);

    const savedTheme = localStorage.getItem("cognitive_theme");
    if (savedTheme && ["matrix", "amber", "vaporwave", "dark"].includes(savedTheme)) {
      setTheme(savedTheme);
    }

    const savedMbti = localStorage.getItem("cognitive_mbti_type");
    if (savedMbti) {
      setMbtiType(savedMbti);
    }

    // Ensure sessionId is a valid UUID (fixes Postgres UUID type mismatch)
    let sId = localStorage.getItem("cognitive_session_id") || "";
    if (!isValidUuid(sId)) {
      sId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : "00000000-0000-4000-8000-" + Date.now().toString(16).padStart(12, "0").slice(-12);
      localStorage.setItem("cognitive_session_id", sId);
    }
    setSessionId(sId);

    setMessages([
      {
        id: "init",
        sender: "system",
        text: "Cognitive OS Kernel v2.0 online. Share how you're feeling, pick a quick prompt below, or type /help for commands.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);

    fetchHistory(sId);

    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!mounted) return;
    const htmlEl = document.documentElement;
    htmlEl.classList.remove("theme-matrix", "theme-amber", "theme-vaporwave", "theme-dark");
    htmlEl.classList.add(`theme-${theme}`);
    localStorage.setItem("cognitive_theme", theme);
  }, [theme, mounted]);

  // Shared AudioContext helper (prevents browser AudioContext limit leak)
  const getAudioCtx = (): AudioContext | null => {
    if (typeof window === "undefined") return null;
    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const playKeySound = () => {
    if (!audioEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(480 + Math.random() * 140, ctx.currentTime);
      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.035);
    } catch {}
  };

  const playChimeSound = (isAlert = false) => {
    if (!audioEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isAlert ? "triangle" : "sine";
      osc.frequency.setValueAtTime(isAlert ? 260 : 587.33, now);
      osc.frequency.exponentialRampToValueAtTime(isAlert ? 360 : 783.99, now + 0.16);
      gain.gain.setValueAtTime(0.018, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {}
  };

  // Database Scoped Querying
  const fetchHistory = async (currSession: string) => {
    try {
      const { data, error } = await supabase
        .from("system_logs")
        .select("*")
        .eq("user_id", currSession)
        .order("created_at", { ascending: false });

      if (error) throw error;

      if (data && data.length > 0) {
        setHistoryItems(data as SystemLogRecord[]);
        localStorage.setItem("cognitive_cache_history", JSON.stringify(data));
        // Hydrate latest radar & fault from most recent entry
        const latest = data[0] as SystemLogRecord;
        if (latest.scores) setScores(latest.scores);
        if (latest.fault_detected) setFault(latest.fault_detected);
        if (latest.state_severity) setSeverity(latest.state_severity);
      } else {
        const local = localStorage.getItem("cognitive_cache_history");
        if (local) {
          const parsed = JSON.parse(local) as SystemLogRecord[];
          setHistoryItems(parsed);
          if (parsed[0]) {
            setScores(parsed[0].scores);
            setFault(parsed[0].fault_detected);
            setSeverity(parsed[0].state_severity || "nominal");
          }
        }
      }
    } catch {
      const local = localStorage.getItem("cognitive_cache_history");
      if (local) {
        const parsed = JSON.parse(local) as SystemLogRecord[];
        setHistoryItems(parsed);
      }
    }
  };

  const saveAudit = async (rant: string, audit: AuditPayload): Promise<SystemLogRecord> => {
    const record: SystemLogRecord = {
      user_id: sessionId,
      rant,
      mbti_type: mbtiType === "AUTO" ? audit.detected_type : mbtiType,
      scores: audit.scores,
      fault_detected: audit.fault_detected,
      state_severity: audit.state_severity,
      mood_score: audit.mood_score,
      stress_score: audit.stress_score,
      triggers: audit.triggers,
      patch_notes: audit.patch_notes,
      grounding_action: audit.grounding_action,
      patch_applied: false,
      crisis_flagged: Boolean(audit.crisis_flagged),
      created_at: new Date().toISOString(),
    };

    const updated = [record, ...historyItems];
    setHistoryItems(updated);
    localStorage.setItem("cognitive_cache_history", JSON.stringify(updated));

    try {
      const { data, error } = await supabase.from("system_logs").insert([record]).select();
      if (error) throw error;

      if (data && data[0]) {
        const saved = data[0] as SystemLogRecord;
        const synced = updated.map((item, idx) => (idx === 0 ? saved : item));
        setHistoryItems(synced);
        localStorage.setItem("cognitive_cache_history", JSON.stringify(synced));
        return saved;
      }
    } catch (dbError) {
      console.warn("Supabase persistent write skipped, local cache preserved:", dbError);
    }
    return record;
  };

  const handleTogglePatchApplied = async (logRef: string) => {
    playChimeSound(false);
    let targetItem: SystemLogRecord | undefined;
    const updated = historyItems.map((item) => {
      if (item.id === logRef || item.created_at === logRef) {
        targetItem = { ...item, patch_applied: !item.patch_applied };
        return targetItem;
      }
      return item;
    });

    setHistoryItems(updated);
    localStorage.setItem("cognitive_cache_history", JSON.stringify(updated));

    if (targetItem?.id && isValidUuid(targetItem.id)) {
      await supabase
        .from("system_logs")
        .update({ patch_applied: targetItem.patch_applied })
        .eq("id", targetItem.id);
    }
  };

  const handleDeleteItem = async (e: React.MouseEvent, recordId: string) => {
    e.stopPropagation();
    playChimeSound(true);

    const filtered = historyItems.filter(
      (item) => item.id !== recordId && item.created_at !== recordId
    );
    setHistoryItems(filtered);
    localStorage.setItem("cognitive_cache_history", JSON.stringify(filtered));

    if (isValidUuid(recordId)) {
      const { error } = await supabase.from("system_logs").delete().eq("id", recordId);
      if (error) console.warn("Supabase delete failed:", error.message);
    }
  };

  const handleRecallItem = (item: SystemLogRecord) => {
    playChimeSound(false);
    setScores(item.scores);
    setFault(item.fault_detected || "Nominal State");
    setSeverity(item.state_severity || "nominal");

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        sender: "system",
        text: `Recalled archive from ${new Date(item.created_at).toLocaleString()} — "${item.rant}"`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        audit: {
          scores: item.scores,
          detected_type: item.mbti_type,
          state_severity: item.state_severity || "nominal",
          fault_detected: item.fault_detected || "Nominal State",
          mood_score: item.mood_score || 5,
          stress_score: item.stress_score || 5,
          triggers: item.triggers || [],
          patch_notes: item.patch_notes,
          grounding_action: item.grounding_action || "",
          crisis_flagged: item.crisis_flagged,
        },
        logRef: item.id || item.created_at,
      },
    ]);
    setActiveTab("metrics");
    setMobileView("terminal");
  };

  const handleExportMarkdown = () => {
    const md = exportLogsAsMarkdown(historyItems, mbtiType);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cognitive-os-logs-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectMbti = (code: string) => {
    setMbtiType(code);
    localStorage.setItem("cognitive_mbti_type", code);
    setShowMbtiModal(false);
    playChimeSound(false);
  };

  const handleTerminalCommand = (cmd: string): boolean => {
    const trimmed = cmd.trim().toLowerCase();
    const ts = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    if (trimmed === "/help") {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender: "system",
          text: "Available commands:\n• /help — Show terminal commands\n• /clear — Clear current console view (archives remain saved)\n• /export — Download your check-in history as Markdown (.md)\n• /type — Open MBTI Cognitive Stack selector",
          timestamp: ts,
        },
      ]);
      return true;
    }
    if (trimmed === "/clear") {
      setMessages([
        {
          id: Date.now().toString(),
          sender: "system",
          text: "Console cleared. Historical logs remain preserved in Archive.",
          timestamp: ts,
        },
      ]);
      return true;
    }
    if (trimmed === "/export") {
      handleExportMarkdown();
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), sender: "system", text: "Exported audit archive to Markdown.", timestamp: ts },
      ]);
      return true;
    }
    if (trimmed === "/type") {
      setShowMbtiModal(true);
      return true;
    }
    return false;
  };

  const handleSubmit = async (e?: React.FormEvent, overrideText?: string) => {
    e?.preventDefault();
    const rantText = (overrideText ?? input).trim();
    if (!rantText || loading) return;

    if (!overrideText) setInput("");

    if (rantText.startsWith("/") && handleTerminalCommand(rantText)) {
      return;
    }

    playKeySound();
    const ts = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: rantText,
      timestamp: ts,
      mood: trackVitals ? moodInput : undefined,
      stress: trackVitals ? stressInput : undefined,
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rant: rantText,
          mbtiType,
          mood: trackVitals ? moodInput : undefined,
          stress: trackVitals ? stressInput : undefined,
        }),
      });

      const data = (await response.json()) as AuditPayload & { error?: string };
      if (!response.ok) throw new Error(data.error || "Analysis engine failure");

      playChimeSound(data.state_severity === "grip" || data.state_severity === "loop");

      if (data.scores) setScores(data.scores);
      setFault(data.fault_detected);
      setSeverity(data.state_severity);

      const saved = await saveAudit(rantText, data);

      const systemMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: "system",
        text: data.patch_notes,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        audit: data,
        logRef: saved.id || saved.created_at,
      };

      setMessages((prev) => [...prev, systemMessage]);
    } catch (error) {
      playChimeSound(true);
      const errMsg = error instanceof Error ? error.message : "Unknown error";
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "system",
          text: `[KERNEL FAULT] ${errMsg}`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getThemeColors = () => {
    switch (theme) {
      case "amber":
        return { stroke: "#ffb000", fill: "#ffb000", grid: "#ffb000", text: "#ffd166", stress: "#ff4d4d" };
      case "vaporwave":
        return { stroke: "#f472b6", fill: "#c084fc", grid: "#c084fc", text: "#22d3ee", stress: "#fb7185" };
      case "dark":
        return { stroke: "#10b981", fill: "#10b981", grid: "#10b981", text: "#38bdf8", stress: "#f43f5e" };
      case "matrix":
      default:
        return { stroke: "#00e676", fill: "#00e676", grid: "#00e676", text: "#00d1ff", stress: "#ff3355" };
    }
  };

  const themeColors = getThemeColors();

  const radarData = [
    { subject: "Ti", A: Math.round(scores.ti * 100), fullMark: 100 },
    { subject: "Te", A: Math.round(scores.te * 100), fullMark: 100 },
    { subject: "Fi", A: Math.round(scores.fi * 100), fullMark: 100 },
    { subject: "Fe", A: Math.round(scores.fe * 100), fullMark: 100 },
    { subject: "Ni", A: Math.round(scores.ni * 100), fullMark: 100 },
    { subject: "Ne", A: Math.round(scores.ne * 100), fullMark: 100 },
    { subject: "Si", A: Math.round(scores.si * 100), fullMark: 100 },
    { subject: "Se", A: Math.round(scores.se * 100), fullMark: 100 },
  ];

  const trendData = useMemo(() => {
    return [...historyItems]
      .slice(0, 14)
      .reverse()
      .map((item) => ({
        date: new Date(item.created_at).toLocaleDateString([], { month: "short", day: "numeric" }),
        mood: item.mood_score ?? 5,
        stress: item.stress_score ?? 5,
      }));
  }, [historyItems]);

  const topTriggers = useMemo(() => {
    const counts: Record<string, number> = {};
    historyItems.forEach((item) => {
      item.triggers?.forEach((t) => {
        counts[t] = (counts[t] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [historyItems]);

  const filteredHistory = useMemo(() => {
    const q = archiveSearch.trim().toLowerCase();
    if (!q) return historyItems;
    return historyItems.filter(
      (item) =>
        item.rant.toLowerCase().includes(q) ||
        item.fault_detected?.toLowerCase().includes(q) ||
        item.triggers?.some((t) => t.toLowerCase().includes(q))
    );
  }, [historyItems, archiveSearch]);

  if (!mounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#020611] text-[#00e676] font-mono text-sm tracking-widest">
        INITIALIZING COGNITIVE OS KERNEL...
      </div>
    );
  }

  return (
    <main className="flex flex-col h-screen bg-background text-foreground font-mono overflow-hidden selection:bg-green selection:text-background z-10 relative">
      {/* TOP BAR */}
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-green/20 bg-surface/80 backdrop-blur-md z-20">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-md bg-green/10 border border-green/30">
            <TerminalIcon className="w-4 h-4 text-green glow-green" />
          </div>
          <div>
            <h1 className="text-sm md:text-base font-bold tracking-widest uppercase glow-green leading-none">
              Cognitive OS
            </h1>
            <span className="text-[10px] text-cyan/70 tracking-wider hidden sm:inline">
              JUNGIAN MENTAL HEALTH &amp; LOOP DEBUGGER
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          {/* MBTI Profile Pill */}
          <button
            onClick={() => setShowMbtiModal(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-cyan/35 bg-cyan/10 hover:bg-cyan/20 text-cyan text-xs transition-colors cursor-pointer"
            title="Configure your MBTI Cognitive Stack"
          >
            <Brain className="w-3.5 h-3.5" />
            <span className="font-bold">{mbtiType}</span>
            {activeProfile && (
              <span className="hidden md:inline text-[10px] opacity-75">
                · {activeProfile.stack.join("-")}
              </span>
            )}
          </button>

          {/* Audio Toggle */}
          <button
            onClick={() => setAudioEnabled((prev) => !prev)}
            title={audioEnabled ? "Mute Terminal Audio" : "Enable Terminal Audio"}
            className="p-1.5 rounded-md border border-green/20 hover:bg-green/10 transition-colors cursor-pointer text-green/80 hover:text-green"
          >
            {audioEnabled ? <Volume2 className="w-4 h-4 text-green" /> : <VolumeX className="w-4 h-4 text-cyan/60" />}
          </button>

          {/* Theme Selector */}
          <div className="flex items-center gap-1 text-xs border border-green/20 rounded-md px-2 py-1 bg-background/60">
            <Settings className="w-3.5 h-3.5 opacity-60 hidden sm:inline" />
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              aria-label="Color Theme"
              className="bg-transparent text-green outline-none cursor-pointer text-xs"
            >
              <option value="matrix" className="bg-[#020611]">Matrix</option>
              <option value="amber" className="bg-[#0f0802]">Amber</option>
              <option value="vaporwave" className="bg-[#0c041a]">Vapor</option>
              <option value="dark" className="bg-[#090d16]">Stealth</option>
            </select>
          </div>
        </div>
      </header>

      {/* MOBILE VIEW SWITCHER (< lg) */}
      <div className="flex lg:hidden border-b border-green/20 bg-surface/60 text-xs">
        <button
          onClick={() => setMobileView("terminal")}
          className={`flex-1 py-2 font-bold uppercase tracking-wider cursor-pointer border-b-2 ${
            mobileView === "terminal" ? "border-green text-green bg-green/5" : "border-transparent text-gray-400"
          }`}
        >
          Terminal Log
        </button>
        <button
          onClick={() => setMobileView("analytics")}
          className={`flex-1 py-2 font-bold uppercase tracking-wider cursor-pointer border-b-2 ${
            mobileView === "analytics" ? "border-cyan text-cyan bg-cyan/5" : "border-transparent text-gray-400"
          }`}
        >
          Analytics &amp; Trends
        </button>
      </div>

      {/* MAIN WORKSPACE */}
      <div className="flex-1 flex overflow-hidden relative z-10">
        {/* LEFT PANEL: Terminal & Check-In Stream */}
        <section
          className={`${
            mobileView === "terminal" ? "flex" : "hidden"
          } lg:flex flex-col flex-1 min-w-0 border-r border-green/15`}
        >
          {/* Console Readout */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar select-text">
            {messages.map((msg) => {
              const logRecord = msg.logRef
                ? historyItems.find((h) => h.id === msg.logRef || h.created_at === msg.logRef)
                : undefined;
              const isPatchApplied = logRecord?.patch_applied ?? false;

              return (
                <div key={msg.id} className="space-y-2">
                  <div className="text-xs md:text-sm leading-relaxed break-words">
                    <span className="text-cyan/60 mr-1.5">[{msg.timestamp}]</span>
                    <span className={msg.sender === "system" ? "text-green font-bold" : "text-white font-semibold"}>
                      {msg.sender === "system" ? "sys@kernel:~$" : "you@mind:~$"}
                    </span>{" "}
                    {msg.sender === "user" && (msg.mood !== undefined || msg.stress !== undefined) && (
                      <span className="inline-flex items-center gap-1.5 ml-1 mr-2 text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-gray-300">
                        {msg.mood !== undefined && <span>Mood {msg.mood}/10</span>}
                        {msg.stress !== undefined && <span>· Stress {msg.stress}/10</span>}
                      </span>
                    )}
                    <span
                      className={
                        msg.sender === "system"
                          ? "text-green/90 font-sans whitespace-pre-wrap"
                          : "text-gray-100 font-sans whitespace-pre-wrap"
                      }
                    >
                      {msg.text}
                    </span>
                  </div>

                  {/* Structured System Audit Card */}
                  {msg.audit && (
                    <div className="ml-0 sm:ml-4 rounded-lg border border-green/25 bg-surface/90 p-3.5 space-y-3 shadow-lg">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${getSeverityBadgeStyle(
                              msg.audit.state_severity
                            )}`}
                          >
                            {msg.audit.state_severity}
                          </span>
                          <span className="text-xs font-bold text-white">{msg.audit.fault_detected}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-cyan/80">
                          <span className="px-1.5 py-0.5 rounded bg-cyan/10 border border-cyan/25">
                            {msg.audit.detected_type}
                          </span>
                          <span>Mood {msg.audit.mood_score}/10</span>
                          <span>Stress {msg.audit.stress_score}/10</span>
                        </div>
                      </div>

                      {msg.audit.triggers && msg.audit.triggers.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {msg.audit.triggers.map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] px-2 py-0.5 rounded-full bg-green/10 text-green/80 border border-green/20"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {msg.audit.grounding_action && (
                        <div className="rounded-md bg-background/70 border border-cyan/20 p-2.5 flex items-start justify-between gap-3">
                          <div className="text-xs font-sans text-gray-200 leading-relaxed">
                            <span className="text-[10px] font-mono uppercase text-cyan font-bold block mb-0.5">
                              2-Minute Grounding Protocol
                            </span>
                            {msg.audit.grounding_action}
                          </div>
                          {msg.logRef && (
                            <button
                              onClick={() => handleTogglePatchApplied(msg.logRef!)}
                              className={`shrink-0 flex items-center gap-1 text-[10px] font-mono px-2 py-1 rounded border transition-colors cursor-pointer ${
                                isPatchApplied
                                  ? "bg-green/20 border-green text-green"
                                  : "bg-white/5 border-white/15 text-gray-300 hover:border-green/50"
                              }`}
                            >
                              {isPatchApplied ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Done
                                </>
                              ) : (
                                <>
                                  <Circle className="w-3.5 h-3.5" />
                                  Mark Done
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}

                      {msg.audit.crisis_flagged && (
                        <div className="rounded-md border border-error/60 bg-error/10 p-3 text-xs font-sans text-red-100 flex items-start gap-2.5">
                          <HeartHandshake className="w-5 h-5 text-error shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="font-bold text-error">You don&apos;t have to carry this alone.</p>
                            <p className="leading-relaxed">
                              If you are in distress or thinking about hurting yourself, please reach out to real human
                              support right away:
                            </p>
                            <p className="font-mono text-[11px] text-white">
                              • US/Canada: Call or text <strong>988</strong> (24/7 Suicide &amp; Crisis Lifeline)
                              <br />• Crisis Text Line: Text <strong>HOME</strong> to <strong>741741</strong>
                              <br />• International:{" "}
                              <a
                                href="https://findahelpline.com/"
                                target="_blank"
                                rel="noreferrer"
                                className="underline text-cyan"
                              >
                                findahelpline.com
                              </a>
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="text-xs md:text-sm text-cyan flex items-center gap-2">
                <span className="text-green font-bold">sys@kernel:~$</span>
                <span className="animate-pulse">Mapping Jungian functions &amp; stress patterns...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Guided Check-In Controls & Input */}
          <div className="border-t border-green/20 bg-surface/75 p-3 space-y-2.5">
            {/* Quick Prompt Chips & Vitals Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp.label}
                    type="button"
                    onClick={() => setInput(qp.text)}
                    className="text-[10px] px-2 py-1 rounded border border-green/25 bg-green/5 hover:bg-green/15 text-green/85 transition-colors cursor-pointer"
                  >
                    + {qp.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setTrackVitals((v) => !v)}
                className="text-[10px] text-cyan/80 hover:text-cyan underline cursor-pointer"
              >
                {trackVitals ? "Hide Mood/Stress" : "+ Log Mood/Stress"}
              </button>
            </div>

            {trackVitals && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-2.5 py-2 rounded-md bg-background/60 border border-green/15 text-[11px]">
                <label className="flex items-center gap-2.5">
                  <span className="text-green/80 w-20 shrink-0">Mood: {moodInput}/10</span>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={moodInput}
                    onChange={(e) => setMoodInput(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>
                <label className="flex items-center gap-2.5">
                  <span className="text-cyan/80 w-20 shrink-0">Stress: {stressInput}/10</span>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={stressInput}
                    onChange={(e) => setStressInput(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </label>
              </div>
            )}

            {/* Command Line Form */}
            <form onSubmit={(e) => handleSubmit(e)} className="flex items-end gap-2">
              <div className="flex-1 flex items-start gap-2 rounded-md border border-green/25 bg-background/80 px-3 py-2 focus-within:border-green/60 transition-colors">
                <span className="text-green font-bold text-xs md:text-sm select-none mt-0.5 shrink-0">
                  you@mind:~$
                </span>
                <textarea
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    playKeySound();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="Share what's on your mind, a stress loop, or type /help... (Enter to analyze)"
                  className="flex-1 bg-transparent border-none outline-none resize-none text-gray-100 placeholder-green/30 text-xs md:text-sm font-sans leading-relaxed"
                  rows={2}
                  maxLength={4000}
                />
              </div>
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-3.5 py-2.5 rounded-md bg-green/20 hover:bg-green/30 disabled:opacity-40 border border-green/40 text-green font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Audit</span>
              </button>
            </form>
          </div>
        </section>

        {/* RIGHT PANEL: Analytics & Mental Health Workspace */}
        <aside
          className={`${
            mobileView === "analytics" ? "flex" : "hidden"
          } lg:flex w-full lg:w-[400px] xl:w-[430px] flex-col bg-surface/90 border-l border-green/15`}
        >
          {/* Navigation Tabs */}
          <div className="grid grid-cols-4 border-b border-green/20 text-[11px]">
            {(
              [
                { id: "metrics", label: "Metrics", icon: Activity },
                { id: "trends", label: "Trends", icon: TrendingUp },
                { id: "history", label: `Logs (${historyItems.length})`, icon: History },
                { id: "glossary", label: "Guide", icon: BookOpen },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`py-2.5 px-1 text-center font-bold uppercase tracking-wider cursor-pointer border-b-2 transition-colors flex items-center justify-center gap-1 ${
                  activeTab === id
                    ? "border-green text-green bg-green/5"
                    : "border-transparent text-gray-400 hover:text-green"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            {/* TAB 1: METRICS */}
            {activeTab === "metrics" && (
              <>
                {/* Real 24h System Uptime Streak */}
                <div className="border border-cyan/25 rounded-lg p-3.5 bg-cyan/5">
                  <div className="flex items-center justify-between text-cyan mb-1">
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 glow-cyan" />
                      <h2 className="uppercase text-xs font-bold tracking-wider">System Uptime</h2>
                    </div>
                    <span className="text-[10px] flex items-center gap-1 opacity-80">
                      <Clock className="w-3 h-3" />
                      {streak.activeWithin24h
                        ? `${streak.hoursRemaining}h left in 24h window`
                        : historyItems.length > 0
                        ? "Window expired"
                        : "Start today"}
                    </span>
                  </div>
                  <div className="text-3xl font-bold text-white tracking-wider">
                    {streak.streakDays}{" "}
                    <span className="text-xs text-cyan/80 font-normal uppercase">
                      {streak.streakDays === 1 ? "Day Streak" : "Days Streak"}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-background/80 rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-cyan transition-all duration-500"
                      style={{
                        width: streak.activeWithin24h && streak.hoursRemaining !== null
                          ? `${Math.min(100, Math.max(8, (streak.hoursRemaining / 24) * 100))}%`
                          : "0%",
                      }}
                    />
                  </div>
                </div>

                {/* Radar Chart */}
                <div className="border border-green/20 rounded-lg p-3.5 bg-green/5">
                  <div className="flex items-center justify-between text-green mb-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 glow-green" />
                      <h2 className="uppercase text-xs font-bold tracking-wider">Cognitive Function Load</h2>
                    </div>
                    <Sparkles className="w-4 h-4 text-cyan/70" />
                  </div>

                  <div className="w-full h-[220px]">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                      <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                        <PolarGrid stroke={themeColors.grid} strokeOpacity={0.2} />
                        <PolarAngleAxis
                          dataKey="subject"
                          stroke={themeColors.stroke}
                          tick={{ fill: themeColors.text, fontSize: 11, fontWeight: "bold" }}
                        />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar
                          name="Activation"
                          dataKey="A"
                          stroke={themeColors.stroke}
                          fill={themeColors.fill}
                          fillOpacity={0.25}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Quick Hover Glossary */}
                  <div className="grid grid-cols-4 gap-1.5 mt-2">
                    {(Object.keys(COGNITIVE_GLOSSARY) as CognitiveFunctionKey[]).map((k) => (
                      <button
                        key={k}
                        onMouseEnter={() => setHoveredFunction(k)}
                        onMouseLeave={() => setHoveredFunction(null)}
                        onClick={() => setHoveredFunction(k)}
                        className={`px-1 py-1 rounded border text-[10px] uppercase font-bold cursor-pointer transition-colors ${
                          hoveredFunction === k
                            ? "bg-green/20 border-green text-green"
                            : "bg-background/60 border-green/20 text-green/75 hover:border-green/50"
                        }`}
                      >
                        {k} · {Math.round(scores[k] * 100)}%
                      </button>
                    ))}
                  </div>
                  <div className="mt-2.5 p-2 rounded bg-background/70 border border-green/15 text-[11px] font-sans text-gray-300 min-h-[46px]">
                    {hoveredFunction ? (
                      <>
                        <strong className="text-cyan">{COGNITIVE_GLOSSARY[hoveredFunction].name}:</strong>{" "}
                        {COGNITIVE_GLOSSARY[hoveredFunction].desc}
                      </>
                    ) : (
                      <span className="opacity-60 italic">
                        Tap or hover any function above to see what it represents.
                      </span>
                    )}
                  </div>
                </div>

                {/* Diagnostic State Card (Properly distinguishes Nominal vs Fault) */}
                <div
                  className={`border rounded-lg p-3.5 transition-colors ${
                    severity === "nominal"
                      ? "border-green/30 bg-green/5"
                      : severity === "elevated"
                      ? "border-cyan/35 bg-cyan/5"
                      : severity === "loop"
                      ? "border-amber/40 bg-amber/5"
                      : "border-error/45 bg-error/10"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div
                      className={`flex items-center gap-2 ${
                        severity === "nominal"
                          ? "text-green"
                          : severity === "elevated"
                          ? "text-cyan"
                          : severity === "loop"
                          ? "text-amber"
                          : "text-error"
                      }`}
                    >
                      {severity === "nominal" ? (
                        <ShieldCheck className="w-4 h-4" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 animate-pulse" />
                      )}
                      <h2 className="uppercase text-xs font-bold tracking-wider">System State</h2>
                    </div>
                    <span className={`text-[10px] uppercase px-2 py-0.5 rounded border ${getSeverityBadgeStyle(severity)}`}>
                      {severity}
                    </span>
                  </div>
                  <p className="text-xs text-gray-200 font-sans leading-relaxed">
                    {fault || "Cognitive alignment nominal. No critical loops or grips detected."}
                  </p>
                </div>
              </>
            )}

            {/* TAB 2: TRENDS & MENTAL HEALTH ANALYTICS */}
            {activeTab === "trends" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-green/20 pb-2">
                  <span className="text-xs text-green/80 uppercase font-bold">Mood &amp; Stress Timeline</span>
                  <button
                    onClick={handleExportMarkdown}
                    disabled={historyItems.length === 0}
                    className="flex items-center gap-1 text-[10px] px-2 py-1 rounded border border-cyan/35 bg-cyan/10 hover:bg-cyan/20 text-cyan disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    Export .MD
                  </button>
                </div>

                {trendData.length < 2 ? (
                  <div className="border border-green/15 rounded-lg p-6 text-center text-xs text-gray-400 font-sans">
                    Log at least 2 check-ins to visualize your mood and stress trends over time.
                  </div>
                ) : (
                  <div className="border border-green/20 rounded-lg p-3 bg-background/60 h-[210px]">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                      <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                        <CartesianGrid stroke={themeColors.grid} strokeOpacity={0.1} strokeDasharray="3 3" />
                        <XAxis dataKey="date" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                        <YAxis domain={[1, 10]} tick={{ fill: "#9ca3af", fontSize: 10 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#060d1c",
                            borderColor: "rgba(34,197,94,0.3)",
                            fontSize: "11px",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="mood"
                          name="Mood"
                          stroke={themeColors.stroke}
                          fill={themeColors.fill}
                          fillOpacity={0.2}
                        />
                        <Area
                          type="monotone"
                          dataKey="stress"
                          name="Stress"
                          stroke={themeColors.stress}
                          fill={themeColors.stress}
                          fillOpacity={0.15}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Recurring Triggers */}
                <div className="border border-green/20 rounded-lg p-3.5 bg-background/50 space-y-2">
                  <h3 className="text-xs uppercase font-bold text-cyan tracking-wider">Recurring Triggers</h3>
                  {topTriggers.length === 0 ? (
                    <p className="text-xs text-gray-400 font-sans">No triggers tagged yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {topTriggers.map(([tag, count]) => (
                        <span
                          key={tag}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-green/10 border border-green/25 text-green"
                        >
                          #{tag} <span className="opacity-60">×{count}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: ARCHIVE */}
            {activeTab === "history" && (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-green/50 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={archiveSearch}
                    onChange={(e) => setArchiveSearch(e.target.value)}
                    placeholder="Search logs, faults, or #triggers..."
                    className="w-full bg-background/70 border border-green/20 rounded-md pl-8 pr-3 py-1.5 text-xs text-gray-200 placeholder-gray-500 outline-none focus:border-green/50"
                  />
                </div>

                {filteredHistory.length === 0 ? (
                  <div className="text-center py-10 text-xs text-gray-500 font-sans">
                    No matching check-ins found.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredHistory.map((item, idx) => {
                      const recId = item.id || item.created_at || String(idx);
                      return (
                        <div
                          key={recId}
                          onClick={() => handleRecallItem(item)}
                          className="border border-green/20 hover:border-green/50 bg-background/70 rounded-lg p-3 cursor-pointer transition-all hover:bg-green/5 group flex items-start justify-between gap-2"
                        >
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center gap-2 text-[10px]">
                              <span className="text-cyan font-bold">
                                {new Date(item.created_at).toLocaleDateString()}
                              </span>
                              <span className="text-gray-400">
                                {new Date(item.created_at).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                              {item.mood_score && (
                                <span className="text-green/80">M:{item.mood_score} S:{item.stress_score}</span>
                              )}
                            </div>
                            <p className="text-xs text-gray-200 truncate font-sans">&quot;{item.rant}&quot;</p>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${getSeverityBadgeStyle(
                                  item.state_severity || "nominal"
                                )}`}
                              >
                                {item.fault_detected || "Nominal"}
                              </span>
                              {item.patch_applied && (
                                <span className="text-[9px] text-green">✓ Grounded</span>
                              )}
                            </div>
                          </div>

                          <button
                            onClick={(e) => handleDeleteItem(e, recId)}
                            className="opacity-60 sm:opacity-0 group-hover:opacity-100 hover:text-error p-1 rounded transition-opacity text-gray-400 cursor-pointer"
                            title="Delete log"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: GUIDE & STACK */}
            {activeTab === "glossary" && (
              <div className="space-y-3 select-text">
                {activeProfile && (
                  <div className="border border-cyan/30 bg-cyan/5 rounded-lg p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-cyan">
                      <span>
                        Your Stack: {activeProfile.code} ({activeProfile.title})
                      </span>
                      <button
                        onClick={() => setShowMbtiModal(true)}
                        className="text-[10px] underline cursor-pointer"
                      >
                        Change
                      </button>
                    </div>
                    <p className="text-[11px] text-gray-300 font-sans">
                      <strong>Functions:</strong> {activeProfile.stack.join(" → ")}
                    </p>
                    <p className="text-[11px] text-gray-300 font-sans">
                      <strong>Watch for:</strong> {activeProfile.loopName} &amp; {activeProfile.gripName}
                    </p>
                  </div>
                )}

                <div className="space-y-2.5">
                  {(Object.entries(COGNITIVE_GLOSSARY) as [CognitiveFunctionKey, typeof COGNITIVE_GLOSSARY["ti"]][]).map(
                    ([key, value]) => (
                      <div
                        key={key}
                        className="border border-green/15 bg-background/60 rounded-lg p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-cyan">{value.name}</span>
                          <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-green/10 text-green">
                            {value.type}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-200 font-sans leading-relaxed">{value.desc}</p>
                        <p className="text-[10px] text-amber/90 font-sans">
                          <strong>Under stress:</strong> {value.stressed}
                        </p>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Disclaimer Footer */}
          <footer className="px-4 py-2 border-t border-green/15 text-[10px] text-gray-400 font-sans text-center">
            Self-reflection &amp; MBTI journaling tool — not a substitute for professional mental health care.
          </footer>
        </aside>
      </div>

      {/* MBTI TYPE SELECTOR MODAL */}
      {showMbtiModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl border border-cyan/40 bg-surface shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-cyan/20">
              <div className="flex items-center gap-2 text-cyan">
                <Brain className="w-4 h-4" />
                <h2 className="text-sm font-bold uppercase tracking-wider">Select Your MBTI Cognitive Stack</h2>
              </div>
              <button
                onClick={() => setShowMbtiModal(false)}
                className="p-1 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto custom-scrollbar space-y-3">
              <button
                onClick={() => handleSelectMbti("AUTO")}
                className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  mbtiType === "AUTO"
                    ? "border-cyan bg-cyan/15 text-white"
                    : "border-green/20 bg-background/60 hover:border-cyan/50 text-gray-300"
                }`}
              >
                <div className="text-xs font-bold text-cyan">AUTO-DETECT MODE</div>
                <div className="text-[11px] font-sans opacity-80">
                  Not sure of your type? The kernel will infer your active cognitive functions dynamically from each entry.
                </div>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MBTI_PROFILES.map((profile) => (
                  <button
                    key={profile.code}
                    onClick={() => handleSelectMbti(profile.code)}
                    className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                      mbtiType === profile.code
                        ? "border-green bg-green/15 text-white"
                        : "border-green/15 bg-background/60 hover:border-green/45 text-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-green">
                        {profile.code} · {profile.title}
                      </span>
                      <span className="text-[10px] text-cyan">{profile.stack.join("-")}</span>
                    </div>
                    <div className="text-[10px] text-gray-400 font-sans mt-1">
                      Loop: {profile.loopName} | Grip: {profile.gripName}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
