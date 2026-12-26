import test from "node:test";
import assert from "node:assert/strict";
import { condition, compass, parse } from "../src/forecast.ts";
test("weather labels cover night, snow showers and storm codes", () => {
  assert.equal(condition(0, false), "Clear night");
  assert.equal(condition(85), "Snow");
  assert.equal(condition(95), "Thunderstorms");
});
test("wind direction wraps at north", () => {
  assert.equal(compass(359), "N");
  assert.equal(compass(225), "SW");
});
test("malformed data fails validation", () =>
  assert.throws(() => parse({ current: { time: 123 } })));
