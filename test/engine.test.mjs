import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseHex, rgbToOklch, oklchToHex, contrastRatio, wcagGrade, generatePaletteRamp } from "../src/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cliPath = path.resolve(__dirname, "../bin/cli.mjs");
const samplePath = path.resolve(__dirname, "../examples/brand-token.json");

test("parseHex supports 3-digit and 6-digit hex and rejects invalid input", () => {
  assert.deepEqual(parseHex("#0af"), { r: 0, g: 170, b: 255 });
  assert.deepEqual(parseHex("2563eb"), { r: 37, g: 99, b: 235 });
  assert.throws(() => parseHex("#zzzzzz"), /Invalid hex color/);
});

test("sRGB -> OKLCH -> sRGB round-trip preserves perceptual color closely", () => {
  const rgb = parseHex("#2563eb");
  const oklch = rgbToOklch(rgb);
  assert.ok(oklch.l > 0.5 && oklch.l < 0.6);
  assert.ok(oklch.c > 0.15);
  assert.ok(oklch.h > 250 && oklch.h < 275);
  const back = oklchToHex(oklch.l, oklch.c, oklch.h);
  assert.equal(back.hex, "#2563eb");
});

test("WCAG 2.2 contrast ratio computes exact extremes and grades", () => {
  assert.equal(contrastRatio("#ffffff", "#000000"), 21);
  assert.equal(wcagGrade(21), "AAA");
  assert.equal(wcagGrade(4.5), "AA");
  assert.equal(wcagGrade(3.2), "AA_LARGE");
  assert.equal(wcagGrade(2.1), "FAIL");
});

test("generatePaletteRamp builds 11 monotonic lightness steps and CSS vars", () => {
  const ramp = generatePaletteRamp("#2563eb", "cobalt");
  assert.equal(ramp.steps.length, 11);
  assert.equal(ramp.steps[0].stop, 50);
  assert.equal(ramp.steps[10].stop, 950);
  assert.ok(ramp.steps[0].contrastVsDark > ramp.steps[10].contrastVsDark);
  assert.ok(ramp.cssVariables.includes("--cobalt-500:"));
});

test("CLI --demo --json and --in fixture execute cleanly", () => {
  const out = execFileSync(process.execPath, [cliPath, "--demo", "--json"], { encoding: "utf8" });
  const parsed = JSON.parse(out);
  assert.equal(parsed.tool, "oklch-palette-contrast-cli");
  assert.equal(parsed.steps.length, 11);

  const fileOut = execFileSync(process.execPath, [cliPath, "--in", samplePath, "--css"], { encoding: "utf8" });
  assert.ok(fileOut.includes("--emerald-50:"));
  assert.ok(fileOut.includes("--emerald-950:"));
});
