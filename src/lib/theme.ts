import { existsSync, readFileSync } from "fs"
import { homedir } from "os"
import { join } from "path"

/** The subset of an Omarchy colors.toml this app uses. */
export interface BaseColors {
  background: string
  foreground: string
  muted: string
  accent: string
  selection: string
  bright: string
  green: string
  yellow: string
  red: string
}

/** Used outside Omarchy: a neutral dark palette. */
const FALLBACK: BaseColors = {
  background: "#101010",
  foreground: "#d4d4d4",
  muted: "#8a8a8a",
  accent: "#e0a458",
  selection: "#333333",
  bright: "#f0f0f0",
  green: "#a3be8c",
  yellow: "#ebcb8b",
  red: "#e06c75",
}

const HEX = /^#[0-9a-f]{6}$/i

export function omarchyColorsPath(): string {
  const state = process.env.XDG_STATE_HOME?.trim() || join(homedir(), ".local", "state")
  return join(state, "omarchy", "current", "theme", "colors.toml")
}

/** Reads `key = "#rrggbb"` lines; anything else in the file is ignored. */
export function parseColorsToml(text: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*([a-z_]+)\s*=\s*"(#[0-9a-fA-F]{6})"/)
    if (m) out[m[1]!] = m[2]!
  }
  return out
}

export function loadBaseColors(path = omarchyColorsPath()): BaseColors {
  if (process.env.RESUMETUI_NO_THEME || !existsSync(path)) return FALLBACK
  try {
    const c = parseColorsToml(readFileSync(path, "utf8"))
    const pick = (...keys: string[]) => keys.map((k) => c[k]).find((v) => v && HEX.test(v))
    return {
      background: pick("background") ?? FALLBACK.background,
      foreground: pick("foreground") ?? FALLBACK.foreground,
      muted: pick("muted", "dark_foreground") ?? FALLBACK.muted,
      accent: pick("accent", "blue") ?? FALLBACK.accent,
      selection: pick("selection", "lighter_background") ?? FALLBACK.selection,
      bright: pick("light_foreground", "bright_foreground") ?? FALLBACK.bright,
      green: pick("green") ?? FALLBACK.green,
      yellow: pick("orange", "yellow") ?? FALLBACK.yellow,
      red: pick("red") ?? FALLBACK.red,
    }
  } catch {
    return FALLBACK
  }
}

/** a → b by t (0..1), in sRGB. */
export function mix(a: string, b: string, t: number): string {
  const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  return (
    "#" +
    [0, 1, 2]
      .map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  )
}

export function buildPalette(c: BaseColors) {
  const bg = c.background
  return {
    /** three clearly separated text levels: active, normal, hint */
    fg: c.bright,
    fgDim: mix(c.foreground, bg, 0.2),
    fgMuted: mix(c.muted, bg, 0.35),
    accent: c.accent,
    ok: c.green,
    warn: c.yellow,
    error: c.red,

    border: mix(bg, c.foreground, 0.22),
    borderActive: c.accent,

    /** input fields: a quiet well when idle, accent-tinted when typing */
    inputBg: mix(bg, c.foreground, 0.12),
    inputBgFocused: mix(bg, c.accent, 0.2),

    /** list/sidebar row under the cursor: accent tint in the focused pane, neutral elsewhere */
    rowActive: mix(bg, c.accent, 0.26),
    rowInactive: mix(bg, c.foreground, 0.12),

    /** text selection inside inputs */
    selectionBg: c.selection,
    selectionFg: "#ffffff",
  }
}

export type Palette = ReturnType<typeof buildPalette>
