export interface Reading {
  id: string;
  meterId: string;
  meterName: string;
  value: number;
  unit: "m3" | "L" | "gal";
  date: string; // ISO string
  source: "camera" | "manual";
  imageUrl?: string;
  confidence?: "high" | "medium" | "low";
  notes?: string;
}

export interface Meter {
  id: string;
  name: string;
  location: string;
  unit: "m3" | "L" | "gal";
  accountNumber?: string;
}

// --------------- localStorage helpers ---------------

const READINGS_KEY = "wm_readings";
const METERS_KEY   = "wm_meters";

function defaultMeters(): Meter[] {
  return [
    { id: "MTR-001", name: "Main House",   location: "Front garden",   unit: "m3", accountNumber: "ACC-10012" },
    { id: "MTR-002", name: "Garden Line",  location: "Back garden",    unit: "m3", accountNumber: "ACC-10013" },
    { id: "MTR-003", name: "Pool Supply",  location: "Pool house",     unit: "m3", accountNumber: "ACC-10014" },
  ];
}

export function getMeters(): Meter[] {
  if (typeof window === "undefined") return defaultMeters();
  try {
    const raw = localStorage.getItem(METERS_KEY);
    return raw ? JSON.parse(raw) : defaultMeters();
  } catch { return defaultMeters(); }
}

export function saveMeters(meters: Meter[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(METERS_KEY, JSON.stringify(meters));
}

export function getReadings(): Reading[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(READINGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function addReading(r: Reading) {
  const readings = getReadings();
  readings.unshift(r);
  localStorage.setItem(READINGS_KEY, JSON.stringify(readings));
}

export function deleteReading(id: string) {
  const readings = getReadings().filter(r => r.id !== id);
  localStorage.setItem(READINGS_KEY, JSON.stringify(readings));
}

export function getReadingsForMeter(meterId: string): Reading[] {
  return getReadings().filter(r => r.meterId === meterId);
}

export function formatValue(value: number, unit: string): string {
  return `${value.toFixed(1)} ${unit === "m3" ? "m³" : unit}`;
}

export function calcUsage(readings: Reading[]): number | null {
  const sorted = [...readings].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  if (sorted.length < 2) return null;
  return parseFloat((sorted[0].value - sorted[sorted.length - 1].value).toFixed(2));
}

export function calcDailyAvg(readings: Reading[]): number | null {
  const sorted = [...readings].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  if (sorted.length < 2) return null;
  const days = (new Date(sorted[0].date).getTime() - new Date(sorted[sorted.length - 1].date).getTime()) / 86400000;
  if (days <= 0) return null;
  return parseFloat(((sorted[0].value - sorted[sorted.length - 1].value) / days).toFixed(3));
}
