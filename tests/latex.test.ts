import { describe, expect, test } from "bun:test"
import { escapeTex, escapeUrl } from "../src/latex/escape"
import { projectLinks, renderResume } from "../src/latex/template"
import { parseErrors, parsePages, sanitizeFileName } from "../src/latex/compile"
import { seedResume } from "../src/data/seed"

describe("escapeTex", () => {
  test("escapes LaTeX specials", () => {
    expect(escapeTex("30% & $5 #1 a_b {x} ~ ^ \\")).toBe(
      "30\\% \\& \\$5 \\#1 a\\_b \\{x\\} \\textasciitilde{} \\textasciicircum{} \\textbackslash{}",
    )
  })
  test("dashes and bars", () => {
    expect(escapeTex("2021 – 2025 — Dev | React")).toBe("2021 -- 2025 --- Dev \\textbar{} React")
  })
  test("newlines collapse, blank lines become paragraphs", () => {
    expect(escapeTex("one\ntwo\n\nthree")).toBe("one two\n\nthree")
  })
  test("urls only escape % and #", () => {
    expect(escapeUrl("https://x.dev/a_b?q=1%20#top")).toBe("https://x.dev/a_b?q=1\\%20\\#top")
  })
})

describe("renderResume", () => {
  test("renders the seed with the original macros", () => {
    const tex = renderResume(seedResume())
    expect(tex).toContain("\\usepackage{tgheros}")
    expect(tex).not.toContain("fontspec")
    expect(tex).toContain("\\entry{Front-End Developer}{Apr 2025 -- Present}{All Safe}{Maadi, Cairo, Egypt (On-site)}")
    expect(tex).toContain("\\skillrow{State \\& Data}")
    expect(tex).toContain("\\section{Education \\& Training}")
    expect(tex).toContain("Cut page load time by 30\\% through")
    expect(tex).toContain("\\ext{https://wa.me/201050929202}{+20 105 092 9202 (WhatsApp)}")
    expect(tex).toContain("pdftitle={Ahmed Abdelhafiez - Front-End Developer Resume}")
  })

  test("disabled items, bullets and sections are left out", () => {
    const r = seedResume()
    r.projects[1]!.enabled = false
    r.experience[0]!.bullets[0]!.enabled = false
    r.sections.find((s) => s.key === "summary")!.enabled = false
    const tex = renderResume(r)
    expect(tex).not.toContain("Drawly")
    expect(tex).toContain("Smart Care")
    expect(tex).not.toContain("Cut page load time")
    expect(tex).not.toContain("\\section{Summary}")
  })

  test("entries without bullets get no itemize; empty sections vanish", () => {
    const r = seedResume()
    r.projects.forEach((p) => (p.enabled = false))
    const tex = renderResume(r)
    expect(tex).not.toContain("\\section{Projects}")
    const edu = tex.slice(tex.indexOf("\\section{Education"))
    expect(edu.indexOf("\\begin{itemize}")).toBeGreaterThan(edu.indexOf("ITI"))
  })

  test("section order follows settings", () => {
    const r = seedResume()
    r.sections.reverse()
    const tex = renderResume(r)
    expect(tex.indexOf("\\section{Education")).toBeLessThan(tex.indexOf("\\section{Summary}"))
  })

  test("project links: separator only when both exist", () => {
    expect(projectLinks({ demo: "", code: "https://g.com/x" })).toBe("\\ext{https://g.com/x}{GitHub}")
    expect(projectLinks({ demo: "https://d.com", code: "" })).toBe("\\ext{https://d.com}{Live Demo}")
    expect(projectLinks({ demo: "https://d.com", code: "https://g.com" })).toContain("\\textbar")
    expect(projectLinks({ demo: "", code: "" })).toBe("")
  })
})

describe("compile helpers", () => {
  test("sanitizeFileName", () => {
    expect(sanitizeFileName(" my_resume.pdf ")).toBe("my_resume")
    expect(sanitizeFileName("a/b")).toBe("a_b")
    expect(sanitizeFileName("  ")).toBeNull()
    expect(sanitizeFileName("..")).toBeNull()
  })
  test("parsePages", () => {
    expect(parsePages("Output written on resume.pdf (1 page, 12345 bytes).")).toBe(1)
    expect(parsePages("Output written on resume.pdf (2 pages, 12345 bytes).")).toBe(2)
    expect(parsePages("no output")).toBeNull()
  })
  test("parseErrors", () => {
    const log = "foo\n! Undefined control sequence.\nl.42 \\bad\n\nbar"
    expect(parseErrors(log)).toEqual(["! Undefined control sequence.\nl.42 \\bad"])
  })
})
