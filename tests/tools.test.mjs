import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultTools,
  videoId,
  clockTime,
  parseTime,
  validateBackup,
  mergeIntervals,
} from "../src/toolData.ts";

const base = {
  ...defaultTools,
  day: 1,
  completed: [1],
  tasks: { "1-0": true },
  minutes: { "2026-11-27": 32.25 },
  activity: ["2026-11-27"],
  exercises: {},
  bookmarks: [1],
  scores: [
    {
      day: 1,
      score: 67,
      date: "2026-11-27T01:00:00.000Z",
      label: "Day 1",
      details: [{ day: 1, correct: false }],
    },
  ],
  revisions: [{ day: 1, due: "2026-11-28", done: false }],
};

test("YouTube URLs use supported hosts and an eleven-character video ID", () => {
  assert.equal(videoId(defaultTools.videoUrl), "UrsmFxEIp5k");
  assert.equal(videoId("https://youtu.be/UrsmFxEIp5k?t=120"), "UrsmFxEIp5k");
  assert.equal(
    videoId("https://youtube.com.attacker.example/watch?v=UrsmFxEIp5k"),
    null,
  );
  assert.equal(videoId("https://youtube.com/watch?v=123"), null);
});
test("editable times accept seconds and clock strings, and reject invalid minutes", () => {
  assert.equal(parseTime("1:10:06"), 4206);
  assert.equal(parseTime("4206"), 4206);
  assert.equal(clockTime(4206.55), "01:10:06");
  assert.ok(Number.isNaN(parseTime("2:99")));
  assert.ok(Number.isNaN(parseTime("-3")));
});
test("watched ranges merge overlap without counting skipped footage", () => {
  const original = [
    [0, 2],
    [8, 12],
  ];
  assert.deepEqual(mergeIntervals(original, [1, 3]), [
    [0, 3],
    [8, 12],
  ]);
  assert.deepEqual(mergeIntervals(original, [2, 8]), [[0, 12]]);
  assert.deepEqual(original, [
    [0, 2],
    [8, 12],
  ]);
});
test("full backup round-trips and validates nested records before restore", () => {
  const data = JSON.parse(JSON.stringify(base));
  assert.ok(validateBackup(data));
  assert.equal(validateBackup({ ...data, completed: [31] }), false);
  assert.equal(
    validateBackup({
      ...data,
      revisions: [{ day: 1, due: "tomorrow", done: false }],
    }),
    false,
  );
  assert.equal(validateBackup({ ...data, notes: [{}] }), false);
  assert.equal(
    validateBackup({ ...data, watched: { sample: [[10, 3]] } }),
    false,
  );
  assert.equal(
    validateBackup({
      ...data,
      scores: [{ ...base.scores[0], details: [{ day: 90, correct: false }] }],
    }),
    false,
  );
});
