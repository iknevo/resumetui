import { afterAll, describe, expect, test } from "bun:test"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs"
import { tmpdir } from "os"
import { join } from "path"
import { createSaver, loadResume, writeResumeNow } from "../src/storage"
import { parseResume } from "../src/types/resume"

const dir = mkdtempSync(join(tmpdir(), "resumetui-storage-"))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe("storage", () => {
  test("first run seeds the file", () => {
    const path = join(dir, "a", "resume.json")
    const r = loadResume(path)
    expect(r.ok && r.created).toBe(true)
    expect(JSON.parse(readFileSync(path, "utf8")).header.name).toBe("Ahmed Abdelhafiez")
  })

  test("round trip", () => {
    const path = join(dir, "b.json")
    const first = loadResume(path)
    if (!first.ok) throw new Error(first.error)
    writeResumeNow({ ...first.resume, summary: "changed" }, path)
    const second = loadResume(path)
    expect(second.ok && !second.created && second.resume.summary).toBe("changed")
  })

  test("invalid file is reported and left untouched", () => {
    const path = join(dir, "c.json")
    writeFileSync(path, "{ not json")
    const r = loadResume(path)
    expect(r.ok).toBe(false)
    expect(readFileSync(path, "utf8")).toBe("{ not json")
  })

  test("saver debounces and flush writes", () => {
    const path = join(dir, "d.json")
    const first = loadResume(path)
    if (!first.ok) throw new Error(first.error)
    const saver = createSaver(path, 10_000)
    saver.save({ ...first.resume, summary: "debounced" })
    expect(JSON.parse(readFileSync(path, "utf8")).summary).not.toBe("debounced")
    saver.flush()
    expect(JSON.parse(readFileSync(path, "utf8")).summary).toBe("debounced")
  })

  test("hand-written items get ids, flags and missing sections", () => {
    const r = parseResume(JSON.stringify({ header: { name: "X" }, skills: [{ label: "L", items: "a" }] }))
    if (!r.ok) throw new Error(r.error)
    expect(r.resume.skills[0]!.id).toBeTruthy()
    expect(r.resume.skills[0]!.enabled).toBe(true)
    expect(r.resume.sections.map((s) => s.key)).toEqual(["summary", "skills", "experience", "projects", "education"])
  })
})
