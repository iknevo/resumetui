const SPECIAL: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "&": "\\&",
  "%": "\\%",
  $: "\\$",
  "#": "\\#",
  _: "\\_",
  "{": "\\{",
  "}": "\\}",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}",
  "|": "\\textbar{}",
  "<": "\\textless{}",
  ">": "\\textgreater{}",
}

/** Plain text → LaTeX. Newlines collapse to spaces; a blank line starts a new paragraph. */
export function escapeTex(input: string): string {
  return input
    .trim()
    .split(/\n\s*\n/)
    .map((para) =>
      para
        .replace(/\s+/g, " ")
        .replace(/[\\&%$#_{}~^|<>]/g, (c) => SPECIAL[c]!)
        .replace(/—/g, "---")
        .replace(/–/g, "--"),
    )
    .join("\n\n")
}

/** URLs inside \href only need % and # escaped. */
export function escapeUrl(url: string): string {
  return url.trim().replace(/[%#]/g, (c) => `\\${c}`)
}
