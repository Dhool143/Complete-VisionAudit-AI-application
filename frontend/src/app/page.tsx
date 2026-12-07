"use client";

import { useEffect, useRef, useState } from "react";
import { ScanEye, Sparkles, Loader2, XCircle } from "lucide-react";

import MediaUploader from "@/components/MediaUploader";

import GroundingCanvas, {
  type GroundedBox,
} from "@/components/GroundingCanvas";

import StreamingConsole, {
  type Telemetry,
} from "@/components/StreamingConsole";

import {
  streamAnalysis,
  type SSEEvent,
} from "@/lib/sse_client";


export default function Home() {

  const [image, setImage] = useState<File | null>(null);
  const [audio, setAudio] = useState<File | null>(null);

  const [imageUrl, setImageUrl] =
    useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [transcription, setTranscription] = useState("");

  const [boxes, setBoxes] = useState<GroundedBox[]>([]);

  const [telemetry, setTelemetry] =
    useState<Telemetry | null>(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState("");

  const controllerRef =
    useRef<AbortController | null>(null);


  // Clean up image preview URLs
  useEffect(() => {

    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };

  }, [imageUrl]);


  // Cancel requests when leaving the page
  useEffect(() => {

    return () => {
      controllerRef.current?.abort();
    };

  }, []);


  function handleImageSelect(file: File) {

    setImage(file);
    setImageUrl(URL.createObjectURL(file));

    setBoxes([]);
    setAnalysis("");
    setTranscription("");
    setTelemetry(null);
    setError("");
  }


  function handleAudioSelect(file: File) {

    setAudio(file);
    setTranscription("");
  }


  function handleEvent(event: SSEEvent) {

    switch (event.event) {

      case "text": {

        const data = event.data as { text: string };

        setAnalysis((previous) =>
          previous + data.text
        );

        break;
      }

      case "box":

        setBoxes((previous) => [
          ...previous,
          event.data as GroundedBox,
        ]);

        break;


      case "transcription": {

        const data = event.data as { text: string };

        setTranscription(data.text);

        break;
      }

      case "telemetry":

        setTelemetry(event.data as Telemetry);

        break;


      case "done":

        break;
    }
  }


  async function handleAnalyze() {

    if (!image) {

      setError("Please upload an image first.");

      return;
    }

    if (controllerRef.current) return;

    setIsStreaming(true);
    setError("");
    setAnalysis("");
    setBoxes([]);
    setTranscription("");
    setTelemetry(null);

    const controller = new AbortController();

    controllerRef.current = controller;

    try {

      await streamAnalysis(
        image,
        audio,
        query,
        handleEvent,
        controller.signal
      );

    } catch (err) {

      if (!controller.signal.aborted) {

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );

      }

    } finally {

      setIsStreaming(false);
      controllerRef.current = null;
    }
  }


  function handleCancel() {

    controllerRef.current?.abort();
  }


  return (

    <main className="min-h-screen bg-slate-950 text-white">

      {/* Header */}

      <header className="border-b border-slate-800 bg-slate-900">

        <div className="mx-auto flex max-w-7xl items-center gap-4 px-6 py-5">

          <div className="rounded-xl bg-indigo-600 p-3">

            <ScanEye size={30} />

          </div>

          <div>

            <h1 className="text-2xl font-bold">
              VisionAudit AI
            </h1>

            <p className="text-sm text-slate-400">
              Multimodal UI/UX Design Auditor
            </p>

          </div>

        </div>

      </header>


      {/* Main Dashboard */}

      <div className="mx-auto max-w-7xl space-y-6 p-6">

        <div>

          <h2 className="text-2xl font-semibold">
            AI-Powered Visual Analysis
          </h2>

          <p className="mt-2 text-slate-400">

            Upload an image, record voice instructions,
            and receive real-time AI analysis.

          </p>

        </div>


        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* Input Section */}

          <div className="min-w-0 space-y-5">

            <MediaUploader
              onImageSelect={handleImageSelect}
              onAudioSelect={handleAudioSelect}
              disabled={isStreaming}
            />

            <section className="rounded-2xl border border-slate-700 bg-slate-900 p-5">

              <label
                htmlFor="query"
                className="mb-3 block font-semibold"
              >
                Text Instructions
              </label>

              <textarea
            id="query"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Identify usability and accessibility issues..."
            className="min-h-32 w-full rounded-xl border border-slate-700 bg-slate-800 p-4 text-white outline-none focus:border-indigo-500"
            />

            {/* Clear Text Button */}
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-white hover:bg-slate-700"
          >
            Clear Text
          </button>

          {audio && (
            <p className="mt-2 text-sm text-green-400">
              Voice instructions attached
            </p>
          )}

          {/* Analyze Image Button */}
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={isStreaming || !image}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 font-semibold hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isStreaming ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles size={20} />
                Analyze Image
              </>
            )}
          </button>

              {isStreaming && (

                <button
                  type="button"
                  onClick={handleCancel}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3"
                >

                  <XCircle size={18} />

                  Cancel Analysis

                </button>

              )}


              {error && (

                <p
                  role="alert"
                  className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-400"
                >
                  {error}
                </p>

              )}

            </section>

          </div>


          {/* Visual Grounding */}

          <div className="min-w-0">

            <GroundingCanvas
              imageUrl={imageUrl}
              boxes={boxes}
            />

          </div>


          {/* Streaming Analysis */}

          <div className="min-w-0">

            <StreamingConsole
              analysis={analysis}
              transcription={transcription}
              telemetry={telemetry}
              isStreaming={isStreaming}
            />

          </div>

        </div>


        <footer className="border-t border-slate-800 py-6 text-center text-sm text-slate-500">

          VisionAudit AI | GPT-4o · Whisper · FastAPI · Next.js

        </footer>

      </div>

    </main>
  );
}