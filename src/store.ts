import { create } from "zustand"
import type { Resume } from "./types/resume"
import { getIn, setIn, updateIn } from "./lib/immutable"
import { SIDEBAR, fieldPath, rootFrame, type Frame, type Path } from "./views"

export type Tone = "info" | "ok" | "warn" | "error"

export type BuildState =
  | { phase: "idle" }
  | { phase: "running" }
  | { phase: "done"; path: string; pages: number | null }
  | { phase: "error"; errors: string[] }

export interface AppState {
  resume: Resume
  loadError: string | null
  section: number
  focus: "sidebar" | "main"
  stack: Frame[]
  status: { text: string; tone: Tone } | null
  build: BuildState
  /** bumped when a value changes outside the widgets ($EDITOR), to remount textareas */
  rev: number
  history: Resume[]
  /** temp file holding a whole-file edit that failed validation; reopened on next E */
  pendingJsonEdit: string | null
  /** bumped on every navigation; the first text edit of each visit records one undo point */
  editSession: number
  snapshotSession: number
}

const HISTORY_LIMIT = 50

export const useStore = create<AppState>(() => ({
  resume: undefined as unknown as Resume,
  loadError: null,
  section: 0,
  focus: "sidebar",
  stack: [rootFrame(SIDEBAR[0]!.key)],
  status: null,
  build: { phase: "idle" },
  rev: 0,
  history: [],
  pendingJsonEdit: null,
  editSession: 0,
  snapshotSession: -1,
}))

const get = useStore.getState
const set = useStore.setState

export const topFrame = (s: AppState = get()): Frame => s.stack[s.stack.length - 1]!
export const sidebarKey = (s: AppState = get()) => SIDEBAR[s.section]!.key

function replaceTop(frame: Frame) {
  set((s) => ({ stack: [...s.stack.slice(0, -1), frame] }))
}

/** Structural edits (toggle/add/delete/move) go through here so `u` can undo them. */
function commit(resume: Resume) {
  set((s) => ({ resume, history: [...s.history.slice(-HISTORY_LIMIT + 1), s.resume] }))
}

let statusTimer: ReturnType<typeof setTimeout> | null = null
export function setStatus(text: string, tone: Tone = "info", ms = 4000) {
  if (statusTimer) clearTimeout(statusTimer)
  set({ status: { text, tone } })
  if (ms > 0) statusTimer = setTimeout(() => set({ status: null }), ms)
}

export function selectSection(index: number) {
  const i = (index + SIDEBAR.length) % SIDEBAR.length
  set((s) => ({ section: i, stack: [rootFrame(SIDEBAR[i]!.key)], editSession: s.editSession + 1 }))
}

export function focusMain() {
  set({ focus: "main" })
}

export function focusSidebar() {
  set((s) => ({ focus: "sidebar", stack: [rootFrame(SIDEBAR[s.section]!.key)], editSession: s.editSession + 1 }))
}

export function push(frame: Frame) {
  set((s) => ({ stack: [...s.stack, frame], focus: "main", editSession: s.editSession + 1 }))
}

/** Back one level; from a section's root, back to the sidebar. */
export function back() {
  const s = get()
  if (s.stack.length > 1) set({ stack: s.stack.slice(0, -1), editSession: s.editSession + 1 })
  else focusSidebar()
}

export function listItems(frame: Frame = topFrame()): any[] {
  return frame.kind === "list" ? (getIn(get().resume, frame.path) ?? []) : []
}

export function moveCursor(to: number | "top" | "bottom") {
  const f = topFrame()
  if (f.kind !== "list") return
  const n = listItems(f).length
  if (n === 0) return
  const next = to === "top" ? 0 : to === "bottom" ? n - 1 : Math.max(0, Math.min(n - 1, f.cursor + to))
  replaceTop({ ...f, cursor: next })
}

export function moveField(delta: number) {
  const f = topFrame()
  if (f.kind !== "form") return
  const n = f.def.fields.length
  replaceTop({ ...f, field: (f.field + delta + n) % n })
}

/** Text edits: the first change per visit to a form becomes one undo point. */
export function setValue(path: Path, value: unknown) {
  const s = get()
  if (getIn(s.resume, path) === value) return
  const resume = setIn(s.resume, path, value)
  if (s.snapshotSession !== s.editSession) {
    set({ resume, history: [...s.history.slice(-HISTORY_LIMIT + 1), s.resume], snapshotSession: s.editSession })
  } else {
    set({ resume })
  }
}

export function toggleItem() {
  const f = topFrame()
  if (f.kind !== "list") return
  const item = listItems(f)[f.cursor]
  if (!item) return
  commit(updateIn(get().resume, [...f.path, f.cursor, "enabled"], (v) => !v))
}

/** Opens the item under the cursor, or the list behind a "list" field. */
export function openSelected() {
  const f = topFrame()
  if (f.kind === "list") {
    if (!f.def.itemForm || !listItems(f)[f.cursor]) return
    push({ kind: "form", path: [...f.path, f.cursor], def: f.def.itemForm, field: 0 })
  } else if (f.kind === "form") {
    const field = f.def.fields[f.field]
    if (field?.kind === "list" && field.list) {
      push({ kind: "list", path: fieldPath(f.path, field.key), def: field.list, cursor: 0 })
    }
  }
}

export function addItem() {
  const f = topFrame()
  if (f.kind !== "list" || f.def.fixed || !f.def.create) return
  const items = listItems(f)
  const at = items.length === 0 ? 0 : f.cursor + 1
  const next = [...items.slice(0, at), f.def.create(), ...items.slice(at)]
  commit(setIn(get().resume, f.path, next))
  replaceTop({ ...f, cursor: at })
  openSelected()
}

export function deleteItem() {
  const f = topFrame()
  if (f.kind !== "list" || f.def.fixed) return
  const items = listItems(f)
  if (!items[f.cursor]) return
  commit(setIn(get().resume, f.path, items.filter((_, i) => i !== f.cursor)))
  replaceTop({ ...f, cursor: Math.max(0, Math.min(f.cursor, items.length - 2)) })
  setStatus(`Deleted ${f.def.noun} — u to undo`)
}

export function moveItem(delta: number) {
  const f = topFrame()
  if (f.kind !== "list") return
  const items = listItems(f).slice()
  const to = f.cursor + delta
  if (to < 0 || to >= items.length) return
  ;[items[f.cursor], items[to]] = [items[to], items[f.cursor]]
  commit(setIn(get().resume, f.path, items))
  replaceTop({ ...f, cursor: to })
}

export function undo() {
  const s = get()
  const prev = s.history[s.history.length - 1]
  if (!prev) return setStatus("Nothing to undo")
  set({ resume: prev, history: s.history.slice(0, -1), rev: s.rev + 1 })
  // keep cursors in range after the undo
  set((st) => ({
    stack: st.stack.map((f) =>
      f.kind === "list" ? { ...f, cursor: Math.max(0, Math.min(f.cursor, (getIn(prev, f.path)?.length ?? 1) - 1)) } : f,
    ),
  }))
  setStatus("Undone")
}

export function replaceResume(resume: Resume) {
  commit(resume)
  // the paths in deeper frames may no longer exist
  set((s) => ({ rev: s.rev + 1, stack: [rootFrame(SIDEBAR[s.section]!.key)] }))
}

export function bumpRev() {
  set((s) => ({ rev: s.rev + 1 }))
}
