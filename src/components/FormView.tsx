import { createContext, useContext, useRef } from "react"
import type { TextareaRenderable } from "@opentui/core"
import { useBindings } from "@opentui/keymap/react"
import { useRenderer } from "@opentui/react"
import { bumpRev, moveField, openSelected, setStatus, setValue, useStore } from "../store"
import { formActive, formArrowsActive, formOnListField, useWhen } from "../keys"
import { getIn } from "../lib/immutable"
import { editText } from "../lib/editor"
import { fieldColors, UI } from "../lib/ui"
import { Well } from "./Well"
import { fieldPath, type FieldDef, type Frame, type Path } from "../views"

type FormFrame = Extract<Frame, { kind: "form" }>

/** Label column width for the form being shown: fits its longest single-line label. */
const LabelWidth = createContext(14)

function labelWidth(fields: FieldDef[]): number {
  const inline = fields.filter((f) => f.kind !== "textarea").map((f) => f.label.length)
  return Math.max(10, ...inline) + 2
}

export function FormView({ frame, active }: { frame: FormFrame; active: boolean }) {
  const renderer = useRenderer()
  const enabled = useWhen(formActive)
  const arrows = useWhen(formArrowsActive)
  const onList = useWhen(formOnListField)

  useBindings(
    () => ({
      enabled,
      commands: [
        { name: "form-next", run: () => moveField(1) },
        { name: "form-prev", run: () => moveField(-1) },
        {
          name: "form-edit-external",
          run: () => {
            const field = frame.def.fields[currentField()]
            if (!field || field.kind === "list") return setStatus("ctrl+e edits text fields")
            const path = fieldPath(frame.path, field.key)
            const current = String(getIn(useStore.getState().resume, path) ?? "")
            const next = editText(renderer, current, field.kind === "textarea" ? "text.md" : "value.txt")
            if (next === null) return setStatus("Editor failed — nothing changed", "error")
            setValue(path, field.kind === "input" ? next.replace(/\s*\n\s*/g, " ") : next)
            bumpRev()
          },
        },
      ],
      bindings: [
        { key: "tab", cmd: "form-next" },
        { key: "shift+tab", cmd: "form-prev" },
        { key: "ctrl+e", cmd: "form-edit-external" },
      ],
    }),
    [enabled, frame.path, frame.def],
  )

  useBindings(
    () => ({
      enabled: arrows,
      commands: [
        { name: "form-arrow-next", run: () => moveField(1) },
        { name: "form-arrow-prev", run: () => moveField(-1) },
      ],
      bindings: [
        { key: "down", cmd: "form-arrow-next" },
        { key: "up", cmd: "form-arrow-prev" },
      ],
    }),
    [arrows],
  )

  useBindings(
    () => ({
      enabled: onList,
      commands: [
        { name: "form-open-list", run: openSelected },
        { name: "form-j", run: () => moveField(1) },
        { name: "form-k", run: () => moveField(-1) },
      ],
      bindings: [
        { key: "return", cmd: "form-open-list" },
        { key: "l", cmd: "form-open-list" },
        { key: "right", cmd: "form-open-list" },
        { key: "j", cmd: "form-j" },
        { key: "k", cmd: "form-k" },
      ],
    }),
    [onList],
  )

  return (
    <LabelWidth.Provider value={labelWidth(frame.def.fields)}>
      <scrollbox flexGrow={1} scrollY>
        <box flexDirection="column" paddingLeft={1} paddingRight={1} gap={1}>
          {frame.def.fields.map((field, i) => (
            <Field
              key={field.key}
              field={field}
              path={fieldPath(frame.path, field.key)}
              focused={active && i === frame.field}
              onSubmit={() => moveField(1)}
            />
          ))}
        </box>
      </scrollbox>
    </LabelWidth.Provider>
  )
}

function currentField(): number {
  const f = useStore.getState().stack.at(-1)
  return f?.kind === "form" ? f.field : 0
}

function Label({ text, focused, hint }: { text: string; focused: boolean; hint?: string }) {
  const width = useContext(LabelWidth)
  return (
    <text width={hint === undefined ? width + 2 : undefined} flexShrink={0} wrapMode="none">
      <span fg={UI.accent}>{focused ? "› " : "  "}</span>
      <span fg={focused ? UI.accent : UI.fgDim}>{text}</span>
      {focused && hint ? <span fg={UI.fgMuted}>{"   " + hint}</span> : null}
    </text>
  )
}

function Field(props: { field: FieldDef; path: Path; focused: boolean; onSubmit: () => void }) {
  const { field } = props
  if (field.kind === "list") return <ListField {...props} />
  if (field.kind === "textarea") return <TextareaField {...props} />
  return <InputField {...props} />
}

function InputField({
  field,
  path,
  focused,
  onSubmit,
}: {
  field: FieldDef
  path: Path
  focused: boolean
  onSubmit: () => void
}) {
  const value: string = useStore((s) => getIn(s.resume, path) ?? "")
  return (
    <box flexDirection="row" height={1}>
      <Label text={field.label} focused={focused} />
      <Well focused={focused}>
        <input
          flexGrow={1}
          value={value}
          placeholder={field.placeholder ?? ""}
          focused={focused}
          onInput={(v: string) => setValue(path, v)}
          onSubmit={onSubmit}
          {...fieldColors}
        />
      </Well>
    </box>
  )
}

function TextareaField({ field, path, focused }: { field: FieldDef; path: Path; focused: boolean }) {
  const ref = useRef<TextareaRenderable | null>(null)
  const rev = useStore((s) => s.rev)
  // read once per mount; the textarea owns the text while it's mounted
  const initial: string = getIn(useStore.getState().resume, path) ?? ""
  return (
    <box flexDirection="column">
      <Label text={field.label} focused={focused} hint="ctrl+e opens $EDITOR" />
      <box paddingLeft={2} flexDirection="row">
        <Well focused={focused}>
          <textarea
            key={`${path.join(".")}#${rev}`}
            ref={ref}
            flexGrow={1}
            height={field.height ?? 4}
            initialValue={initial}
            placeholder={field.placeholder ?? null}
            focused={focused}
            wrapMode="word"
            onContentChange={() => {
              if (ref.current) setValue(path, ref.current.plainText)
            }}
            {...fieldColors}
          />
        </Well>
      </box>
    </box>
  )
}

function ListField({ field, path, focused }: { field: FieldDef; path: Path; focused: boolean }) {
  const items: { enabled: boolean }[] = useStore((s) => getIn(s.resume, path) ?? [])
  const on = items.filter((i) => i.enabled).length
  const summary = items.length === 0 ? "none" : on === items.length ? `${items.length}` : `${on} of ${items.length} on`
  return (
    <box flexDirection="row" height={1}>
      <Label text={field.label} focused={focused} />
      <text content={` ${summary}  ›`} fg={focused ? UI.fg : UI.fgDim} wrapMode="none" />
    </box>
  )
}
