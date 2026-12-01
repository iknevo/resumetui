import { useBindings } from "@opentui/keymap/react"
import { focusMain, selectSection, useStore } from "../store"
import { sidebarActive, useWhen } from "../keys"
import { SIDEBAR } from "../views"
import { SIDEBAR_WIDTH, UI } from "../lib/ui"

export function Sidebar() {
  const section = useStore((s) => s.section)
  const focused = useStore((s) => s.focus === "sidebar")
  const sections = useStore((s) => s.resume.sections)
  const enabled = useWhen(sidebarActive)

  useBindings(
    () => ({
      enabled,
      commands: [
        { name: "sidebar-down", run: () => selectSection(useStore.getState().section + 1) },
        { name: "sidebar-up", run: () => selectSection(useStore.getState().section - 1) },
        { name: "sidebar-open", run: focusMain },
      ],
      bindings: [
        { key: "j", cmd: "sidebar-down" },
        { key: "down", cmd: "sidebar-down" },
        { key: "k", cmd: "sidebar-up" },
        { key: "up", cmd: "sidebar-up" },
        { key: "return", cmd: "sidebar-open" },
        { key: "l", cmd: "sidebar-open" },
        { key: "right", cmd: "sidebar-open" },
        { key: "tab", cmd: "sidebar-open" },
      ],
    }),
    [enabled],
  )

  return (
    <box
      width={SIDEBAR_WIDTH}
      flexShrink={0}
      flexDirection="column"
      borderStyle="rounded"
      borderColor={focused ? UI.borderActive : UI.border}
      title=" resumetui "
      titleColor={UI.fgDim}
      paddingLeft={1}
      paddingRight={1}
    >
      {SIDEBAR.map((item, i) => {
        const selected = i === section
        const hidden = sections.some((s) => s.key === item.key && !s.enabled)
        const separator = item.key === "settings"
        return (
          <box key={item.key} flexDirection="column">
            {separator && <text content={"─".repeat(SIDEBAR_WIDTH - 4)} fg={UI.fgMuted} />}
            <box height={1} backgroundColor={selected ? (focused ? UI.rowActive : UI.rowInactive) : undefined}>
              <text wrapMode="none">
                <span fg={UI.accent}>{selected ? "› " : "  "}</span>
                <span fg={selected ? UI.fg : hidden ? UI.fgMuted : UI.fgDim}>{item.title}</span>
                {hidden ? <span fg={UI.fgMuted}>{" (off)"}</span> : null}
              </text>
            </box>
          </box>
        )
      })}
    </box>
  )
}
