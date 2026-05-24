"use client";

import { useState, useEffect, useCallback } from "react";
import {
  BarChart3, Plus, ChevronRight, Droplets,
  TrendingUp, Calendar, X, Check
} from "lucide-react";
import { getMeters, saveMeters, getReadingsForMeter, calcUsage, calcDailyAvg, formatValue, type Meter } from "@/lib/storage";

export default function MetersPage() {
  const [meters, setMeters] = useState<Meter[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [selectedMeter, setSelectedMeter] = useState<Meter | null>(null);
  const [form, setForm] = useState<Partial<Meter>>({ unit: "m3" });

  const load = useCallback(() => setMeters(getMeters()), []);
  useEffect(() => { load(); }, [load]);

  const handleAdd = () => {
    if (!form.name || !form.location) return;
    const newMeter: Meter = {
      id: `MTR-${String(meters.length + 1).padStart(3, "0")}`,
      name: form.name!,
      location: form.location!,
      unit: form.unit as "m3" | "L" | "gal",
      accountNumber: form.accountNumber,
    };
    const updated = [...meters, newMeter];
    saveMeters(updated);
    setMeters(updated);
    setShowAdd(false);
    setForm({ unit: "m3" });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Remove this meter? Readings will be kept.")) return;
    const updated = meters.filter((m) => m.id !== id);
    saveMeters(updated);
    setMeters(updated);
    setSelectedMeter(null);
  };

  if (selectedMeter) {
    const readings = getReadingsForMeter(selectedMeter.id);
    const usage = calcUsage(readings);
    const daily = calcDailyAvg(readings);
    const monthly = daily ? (daily * 30).toFixed(1) : null;
    const lastReading = readings[0];

    return (
      <div className="flex flex-col min-h-screen">
        <header className="bg-white border-b border-gray-100 px-4 pt-10 pb-4 sticky top-0 z-10">
          <button
            onClick={() => setSelectedMeter(null)}
            className="flex items-center gap-1 text-teal-600 text-sm mb-3"
          >
            ← All meters
          </button>
          <h1 className="text-lg font-semibold">{selectedMeter.name}</h1>
          <p className="text-sm text-gray-500">{selectedMeter.location} · {selectedMeter.id}</p>
        </header>

        <main className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <div className="card p-3">
              <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                <Droplets size={10} /> Latest reading
              </p>
              <p className="text-xl font-semibold tabular-nums">
                {lastReading ? formatValue(lastReading.value, lastReading.unit) : "—"}
              </p>
              {lastReading && (
                <p className="text-xs text-gray-400 mt-0.5">
                  {new Date(lastReading.date).toLocaleDateString()}
                </p>
              )}
            </div>
            <div className="card p-3">
              <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                <TrendingUp size={10} /> Total usage
              </p>
              <p className="text-xl font-semibold tabular-nums text-teal-600">
                {usage !== null ? `${usage} m³` : "—"}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{readings.length} readings</p>
            </div>
            <div className="card p-3 col-span-2">
              <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                <Calendar size={10} /> Est. monthly usage
              </p>
              <p className="text-xl font-semibold tabular-nums">
                {monthly ? `${monthly} m³` : "—"}
              </p>
              {daily && (
                <p className="text-xs text-gray-400 mt-0.5">{daily} m³/day average</p>
              )}
            </div>
          </div>

          {/* Mini chart — bar chart of last 8 readings */}
          {readings.length >= 2 && (
            <div className="card p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Reading trend</p>
              <div className="flex items-end gap-1 h-20">
                {readings.slice(0, 8).reverse().map((r, i, arr) => {
                  const vals = arr.map((x) => x.value);
                  const min = Math.min(...vals);
                  const max = Math.max(...vals);
                  const range = max - min || 1;
                  const pct = ((r.value - min) / range) * 80 + 20;
                  return (
                    <div key={r.id} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-full rounded-t-sm bg-teal-400 opacity-80 transition-all"
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-[9px] text-gray-400 rotate-45 origin-left translate-x-1">
                        {new Date(r.date).toLocaleDateString("en", { month: "numeric", day: "numeric" })}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Meter details */}
          <div className="card p-4 space-y-2 text-sm">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Meter info</p>
            {[
              { label: "ID", value: selectedMeter.id },
              { label: "Location", value: selectedMeter.location },
              { label: "Unit", value: selectedMeter.unit === "m3" ? "m³ (cubic metres)" : selectedMeter.unit },
              { label: "Account", value: selectedMeter.accountNumber || "—" },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between">
                <span className="text-gray-500">{label}</span>
                <span className="font-medium">{value}</span>
              </div>
            ))}
          </div>

          <button
            onClick={() => handleDelete(selectedMeter.id)}
            className="btn-danger w-full justify-center"
          >
            <X size={14} /> Remove meter
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-white border-b border-gray-100 px-4 pt-10 pb-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center">
              <BarChart3 size={16} className="text-teal-600" />
            </div>
            <h1 className="text-lg font-semibold text-gray-900">Meters</h1>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="btn-primary py-1.5 px-3 text-xs"
          >
            <Plus size={14} /> Add meter
          </button>
        </div>
      </header>

      <main className="p-4 space-y-3">
        {showAdd && (
          <div className="card p-4 space-y-3">
            <p className="text-sm font-semibold text-gray-700">New meter</p>
            {[
              { key: "name", placeholder: "e.g. Main House", label: "Name *" },
              { key: "location", placeholder: "e.g. Front garden", label: "Location *" },
              { key: "accountNumber", placeholder: "e.g. ACC-10012", label: "Account number" },
            ].map(({ key, placeholder, label }) => (
              <div key={key}>
                <label className="label">{label}</label>
                <input
                  className="input"
                  placeholder={placeholder}
                  value={(form as Record<string, string>)[key] || ""}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                />
              </div>
            ))}
            <div>
              <label className="label">Unit</label>
              <select
                className="input"
                value={form.unit}
                onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value as "m3" | "L" | "gal" }))}
              >
                <option value="m3">m³ — cubic metres</option>
                <option value="L">L — litres</option>
                <option value="gal">gal — gallons</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button onClick={handleAdd} className="btn-primary flex-1 justify-center">
                <Check size={14} /> Save
              </button>
              <button onClick={() => setShowAdd(false)} className="btn-secondary">
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {meters.map((meter) => {
          const readings = getReadingsForMeter(meter.id);
          const last = readings[0];
          return (
            <button
              key={meter.id}
              onClick={() => setSelectedMeter(meter)}
              className="card w-full text-left p-4 flex items-center gap-3 hover:border-teal-200 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-teal-50 flex items-center justify-center flex-shrink-0">
                <Droplets size={18} className="text-teal-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900">{meter.name}</p>
                <p className="text-xs text-gray-500">{meter.location} · {meter.id}</p>
                {last && (
                  <p className="text-xs text-teal-600 mt-0.5 font-medium">
                    Last: {formatValue(last.value, last.unit)} on {new Date(last.date).toLocaleDateString()}
                  </p>
                )}
                {!last && <p className="text-xs text-gray-400 mt-0.5">No readings yet</p>}
              </div>
              <div className="flex items-center gap-1 text-gray-300">
                <span className="text-xs text-gray-400">{readings.length}</span>
                <ChevronRight size={16} />
              </div>
            </button>
          );
        })}
      </main>
    </div>
  );
}
