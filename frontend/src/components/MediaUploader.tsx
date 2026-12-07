"use client";

import { useEffect, useRef, useState } from "react";
import { Upload, Mic, Square, ImagePlus } from "lucide-react";

interface MediaUploaderProps {
  onImageSelect: (file: File) => void;
  onAudioSelect: (file: File) => void;
  disabled?: boolean;
}

export default function MediaUploader({
  onImageSelect,
  onAudioSelect,
  disabled = false,
}: MediaUploaderProps) {
  const [imageName, setImageName] = useState("");
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioReady, setAudioReady] = useState(false);
  const [error, setError] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!recording) return;

    const timer = setInterval(() => {
      setSeconds((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function handleImage(file?: File) {
    if (!file || disabled) return;

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("Please select a PNG or JPEG image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image must be smaller than 10 MB.");
      return;
    }

    setError("");
    setImageName(file.name);
    onImageSelect(file);
  }

  async function startRecording() {
    try {
      setError("");

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;

      const recorder = MediaRecorder.isTypeSupported("audio/webm")
        ? new MediaRecorder(stream, { mimeType: "audio/webm" })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || "audio/webm";

        const extension = mimeType.includes("mp4")
          ? "mp4"
          : mimeType.includes("ogg")
          ? "ogg"
          : "webm";

        const audioFile = new File(chunksRef.current, `recording.${extension}`, {
          type: mimeType,
        });

        onAudioSelect(audioFile);
        setAudioReady(true);
        setRecording(false);

        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setSeconds(0);
      setAudioReady(false);
      setRecording(true);
    } catch (err) {
      streamRef.current?.getTracks().forEach((track) => track.stop());

      console.error("Microphone error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to access your microphone."
      );
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-slate-700 bg-slate-900 p-6">
      <h2 className="text-xl font-semibold text-white">
        Multimodal Input
      </h2>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg"
        disabled={disabled}
        onChange={(event) => handleImage(event.target.files?.[0])}
        className="block w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-sm text-white file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:text-white"
      />

      <button
        type="button"
        disabled={disabled || recording}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          handleImage(event.dataTransfer.files[0]);
        }}
        className="flex w-full flex-col items-center gap-3 rounded-xl border-2 border-dashed border-slate-600 p-8 text-slate-300 hover:border-indigo-500"
      >
        <ImagePlus size={36} />

        <span className="font-medium">
          {imageName || "Upload an image"}
        </span>

        <span className="text-sm text-slate-400">
          Drag and drop PNG or JPEG
        </span>

        <Upload size={18} />
      </button>

      <div className="rounded-xl bg-slate-800 p-4">
        <p className="mb-3 font-medium text-white">
          Voice Instructions
        </p>

        <button
          type="button"
          disabled={disabled && !recording}
          onClick={recording ? stopRecording : startRecording}
          className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-white ${
            recording
              ? "bg-red-600"
              : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {recording ? (
            <>
              <Square size={18} />
              Stop Recording ({seconds}s)
            </>
          ) : (
            <>
              <Mic size={18} />
              Record Audio
            </>
          )}
        </button>

        {audioReady && (
          <p className="mt-3 text-sm text-green-400">
            Audio recorded successfully.
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
    </section>
  );
}