"use client";

import { useEffect, useRef } from "react";
import { Terminal, Mic, Clock, Activity } from "lucide-react";
import ReactMarkdown from "react-markdown";

export interface Telemetry {
  transcription_ms?: number;
  ttft_ms?: number;
  total_ms?: number;
}

interface StreamingConsoleProps {
  analysis: string;
  transcription: string;
  telemetry: Telemetry | null;
  isStreaming: boolean;
}

export default function StreamingConsole({
  analysis,
  transcription,
  telemetry,
  isStreaming,
}: StreamingConsoleProps) {

  const consoleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop =
        consoleRef.current.scrollHeight;
    }
  }, [analysis]);

  return (
    <section className="space-y-5 rounded-2xl border border-slate-700 bg-slate-900 p-6">

      <div className="flex items-center justify-between">

        <div className="flex items-center gap-2 text-white">
          <Terminal size={22} />

          <h2 className="text-xl font-semibold">
            Live AI Analysis
          </h2>
        </div>

        {isStreaming && (
          <span className="animate-pulse rounded-full bg-green-900 px-3 py-1 text-xs text-green-400">
            Streaming...
          </span>
        )}

      </div>

      <div className="rounded-xl bg-slate-800 p-4">

        <div className="mb-2 flex items-center gap-2 text-slate-300">
          <Mic size={18} />
          Voice Transcription
        </div>

        <p className="text-sm text-slate-400">
          {transcription || "No audio transcription yet."}
        </p>

      </div>

      <div
        ref={consoleRef}
        role="log"
        aria-label="AI analysis"
        className="h-72 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-950 p-4 text-sm leading-relaxed text-slate-200"
      >

        <ReactMarkdown>
          {analysis || "AI analysis will appear here..."}
        </ReactMarkdown>

        {isStreaming && (
          <span className="animate-pulse text-indigo-400">
            ▍
          </span>
        )}

      </div>

      <div className="space-y-3">

        <div className="flex items-center gap-2 text-white">
          <Activity size={18} />
          <h3 className="font-semibold">
            Processing Telemetry
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

          <div className="rounded-xl bg-slate-800 p-4">

            <Mic size={18} className="text-purple-400" />

            <p className="mt-2 text-xs text-slate-400">
              Transcription
            </p>

            <p className="mt-1 text-lg font-bold text-white">
              {telemetry?.transcription_ms ?? "--"} ms
            </p>

          </div>

          <div className="rounded-xl bg-slate-800 p-4">

            <Activity size={18} className="text-green-400" />

            <p className="mt-2 text-xs text-slate-400">
              First Token
            </p>

            <p className="mt-1 text-lg font-bold text-white">
              {telemetry?.ttft_ms ?? "--"} ms
            </p>

          </div>

          <div className="rounded-xl bg-slate-800 p-4">

            <Clock size={18} className="text-blue-400" />

            <p className="mt-2 text-xs text-slate-400">
              Total Duration
            </p>

            <p className="mt-1 text-lg font-bold text-white">
              {telemetry?.total_ms ?? "--"} ms
            </p>

          </div>

        </div>

      </div>

    </section>
  );
}
