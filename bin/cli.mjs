#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { DEMO_CONFIG, generatePaletteRamp } from "../src/index.mjs";

function printHelp() {
  console.log(`oklch-palette-contrast-cli — Offline OKLCH ramp & WCAG 2.2 contrast auditor

Usage:
  node bin/cli.mjs --demo [--json] [--css]
  node bin/cli.mjs --hex <#rrggbb> [--name <token>] [--css] [--json]
  node bin/cli.mjs --in <tokens.json> [--json]
  node bin/cli.mjs --help

Flags:
  --demo              Run on bundled cobalt brand hex (#2563eb)
  --hex <color>       Base sRGB hex color (3 or 6 hex digits)
  --name <token>      CSS custom property prefix (default: brand)
  --in <path>         Read JSON config with { tokenName, baseHex }
  --css               Print CSS :root custom properties block
  --json              Output structured JSON report
  --help              Show this help message
`);
}

function parseArgs(argv) {
  const args = { demo: false, json: false, css: false, help: false, hex: null, name: "brand", inPath: null };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--demo") args.demo = true;
    else if (token === "--json") args.json = true;
    else if (token === "--css") args.css = true;
    else if (token === "--help" || token === "-h") args.help = true;
    else if (token === "--hex" && argv[i + 1]) args.hex = argv[++i];
    else if (token === "--name" && argv[i + 1]) args.name = argv[++i];
    else if (token === "--in" && argv[i + 1]) args.inPath = argv[++i];
    else throw new Error(`Unknown flag: ${token}`);
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || (!args.demo && !args.hex && !args.inPath)) {
    printHelp();
    return;
  }

  let tokenName = args.name;
  let baseHex = args.hex;
  if (args.demo) {
    tokenName = DEMO_CONFIG.tokenName;
    baseHex = DEMO_CONFIG.baseHex;
  } else if (args.inPath) {
    const cfg = JSON.parse(fs.readFileSync(path.resolve(args.inPath), "utf8"));
    tokenName = cfg.tokenName || tokenName;
    baseHex = cfg.baseHex;
  }

  const report = generatePaletteRamp(baseHex, tokenName);

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  if (args.css) {
    console.log(report.cssVariables);
    return;
  }

  console.log("oklch-palette-contrast-cli — Ramp & WCAG 2.2 Report");
  console.log("---------------------------------------------------");
  console.log(`Base token      : --${report.tokenName} (${report.baseHex})`);
  console.log(`Base OKLCH      : oklch(${report.baseOklch.l} ${report.baseOklch.c} ${report.baseOklch.h})`);
  console.log(`Base vs #ffffff : ${report.baseContrastVsWhite}:1 (${report.baseGradeVsWhite})`);
  console.log(`Base vs #0a0a0a : ${report.baseContrastVsDark}:1 (${report.baseGradeVsDark})`);
  console.log(`AA stops (light): ${report.aaPassOnWhiteCount}/11 | AA stops (dark): ${report.aaPassOnDarkCount}/11`);
  console.log("");
  console.log("Stop  Hex      OKLCH                       vs White      vs #0a0a0a");
  for (const s of report.steps) {
    const w = `${s.contrastVsWhite.toFixed(2)}:1 ${s.gradeVsWhite}`.padEnd(13);
    const d = `${s.contrastVsDark.toFixed(2)}:1 ${s.gradeVsDark}`;
    console.log(`${String(s.stop).padStart(4)}  ${s.hex}  ${s.oklch.padEnd(27)} ${w} ${d}`);
  }
  console.log("");
  console.log("Browser companion: https://tools.universomaoai.com/tools/palette-hue-mv3/ ($0.00 USD)");
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
