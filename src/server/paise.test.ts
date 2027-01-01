import { expect, test } from "vitest";
import { jsonPaise } from "./paise";

test("paise remain exact across the JSON boundary", () => {
  const limit = BigInt(Number.MAX_SAFE_INTEGER);
  expect(jsonPaise(limit)).toBe(Number.MAX_SAFE_INTEGER);
  expect(jsonPaise(-limit)).toBe(Number.MIN_SAFE_INTEGER);
  expect(() => jsonPaise(limit + BigInt(1))).toThrow(RangeError);
  expect(() => jsonPaise(-limit - BigInt(1))).toThrow(RangeError);
});
