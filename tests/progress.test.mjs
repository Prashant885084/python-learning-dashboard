import test from "node:test";
import assert from "node:assert/strict";
import { localDate, lessonProgress, streak } from "../src/progress.ts";
import {
  defaultTools,
  validateBackup,
  mergeIntervals,
  videoId,
  parseTime,
} from "../src/toolData.ts";
const base = new Date(2026, 11, 30, 23);
test("reviews cross month and year boundaries without duplication", () => {
  const r = lessonProgress(1, [], [], base);
  assert.deepEqual(
    r.revisions.map((v) => v.due),
    ["2026-12-31", "2027-01-02", "2027-01-06"],
  );
  assert.deepEqual(lessonProgress(1, r.completed, r.revisions, base), r);
});
test("streak counts consecutive days and allows study later today", () => {
  assert.equal(localDate(base), "2026-12-30");
  assert.equal(streak(["2026-12-28", "2026-12-29"], base), 2);
  assert.equal(streak(["2026-12-28"], base), 0);
});
test("restore rejects invalid nested data", () => {
  const good = {
    ...defaultTools,
    day: 1,
    completed: [],
    tasks: {},
    minutes: {},
    activity: [],
    exercises: {},
    bookmarks: [],
    scores: [],
    revisions: [],
  };
  assert.equal(validateBackup(good), true);
  for (const part of [
    { notes: [{}] },
    { minutes: { today: -1 } },
    { day: 31 },
    { watched: { x: [[7, 3]] } },
    { bookmarks: [777] },
  ])
    assert.equal(validateBackup({ ...good, ...part }), false);
});
test("player intervals count repeated time once and preserve gaps", () => {
  assert.deepEqual(
    mergeIntervals(
      [
        [0, 6],
        [20, 30],
      ],
      [3, 8],
    ),
    [
      [0, 8],
      [20, 30],
    ],
  );
  assert.equal(videoId(defaultTools.videoUrl), "UrsmFxEIp5k");
  assert.equal(videoId("https://invalid.example/watch?v=UrsmFxEIp5k"), null);
  assert.equal(parseTime("01:02:03"), 3723);
});
import { days, chapterMarkers } from "../src/course.ts";
test("all thirty days have five exercises and contiguous source segments", () => {
  assert.equal(days.length, 30);
  assert.equal(new Set(days.flatMap((d) => d.exercises)).size, 150);
  for (const [i, d] of days.entries()) {
    assert.equal(d.exercises.length, 5);
    assert.ok(d.end > d.start);
    if (i > 0) assert.equal(d.start, days[i - 1].end);
    assert.ok(chapterMarkers.some((c) => c.start === d.start));
    assert.ok(chapterMarkers.some((c) => c.start === d.end));
  }
});
