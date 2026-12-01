import { useState } from "react"
import { useBindings } from "@opentui/keymap/react"
import { setStatus, useStore } from "../store"
import { buildActive, useWhen } from "../keys"
import { compile, openFile, sanitizeFileName } from "../latex/compile"
import { renderResume } from "../latex/template"
import { tildify, expandHome } from "../lib/paths"
import { fieldColors, UI } from "../lib/ui"
import { Well } from "./Well"
import type { Resume } from "../types/resume"

const LABEL_WIDTH = 16

export async function runBuild(fileName: string) {
  const store = useStore
  if (store.getState().build.phase === "running") return
  store.setState({ build: { phase: "running" } })
  const resume = store.getState().resume
  const result = await compile(renderResume(resume), { outputDir: resume.settings.outputDir, fileName })
  if (result.ok) {
    store.setState({ build: { phase: "done", path: result.path, pages: result.pages } })
    openFile(result.path)
  } else {
    store.setState({ build: { phase: "error", errors: result.errors } })
  }
}

function contents(r: Resume): string {
  const count = (items: { enabled: boolean }[]) => {
    const on = items.filter((i) => i.enabled).length
    return on === items.length ? `${on}` : `${on}/${items.length}`
  }
  const parts = r.sections
    .filter((s) => s.enabled)
    .map((s) => {
      switch (s.key) {
        case "summary":
          return r.summary.trim() ? "Summary" : null
        case "skills":
          return `Skills ${count(r.skills)}`
        case "experience":
          return `Experience ${count(r.experience)}`
        case "projects":
          return `Projects ${count(r.projects)}`
        case "education":
          return `Education ${count(r.education)}`
      }
    })
    .filter(Boolean)
  return parts.join(" · ") || "nothing enabled"
}

export function BuildView({ active }: { active: boolean }) {
  const settings = useStore((s) => s.resume.settings)
  const resume = useStore((s) => s.resume)
  const build = useStore((s) => s.build)
  // starts from the default every time the panel opens; changing it here never touches Settings
  const [name, setName] = useState(settings.defaultFileName)
  const enabled = useWhen(buildActive)

  useBindings(
    () => ({
      enabled,
      commands: [
        {
          name: "build-open-last",
          run: () => {
            const b = useStore.getState().build
            if (b.phase === "done") openFile(b.path)
            else setStatus("No PDF built yet")
          },
        },
        { name: "build-reset-name", run: () => setName(useStore.getState().resume.settings.defaultFileName) },
      ],
      bindings: [
        { key: "ctrl+o", cmd: "build-open-last" },
        { key: "ctrl+r", cmd: "build-reset-name" },
      ],
    }),
    [enabled],
  )

  const clean = sanitizeFileName(name)
  const target = clean ? tildify(`${expandHome(settings.outputDir)}/${clean}.pdf`) : "—"

  return (
    <box flexDirection="column" paddingLeft={1} paddingRight={1} gap={1}>
      <box flexDirection="column">
        <Row label="Output folder" value={tildify(expandHome(settings.outputDir))} />
        <Row label="Includes" value={contents(resume)} />
      </box>

      <box flexDirection="row" height={1}>
        <text content="› File name" fg={UI.accent} width={LABEL_WIDTH} flexShrink={0} />
        <Well focused={active}>
          <input
            flexGrow={1}
            value={name}
            focused={active}
            onInput={setName}
            onSubmit={() => void runBuild(name)}
            {...fieldColors}
          />
          <text content=".pdf" fg={UI.fgMuted} flexShrink={0} />
        </Well>
      </box>
      <text
        content={
          name === settings.defaultFileName
            ? `→ ${target}`
            : `→ ${target}   (one-off name; default stays "${settings.defaultFileName}", ctrl+r resets)`
        }
        fg={UI.fgMuted}
      />

      <BuildResult build={build} />
    </box>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <box flexDirection="row">
      <text content={"  " + label} fg={UI.fgDim} width={LABEL_WIDTH} flexShrink={0} />
      <text content={value} fg={UI.fg} flexGrow={1} />
    </box>
  )
}

function BuildResult({ build }: { build: ReturnType<typeof useStore.getState>["build"] }) {
  switch (build.phase) {
    case "idle":
      return <text content="Press enter to build." fg={UI.fgDim} />
    case "running":
      return <text content="Compiling with pdflatex…" fg={UI.accent} />
    case "done":
      return (
        <box flexDirection="column">
          <text content={`✓ Saved ${tildify(build.path)}${build.pages ? ` (${build.pages} page${build.pages > 1 ? "s" : ""})` : ""}`} fg={UI.ok} />
          {build.pages && build.pages > 1 ? (
            <text content={`! ${build.pages} pages — the resume no longer fits on one page`} fg={UI.warn} />
          ) : null}
          <text content="Opened in your PDF viewer · ctrl+o to open again" fg={UI.fgMuted} />
        </box>
      )
    case "error":
      return (
        <box flexDirection="column" gap={1}>
          <text content="✗ Build failed" fg={UI.error} />
          {build.errors.map((e, i) => (
            <text key={i} content={e} fg={UI.fg} />
          ))}
        </box>
      )
  }
}
