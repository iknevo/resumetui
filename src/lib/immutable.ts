import type { Path } from "../views"

export function getIn(obj: unknown, path: Path): any {
  let cur: any = obj
  for (const k of path) {
    if (cur == null) return undefined
    cur = cur[k]
  }
  return cur
}

export function setIn<T>(obj: T, path: Path, value: unknown): T {
  if (path.length === 0) return value as T
  const [head, ...rest] = path
  const src: any = obj
  const next = setIn(src?.[head!], rest, value)
  if (Array.isArray(src)) {
    const copy = src.slice()
    copy[head as number] = next
    return copy as T
  }
  return { ...src, [head!]: next }
}

export function updateIn<T>(obj: T, path: Path, fn: (cur: any) => unknown): T {
  return setIn(obj, path, fn(getIn(obj, path)))
}
