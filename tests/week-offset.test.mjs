// Run with Node 24 after installing dependencies:
// node --experimental-strip-types --test tests/week-offset.test.mjs
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { timeToISO } from "../src/lib/utils.ts";

const initialZone = process.env.TZ;
after(() => {
  if (initialZone === undefined) delete process.env.TZ;
  else process.env.TZ = initialZone;
});

test("next week from a late Saturday does not skip the spring transition week", () => {
  process.env.TZ = "America/New_York";
  const saturday = "2025-03-08T23:30:00-05:00";
  assert.equal(timeToISO(saturday, 1), "2025-03-16T03:30:00.000Z");
});

test("next week from an early Sunday does not stay on the fall transition week", () => {
  process.env.TZ = "America/New_York";
  const sunday = "2025-11-02T00:30:00-04:00";
  assert.equal(timeToISO(sunday, 1), "2025-11-09T05:30:00.000Z");
});

test("moving back a week keeps the local weekday and milliseconds", () => {
  process.env.TZ = "America/New_York";
  const sunday = Date.parse("2025-03-16T00:30:00.123-04:00");
  assert.equal(timeToISO(sunday, -1), "2025-03-09T05:30:00.123Z");
});

test("no week shift preserves the second occurrence of a repeated hour", () => {
  process.env.TZ = "America/New_York";
  const repeated = "2025-11-02T01:30:00-05:00";
  assert.equal(timeToISO(repeated), "2025-11-02T06:30:00.000Z");
  assert.equal(timeToISO(0, 0), "1970-01-01T00:00:00.000Z");
});

test("a skipped 23:30 in Nuuk stays on Saturday instead of starting another week", () => {
  process.env.TZ = "America/Nuuk";
  const saturday = "2025-03-22T23:30:00-02:00";
  assert.equal(timeToISO(saturday, 1), "2025-03-30T00:59:59.999Z");
});
