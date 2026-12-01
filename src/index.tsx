#!/usr/bin/env bun
import { createCliRenderer } from "@opentui/core"
import { createRoot } from "@opentui/react"
import { createDefaultOpenTuiKeymap } from "@opentui/keymap/opentui"
import { KeymapProvider } from "@opentui/keymap/react"
import { App } from "./App"
import { createSaver, loadResume } from "./storage"
import { setStatus, useStore } from "./store"
import { dataPath, tildify } from "./lib/paths"

const loaded = loadResume()
if (loaded.ok) useStore.setState({ resume: loaded.resume })
else useStore.setState({ loadError: loaded.error })

// autosave: every change to the resume is written (debounced, atomic)
const saver = createSaver()
useStore.subscribe((s, prev) => {
  if (s.resume !== prev.resume && s.resume && s.loadError === null) saver.save(s.resume)
})

const renderer = await createCliRenderer({ exitOnCtrlC: false, targetFps: 30 })
const keymap = createDefaultOpenTuiKeymap(renderer)
const root = createRoot(renderer)

let shuttingDown = false
function shutdown() {
  if (shuttingDown) return
  shuttingDown = true
  saver.flush()
  try {
    root.unmount()
  } catch {}
  try {
    renderer.destroy()
  } catch {}
  process.exit(0)
}

process.on("SIGINT", shutdown)
process.on("SIGTERM", shutdown)
process.on("SIGHUP", shutdown)

root.render(
  <KeymapProvider keymap={keymap}>
    <App onQuit={shutdown} />
  </KeymapProvider>,
)

if (loaded.ok && loaded.created) setStatus(`Created ${tildify(dataPath())} from your current resume`, "ok", 6000)
