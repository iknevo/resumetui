import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "fs/promises"
import { tmpdir } from "os"
import { join } from "path"
import { expandHome } from "../lib/paths"

export const INSTALL_HINT =
  "pdflatex not found. Install it with: sudo pacman -S --needed texlive-basic texlive-latex texlive-latexrecommended texlive-latexextra texlive-fontsrecommended"

export type CompileResult =
  | { ok: true; path: string; pages: number | null }
  | { ok: false; errors: string[] }

/** "foo.pdf" → "foo", strips path separators; null when nothing usable is left. */
export function sanitizeFileName(name: string): string | null {
  const cleaned = name
    .trim()
    .replace(/\.pdf$/i, "")
    .replace(/[/\\\0]/g, "_")
    .trim()
  return cleaned && cleaned !== "." && cleaned !== ".." ? cleaned : null
}

export function parsePages(log: string): number | null {
  const m = log.match(/Output written on .*?\((\d+) pages?/s)
  return m ? Number(m[1]) : null
}

/** The "! ..." error lines from a pdflatex log, each with the following context lines up to "l.<n>". */
export function parseErrors(log: string): string[] {
  const lines = log.split("\n")
  const errors: string[] = []
  for (let i = 0; i < lines.length && errors.length < 3; i++) {
    if (!lines[i]!.startsWith("!")) continue
    const block = [lines[i]!]
    for (let j = i + 1; j < Math.min(lines.length, i + 8); j++) {
      const line = lines[j]!
      if (!line.trim()) continue
      block.push(line)
      if (/^l\.\d+/.test(line)) break
    }
    errors.push(block.join("\n"))
  }
  return errors
}

export interface CompileOptions {
  outputDir: string
  fileName: string
  pdflatex?: string
  timeoutMs?: number
}

export async function compile(tex: string, opts: CompileOptions): Promise<CompileResult> {
  const pdflatex = opts.pdflatex ?? Bun.which("pdflatex")
  if (!pdflatex) return { ok: false, errors: [INSTALL_HINT] }

  const name = sanitizeFileName(opts.fileName)
  if (!name) return { ok: false, errors: ["File name is empty."] }

  const work = await mkdtemp(join(tmpdir(), "resumetui-"))
  try {
    await writeFile(join(work, "resume.tex"), tex, "utf8")
    const proc = Bun.spawn([pdflatex, "-interaction=nonstopmode", "-halt-on-error", "resume.tex"], {
      cwd: work,
      stdin: "ignore",
      stdout: "ignore",
      stderr: "ignore",
    })
    const timer = setTimeout(() => proc.kill(), opts.timeoutMs ?? 60_000)
    const code = await proc.exited
    clearTimeout(timer)

    const log = await readFile(join(work, "resume.log"), "utf8").catch(() => "")
    const pdf = join(work, "resume.pdf")
    if (code !== 0 || !(await Bun.file(pdf).exists())) {
      const errors = parseErrors(log)
      return { ok: false, errors: errors.length ? errors : [`pdflatex exited with code ${code}`] }
    }

    const outDir = expandHome(opts.outputDir)
    await mkdir(outDir, { recursive: true })
    const out = join(outDir, `${name}.pdf`)
    await copyFile(pdf, out)
    return { ok: true, path: out, pages: parsePages(log) }
  } catch (e) {
    return { ok: false, errors: [(e as Error).message] }
  } finally {
    await rm(work, { recursive: true, force: true }).catch(() => {})
  }
}

export function openFile(path: string): void {
  try {
    const proc = Bun.spawn(["xdg-open", path], { stdin: "ignore", stdout: "ignore", stderr: "ignore" })
    proc.unref()
  } catch {}
}
