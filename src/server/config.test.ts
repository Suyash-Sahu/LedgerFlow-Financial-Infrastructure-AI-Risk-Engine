import { describe, expect, it } from "vitest";
import { parseConfig } from "./config";

describe("LedgerFlow demo configuration", () => {
  it("exposes only the validated mode", () => {
    expect(parseConfig({ APP_MODE: "TEST", PRIVATE_KEY: "hidden" }))
      .toEqual({ APP_MODE: "TEST" });
  });

  it.each([undefined, "", "test", "UNKNOWN", "LIVE", "TEST "])(
    "fails closed for %s even on a production URL",
    (APP_MODE) => {
      expect(() => parseConfig({ APP_MODE, VERCEL_ENV: "production" }))
        .toThrow("APP_MODE must be TEST");
    },
  );
});
