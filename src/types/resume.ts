import { z } from "zod"

// Defaults make hand-editing resume.json forgiving: a bullet added in $EDITOR
// without an id or `enabled` flag still parses.
const id = z.string().min(1).default(() => crypto.randomUUID())
const enabled = z.boolean().default(true)
const text = z.string().default("")

export const BulletSchema = z.object({ id, enabled, text })

export const ContactSchema = z.object({ id, enabled, text, url: text })

export const SkillSchema = z.object({ id, enabled, label: text, items: text })

export const EntrySchema = z.object({
  id,
  enabled,
  title: text,
  dates: text,
  org: text,
  location: text,
  bullets: z.array(BulletSchema).default([]),
})

export const ProjectSchema = z.object({
  id,
  enabled,
  name: text,
  stack: text,
  demo: text,
  code: text,
  bullets: z.array(BulletSchema).default([]),
})

export const SECTION_KEYS = ["summary", "skills", "experience", "projects", "education"] as const
export type SectionKey = (typeof SECTION_KEYS)[number]

export const SectionSchema = z.object({
  id,
  key: z.enum(SECTION_KEYS),
  enabled,
  title: text,
})

export const SettingsSchema = z.object({
  defaultFileName: z.string().default("resume"),
  outputDir: z.string().default("~/Documents"),
})

export const ResumeSchema = z.object({
  version: z.literal(1).default(1),
  header: z.object({
    name: text,
    headline: text,
    details: z.array(ContactSchema).default([]),
    links: z.array(ContactSchema).default([]),
  }),
  summary: text,
  skills: z.array(SkillSchema).default([]),
  experience: z.array(EntrySchema).default([]),
  projects: z.array(ProjectSchema).default([]),
  education: z.array(EntrySchema).default([]),
  sections: z.array(SectionSchema).default([]),
  settings: SettingsSchema.default({ defaultFileName: "resume", outputDir: "~/Documents" }),
})

export type Bullet = z.infer<typeof BulletSchema>
export type Contact = z.infer<typeof ContactSchema>
export type Skill = z.infer<typeof SkillSchema>
export type Entry = z.infer<typeof EntrySchema>
export type Project = z.infer<typeof ProjectSchema>
export type Section = z.infer<typeof SectionSchema>
export type Settings = z.infer<typeof SettingsSchema>
export type Resume = z.infer<typeof ResumeSchema>

export const DEFAULT_SECTION_TITLES: Record<SectionKey, string> = {
  summary: "Summary",
  skills: "Technical Skills",
  experience: "Experience",
  projects: "Projects",
  education: "Education & Training",
}

/** Missing sections are appended so a hand-edited file can't lose one silently. */
export function normalizeSections(sections: Section[]): Section[] {
  const seen = new Set<SectionKey>()
  const out: Section[] = []
  for (const s of sections) {
    if (seen.has(s.key)) continue
    seen.add(s.key)
    out.push(s)
  }
  for (const key of SECTION_KEYS) {
    if (!seen.has(key)) {
      out.push({ id: crypto.randomUUID(), key, enabled: true, title: DEFAULT_SECTION_TITLES[key] })
    }
  }
  return out
}

export type ParseResult = { ok: true; resume: Resume } | { ok: false; error: string }

export function parseResume(raw: string): ParseResult {
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch (e) {
    return { ok: false, error: `Invalid JSON: ${(e as Error).message}` }
  }
  const result = ResumeSchema.safeParse(json)
  if (!result.success) {
    const issue = result.error.issues[0]
    const where = issue?.path.length ? issue.path.join(".") : "(root)"
    return { ok: false, error: `${where}: ${issue?.message ?? "invalid"}` }
  }
  const resume = result.data
  return { ok: true, resume: { ...resume, sections: normalizeSections(resume.sections) } }
}
