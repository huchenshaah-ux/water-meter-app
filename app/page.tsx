"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Camera, CameraOff, Zap, CheckCircle, AlertCircle,
  ChevronDown, RotateCcw, Save, X, Loader2, FlipHorizontal
} from "lucide-react";
import clsx from "clsx";
import { getMeters, addReading, type Meter } from "@/lib/storage";

type AnalysisResult = {
  reading: string | null;
  confidence: "high" | "medium" | "low";
  meterType?: string;
  notes?: string;
  error?: string;
};

export default function CapturePage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [meters, setMeters] = useState<Meter[]>([]);
  const [selectedMeterId, setSelectedMeterId] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [correctedReading, setCorrectedReading] = useState("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const m = getMeters();
    setMeters(m);
    if (m.length) setSelectedMeterId(m[0].id);
  }, []);

  const startCamera = useCallback(async () => {
    try {
      setError("");
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = s;
      if (videoRef.current) {
        videoRef.current.srcObject = s;
        await videoRef.current.play();
      }
      setCameraActive(true);
      setCapturedImage(null);
      setResult(null);
      setSaved(false);
    } catch {
      setError("Camera access denied. Check browser permissions or use manual entry.");
    }
  }, [facingMode]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  const flipCamera = useCallback(async () => {
    stopCamera();
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    setTimeout(() => startCamera(), 200);
  }, [facingMode, startCamera, stopCamera]);

  const capture = useCallback(async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    setCapturedImage(dataUrl);
    stopCamera();
    setAnalyzing(true);
    setResult(null);

    try {
      const base64 = dataUrl.split(",")[1];
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64 }),
      });
      const data: AnalysisResult = await res.json();
      setResult(data);
      if (data.reading) setCorrectedReading(data.reading);
    } catch {
      setResult({ reading: null, confidence: "low", notes: "Network error — enter reading manually." });
    } finally {
      setAnalyzing(false);
    }
  }, [stopCamera]);

  const handleSave = () => {
    const val = parseFloat(correctedReading);
    if (!correctedReading || isNaN(val)) {
      setError("Please enter a valid reading value.");
      return;
    }
    const meter = meters.find((m) => m.id === selectedMeterId);
    if (!meter) return;

    addReading({
      id: `RDG-${Date.now()}`,
      meterId: meter.id,
      meterName: meter.name,
      value: val,
      unit: meter.unit,
      date: new Date().toISOString(),
      source: "camera",
      imageUrl: capturedImage ?? undefined,
      confidence: result?.confidence,
      notes,
    });
    setSaved(true);
    setError("");
  };

  const reset = () => {
    setCapturedImage(null);
    setResult(null);
    setCorrectedReading("");
    setNotes("");
    setSaved(false);
    setError("");
  };

  const selectedMeter = meters.find((m) => m.id === selectedMeterId);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-4 pt-10 pb-4 sticky top-0 z-10">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center">
            <Camera size={16} className="text-teal-600" />
          </div>
          <h1 className="text-lg font-semibold text-gray-900">Capture Reading</h1>
        </div>

        {/* Meter selector */}
        <div className="relative">
          <select
            value={selectedMeterId}
            onChange={(e) => setSelectedMeterId(e.target.value)}
            className="input pr-8 appearance-none cursor-pointer"
          >
            {meters.map((m) => (
              <option key={m.id} value={m.id}>{m.name} — {m.location}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      </header>

      <main className="flex-1 p-4 space-y-4">
        {error && (
          <div className="flex items-center gap-2 bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        )}

        {/* Camera / preview area */}
        {!capturedImage && (
          <div className="card overflow-hidden">
            <div className="relative bg-gray-900 aspect-[4/3] flex items-center justify-center">
              {cameraActive ? (
                <>
                  <video
                    ref={videoRef}
                    className="w-full h-full object-cover"
                    playsInline muted autoPlay
                  />
                  {/* Overlay guides */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-3/4 h-1/3 border-2 border-white/60 rounded-lg relative">
                      <span className="absolute -top-5 left-0 right-0 text-center text-white/70 text-xs">Align meter display here</span>
                      <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-teal-400 -translate-x-0.5 -translate-y-0.5 rounded-tl" />
                      <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-teal-400 translate-x-0.5 -translate-y-0.5 rounded-tr" />
                      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-teal-400 -translate-x-0.5 translate-y-0.5 rounded-bl" />
                      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-teal-400 translate-x-0.5 translate-y-0.5 rounded-br" />
                    </div>
                  </div>
                  {/* Flip button */}
                  <button
                    onClick={flipCamera}
                    className="absolute top-3 right-3 w-8 h-8 bg-black/40 rounded-full flex items-center justify-center text-white"
                    aria-label="Flip camera"
                  >
                    <FlipHorizontal size={16} />
                  </button>
                </>
              ) : (
                <div className="flex flex-col items-center gap-3 text-white/50 p-8 text-center">
                  <CameraOff size={48} strokeWidth={1} />
                  <p className="text-sm">Camera off</p>
                </div>
              )}
            </div>
            <div className="p-4 flex gap-2">
              {!cameraActive ? (
                <button onClick={startCamera} className="btn-primary flex-1 justify-center">
                  <Camera size={16} /> Start camera
                </button>
              ) : (
                <>
                  <button onClick={capture} className="btn-primary flex-1 justify-center">
                    <Zap size={16} /> Capture
                  </button>
                  <button onClick={stopCamera} className="btn-danger">
                    <X size={16} />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />

        {/* Captured image + result */}
        {capturedImage && (
          <>
            <div className="card overflow-hidden">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={capturedImage} alt="Captured meter" className="w-full" />
                <button
                  onClick={reset}
                  className="absolute top-2 right-2 w-7 h-7 bg-black/50 rounded-full flex items-center justify-center text-white"
                  aria-label="Retake"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>

            {analyzing && (
              <div className="card p-4 flex items-center gap-3">
                <Loader2 size={18} className="text-teal-500 animate-spin" />
                <span className="text-sm text-gray-600">Analyzing meter with AI…</span>
              </div>
            )}

            {result && !saved && (
              <div className="card p-4 space-y-4">
                {/* Confidence badge */}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-700">AI Result</span>
                  <span className={clsx("badge", {
                    "badge-green": result.confidence === "high",
                    "badge-amber": result.confidence === "medium",
                    "badge-gray": result.confidence === "low",
                  })}>
                    {result.confidence === "high" && <CheckCircle size={11} />}
                    {result.confidence !== "high" && <AlertCircle size={11} />}
                    {result.confidence} confidence
                  </span>
                </div>

                {/* Big reading */}
                {result.reading && (
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-semibold tabular-nums tracking-tight text-gray-900">
                      {result.reading}
                    </span>
                    <span className="text-gray-400 text-sm">{selectedMeter?.unit === "m3" ? "m³" : selectedMeter?.unit}</span>
                  </div>
                )}

                {result.notes && (
                  <p className="text-xs text-gray-400 italic">{result.notes}</p>
                )}

                <hr className="border-gray-100" />

                <div>
                  <label className="label">Confirm or correct reading</label>
                  <input
                    type="number"
                    step="0.1"
                    value={correctedReading}
                    onChange={(e) => setCorrectedReading(e.target.value)}
                    className="input"
                    placeholder="e.g. 04521.7"
                  />
                </div>
                <div>
                  <label className="label">Notes (optional)</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="input"
                    placeholder="Meter condition, access issues…"
                  />
                </div>
                <button onClick={handleSave} className="btn-primary w-full justify-center">
                  <Save size={16} /> Save reading
                </button>
              </div>
            )}

            {saved && (
              <div className="card p-6 flex flex-col items-center gap-3 text-center">
                <div className="w-12 h-12 rounded-full bg-teal-50 flex items-center justify-center">
                  <CheckCircle size={24} className="text-teal-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Reading saved!</p>
                  <p className="text-sm text-gray-500">{correctedReading} m³ — {selectedMeter?.name}</p>
                </div>
                <button onClick={reset} className="btn-secondary">
                  <Camera size={16} /> Capture another
                </button>
              </div>
            )}
          </>
        )}

        {/* Manual entry shortcut */}
        {!capturedImage && !cameraActive && (
          <div className="card p-4 space-y-3">
            <p className="text-sm font-medium text-gray-700">Or enter manually</p>
            <div>
              <label className="label">Reading ({selectedMeter?.unit === "m3" ? "m³" : selectedMeter?.unit})</label>
              <input
                type="number"
                step="0.1"
                value={correctedReading}
                onChange={(e) => setCorrectedReading(e.target.value)}
                className="input"
                placeholder="e.g. 04521.7"
              />
            </div>
            <div>
              <label className="label">Notes (optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input"
                placeholder="Any notes…"
              />
            </div>
            <button
              onClick={() => {
                const val = parseFloat(correctedReading);
                if (!correctedReading || isNaN(val)) { setError("Enter a valid reading."); return; }
                const meter = meters.find((m) => m.id === selectedMeterId);
                if (!meter) return;
                addReading({
                  id: `RDG-${Date.now()}`,
                  meterId: meter.id,
                  meterName: meter.name,
                  value: val,
                  unit: meter.unit,
                  date: new Date().toISOString(),
                  source: "manual",
                  notes,
                });
                setSaved(true);
                setError("");
              }}
              className="btn-secondary w-full justify-center"
            >
              <Save size={16} /> Save manual reading
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
