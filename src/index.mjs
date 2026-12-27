/**
 * Offline Hex <-> sRGB <-> Oklab/OKLCH converter, 11-step ramp generator,
 * and WCAG 2.2 contrast auditor. Zero external dependencies.
 */

const RAMP_STEPS = [
  { stop: 50, l: 0.97, cScale: 0.14 },
  { stop: 100, l: 0.93, cScale: 0.25 },
  { stop: 200, l: 0.86, cScale: 0.44 },
  { stop: 300, l: 0.77, cScale: 0.65 },
  { stop: 400, l: 0.67, cScale: 0.86 },
  { stop: 500, l: 0.56, cScale: 1.0 },
  { stop: 600, l: 0.47, cScale: 0.96 },
  { stop: 700, l: 0.39, cScale: 0.84 },
  { stop: 800, l: 0.31, cScale: 0.68 },
  { stop: 900, l: 0.24, cScale: 0.52 },
  { stop: 950, l: 0.17, cScale: 0.38 },
];

export function parseHex(hex) {
  const cleaned = String(hex ?? "").trim().replace(/^#/, "");
  let full = cleaned;
  if (/^[0-9a-f]{3}$/i.test(cleaned)) {
    full = cleaned.split("").map((ch) => ch + ch).join("");
  }
  if (!/^[0-9a-f]{6}$/i.test(full)) {
    throw new Error(`Invalid hex color: "${hex}"`);
  }
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }) {
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clampByte(r), clampByte(g), clampByte(b)]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;
}

function srgbToLinear(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(val) {
  const clamped = Math.max(0, Math.min(1, val));
  const srgb = clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return Math.round(srgb * 255);
}

export function rgbToOklch({ r, g, b }) {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bk = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.hypot(a, bk);
  let H = (Math.atan2(bk, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return {
    l: Number(L.toFixed(4)),
    c: Number(C.toFixed(4)),
    h: Number((C < 0.0001 ? 0 : H).toFixed(2)),
  };
}

function oklchToLinearRgb(L, C, Hdeg) {
  const rad = (Hdeg * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;

  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

function inGamut(rgb) {
  return rgb.r >= 0 && rgb.r <= 1 && rgb.g >= 0 && rgb.g <= 1 && rgb.b >= 0 && rgb.b <= 1;
}

export function oklchToHex(L, C, Hdeg) {
  let chroma = Math.max(0, C);
  let lin = oklchToLinearRgb(L, chroma, Hdeg);
  let clamped = false;
  if (!inGamut(lin)) {
    clamped = true;
    let lo = 0;
    let hi = chroma;
    for (let i = 0; i < 16; i += 1) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToLinearRgb(L, mid, Hdeg))) lo = mid;
      else hi = mid;
    }
    chroma = lo;
    lin = oklchToLinearRgb(L, chroma, Hdeg);
  }
  return {
    hex: rgbToHex({
      r: linearToSrgb(lin.r),
      g: linearToSrgb(lin.g),
      b: linearToSrgb(lin.b),
    }),
    cUsed: Number(chroma.toFixed(4)),
    gamutClamped: clamped,
  };
}

export function relativeLuminance(hex) {
  const { r, g, b } = parseHex(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(hexA, hexB) {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function wcagGrade(ratio) {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA_LARGE";
  return "FAIL";
}

export function generatePaletteRamp(baseHex, tokenName = "brand") {
  const rgb = parseHex(baseHex);
  const normalizedHex = rgbToHex(rgb);
  const oklch = rgbToOklch(rgb);

  const steps = RAMP_STEPS.map(({ stop, l, cScale }) => {
    const targetC = Math.max(0.015, oklch.c * cScale);
    const converted = oklchToHex(l, targetC, oklch.h);
    const vsWhite = contrastRatio(converted.hex, "#ffffff");
    const vsBlack = contrastRatio(converted.hex, "#0a0a0a");
    return {
      stop,
      hex: converted.hex,
      oklch: `oklch(${l.toFixed(2)} ${converted.cUsed.toFixed(3)} ${oklch.h.toFixed(1)})`,
      gamutClamped: converted.gamutClamped,
      contrastVsWhite: vsWhite,
      gradeVsWhite: wcagGrade(vsWhite),
      contrastVsDark: vsBlack,
      gradeVsDark: wcagGrade(vsBlack),
    };
  });

  const cssVariables = [
    ":root {",
    ...steps.map((s) => `  --${tokenName}-${s.stop}: ${s.hex}; /* ${s.oklch} */`),
    "}",
  ].join("\n");

  const aaWhiteCount = steps.filter((s) => s.contrastVsWhite >= 4.5).length;
  const aaDarkCount = steps.filter((s) => s.contrastVsDark >= 4.5).length;
  const baseVsWhite = contrastRatio(normalizedHex, "#ffffff");
  const baseVsDark = contrastRatio(normalizedHex, "#0a0a0a");

  return {
    tool: "oklch-palette-contrast-cli",
    version: "1.0.0",
    tokenName,
    baseHex: normalizedHex,
    baseOklch: oklch,
    baseContrastVsWhite: baseVsWhite,
    baseGradeVsWhite: wcagGrade(baseVsWhite),
    baseContrastVsDark: baseVsDark,
    baseGradeVsDark: wcagGrade(baseVsDark),
    aaPassOnWhiteCount: aaWhiteCount,
    aaPassOnDarkCount: aaDarkCount,
    steps,
    cssVariables,
  };
}

export const DEMO_CONFIG = {
  tokenName: "cobalt",
  baseHex: "#2563eb",
};
