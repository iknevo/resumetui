import { buildPalette, loadBaseColors } from "./theme"

/** Derived from the current Omarchy theme at startup (neutral fallback elsewhere). */
export const UI = buildPalette(loadBaseColors())

/** Shared props for <input> / <textarea> so every field looks the same. */
export const fieldColors = {
  backgroundColor: UI.inputBg,
  focusedBackgroundColor: UI.inputBgFocused,
  textColor: UI.fgDim,
  focusedTextColor: UI.fg,
  placeholderColor: UI.fgMuted,
  cursorColor: UI.accent,
  selectionBg: UI.selectionBg,
  selectionFg: UI.selectionFg,
}

export const SIDEBAR_WIDTH = 20

/** One-line preview of possibly multi-line text, cut to `width` columns. */
export function clip(text: string, width: number): string {
  const flat = text.replace(/\s+/g, " ").trim()
  if (width <= 1) return ""
  return flat.length > width ? flat.slice(0, width - 1) + "…" : flat
}
