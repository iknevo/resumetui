import { afterAll, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync, statSync } from "fs"
import { tmpdir } from "os"
import { join } from "path"
import { compile } from "../src/latex/compile"
import { renderResume } from "../src/latex/template"
import { seedResume } from "../src/data/seed"

const hasPdflatex = Bun.which("pdflatex") !== null
const out = mkdtempSync(join(tmpdir(), "resumetui-test-"))
afterAll(() => rmSync(out, { recursive: true, force: true }))

describe.skipIf(!hasPdflatex)("compile (pdflatex)", () => {
  test("seed compiles to a one-page PDF", async () => {
    const result = await compile(renderResume(seedResume()), { outputDir: out, fileName: "seed.pdf" })
    expect(result).toMatchObject({ ok: true, pages: 1 })
    if (result.ok) {
      expect(result.path).toBe(join(out, "seed.pdf"))
      expect(statSync(result.path).size).toBeGreaterThan(10_000)
    }
  }, 60_000)

  test("special characters in text still compile", async () => {
    const r = seedResume()
    r.summary = "Weird chars: \\ % & _ # $ { } ~ ^ < > | – —"
    const result = await compile(renderResume(r), { outputDir: out, fileName: "weird" })
    expect(result.ok).toBe(true)
  }, 60_000)

  test("overflow reports more than one page", async () => {
    const r = seedResume()
    const bullets = r.experience[0]!.bullets
    for (let i = 0; i < 40; i++) bullets.push({ id: `x${i}`, enabled: true, text: "Filler bullet to overflow the page. ".repeat(3) })
    const result = await compile(renderResume(r), { outputDir: out, fileName: "long" })
    expect(result.ok && result.pages! > 1).toBe(true)
  }, 60_000)

  test("broken TeX returns the error lines", async () => {
    const result = await compile("\\documentclass{article}\\begin{document}\\nope\\end{document}", {
      outputDir: out,
      fileName: "broken",
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0]).toContain("Undefined control sequence")
  }, 60_000)
})

test("missing pdflatex gives the install hint", async () => {
  // an empty path stands in for "not on PATH"
  const result = await compile("x", { outputDir: out, fileName: "x", pdflatex: "" })
  expect(result).toMatchObject({ ok: false, errors: [expect.stringContaining("pacman")] })
})
