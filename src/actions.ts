import type { CliRenderer } from "@opentui/core"
import { existsSync, readFileSync } from "fs"
import { runEditor, tempFile } from "./lib/editor"
import { dataPath } from "./lib/paths"
import { loadResume, serialize } from "./storage"
import { replaceResume, setStatus, useStore } from "./store"
import { parseResume } from "./types/resume"

/**
 * Edits the whole resume as JSON. Works on a temp copy so a broken edit never
 * reaches resume.json; the broken copy is kept and reopened on the next try.
 */
export function editWholeFile(renderer: CliRenderer) {
  const s = useStore.getState()
  let file = s.pendingJsonEdit
  if (!file || !existsSync(file)) file = tempFile("resume.json", serialize(s.resume))

  const run = runEditor(renderer, file)
  if (!run.ok) return setStatus(`Editor failed: ${run.error}`, "error")

  const parsed = parseResume(readFileSync(file, "utf8"))
  if (!parsed.ok) {
    useStore.setState({ pendingJsonEdit: file })
    return setStatus(`Not applied — ${parsed.error}. Press E to keep editing.`, "error", 0)
  }
  useStore.setState({ pendingJsonEdit: null })
  replaceResume(parsed.resume)
  setStatus("Applied changes from $EDITOR (u to undo)", "ok")
}

/** Startup found an invalid resume.json: fix it in place, then load it. */
export function fixDataFile(renderer: CliRenderer) {
  const run = runEditor(renderer, dataPath())
  if (!run.ok) return setStatus(`Editor failed: ${run.error}`, "error")
  const result = loadResume()
  if (result.ok) {
    useStore.setState({ resume: result.resume, loadError: null })
    setStatus("Loaded resume.json", "ok")
  } else {
    useStore.setState({ loadError: result.error })
  }
}
