import type { Bullet, Contact, Entry, Project, Section, Skill } from "./types/resume"

/** Path into the resume object, e.g. ["experience", 0, "bullets"]. */
export type Path = (string | number)[]

export interface FieldDef {
  /** dot path relative to the form's object */
  key: string
  label: string
  kind: "input" | "textarea" | "list"
  placeholder?: string
  height?: number
  list?: ListDef
}

export interface FormDef {
  title: (obj: any) => string
  fields: FieldDef[]
}

export interface ListDef {
  title: string
  label: (item: any) => string
  detail?: (item: any) => string
  create?: () => any
  /** opened with enter; omitted → items can only be toggled/reordered */
  itemForm?: FormDef
  /** fixed set of items: no add/delete (e.g. resume sections) */
  fixed?: boolean
  noun: string
}

const uid = () => crypto.randomUUID()

const bulletForm: FormDef = {
  title: () => "Bullet",
  fields: [{ key: "text", label: "Text", kind: "textarea", height: 6, placeholder: "What you did and the result" }],
}

export const bulletList: ListDef = {
  title: "Bullets",
  noun: "bullet",
  label: (b: Bullet) => b.text || "(empty)",
  create: (): Bullet => ({ id: uid(), enabled: true, text: "" }),
  itemForm: bulletForm,
}

const contactForm: FormDef = {
  title: (c: Contact) => c.text || "Item",
  fields: [
    { key: "text", label: "Text", kind: "input" },
    { key: "url", label: "Link", kind: "input", placeholder: "optional: https://…, mailto:…" },
  ],
}

const contactList = (title: string, noun: string): ListDef => ({
  title,
  noun,
  label: (c: Contact) => c.text || "(empty)",
  detail: (c: Contact) => c.url,
  create: (): Contact => ({ id: uid(), enabled: true, text: "", url: "" }),
  itemForm: contactForm,
})

export const headerForm: FormDef = {
  title: () => "Header",
  fields: [
    { key: "name", label: "Name", kind: "input" },
    { key: "headline", label: "Headline", kind: "input", placeholder: "Front-End Developer | React · Next.js" },
    { key: "details", label: "Details line", kind: "list", list: contactList("Details line", "detail") },
    { key: "links", label: "Links line", kind: "list", list: contactList("Links line", "link") },
  ],
}

export const summaryForm: FormDef = {
  title: () => "Summary",
  fields: [{ key: "summary", label: "Summary", kind: "textarea", height: 10 }],
}

const skillForm: FormDef = {
  title: (s: Skill) => s.label || "Skill row",
  fields: [
    { key: "label", label: "Label", kind: "input", placeholder: "Languages" },
    { key: "items", label: "Items", kind: "textarea", height: 4, placeholder: "TypeScript, JavaScript, …" },
  ],
}

export const skillList: ListDef = {
  title: "Technical Skills",
  noun: "skill row",
  label: (s: Skill) => s.label || "(unnamed)",
  detail: (s: Skill) => s.items,
  create: (): Skill => ({ id: uid(), enabled: true, label: "", items: "" }),
  itemForm: skillForm,
}

const entryForm = (kind: string): FormDef => ({
  title: (e: Entry) => e.title || kind,
  fields: [
    { key: "title", label: "Title", kind: "input" },
    { key: "dates", label: "Dates", kind: "input", placeholder: "Apr 2025 – Present" },
    { key: "org", label: "Organization", kind: "input" },
    { key: "location", label: "Location", kind: "input" },
    { key: "bullets", label: "Bullets", kind: "list", list: bulletList },
  ],
})

const entryList = (title: string, noun: string): ListDef => ({
  title,
  noun,
  label: (e: Entry) => e.title || "(untitled)",
  detail: (e: Entry) => [e.org, e.dates].filter(Boolean).join(" · "),
  create: (): Entry => ({ id: uid(), enabled: true, title: "", dates: "", org: "", location: "", bullets: [] }),
  itemForm: entryForm(noun),
})

export const experienceList = entryList("Experience", "role")
export const educationList = entryList("Education", "entry")

const projectForm: FormDef = {
  title: (p: Project) => p.name || "Project",
  fields: [
    { key: "name", label: "Name", kind: "input" },
    { key: "stack", label: "Stack", kind: "input", placeholder: "React, TypeScript, …" },
    { key: "demo", label: "Live demo", kind: "input", placeholder: "optional URL" },
    { key: "code", label: "GitHub", kind: "input", placeholder: "optional URL" },
    { key: "bullets", label: "Bullets", kind: "list", list: bulletList },
  ],
}

export const projectList: ListDef = {
  title: "Projects",
  noun: "project",
  label: (p: Project) => p.name || "(unnamed)",
  detail: (p: Project) => p.stack,
  create: (): Project => ({ id: uid(), enabled: true, name: "", stack: "", demo: "", code: "", bullets: [] }),
  itemForm: projectForm,
}

const sectionForm: FormDef = {
  title: (s: Section) => s.title || s.key,
  fields: [{ key: "title", label: "Heading", kind: "input" }],
}

const sectionList: ListDef = {
  title: "Sections",
  noun: "section",
  fixed: true,
  label: (s: Section) => s.title || s.key,
  detail: (s: Section) => s.key,
  itemForm: sectionForm,
}

export const settingsForm: FormDef = {
  title: () => "Settings",
  fields: [
    { key: "settings.defaultFileName", label: "Default file name", kind: "input", placeholder: "name without .pdf" },
    { key: "settings.outputDir", label: "Output folder", kind: "input", placeholder: "~/Documents" },
    { key: "sections", label: "Sections", kind: "list", list: sectionList },
  ],
}

export type SidebarKey = "header" | "summary" | "skills" | "experience" | "projects" | "education" | "settings" | "build"

export const SIDEBAR: { key: SidebarKey; title: string }[] = [
  { key: "header", title: "Header" },
  { key: "summary", title: "Summary" },
  { key: "skills", title: "Skills" },
  { key: "experience", title: "Experience" },
  { key: "projects", title: "Projects" },
  { key: "education", title: "Education" },
  { key: "settings", title: "Settings" },
  { key: "build", title: "Build PDF" },
]

export type Frame =
  | { kind: "list"; path: Path; def: ListDef; cursor: number }
  | { kind: "form"; path: Path; def: FormDef; field: number }
  | { kind: "build" }

export function rootFrame(key: SidebarKey): Frame {
  switch (key) {
    case "header":
      return { kind: "form", path: ["header"], def: headerForm, field: 0 }
    case "summary":
      return { kind: "form", path: [], def: summaryForm, field: 0 }
    case "skills":
      return { kind: "list", path: ["skills"], def: skillList, cursor: 0 }
    case "experience":
      return { kind: "list", path: ["experience"], def: experienceList, cursor: 0 }
    case "projects":
      return { kind: "list", path: ["projects"], def: projectList, cursor: 0 }
    case "education":
      return { kind: "list", path: ["education"], def: educationList, cursor: 0 }
    case "settings":
      return { kind: "form", path: [], def: settingsForm, field: 0 }
    case "build":
      return { kind: "build" }
  }
}

export function fieldPath(path: Path, key: string): Path {
  return [...path, ...key.split(".")]
}
