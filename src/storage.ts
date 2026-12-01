import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "fs"
import { dirname } from "path"
import { seedResume } from "./data/seed"
import { dataPath } from "./lib/paths"
import { parseResume, type Resume } from "./types/resume"

export type LoadResult =
  | { ok: true; resume: Resume; created: boolean }
  | { ok: false; error: string }

export function serialize(resume: Resume): string {
  return JSON.stringify(resume, null, 2) + "\n"
}

/** Atomic write: a crash mid-write never leaves a truncated resume.json. */
export function writeResumeNow(resume: Resume, path = dataPath()): void {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = `${path}.tmp`
  writeFileSync(tmp, serialize(resume), "utf8")
  renameSync(tmp, path)
}

/** Seeds the file on first run. An invalid file is reported, never overwritten. */
export function loadResume(path = dataPath()): LoadResult {
  if (!existsSync(path)) {
    const resume = seedResume()
    writeResumeNow(resume, path)
    return { ok: true, resume, created: true }
  }
  let raw: string
  try {
    raw = readFileSync(path, "utf8")
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
  const parsed = parseResume(raw)
  return parsed.ok ? { ok: true, resume: parsed.resume, created: false } : parsed
}

export function createSaver(path = dataPath(), delayMs = 300) {
  let pending: { timer: ReturnType<typeof setTimeout>; resume: Resume } | null = null
  let lastError: string | null = null

  function flush() {
    if (!pending) return
    clearTimeout(pending.timer)
    const { resume } = pending
    pending = null
    try {
      writeResumeNow(resume, path)
      lastError = null
    } catch (e) {
      lastError = (e as Error).message
    }
  }

  return {
    save(resume: Resume) {
      if (pending) clearTimeout(pending.timer)
      pending = { resume, timer: setTimeout(flush, delayMs) }
    },
    flush,
    get lastError() {
      return lastError
    },
  }
}
