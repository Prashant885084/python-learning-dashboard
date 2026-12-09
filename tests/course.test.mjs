import test from "node:test";
import assert from "node:assert/strict";
import { chapterMarkers, days, questionsFor } from "../src/course.ts";
test("all days use published markers and include a distinct practice and assessment set", () => {
  assert.equal(days.length, 30);
  const markers = new Set(chapterMarkers.map((marker) => marker.start));
  const exercises = new Set(),
    questions = new Set();
  for (const day of days) {
    assert.ok(
      markers.has(day.start) && markers.has(day.end) && day.end > day.start,
    );
    assert.equal(day.exercises.length, 5);
    for (const exercise of day.exercises) exercises.add(exercise);
    const quiz = questionsFor(day.day);
    assert.deepEqual(
      quiz.map((q) => q.kind),
      ["Concept check", "Predict the output", "Debugging"],
    );
    for (const q of quiz) {
      assert.ok(q.options.includes(q.answer));
      assert.equal(q.options.length, new Set(q.options).size);
      questions.add(q.prompt);
    }
  }
  assert.equal(exercises.size, 150);
  assert.equal(questions.size, 90);
});
