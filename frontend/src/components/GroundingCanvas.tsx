"use client";

import { useState } from "react";
import { ScanEye, Eye, EyeOff } from "lucide-react";

export interface GroundedBox {
  label: string;
  box_2d: [number, number, number, number];
  severity: "LOW" | "MED" | "HIGH";
}

interface GroundingCanvasProps {
  imageUrl: string | null;
  boxes: GroundedBox[];
}

const severityColors = {
  LOW: "#22c55e",
  MED: "#f59e0b",
  HIGH: "#ef4444",
};

export default function GroundingCanvas({
  imageUrl,
  boxes,
}: GroundingCanvasProps) {

  const [showBoxes, setShowBoxes] = useState(true);
  const [activeBox, setActiveBox] =
    useState<number | null>(null);

  return (
    <section className="rounded-2xl border border-slate-700 bg-slate-900 p-6">

      <div className="mb-5 flex items-center justify-between gap-3">

        <h2 className="text-xl font-semibold text-white">
          Visual Grounding
        </h2>

        <button
          type="button"
          onClick={() => setShowBoxes(!showBoxes)}
          aria-pressed={showBoxes}
          className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm text-white"
        >
          {showBoxes ? (
            <Eye size={18} />
          ) : (
            <EyeOff size={18} />
          )}

          {showBoxes ? "Hide Boxes" : "Show Boxes"}

        </button>
      </div>

      {!imageUrl ? (

        <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed border-slate-600 text-slate-400">

          <ScanEye size={48} />

          <p className="mt-4">
            Upload an image to begin analysis
          </p>

        </div>

      ) : (

        <div className="relative w-full overflow-hidden rounded-xl">

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="Uploaded image for AI analysis"
            className="block h-auto w-full"
          />

          {showBoxes && (

            <svg
              viewBox="0 0 1000 1000"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
            >

              {boxes.map((box, index) => {

                const [ymin, xmin, ymax, xmax] =
                  box.box_2d;

                const color =
                  severityColors[box.severity];

                return (
                  <g
                    key={index}
                    onMouseEnter={() =>
                      setActiveBox(index)
                    }
                    onMouseLeave={() =>
                      setActiveBox(null)
                    }
                  >

                    <rect
                      x={xmin}
                      y={ymin}
                      width={xmax - xmin}
                      height={ymax - ymin}
                      fill={color}
                      fillOpacity={
                        activeBox === index ? 0.25 : 0.08
                      }
                      stroke={color}
                      strokeWidth={2}
                      vectorEffect="non-scaling-stroke"
                    />

                    <title>
                      {box.label} — {box.severity}
                      {" "}
                      {box.box_2d.join(", ")}
                    </title>

                  </g>
                );
              })}

            </svg>
          )}

          {showBoxes && boxes.map((box, index) => (
            <span
              key={index}
              className="pointer-events-none absolute rounded px-2 py-1 text-xs font-semibold text-white"
              style={{
                left: `${box.box_2d[1] / 10}%`,
                top: `${box.box_2d[0] / 10}%`,
                backgroundColor:
                  severityColors[box.severity],
              }}
            >
              {box.label}
            </span>
          ))}

        </div>
      )}

      <div className="mt-5 space-y-2">

        <p className="text-sm text-slate-400">
          Detected elements: {boxes.length}
        </p>

        {boxes.map((box, index) => (

          <div
            key={index}
            onMouseEnter={() => setActiveBox(index)}
            onMouseLeave={() => setActiveBox(null)}
            className={`rounded-lg border p-3 ${
              activeBox === index
                ? "border-indigo-400 bg-slate-700"
                : "border-slate-700 bg-slate-800"
            }`}
          >

            <div className="flex items-center justify-between">

              <span className="text-white">
                {box.label}
              </span>

              <span
                className="text-sm font-semibold"
                style={{
                  color: severityColors[box.severity],
                }}
              >
                {box.severity}
              </span>

            </div>

            <p className="mt-1 text-xs text-slate-400">
              Coordinates: [{box.box_2d.join(", ")}]
            </p>

          </div>
        ))}

      </div>

    </section>
  );
}