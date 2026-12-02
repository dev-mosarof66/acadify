import assert from "node:assert/strict";
import test from "node:test";

import { gradeSubject, meritPositions, overallResult, type SubjectScore } from "./grading";

const score = (marks: number | null, over: Partial<SubjectScore> = {}): SubjectScore => ({
  marks,
  absent: false,
  fullMarks: 100,
  passMarks: 33,
  ...over,
});

test("GPA scale: boundary marks map to the right letter and point", () => {
  assert.deepEqual(gradeSubject("gpa5", score(80)), { grade: "A+", point: 5, passed: true });
  assert.deepEqual(gradeSubject("gpa5", score(79)), { grade: "A", point: 4, passed: true });
  assert.deepEqual(gradeSubject("gpa5", score(33)), { grade: "D", point: 1, passed: true });
});

test("GPA scale: below pass marks, or absent, is an F worth zero points", () => {
  assert.deepEqual(gradeSubject("gpa5", score(32)), { grade: "F", point: 0, passed: false });
  assert.deepEqual(gradeSubject("gpa5", score(90, { absent: true })), { grade: "F", point: 0, passed: false });
  assert.deepEqual(gradeSubject("gpa5", score(null)), { grade: "F", point: 0, passed: false });
});

test("Qawmi scale: uses percentage bands and has no GPA point", () => {
  assert.deepEqual(gradeSubject("qawmi", score(85)), { grade: "Mumtaz", point: null, passed: true });
  assert.deepEqual(gradeSubject("qawmi", score(65)), { grade: "Jayyid Jiddan", point: null, passed: true });
  assert.deepEqual(gradeSubject("qawmi", score(20)), { grade: "Rasib", point: null, passed: false });
});

test("overall GPA is the mean of subject points, rounded to two places", () => {
  const result = overallResult("gpa5", [score(85), score(72), score(61)]);
  assert.equal(result.passed, true);
  assert.equal(result.gpa, 4.17); // (5 + 4 + 3.5) / 3
  assert.equal(result.grade, "A");
  assert.equal(result.total, 218);
  assert.equal(result.percent, 72.7);
});

test("one failed subject fails the whole GPA result", () => {
  const result = overallResult("gpa5", [score(95), score(20)]);
  assert.equal(result.passed, false);
  assert.equal(result.gpa, 0);
  assert.equal(result.grade, "F");
});

test("a result with a missing mark is incomplete and not passed", () => {
  const result = overallResult("gpa5", [score(90), score(null)]);
  assert.equal(result.complete, false);
  assert.equal(result.passed, false);
});

test("no subjects at all is incomplete with zero percent", () => {
  const result = overallResult("gpa5", []);
  assert.equal(result.complete, false);
  assert.equal(result.percent, 0);
});

test("Qawmi overall grade comes from the overall percentage", () => {
  const result = overallResult("qawmi", [score(90), score(70)]);
  assert.equal(result.grade, "Mumtaz");
  assert.equal(result.gpa, null);
});

test("merit positions rank passed students and let ties share a position", () => {
  const rows = [
    { id: "a", result: overallResult("gpa5", [score(95)]) },
    { id: "b", result: overallResult("gpa5", [score(95)]) },
    { id: "c", result: overallResult("gpa5", [score(70)]) },
    { id: "d", result: overallResult("gpa5", [score(10)]) },
  ];
  const positions = meritPositions(rows);
  assert.equal(positions.get("a"), 1);
  assert.equal(positions.get("b"), 1);
  assert.equal(positions.get("c"), 3);
  assert.equal(positions.has("d"), false, "failed students get no position");
});
