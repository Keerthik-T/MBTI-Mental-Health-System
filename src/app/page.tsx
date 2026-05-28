"use client";

import React, { useState, useEffect, useRef } from "react";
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
  ChevronRight,
  Sparkles
} from "lucide-react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { supabase } from "@/lib/supabase";

type Message = {
  id: string;
  sender: "user" | "system";
  text: string;
  timestamp: string;
};

type Scores = {
  ti: number;
  te: number;
  fi: number;
  fe: number;
  ni: number;
  ne: number;
  si: number;
  se: number;
};

const COGNITIVE_GLOSSARY: Record<string, { name: string; type: "Judging" | "Perceiving"; desc: string }> = {
  ti: { name: "Introverted Thinking (Ti)", type: "Judging", desc: "Internal logic, precision models, consistency checking, and deep fundamental truth systems." },
  te: { name: "Extroverted Thinking (Te)", type: "Judging", desc: "External metrics, efficiency planning, direct execution rules, and structured system building." },
  fi: { name: "Introverted Feeling (Fi)", type: "Judging", desc: "Core internal values, authenticity, visceral personal alignment, and moral boundary resonance." },
  fe: { name: "Extroverted Feeling (Fe)", type: "Judging", desc: "Social environment balance, emotional empathy, collaborative harmony, and collective value systems." },
  ni: { name: "Introverted Intuition (Ni)", type: "Perceiving", desc: "Subconscious conceptual synthesis, visioning, singular foresight, and tracking future timelines." },
  ne: { name: "Extroverted Intuition (Ne)", type: "Perceiving", desc: "Pattern networking, branching possibilities, brainstorming, creative ideation, and rapid exploration." },
  si: { name: "Introverted Sensing (Si)", type: "Perceiving", desc: "Historical experience archives, structural stability, physical routine, and sensory comparison records." },
  se: { name: "Extroverted Sensing (Se)", type: "Perceiving", desc: "Real-time presence, visceral engagement, physical details, kinetic exploration, and fast action." },
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [uptime, setUptime] = useState(100);
  const [scores, setScores] = useState<Scores>({
    ti: 0.5, te: 0.5, fi: 0.5, fe: 0.5, ni: 0.5, ne: 0.5, si: 0.5, se: 0.5
  });
  const [fault, setFault] = useState<string | null>(null);

  // Premium Features State
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState("matrix");
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [activeTab, setActiveTab] = useState<"metrics" | "history" | "glossary">("metrics");
  const [sessionId, setSessionId] = useState("");
  const [historyItems, setHistoryItems] = useState<any[]>([]);
  const [hoveredFunction, setHoveredFunction] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Resolve Hydration Mismatch & Initialize Client Scoping
  useEffect(() => {
    setMounted(true);
    
    // Generate/Load Client Session UUID
    let sId = localStorage.getItem("cognitive_session_id");
    if (!sId) {
      sId = "usr_" + Math.random().toString(36).substring(2, 11) + "_" + Date.now().toString(36);
      localStorage.setItem("cognitive_session_id", sId);
    }
    setSessionId(sId);

    // Initialize System greeting
    setMessages([
      {
        id: "init",
        sender: "system",
        text: "Cognitive OS Kernel v1.2.0 initialized. Ready for System Audit. All metrics functional. Awaiting cognitive input...",
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);

    // Load initial history
    fetchHistory(sId);
  }, []);

  // Sync scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Sync HTML Theme Class
  useEffect(() => {
    if (!mounted) return;
    const htmlEl = document.documentElement;
    htmlEl.classList.remove("theme-matrix", "theme-amber", "theme-vaporwave", "theme-dark");
    htmlEl.classList.add(`theme-${theme}`);
    localStorage.setItem("cognitive_theme", theme);
  }, [theme, mounted]);

  // Native Web Audio Synthesizer Engine
  const playKeySound = () => {
    if (!audioEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(450 + Math.random() * 200, ctx.currentTime);
      
      gain.gain.setValueAtTime(0.012, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.035);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.04);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  };

  const playScanSound = () => {
    if (!audioEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(850, ctx.currentTime + 1.2);
      
      gain.gain.setValueAtTime(0.015, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.25);
    } catch (e) {}
  };

  const playSuccessSound = () => {
    if (!audioEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      
      // Chime tone 1
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.frequency.setValueAtTime(587.33, now); // D5
      gain1.gain.setValueAtTime(0.018, now);
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.1);

      // Chime tone 2
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.frequency.setValueAtTime(783.99, now + 0.1); // G5
      gain2.gain.setValueAtTime(0.018, now + 0.1);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.1);
      osc2.stop(now + 0.25);
    } catch (e) {}
  };

  const playAlarmSound = () => {
    if (!audioEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "triangle";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.linearRampToValueAtTime(390, now + 0.15);
      osc.frequency.linearRampToValueAtTime(260, now + 0.3);
      
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch (e) {}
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
        setHistoryItems(data);
        localStorage.setItem("cognitive_cache_history", JSON.stringify(data));
      } else {
        const local = localStorage.getItem("cognitive_cache_history");
        if (local) setHistoryItems(JSON.parse(local));
      }
    } catch (err) {
      console.warn("Supabase load skipped, pulling local backup cache:", err);
      const local = localStorage.getItem("cognitive_cache_history");
      if (local) setHistoryItems(JSON.parse(local));
    }
  };

  const saveAudit = async (rant: string, currentScores: Scores, detectedFault: string, patchNotes: string) => {
    const record = {
      user_id: sessionId,
      rant,
      scores: currentScores,
      fault_detected: detectedFault,
      patch_notes: patchNotes,
      created_at: new Date().toISOString()
    };

    // Fast state updating
    const updated = [record, ...historyItems];
    setHistoryItems(updated);
    localStorage.setItem("cognitive_cache_history", JSON.stringify(updated));

    try {
      const { data, error } = await supabase
        .from("system_logs")
        .insert([record])
        .select();

      if (error) throw error;
      
      if (data && data[0]) {
        const synced = updated.map((item, idx) => idx === 0 ? data[0] : item);
        setHistoryItems(synced);
        localStorage.setItem("cognitive_cache_history", JSON.stringify(synced));
      }
      setUptime((prev) => prev + 1);
    } catch (dbError) {
      console.error("Supabase persistent write failed, local storage preserved:", dbError);
    }
  };

  const handleDeleteItem = async (e: React.MouseEvent, recordId: string) => {
    e.stopPropagation();
    playAlarmSound();

    const filtered = historyItems.filter((item) => item.id !== recordId && item.created_at !== recordId);
    setHistoryItems(filtered);
    localStorage.setItem("cognitive_cache_history", JSON.stringify(filtered));

    try {
      if (recordId.length > 15) { // Database UUID
        const { error } = await supabase
          .from("system_logs")
          .delete()
          .eq("id", recordId);
        if (error) throw error;
      }
    } catch (dbErr) {
      console.error("Supabase deletion failed:", dbErr);
    }
  };

  const handleRecallItem = (item: any) => {
    playSuccessSound();
    setScores(item.scores);
    setFault(item.fault_detected);
    
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        sender: "system",
        text: `[SYSTEM COGNITIVE ARCHIVE RECALLED]\n\nAudit Timestamp: ${new Date(item.created_at).toLocaleString()}\nFault Detected: ${item.fault_detected}\nPatch Notes: ${item.patch_notes}\n\nVent Transcript:\n"${item.rant}"`,
        timestamp: new Date().toLocaleTimeString()
      }
    ]);
    setActiveTab("metrics");
  };

  const getThemeColors = () => {
    switch (theme) {
      case "amber":
        return { stroke: "#ffb000", fill: "#ffb000", grid: "#ffb000", text: "#ffd000" };
      case "vaporwave":
        return { stroke: "#ff007f", fill: "#bd00ff", grid: "#bd00ff", text: "#00ffff" };
      case "dark":
        return { stroke: "#10b981", fill: "#10b981", grid: "#10b981", text: "#38bdf8" };
      case "matrix":
      default:
        return { stroke: "#00ff00", fill: "#00ff00", grid: "#00ff00", text: "#00d1ff" };
    }
  };

  const themeColors = getThemeColors();

  const radarData = [
    { subject: "Ti", A: scores.ti * 100, fullMark: 100 },
    { subject: "Te", A: scores.te * 100, fullMark: 100 },
    { subject: "Fi", A: scores.fi * 100, fullMark: 100 },
    { subject: "Fe", A: scores.fe * 100, fullMark: 100 },
    { subject: "Ni", A: scores.ni * 100, fullMark: 100 },
    { subject: "Ne", A: scores.ne * 100, fullMark: 100 },
    { subject: "Si", A: scores.si * 100, fullMark: 100 },
    { subject: "Se", A: scores.se * 100, fullMark: 100 },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    playScanSound();

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: input,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const rantText = input;
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rant: rantText }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis engine failure");

      playSuccessSound();

      const systemMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: "system",
        text: `[SYSTEM AUDIT SUCCESSFUL]\n\nCognitive State Identified: ${data.fault_detected}\n\nKernel Remediation Directive: ${data.patch_notes}`,
        timestamp: new Date().toLocaleTimeString(),
      };

      setMessages((prev) => [...prev, systemMessage]);
      if (data.scores) setScores(data.scores);
      setFault(data.fault_detected);

      // Save to database & local caching layers
      await saveAudit(rantText, data.scores, data.fault_detected, data.patch_notes);

    } catch (error: any) {
      playAlarmSound();
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: "system",
        text: `[CRITICAL OS KERNEL FAULT] ${error.message}`,
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) {
    // Avoid Server-Client visual flashing
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#020617] text-green-500 font-mono">
        LOADING COGNITIVE KERNEL...
      </div>
    );
  }

  return (
    <main className="flex h-screen bg-background text-foreground font-mono overflow-hidden selection:bg-green selection:text-background z-10 relative">
      {/* LEFT PANEL: Chat Terminal Window */}
      <div className="flex flex-col flex-1 border-r border-green/20 p-4 relative z-10">
        <header className="flex items-center justify-between pb-3 border-b border-green/20 text-green mb-4 shadow-[0_2px_12px_-5px_var(--terminal-green)]">
          <div className="flex items-center gap-2">
            <TerminalIcon className="w-5 h-5 animate-pulse glow-green" />
            <h1 className="text-lg md:text-xl font-bold tracking-widest uppercase glow-green">
              Cognitive OS Debugger
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Audio Toggle */}
            <button
              onClick={() => {
                setAudioEnabled(!audioEnabled);
                // Trigger indicator tone on active
                if (!audioEnabled) {
                  setTimeout(() => {
                    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.frequency.setValueAtTime(650, ctx.currentTime);
                    gain.gain.setValueAtTime(0.015, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start();
                    osc.stop(ctx.currentTime + 0.16);
                  }, 100);
                }
              }}
              title="Toggle Audio Feedback"
              className="p-1 hover:bg-green/10 rounded transition-colors text-green/80 hover:text-green cursor-pointer flex items-center gap-1"
            >
              {audioEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-green" />
                  <span className="text-xs uppercase opacity-75 hidden sm:inline">Audio ON</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-cyan/70 animate-pulse" />
                  <span className="text-xs uppercase opacity-60 hidden sm:inline text-cyan/70">Audio OFF</span>
                </>
              )}
            </button>

            {/* Theme Toggle */}
            <div className="flex items-center gap-1 text-xs">
              <Settings className="w-3.5 h-3.5 opacity-60" />
              <select
                value={theme}
                onChange={(e) => {
                  setTheme(e.target.value);
                  playKeySound();
                }}
                className="bg-[#000511]/90 border border-green/30 text-green px-1.5 py-0.5 rounded outline-none cursor-pointer text-xs"
              >
                <option value="matrix">Matrix</option>
                <option value="amber">Amber</option>
                <option value="vaporwave">Vaporwave</option>
                <option value="dark">Stealth</option>
              </select>
            </div>
          </div>
        </header>

        {/* Console Readout Screen */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar select-text">
          {messages.map((msg) => (
            <div key={msg.id} className="text-xs md:text-sm leading-relaxed break-words whitespace-pre-wrap">
              <span className="text-cyan opacity-60">[{msg.timestamp}] </span>
              <span className={msg.sender === "system" ? "text-green font-bold" : "text-white"}>
                {msg.sender === "system" ? "sys@cognitive-os:~$ " : "user@cognitive-os:~$ "}
              </span>
              <span className={msg.sender === "system" ? "text-green/95" : "text-gray-200 font-sans tracking-wide"}>
                {msg.text}
              </span>
            </div>
          ))}
          {loading && (
            <div className="text-xs md:text-sm text-cyan flex items-center gap-2">
              <span className="text-cyan opacity-60">[{new Date().toLocaleTimeString()}] </span>
              <span className="text-green font-bold">sys@cognitive-os:~$ </span>
              <span className="animate-pulse">Auditing Jungian cognitive patterns...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input prompt */}
        <form onSubmit={handleSubmit} className="flex items-start gap-2 pt-3 border-t border-green/20">
          <span className="text-green font-bold mt-1 text-xs md:text-sm select-none">user@cognitive-os:~$</span>
          <textarea
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              playKeySound();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Type your current frustration, loop state, or mental audit rant... (Press Enter to submit)"
            className="flex-1 bg-transparent border-none outline-none resize-none text-gray-200 placeholder-green/20 focus:ring-0 mt-0.5 text-xs md:text-sm font-sans"
            rows={2}
            autoFocus
          />
        </form>
      </div>

      {/* RIGHT PANEL: Analytics Workspace */}
      <div className="w-80 md:w-96 flex flex-col relative z-10 bg-[#000511]/90 backdrop-blur-sm shadow-[-8px_0_24px_rgba(0,0,0,0.6)] border-l border-green/10">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-green/20 text-xs">
          <button
            onClick={() => { setActiveTab("metrics"); playKeySound(); }}
            className={`flex-1 py-3 px-1 text-center font-bold tracking-wider cursor-pointer border-b-2 uppercase transition-all ${
              activeTab === "metrics"
                ? "border-green text-green bg-green/5"
                : "border-transparent text-gray-400 opacity-60 hover:text-green hover:opacity-100"
            }`}
          >
            Metrics
          </button>
          <button
            onClick={() => { setActiveTab("history"); playKeySound(); }}
            className={`flex-1 py-3 px-1 text-center font-bold tracking-wider cursor-pointer border-b-2 uppercase transition-all flex justify-center items-center gap-1 ${
              activeTab === "history"
                ? "border-green text-green bg-green/5"
                : "border-transparent text-gray-400 opacity-60 hover:text-green hover:opacity-100"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Archive ({historyItems.length})
          </button>
          <button
            onClick={() => { setActiveTab("glossary"); playKeySound(); }}
            className={`flex-1 py-3 px-1 text-center font-bold tracking-wider cursor-pointer border-b-2 uppercase transition-all flex justify-center items-center gap-1 ${
              activeTab === "glossary"
                ? "border-green text-green bg-green/5"
                : "border-transparent text-gray-400 opacity-60 hover:text-green hover:opacity-100"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Glossary
          </button>
        </div>

        {/* Tab contents */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 custom-scrollbar">
          
          {/* TAB 1: Metrics */}
          {activeTab === "metrics" && (
            <>
              {/* Streak Tracker */}
              <div className="border border-cyan/20 rounded p-3 bg-cyan/5 shadow-[0_0_10px_rgba(0,209,255,0.05)]">
                <div className="flex items-center gap-2 text-cyan mb-1.5">
                  <Activity className="w-4 h-4 glow-cyan" />
                  <h2 className="uppercase text-xs font-bold tracking-wider glow-cyan">System Uptime</h2>
                </div>
                <div className="text-3xl font-bold text-white tracking-widest glow-cyan">
                  {uptime} <span className="text-xs text-cyan/70 font-normal">CYCLES</span>
                </div>
                <div className="text-[10px] text-cyan/50 mt-1 uppercase">Continuous Cognitive Discipline Tracker</div>
              </div>

              {/* Radar Chart */}
              <div className="border border-green/20 rounded p-3 bg-green/5 flex flex-col relative">
                <div className="flex items-center justify-between text-green mb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 glow-green" />
                    <h2 className="uppercase text-xs font-bold tracking-wider glow-green">Cognitive Load weights</h2>
                  </div>
                  <Sparkles className="w-4 h-4 text-cyan/70" />
                </div>
                
                <div className="w-full h-[220px] -ml-4 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                      <PolarGrid stroke={themeColors.grid} strokeOpacity={0.15} />
                      <PolarAngleAxis
                        dataKey="subject"
                        stroke={themeColors.stroke}
                        tick={{ fill: themeColors.text, fontSize: 11, fontWeight: "bold" }}
                        tickFormatter={(val) => val}
                      />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar
                        name="Cognitive Function load"
                        dataKey="A"
                        stroke={themeColors.stroke}
                        fill={themeColors.fill}
                        fillOpacity={0.25}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
                <div className="text-[10px] text-center text-green/50 uppercase select-none">
                  Hover chart labels to identify functions
                </div>
              </div>

              {/* Hover descriptions dynamic widget */}
              <div className="border border-green/20 bg-[#000818]/60 p-2.5 rounded text-[11px] text-gray-300 min-h-[50px] flex flex-col justify-center">
                <span className="text-[9px] uppercase tracking-wider text-green/40 mb-0.5">Live Analyzer Glossary</span>
                <div className="grid grid-cols-4 gap-1.5 text-center mb-1.5">
                  {Object.keys(COGNITIVE_GLOSSARY).map((k) => (
                    <button
                      key={k}
                      onMouseEnter={() => setHoveredFunction(k)}
                      onMouseLeave={() => setHoveredFunction(null)}
                      className={`px-1 py-0.5 rounded border text-[10px] uppercase font-bold cursor-pointer transition-colors ${
                        hoveredFunction === k 
                          ? "bg-green/20 border-green text-green"
                          : "bg-green/5 border-green/20 text-green/75 hover:bg-green/10"
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <div>
                  {hoveredFunction ? (
                    <div>
                      <strong className="text-cyan">{COGNITIVE_GLOSSARY[hoveredFunction].name}</strong>:{" "}
                      {COGNITIVE_GLOSSARY[hoveredFunction].desc}
                    </div>
                  ) : (
                    <span className="opacity-50 italic">Hover any cognitive code above (Ti, Ne, etc.) for instant conceptual mapping.</span>
                  )}
                </div>
              </div>

              {/* Fault Diagnostic status card */}
              <div className={`border rounded p-3 transition-colors ${
                fault ? "border-error/40 bg-error/5 shadow-[0_0_10px_rgba(255,0,0,0.05)]" : "border-green/20 bg-green/5"
              }`}>
                <div className={`flex items-center gap-2 mb-1.5 ${fault ? "text-error" : "text-green"}`}>
                  <AlertTriangle className={`w-4 h-4 ${fault ? "animate-pulse glow-error" : "glow-green"}`} />
                  <h2 className="uppercase text-xs font-bold tracking-wider">System State Diagnostics</h2>
                </div>
                <div className="text-xs text-gray-300">
                  {fault ? (
                    <>
                      <span className="text-error font-bold block mb-1">LOOP DETECTED:</span>
                      <span className="font-sans leading-relaxed tracking-wide">{fault}</span>
                    </>
                  ) : (
                    <span className="opacity-80">Cognitive alignment nominal. No critical software faults detected.</span>
                  )}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: Historical Archive */}
          {activeTab === "history" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-green/20 pb-2">
                <span className="text-[10px] text-green/60 uppercase font-bold">Historical Audits</span>
                <span className="text-[9px] bg-green/15 text-green px-1.5 py-0.5 rounded font-mono">
                  SESSION CONTROL ACTIVE
                </span>
              </div>
              
              {historyItems.length === 0 ? (
                <div className="text-center py-10 text-xs text-green/30 italic">
                  No archived logs found on this device database.
                </div>
              ) : (
                <div className="space-y-2">
                  {historyItems.map((item, idx) => (
                    <div
                      key={item.id || item.created_at || idx}
                      onClick={() => handleRecallItem(item)}
                      className="border border-green/20 hover:border-green/50 bg-[#000511]/90 rounded p-2.5 cursor-pointer transition-all hover:bg-green/5 group flex items-start justify-between gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px] mb-1">
                          <span className="text-cyan font-bold">
                            {new Date(item.created_at).toLocaleDateString()}
                          </span>
                          <span className="text-green/60">
                            {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 truncate mb-1 italic font-sans">
                          &quot;{item.rant}&quot;
                        </p>
                        <div className="flex items-center gap-1 text-[9px]">
                          <span className="text-error font-mono font-bold uppercase bg-error/10 px-1 py-0.2 rounded">
                            {item.fault_detected || "Nominal"}
                          </span>
                        </div>
                      </div>
                      
                      <button
                        onClick={(e) => handleDeleteItem(e, item.id || item.created_at)}
                        className="opacity-0 group-hover:opacity-100 hover:text-error p-1 rounded transition-opacity text-gray-500 cursor-pointer"
                        title="Delete log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Glossary */}
          {activeTab === "glossary" && (
            <div className="space-y-3 select-text">
              <div className="border-b border-green/20 pb-2 mb-2">
                <span className="text-[10px] text-green/60 uppercase font-bold">Jungian Function glossary</span>
              </div>
              
              <div className="space-y-3">
                {Object.entries(COGNITIVE_GLOSSARY).map(([key, value]) => (
                  <div key={key} className="border border-green/10 bg-[#000410]/50 rounded p-2.5 hover:bg-green/5 transition-colors">
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span className="text-cyan">{value.name}</span>
                      <span className={`text-[9px] uppercase px-1 rounded ${
                        value.type === "Judging" ? "bg-amber/15 text-amber-400" : "bg-cyan/15 text-cyan-400"
                      }`}>
                        {value.type}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-300 font-sans leading-relaxed">
                      {value.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </main>
  );
}
