# oklch-palette-contrast-cli

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![Node.js >=18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-informational.svg)
![Network: Offline](https://img.shields.io/badge/network-offline%20local-black.svg)

Zero-dependency Node.js (ESM) CLI to convert sRGB hex colors to perceptual OKLCH, generate gamut-clamped 11-step (`50`–`950`) CSS custom property ramps, and audit WCAG 2.2 contrast ratios against `#ffffff` and `#0a0a0a` strictly offline.

- **Interactive Browser Tool (`$0.00 USD`):** [HueGrid MV3 — Offline OKLCH Converter, CSS Palette Ramp & WCAG 2.2 Auditor](https://tools.universomaoai.com/tools/palette-hue-mv3/)

## Quickstart

```bash
git clone https://github.com/maicolortz/oklch-palette-contrast-cli.git
cd oklch-palette-contrast-cli
node --test

# Audit bundled cobalt brand hex (#2563eb)
node bin/cli.mjs --demo

# JSON report output
node bin/cli.mjs --demo --json

# Export CSS custom properties from a local token file
node bin/cli.mjs --in examples/brand-token.json --css
```

## Worked Output (`node bin/cli.mjs --demo`)

| Check / Stop | Value | Contrast Detail |
| :--- | ---: | :--- |
| Base token `--cobalt` | `#2563eb` | `oklch(0.5461 0.2152 262.88)` |
| Base vs `#ffffff` | `5.17:1 (AA)` | Passes WCAG 2.2 AA normal text on light canvas |
| Base vs `#0a0a0a` | `3.83:1 (AA_LARGE)` | Passes large text / UI components on dark canvas |
| AA stops (light / dark) | `6/11` / `5/11` | Stops `500`–`950` pass AA on `#ffffff`; `50`–`400` pass AA on `#0a0a0a` |
| Stop `500` (`#2968f0`) | `oklch(0.56 0.215 262.9)` | `4.85:1 AA` vs `#ffffff` · `4.08:1 AA_LARGE` vs `#0a0a0a` |
| Stop `600` (`#124ccc`) | `oklch(0.47 0.207 262.9)` | `7.16:1 AAA` vs `#ffffff` · `2.76:1 FAIL` vs `#0a0a0a` |

## Browser Tool & Offline Pro Pack (Explicit USD)

| Edition | Pricing (One-Time USD) | Included Capabilities |
| :--- | :--- | :--- |
| **MIT Open-Source CLI (`this repo`)** | `$0.00 USD` | Hex/OKLCH math, gamut clamping, 11-step CSS ramps, WCAG 2.2 ratios |
| **Local Browser Tool** | `$0.00 USD` | Visual OKLCH converter, 11-step ramp builder, and contrast matrix |
| **HueGrid MV3 Pro Pack** | `$14.99 USD` | Offline MV3 extension bundle (Chrome/Edge/Firefox) with token exports |

- Open the browser tool or review the Pro Pack: [https://tools.universomaoai.com/tools/palette-hue-mv3/](https://tools.universomaoai.com/tools/palette-hue-mv3/)

## License

MIT License. See [LICENSE](./LICENSE).
