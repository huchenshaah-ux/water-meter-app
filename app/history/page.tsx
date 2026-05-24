"use client";

import { useState, useEffect, useCallback } from "react";
import { ClipboardList, Trash2, Camera, PenLine, ChevronDown, TrendingUp, Droplets } from "lucide-react";
import clsx from "clsx";
import { getReadings, getMeters, deleteReading, formatValue, type Reading, type Meter } from "@/lib/storage";

export default function HistoryPage() {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [meters, setMeters] = useState<Meter[]>([]);
  const [filterMeter, setFilterMeter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(() => {
    setReadings(getReadings());
    setMeters(getMeters());
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = (id: string) => {
    if (confirm("Delete this reading?")) {
      deleteReading(id);
      load();
    }
  };

  const filtered = filterMeter === "all"
    ? readings
    : readings.filter((r) => r.meterId === filterMeter);

  // Stats
  const totalReadings = filtered.length;
  const latestReading = filtered[0];
  const usage = filtered.length >= 2
    ? (filtered[0].value - filtered[filtered.length - 1].value).toFixed(1)
    : null;

  const usageSince = filtered.length >= 2
    ? (() => {
        const days = Math.round(
          (new Date(filtered[0].date).getTime() - new Date(filtered[filtered.length - 1].date).getTime()) / 86400000
        );
        return days > 0 ? `${days}d` : null;
      })()
    : null;

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-white border-b border-gray-100 px-4 pt-10 pb-4 sticky top-0 z-10">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center">
            <ClipboardList size={16} className="text-teal-600" />
          </div>
          <h1 className="text-lg font-semibold text-gray-900">Reading History</h1>
        </div>
        <div className="relative">
          <select
            value={filterMeter}
            onChange={(e) => setFilterMeter(e.target.value)}
            className="input pr-8 appearance-none cursor-pointer"
          >
            <option value="all">All meters</option>
            {meters.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      </header>

      <main className="flex-1 p-4 space-y-4">
        {/* Stats row */}
        {totalReadings > 0 && (
          <div className="grid grid-cols-3 gap-2">
            <div className="card p-3">
              <p className="text-xs text-gray-500 mb-1">Readings</p>
              <p className="text-xl font-semibold tabular-nums">{totalReadings}</p>
            </div>
            <div className="card p-3">
              <p className="text-xs text-gray-500 mb-1">Latest</p>
              <p className="text-xl font-semibold tabular-nums truncate">
                {latestReading ? latestReading.value.toFixed(1) : "—"}
              </p>
            </div>
            <div className="card p-3">
              <p className="text-xs text-gray-500 mb-1">
                Usage {usageSince ? `(${usageSince})` : ""}
              </p>
              <p className={clsx("text-xl font-semibold tabular-nums", usage ? "text-teal-600" : "text-gray-400")}>
                {usage ? `+${usage}` : "—"}
              </p>
            </div>
          </div>
        )}

        {filtered.length === 0 && (
          <div className="card p-10 flex flex-col items-center gap-3 text-center">
            <Droplets size={40} strokeWidth={1} className="text-gray-300" />
            <p className="text-gray-400 text-sm">No readings yet. Go to Capture to add one.</p>
          </div>
        )}

        {/* Reading list */}
        <div className="space-y-2">
          {filtered.map((r, i) => {
            const prev = filtered[i + 1];
            const delta = prev && prev.meterId === r.meterId
              ? (r.value - prev.value).toFixed(2)
              : null;
            const expanded = expandedId === r.id;

            return (
              <div key={r.id} className="card overflow-hidden">
                <button
                  className="w-full text-left p-4 flex items-center gap-3"
                  onClick={() => setExpandedId(expanded ? null : r.id)}
                >
                  <div className="w-9 h-9 rounded-full bg-teal-50 flex items-center justify-center flex-shrink-0">
                    {r.source === "camera"
                      ? <Camera size={15} className="text-teal-600" />
                      : <PenLine size={15} className="text-teal-600" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">{formatValue(r.value, r.unit)}</span>
                      {delta !== null && (
                        <span className="badge badge-green text-[10px]">
                          <TrendingUp size={9} />+{delta}
                        </span>
                      )}
                      {r.confidence && (
                        <span className={clsx("badge text-[10px]", {
                          "badge-green": r.confidence === "high",
                          "badge-amber": r.confidence === "medium",
                          "badge-gray": r.confidence === "low",
                        })}>
                          {r.confidence}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 truncate">
                      {r.meterName} · {new Date(r.date).toLocaleString()}
                    </p>
                  </div>
                  <ChevronDown
                    size={14}
                    className={clsx("text-gray-400 transition-transform flex-shrink-0", expanded && "rotate-180")}
                  />
                </button>

                {expanded && (
                  <div className="border-t border-gray-50 px-4 pb-4 pt-3 space-y-3">
                    {r.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.imageUrl}
                        alt="Meter photo"
                        className="w-full rounded-lg object-cover max-h-48"
                      />
                    )}
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <p className="text-xs text-gray-400">Meter ID</p>
                        <p className="font-medium">{r.meterId}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Source</p>
                        <p className="font-medium capitalize">{r.source}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-xs text-gray-400">Date & Time</p>
                        <p className="font-medium">{new Date(r.date).toLocaleString()}</p>
                      </div>
                      {r.notes && (
                        <div className="col-span-2">
                          <p className="text-xs text-gray-400">Notes</p>
                          <p className="font-medium">{r.notes}</p>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => handleDelete(r.id)}
                      className="btn-danger w-full justify-center text-xs py-1.5"
                    >
                      <Trash2 size={13} /> Delete reading
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
