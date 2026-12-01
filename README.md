# resumetui

A terminal UI for keeping your resume as data and turning it into a PDF with pdflatex.

```bash
sudo pacman -S --needed texlive-basic texlive-latex texlive-latexrecommended texlive-latexextra texlive-fontsrecommended
bun install
bun start          # or: bun link → resumetui
```

On first run your resume is written to `~/.config/resumetui/resume.json` (respects `$XDG_CONFIG_HOME`).
Every change saves automatically.

## Using your own data

The first-run data comes from [`src/data/seed.ts`](src/data/seed.ts), which ships with the
author's resume. Before your first run, replace it with your own: header, summary, skills,
experience, projects, education and `settings` (default file name and output folder).

`seed.ts` is only read when `resume.json` doesn't exist yet. If you already ran the app, either
edit everything in the TUI (or press `E` to edit the whole file in `$EDITOR`), or delete
`~/.config/resumetui/resume.json` and start again to re-seed from your updated `seed.ts`.

## Keys

| Where        | Keys |
| ------------ | ---- |
| Everywhere   | `ctrl+b` build · `ctrl+c` quit |
| Sidebar      | `j/k` move · `enter`/`l`/`tab` open · `E` edit whole file in `$EDITOR` · `u` undo · `q` quit |
| Lists        | `j/k` move · `g/G` top/bottom · `space` on/off · `enter` edit · `a` add · `dd` delete · `J/K` reorder · `u` undo · `esc`/`h` back |
| Forms        | `tab`/`shift+tab` next/prev field · `ctrl+e` edit field in `$EDITOR` · `esc` back |
| Build        | type a file name · `enter` build · `ctrl+r` reset to default name · `ctrl+o` open last PDF |

- Items switched off (`[ ]`) stay in your data but are left out of the PDF.
  Whole sections can be switched off or reordered under Settings → Sections.
- The build file name starts as **Settings → Default file name**. Changing it on the
  Build screen only affects that build.
- After a successful build the PDF opens with `xdg-open`. If it runs past one page you get a warning.
- `E` edits a temporary copy of the JSON. If it doesn't validate, nothing is applied and
  pressing `E` again reopens your broken copy so you can fix it.
- Text is plain: write `30%`, `R&D`, `2021 – 2025`. Escaping for LaTeX happens at build time.

## Development

```bash
bun test        # compile tests run only when pdflatex is installed
bun run typecheck
```
