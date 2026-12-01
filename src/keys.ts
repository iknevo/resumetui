import { useMemo } from "react"
import type { ReactiveMatcher } from "@opentui/keymap"
import { reactiveMatcherFromStore } from "@opentui/keymap/react"
import { topFrame, useStore, type AppState } from "./store"

type Predicate = (s: AppState) => boolean

export function useWhen(predicate: Predicate): ReactiveMatcher {
  return useMemo(() => reactiveMatcherFromStore(useStore.subscribe, useStore.getState, predicate), [predicate])
}

const ready: Predicate = (s) => s.loadError === null && s.resume !== undefined

export const sidebarActive: Predicate = (s) => ready(s) && s.focus === "sidebar"
export const listActive: Predicate = (s) => ready(s) && s.focus === "main" && topFrame(s).kind === "list"
export const formActive: Predicate = (s) => ready(s) && s.focus === "main" && topFrame(s).kind === "form"
export const buildActive: Predicate = (s) => ready(s) && s.focus === "main" && topFrame(s).kind === "build"

/** Arrow keys move between fields unless a textarea needs them for its own cursor. */
export const formArrowsActive: Predicate = (s) => {
  if (!formActive(s)) return false
  const f = topFrame(s)
  return f.kind === "form" && f.def.fields[f.field]?.kind !== "textarea"
}

/** Single-letter shortcuts are only safe where no text widget is focused. */
export const navActive: Predicate = (s) => sidebarActive(s) || listActive(s) || formOnListField(s)

export const formOnListField: Predicate = (s) => {
  if (!formActive(s)) return false
  const f = topFrame(s)
  return f.kind === "form" && f.def.fields[f.field]?.kind === "list"
}
