import type { CliRenderer } from "@opentui/core"
import { mkdtempSync, readFileSync, writeFileSync } from "fs"
import { tmpdir } from "os"
import { join } from "path"

export function editorCommand(): string {
  return process.env.VISUAL?.trim() || process.env.EDITOR?.trim() || (Bun.which("nvim") ? "nvim" : "vi")
}

/**
 * Hands the terminal to $EDITOR for `file` and takes it back afterwards.
 * Goes through `sh -c` so EDITOR values with arguments ("code -w") work.
 */
export function runEditor(renderer: CliRenderer, file: string): { ok: boolean; error?: string } {
  renderer.suspend()
  try {
    const proc = Bun.spawnSync(["sh", "-c", `${editorCommand()} "$1"`, "sh", file], {
      stdin: "inherit",
      stdout: "inherit",
      stderr: "inherit",
    })
    return proc.exitCode === 0 ? { ok: true } : { ok: false, error: `editor exited with code ${proc.exitCode}` }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  } finally {
    renderer.resume()
    renderer.requestRender()
  }
}

export function tempFile(name: string, content: string): string {
  const dir = mkdtempSync(join(tmpdir(), "resumetui-edit-"))
  const file = join(dir, name)
  writeFileSync(file, content, "utf8")
  return file
}

/** Edits a single text value; returns null when the editor failed. */
export function editText(renderer: CliRenderer, value: string, name = "field.md"): string | null {
  const file = tempFile(name, value.endsWith("\n") ? value : value + "\n")
  const result = runEditor(renderer, file)
  if (!result.ok) return null
  return readFileSync(file, "utf8").replace(/\s+$/, "")
}
