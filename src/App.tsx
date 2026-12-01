import { useBindings, usePendingSequence } from "@opentui/keymap/react"
import { useRenderer } from "@opentui/react"
import { back, focusMain, selectSection, sidebarKey, topFrame, undo, useStore, type AppState } from "./store"
import { buildActive, formActive, formOnListField, listActive, navActive, sidebarActive, useWhen } from "./keys"
import { editWholeFile, fixDataFile } from "./actions"
import { Sidebar } from "./components/Sidebar"
import { ListView } from "./components/ListView"
import { FormView } from "./components/FormView"
import { BuildView } from "./components/BuildView"
import { getIn } from "./lib/immutable"
import { dataPath, tildify } from "./lib/paths"
import { UI } from "./lib/ui"
import { SIDEBAR } from "./views"

const loadErrorActive = (s: AppState) => s.loadError !== null
const mainActive = (s: AppState) => s.loadError === null && s.focus === "main"

export function App({ onQuit }: { onQuit: () => void }) {
  const renderer = useRenderer()
  const loadError = useStore((s) => s.loadError)
  const nav = useWhen(navActive)
  const main = useWhen(mainActive)
  const list = useWhen(listActive)
  const broken = useWhen(loadErrorActive)

  useBindings(
    () => ({
      commands: [
        { name: "quit", run: onQuit },
        { name: "go-build", run: () => (selectSection(SIDEBAR.length - 1), focusMain()) },
      ],
      bindings: [
        { key: "ctrl+c", cmd: "quit" },
        { key: "ctrl+b", cmd: "go-build" },
      ],
    }),
    [],
  )

  useBindings(
    () => ({
      enabled: nav,
      commands: [
        { name: "quit-q", run: onQuit },
        { name: "undo", run: undo },
        { name: "edit-json", run: () => editWholeFile(renderer) },
      ],
      bindings: [
        { key: "q", cmd: "quit-q" },
        { key: "u", cmd: "undo" },
        { key: "shift+e", cmd: "edit-json" },
      ],
    }),
    [nav],
  )

  useBindings(
    () => ({
      enabled: main,
      commands: [{ name: "back", run: back }],
      bindings: [{ key: "escape", cmd: "back" }],
    }),
    [main],
  )

  useBindings(
    () => ({
      enabled: list,
      commands: [{ name: "list-back", run: back }],
      bindings: [
        { key: "h", cmd: "list-back" },
        { key: "left", cmd: "list-back" },
      ],
    }),
    [list],
  )

  useBindings(
    () => ({
      enabled: broken,
      commands: [
        { name: "fix-file", run: () => fixDataFile(renderer) },
        { name: "quit-broken", run: onQuit },
      ],
      bindings: [
        { key: "shift+e", cmd: "fix-file" },
        { key: "e", cmd: "fix-file" },
        { key: "q", cmd: "quit-broken" },
      ],
    }),
    [broken],
  )

  if (loadError) return <LoadError error={loadError} />

  return (
    <box flexDirection="column" flexGrow={1}>
      <box flexDirection="row" flexGrow={1}>
        <Sidebar />
        <Main />
      </box>
      <StatusBar />
    </box>
  )
}

function Main() {
  const stack = useStore((s) => s.stack)
  const focus = useStore((s) => s.focus)
  const resume = useStore((s) => s.resume)
  const section = useStore((s) => s.section)
  const frame = topFrame({ ...useStore.getState(), stack })
  const active = focus === "main"

  const crumbs = [SIDEBAR[section]!.title]
  for (const f of stack.slice(1)) {
    if (f.kind === "list") crumbs.push(f.def.title)
    else if (f.kind === "form") crumbs.push(f.def.title(getIn(resume, f.path)) || "…")
  }

  return (
    <box
      flexGrow={1}
      flexDirection="column"
      borderStyle="rounded"
      borderColor={active ? UI.borderActive : UI.border}
      title={` ${crumbs.join(" › ")} `}
      titleColor={active ? UI.fg : UI.fgDim}
      paddingTop={1}
    >
      {frame.kind === "list" ? (
        <ListView key={frame.path.join(".")} frame={frame} active={active} />
      ) : frame.kind === "form" ? (
        <FormView key={frame.path.join(".") + frame.def.title({})} frame={frame} active={active} />
      ) : (
        <BuildView active={active} />
      )}
    </box>
  )
}

function hints(s: AppState): string {
  if (sidebarActive(s)) {
    return sidebarKey(s) === "build"
      ? "enter open · ctrl+b build · E edit JSON · q quit"
      : "j/k move · enter open · ctrl+b build · E edit JSON in $EDITOR · u undo · q quit"
  }
  if (listActive(s)) {
    const f = topFrame(s)
    const fixed = f.kind === "list" && f.def.fixed
    return [
      "j/k move",
      "space on/off",
      f.kind === "list" && f.def.itemForm ? "enter edit" : null,
      fixed ? null : "a add",
      fixed ? null : "dd delete",
      "J/K reorder",
      "u undo",
      "esc back",
    ]
      .filter(Boolean)
      .join(" · ")
  }
  if (formOnListField(s)) return "enter open list · tab/j/k next field · esc back"
  if (formActive(s)) return "tab next field · shift+tab prev · ctrl+e edit in $EDITOR · esc back · changes save automatically"
  if (buildActive(s)) return "enter build · ctrl+r reset name · ctrl+o open last PDF · esc back"
  return ""
}

function StatusBar() {
  const status = useStore((s) => s.status)
  const hint = useStore(hints)
  const pending = usePendingSequence()
  const pendingText = pending.length ? pending.map((p) => p.display).join("") + "…" : ""
  const color =
    status?.tone === "error" ? UI.error : status?.tone === "warn" ? UI.warn : status?.tone === "ok" ? UI.ok : UI.fg

  return (
    <box height={1} flexDirection="row" paddingLeft={1} paddingRight={1}>
      {status ? (
        <text content={status.text} fg={color} flexGrow={1} wrapMode="none" />
      ) : (
        <text content={hint} fg={UI.fgMuted} flexGrow={1} wrapMode="none" />
      )}
      {pendingText ? <text content={pendingText} fg={UI.accent} flexShrink={0} /> : null}
    </box>
  )
}

function LoadError({ error }: { error: string }) {
  return (
    <box flexDirection="column" padding={2} gap={1}>
      <text content="resume.json could not be loaded" fg={UI.error} />
      <text content={tildify(dataPath())} fg={UI.fgDim} />
      <text content={error} fg={UI.fg} />
      <text content="The file was left untouched. Press e to fix it in $EDITOR, or q to quit." fg={UI.fgDim} />
    </box>
  )
}
