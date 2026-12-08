import { describe, expect, it } from "vitest";
import { effects, additionalEffectIds, defaultSettings, validateHoldSeconds, canTriggerManually } from "@/lib/effects";
describe("Desktop effect rules", () => {
  it("provides all five original effects", () => { expect(effects.slice(0, 5).map((e) => e.id)).toEqual(["normal", "naruto", "particles", "goku", "itachi"]); });
  it("adds eight distinct effects", () => { expect(additionalEffectIds).toEqual(["pixel", "glitch", "hologram", "ice", "lightning", "flame", "shadow", "portal"]); });
  it("uses one second for Goku gesture hold by default", () => { expect(defaultSettings.hold).toBe(1); });
  it("accepts positive decimal hold times", () => { expect(validateHoldSeconds(0.1)).toBe(true); expect(validateHoldSeconds(0.5)).toBe(true); });
  it("rejects zero, negative and non-finite hold times", () => { for (const value of [0, -1, NaN, Infinity]) expect(validateHoldSeconds(value)).toBe(false); });
  it("disallows manual Goku vanish and return", () => { expect(canTriggerManually("goku")).toBe(false); expect(canTriggerManually("itachi")).toBe(true); });
});