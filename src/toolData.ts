export const COURSE_ID = "UrsmFxEIp5k";
export const COURSE_URL = "https://www.youtube.com/watch?v=" + COURSE_ID;

export type Note = {
  id: string;
  day: number;
  kind: "Note" | "Doubt";
  body: string;
  updated: string;
};
export type Segment = { start: number; end: number | null };
export type Interval = [number, number];
export const defaultTools = {
  videoUrl: COURSE_URL,
  notes: [] as Note[],
  videoSegments: {} as Record<string, Segment>,
  positions: {} as Record<string, number>,
  watched: {} as Record<string, Interval[]>,
};

export function videoId(input: string) {
  try {
    const url = new URL(input);
    if (!["https:", "http:"].includes(url.protocol)) return null;
    const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
    const path = url.pathname.split("/").filter(Boolean);
    const id =
      host === "youtu.be"
        ? path[0]
        : host === "youtube.com"
          ? url.pathname === "/watch"
            ? url.searchParams.get("v")
            : ["embed", "shorts", "live"].includes(path[0])
              ? path[1]
              : null
          : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function clockTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

export function parseTime(value: string) {
  if (!/^\d+(?::[0-5]\d){0,2}$/.test(value.trim())) return NaN;
  return value
    .trim()
    .split(":")
    .reduce((sum, v) => sum * 60 + Number(v), 0);
}

export function mergeIntervals(
  existing: Interval[],
  next: Interval,
): Interval[] {
  const sorted = [...existing, next].sort((a, b) => a[0] - b[0]);
  const merged: Interval[] = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1] + 0.1) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

const dict = (v: unknown): v is Record<string, any> =>
  v !== null && typeof v === "object" && !Array.isArray(v);
const day = (v: unknown) =>
  typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 30;
const numeric = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0;
const date = (v: unknown) =>
  typeof v === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  Number.isFinite(Date.parse(v));
const instant = (v: unknown) =>
  typeof v === "string" && Number.isFinite(Date.parse(v));
const flags = (v: unknown) =>
  dict(v) && Object.values(v).every((x) => typeof x === "boolean");
const daysList = (v: unknown) =>
  Array.isArray(v) && v.every(day) && new Set(v).size === v.length;
const mapValues = (v: unknown, test: (x: any) => boolean) =>
  dict(v) && Object.values(v).every(test);

export function validateBackup(v: unknown): v is Record<string, any> {
  if (!dict(v)) return false;
  return (
    day(v.day) &&
    daysList(v.completed) &&
    daysList(v.bookmarks) &&
    flags(v.tasks) &&
    flags(v.exercises) &&
    dict(v.minutes) &&
    Object.entries(v.minutes).every(
      ([key, val]) => date(key) && numeric(val),
    ) &&
    Array.isArray(v.activity) &&
    v.activity.every(date) &&
    typeof v.videoUrl === "string" &&
    !!videoId(v.videoUrl) &&
    mapValues(v.positions, numeric) &&
    mapValues(
      v.videoSegments,
      (s) =>
        dict(s) &&
        numeric(s.start) &&
        (s.end === null || (numeric(s.end) && s.end > s.start)),
    ) &&
    mapValues(
      v.watched,
      (a) =>
        Array.isArray(a) &&
        a.every(
          (i) =>
            Array.isArray(i) &&
            i.length === 2 &&
            numeric(i[0]) &&
            numeric(i[1]) &&
            i[1] >= i[0],
        ),
    ) &&
    Array.isArray(v.notes) &&
    v.notes.every(
      (n) =>
        dict(n) &&
        typeof n.id === "string" &&
        day(n.day) &&
        ["Note", "Doubt"].includes(n.kind) &&
        typeof n.body === "string" &&
        instant(n.updated),
    ) &&
    Array.isArray(v.revisions) &&
    v.revisions.every(
      (r) =>
        dict(r) && day(r.day) && date(r.due) && typeof r.done === "boolean",
    ) &&
    Array.isArray(v.scores) &&
    v.scores.every(
      (s) =>
        dict(s) &&
        day(s.day) &&
        numeric(s.score) &&
        s.score <= 100 &&
        instant(s.date) &&
        (s.label === undefined || typeof s.label === "string") &&
        (s.details === undefined ||
          (Array.isArray(s.details) &&
            s.details.every(
              (q: unknown) =>
                dict(q) && day(q.day) && typeof q.correct === "boolean",
            ))),
    )
  );
}

export function downloadJson(value: unknown, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
