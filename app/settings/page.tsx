"use client";

import { useState } from "react";
import { Settings, Download, Trash2, Info, Key, Shield, Check } from "lucide-react";
import { getReadings, getMeters } from "@/lib/storage";

export default function SettingsPage() {
  const [cleared, setCleared] = useState(false);

  const exportData = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      meters: getMeters(),
      readings: getReadings(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `water-meter-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCSV = () => {
    const readings = getReadings();
    const header = "ID,Meter ID,Meter Name,Value,Unit,Date,Source,Confidence,Notes";
    const rows = readings.map((r) =>
      [r.id, r.meterId, r.meterName, r.value, r.unit,
        new Date(r.date).toISOString(), r.source, r.confidence || "", r.notes || ""]
        .map((v) => `"${v}"`).join(",")
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `water-meter-readings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearData = () => {
    if (!confirm("This will permanently delete ALL readings and meters. Are you sure?")) return;
    localStorage.removeItem("wm_readings");
    localStorage.removeItem("wm_meters");
    setCleared(true);
    setTimeout(() => setCleared(false), 3000);
  };

  const readingCount = typeof window !== "undefined" ? getReadings().length : 0;
  const meterCount = typeof window !== "undefined" ? getMeters().length : 0;

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-white border-b border-gray-100 px-4 pt-10 pb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center">
            <Settings size={16} className="text-teal-600" />
          </div>
          <h1 className="text-lg font-semibold text-gray-900">Settings</h1>
        </div>
      </header>

      <main className="p-4 space-y-4">
        {/* About */}
        <div className="card p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Info size={15} className="text-gray-400" />
            <p className="text-sm font-semibold text-gray-700">About</p>
          </div>
          <div className="space-y-1.5 text-sm text-gray-600">
            <div className="flex justify-between">
              <span className="text-gray-400">Version</span>
              <span className="font-medium">1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Meters</span>
              <span className="font-medium">{meterCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Readings stored</span>
              <span className="font-medium">{readingCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">AI model</span>
              <span className="font-medium">Claude Sonnet 4</span>
            </div>
          </div>
        </div>

        {/* API Key info */}
        <div className="card p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Key size={15} className="text-gray-400" />
            <p className="text-sm font-semibold text-gray-700">Anthropic API</p>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed">
            This app uses Claude AI to read meter digits from photos. Set your API key in the
            Vercel environment variable <code className="bg-gray-100 px-1 rounded text-xs font-mono">ANTHROPIC_API_KEY</code>.
            Your key is never exposed to the browser.
          </p>
        </div>

        {/* Privacy */}
        <div className="card p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Shield size={15} className="text-gray-400" />
            <p className="text-sm font-semibold text-gray-700">Privacy & storage</p>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed">
            All readings are stored locally in your browser (localStorage). Images are sent to the
            Anthropic API only for digit extraction and are not stored. No account required.
          </p>
        </div>

        {/* Export */}
        <div className="card p-4 space-y-3">
          <p className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <Download size={15} className="text-gray-400" /> Export data
          </p>
          <div className="flex gap-2">
            <button onClick={exportData} className="btn-secondary flex-1 justify-center text-xs py-1.5">
              Export JSON
            </button>
            <button onClick={exportCSV} className="btn-secondary flex-1 justify-center text-xs py-1.5">
              Export CSV
            </button>
          </div>
        </div>

        {/* Danger zone */}
        <div className="card p-4 space-y-3 border-red-100">
          <p className="text-sm font-semibold text-red-600 flex items-center gap-2">
            <Trash2 size={15} /> Danger zone
          </p>
          {cleared ? (
            <div className="flex items-center gap-2 text-teal-600 text-sm">
              <Check size={14} /> All data cleared.
            </div>
          ) : (
            <button onClick={clearData} className="btn-danger w-full justify-center">
              <Trash2 size={14} /> Clear all data
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
