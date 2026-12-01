import { homedir } from "os"
import { join } from "path"

export function expandHome(p: string): string {
  const trimmed = p.trim()
  if (trimmed === "~") return homedir()
  if (trimmed.startsWith("~/")) return join(homedir(), trimmed.slice(2))
  return trimmed
}

export function tildify(p: string): string {
  const home = homedir()
  return p === home ? "~" : p.startsWith(home + "/") ? "~" + p.slice(home.length) : p
}

export function configDir(): string {
  const base = process.env.XDG_CONFIG_HOME?.trim() || join(homedir(), ".config")
  return join(base, "resumetui")
}

export function dataPath(): string {
  return join(configDir(), "resume.json")
}
