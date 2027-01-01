import assert from "node:assert/strict";
import test from "node:test";
import { mayRequest } from "./limit.ts";

const HOUR = 3_600_000;

test("five requests an hour from one visitor, thirty a day from all", () => {
  const five = (who, now) => Array.from({ length: 5 }, () => mayRequest(who, now));
  assert.ok(five("a", 0).every(Boolean));
  assert.equal(mayRequest("a", HOUR - 1), false);
  assert.equal(mayRequest("b", HOUR - 1), true);
  assert.equal(mayRequest("a", HOUR), true);
  for (const who of ["c", "d", "e", "f"]) five(who, HOUR);
  assert.deepEqual(five("g", HOUR), [true, true, true, false, false]);
  assert.equal(mayRequest("a", 26 * HOUR), true);
});
