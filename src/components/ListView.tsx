import { useLayoutEffect, useRef } from "react"
import type { ScrollBoxRenderable } from "@opentui/core"
import { useBindings } from "@opentui/keymap/react"
import { useTerminalDimensions } from "@opentui/react"
import {
  addItem,
  deleteItem,
  moveCursor,
  moveItem,
  openSelected,
  toggleItem,
  useStore,
} from "../store"
import { listActive, useWhen } from "../keys"
import { getIn } from "../lib/immutable"
import { clip, SIDEBAR_WIDTH, UI } from "../lib/ui"
import type { Frame } from "../views"

type ListFrame = Extract<Frame, { kind: "list" }>

export function ListView({ frame, active }: { frame: ListFrame; active: boolean }) {
  const items: any[] = useStore((s) => getIn(s.resume, frame.path) ?? [])
  const { width } = useTerminalDimensions()
  const scrollRef = useRef<ScrollBoxRenderable | null>(null)
  const enabled = useWhen(listActive)
  const def = frame.def
  const selectedId = items[frame.cursor]?.id

  useLayoutEffect(() => {
    if (selectedId) scrollRef.current?.scrollChildIntoView(selectedId)
  }, [selectedId])

  useBindings(
    () => ({
      enabled,
      commands: [
        { name: "list-down", run: () => moveCursor(1) },
        { name: "list-up", run: () => moveCursor(-1) },
        { name: "list-top", run: () => moveCursor("top") },
        { name: "list-bottom", run: () => moveCursor("bottom") },
        { name: "list-toggle", run: toggleItem },
        { name: "list-open", run: openSelected },
        { name: "list-add", run: addItem },
        { name: "list-delete", run: deleteItem },
        { name: "list-move-down", run: () => moveItem(1) },
        { name: "list-move-up", run: () => moveItem(-1) },
      ],
      bindings: [
        { key: "j", cmd: "list-down" },
        { key: "down", cmd: "list-down" },
        { key: "k", cmd: "list-up" },
        { key: "up", cmd: "list-up" },
        { key: "g", cmd: "list-top" },
        { key: "shift+g", cmd: "list-bottom" },
        { key: " ", cmd: "list-toggle" },
        { key: "return", cmd: "list-open" },
        { key: "l", cmd: "list-open" },
        { key: "right", cmd: "list-open" },
        { key: "a", cmd: "list-add" },
        { key: "o", cmd: "list-add" },
        { key: "dd", cmd: "list-delete" },
        { key: "shift+j", cmd: "list-move-down" },
        { key: "shift+k", cmd: "list-move-up" },
      ],
    }),
    [enabled],
  )

  // sidebar + borders + padding + "› [x] " prefix
  const textWidth = Math.max(10, width - SIDEBAR_WIDTH - 12)

  if (items.length === 0) {
    return (
      <box paddingLeft={1} paddingTop={1}>
        <text content={`No ${def.noun}s yet.${def.create ? ` Press a to add one.` : ""}`} fg={UI.fgDim} />
      </box>
    )
  }

  return (
    <scrollbox ref={scrollRef} flexGrow={1} scrollY>
      {items.map((item, i) => {
        const selected = i === frame.cursor
        const on = item.enabled !== false
        const label = clip(def.label(item), textWidth)
        const detail = def.detail?.(item)
        const fg = selected ? (on ? UI.fg : UI.fgDim) : on ? UI.fgDim : UI.fgMuted
        return (
          <box
            key={item.id}
            id={item.id}
            flexDirection="column"
            paddingLeft={1}
            paddingRight={1}
            marginBottom={detail ? 1 : 0}
            backgroundColor={selected ? (active ? UI.rowActive : UI.rowInactive) : undefined}
          >
            <text wrapMode="none">
              <span fg={UI.accent}>{selected ? "› " : "  "}</span>
              <span fg={on ? UI.ok : UI.fgMuted}>{on ? "[x] " : "[ ] "}</span>
              <span fg={fg}>{label}</span>
            </text>
            {detail ? (
              <text content={"      " + clip(detail, textWidth)} fg={selected ? UI.fgDim : UI.fgMuted} wrapMode="none" />
            ) : null}
          </box>
        )
      })}
    </scrollbox>
  )
}
