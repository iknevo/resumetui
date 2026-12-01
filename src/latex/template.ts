import type { Contact, Entry, Project, Resume, Section } from "../types/resume"
import { escapeTex as t, escapeUrl } from "./escape"

const on = <T extends { enabled: boolean }>(items: T[]) => items.filter((i) => i.enabled)

function link(url: string, label: string): string {
  return `\\ext{${escapeUrl(url)}}{${t(label)}}`
}

function contact(c: Contact): string {
  return c.url.trim() ? link(c.url, c.text) : t(c.text)
}

function bulletList(bullets: { enabled: boolean; text: string }[]): string {
  const items = on(bullets).filter((b) => b.text.trim())
  if (items.length === 0) return ""
  return ["\\begin{itemize}", ...items.map((b) => `    \\item ${t(b.text)}`), "\\end{itemize}"].join("\n") + "\n"
}

function entry(e: Entry): string {
  return `\\entry{${t(e.title)}}{${t(e.dates)}}{${t(e.org)}}{${t(e.location)}}\n` + bulletList(e.bullets)
}

export function projectLinks(p: Pick<Project, "demo" | "code">): string {
  const parts: string[] = []
  if (p.demo.trim()) parts.push(link(p.demo, "Live Demo"))
  if (p.code.trim()) parts.push(link(p.code, "GitHub"))
  return parts.join("\\ \\textcolor{muted}{\\textbar}\\ ")
}

function project(p: Project): string {
  return `\\project{${t(p.name)}}{${t(p.stack)}}{${projectLinks(p)}}\n` + bulletList(p.bullets)
}

function header(r: Resume): string {
  const h = r.header
  const lines: { tex: string; gapAfter: string }[] = []
  if (h.name.trim()) lines.push({ tex: `{\\Huge\\bfseries ${t(h.name)}}`, gapAfter: "5pt" })
  if (h.headline.trim()) lines.push({ tex: `{\\large ${t(h.headline)}}`, gapAfter: "5pt" })
  const details = on(h.details)
  if (details.length) lines.push({ tex: `{\\small ${details.map(contact).join(" \\textbar{} ")}}`, gapAfter: "2pt" })
  const links = on(h.links)
  if (links.length) {
    lines.push({ tex: `{\\small\n        ${links.map(contact).join(" \\textbar{}\n        ")}\n    }`, gapAfter: "" })
  }
  if (lines.length === 0) return ""
  const body = lines.map((l, i) => (i < lines.length - 1 ? `${l.tex}\\\\[${l.gapAfter}]` : l.tex)).join("\n    ")
  return `\\begin{center}\n    ${body}\n\\end{center}\n\\vspace{-4pt}\n`
}

function section(s: Section, r: Resume): string {
  let body = ""
  switch (s.key) {
    case "summary":
      body = r.summary.trim() ? t(r.summary) + "\n" : ""
      break
    case "skills":
      body = on(r.skills)
        .map((k) => `\\skillrow{${t(k.label)}}{${t(k.items)}}\n`)
        .join("")
      break
    case "experience":
      body = on(r.experience).map(entry).join("\n\\vspace{3pt}\n")
      break
    case "projects":
      body = on(r.projects).map(project).join("\n\\vspace{5pt}\n\n")
      break
    case "education":
      body = on(r.education).map(entry).join("\\vspace{3pt}\n")
      break
  }
  if (!body.trim()) return ""
  return `\\section{${t(s.title)}}\n${body}`
}

/** First part of the headline, e.g. "Front-End Developer | React" → "Front-End Developer". */
function role(headline: string): string {
  return headline.split("|")[0]!.trim()
}

export function renderResume(r: Resume): string {
  const name = r.header.name.trim()
  const pdfTitle = [name, role(r.header.headline) && `${role(r.header.headline)} Resume`].filter(Boolean).join(" - ")
  const sections = on(r.sections)
    .map((s) => section(s, r))
    .filter(Boolean)
    .join("\n")

  return `\\documentclass[10pt, a4paper]{article}
\\usepackage[T1]{fontenc}
\\usepackage{tgheros}
\\renewcommand{\\familydefault}{\\sfdefault}
\\usepackage[left=1.6cm, right=1.6cm, top=1.1cm, bottom=1.0cm]{geometry}
\\usepackage{xcolor}
\\usepackage[hidelinks]{hyperref}
\\usepackage{enumitem}
\\usepackage{titlesec}

\\definecolor{muted}{HTML}{4A4A4A}
\\definecolor{link}{HTML}{1F4E8C}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{0pt}
\\linespread{1.06}
\\hyphenpenalty=3000
\\tolerance=1500
\\hypersetup{
    pdftitle={${t(pdfTitle)}},
    pdfauthor={${t(name)}}
}

% Sections
\\titleformat{\\section}
    {\\normalsize\\bfseries}
    {}{0em}
    {\\MakeUppercase}
    [\\vspace{2pt}\\titlerule]
\\titlespacing*{\\section}{0pt}{7pt}{7pt}

% Lists
\\setlist[itemize]{leftmargin=1.1em, itemsep=1pt, topsep=2pt, parsep=0pt, partopsep=0pt}
\\renewcommand{\\labelitemi}{\\textbullet}

% Link style
\\newcommand{\\ext}[2]{\\href{#1}{\\textcolor{link}{#2}}}

% Role / education entry: title, dates, organization, location
\\newcommand{\\entry}[4]{%
    \\textbf{#1}\\hfill\\textbf{#2}\\par
    \\textit{\\textcolor{muted}{#3}}\\hfill\\textit{\\textcolor{muted}{#4}}\\par
    \\vspace{1pt}
}

% Project entry: name, stack, links (links are pre-rendered by resumetui)
\\newcommand{\\project}[3]{%
    \\textbf{#1} \\textcolor{muted}{\\small\\,|\\, #2}\\hfill #3\\par
    \\vspace{1pt}
}

% Skill row
\\newcommand{\\skillrow}[2]{\\textbf{#1:} #2\\par\\vspace{2pt}}

\\begin{document}

${header(r)}
${sections}
\\end{document}
`
}
