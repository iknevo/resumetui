import { DEFAULT_SECTION_TITLES, SECTION_KEYS, type Bullet, type Contact, type Resume } from "../types/resume"

const uid = () => crypto.randomUUID()
const bullets = (...texts: string[]): Bullet[] => texts.map((text) => ({ id: uid(), enabled: true, text }))
const contact = (text: string, url = ""): Contact => ({ id: uid(), enabled: true, text, url })

/** The resume this app was built from; written to resume.json on first run. */
export function seedResume(): Resume {
  return {
    version: 1,
    header: {
      name: "Ahmed Abdelhafiez",
      headline: "Front-End Developer | React · Next.js · TypeScript",
      details: [
        contact("Cairo, Egypt (open to relocation)"),
        contact("Military status: Exempted"),
        contact("+20 105 092 9202 (WhatsApp)", "https://wa.me/201050929202"),
      ],
      links: [
        contact("ahmed.abdelhafiez.work@outlook.com", "mailto:ahmed.abdelhafiez.work@outlook.com"),
        contact("github.com/iknevo", "https://github.com/iknevo"),
        contact("linkedin.com/in/ahmed-abdelhafiez", "https://www.linkedin.com/in/ahmed-abdelhafiez"),
        contact("nevo.is-a.dev", "https://nevo.is-a.dev"),
      ],
    },
    summary:
      "Front-end developer with 1.5+ years of professional experience building production React and Next.js applications in TypeScript. At All Safe, cut page load time by 30% and delivered a full English-learning platform with student and teacher dashboards. Builds full-stack products end to end, including a multi-role healthcare platform with Stripe payments, real-time chat, and a Gemini-powered booking assistant.",
    skills: [
      ["Languages", "TypeScript, JavaScript, HTML, CSS"],
      ["Front-End", "React, Next.js, Tailwind CSS, shadcn/ui, Framer Motion, React Native (Expo)"],
      ["State & Data", "TanStack Query, Zustand, Redux Toolkit, Context API, React Hook Form, Zod, tRPC"],
      ["Back-End & Databases", "Node.js, Express, NestJS, Hono, PostgreSQL, MongoDB, Drizzle ORM, Supabase"],
      ["Tooling & Testing", "Git, GitHub, Vite, Bun, Jest"],
    ].map(([label, items]) => ({ id: uid(), enabled: true, label: label!, items: items! })),
    experience: [
      {
        id: uid(),
        enabled: true,
        title: "Front-End Developer",
        dates: "Apr 2025 – Present",
        org: "All Safe",
        location: "Maadi, Cairo, Egypt (On-site)",
        bullets: bullets(
          "Cut page load time by 30% through image optimization (WebP, lazy loading), route-based code splitting with React.lazy, and memoization to reduce unnecessary re-renders.",
          "Built Prudle Institute, an English-learning platform (React, TanStack Query, Tailwind CSS, shadcn/ui), with a public website, student and teacher dashboards, and teacher file/video uploads with student access.",
          "Implemented a placement test engine, level-based course subscriptions, and lesson progress tracking.",
          "Built responsive interfaces from reusable React components, improving UI consistency across the product.",
          "Integrated REST APIs with TanStack Query and React hooks; improved accessibility and fixed UI issues across production features.",
        ),
      },
    ],
    projects: [
      {
        id: uid(),
        enabled: true,
        name: "Smart Care",
        stack: "React, TypeScript, Supabase, TanStack Query, Stripe, Gemini API, Leaflet",
        demo: "https://smart-care-med.vercel.app/",
        code: "https://github.com/iknevo/smart-care",
        bullets: bullets(
          "Built a multi-role healthcare platform (patient, doctor, receptionist, dental trainee, admin) with role-based routing, a staff approval workflow, and Supabase Row Level Security policies.",
          "Implemented a four-step booking wizard (useReducer + Context): symptom intake, rule-based triage suggesting a specialty and urgency level, filterable doctor search with map view and directions, and payment.",
          "Integrated Stripe through Supabase Edge Functions with signature-verified, idempotent webhooks; added real-time chat with file attachments (Supabase Realtime) and 1:1 video consultations (ZEGOCLOUD).",
          "Built a Gemini-powered assistant that uses function calling to view, book, and cancel appointments, with voice transcription and image analysis.",
        ),
      },
      {
        id: uid(),
        enabled: true,
        name: "Drawly",
        stack: "Next.js, tRPC, MongoDB, Better Auth, Tiptap, CodeMirror, dnd-kit",
        demo: "https://nevo-drawly.vercel.app",
        code: "https://github.com/iknevo/drawly",
        bullets: bullets(
          "Built an all-in-one productivity workspace that combines an infinite canvas, kanban board, docs, and a focus timer in a single app.",
          "Built an infinite canvas for sketches and wireframes, with built-in board templates (checklists, weekly planners, SWOT analyses) and public share links.",
          "Created a rich-text editor (Tiptap) and a Markdown editor (CodeMirror) with live preview and Vim keybindings, plus a drag-and-drop kanban board (dnd-kit).",
          "Added work-session tracking with a Pomodoro timer and audio alerts (Tone.js).",
        ),
      },
      // in ~/code/resume/*.tex but not in the pasted version: kept, switched off
      {
        id: uid(),
        enabled: false,
        name: "Workly",
        stack: "Next.js, TypeScript, tRPC, Drizzle ORM, PostgreSQL, Groq",
        demo: "https://nevo-workly.vercel.app/",
        code: "https://github.com/iknevo/workly",
        bullets: bullets(
          "Built a job application tracker with end-to-end typed tRPC procedures, Zod validation, Clerk authentication, and per-user data scoping in PostgreSQL.",
          "Implemented IMAP sync (Gmail, Yahoo, iCloud) that matches recruiter emails to applications with a weighted scoring heuristic; encrypted mailbox credentials (AES-256-GCM) and added per-user rate limiting.",
          "Added AI resume tailoring (Groq via Vercel AI SDK) that rewrites a LaTeX resume for a job description and compiles it to PDF, plus FullCalendar interview scheduling and a pipeline dashboard.",
        ),
      },
      {
        id: uid(),
        enabled: false,
        name: "Nevotui",
        stack: "Rust, Ratatui, Tokio",
        demo: "",
        code: "https://github.com/iknevo/nevotui",
        bullets: bullets(
          "Keyboard-driven terminal portfolio that loads projects, experience, and blog posts live from my portfolio's web API, with async loading and error states.",
        ),
      },
    ],
    education: [
      {
        id: uid(),
        enabled: true,
        title: "B.Sc. in Computer Science and Information Systems",
        dates: "2021 – 2025",
        org: "Higher Institute of Computer Science, Culture and Science City",
        location: "6 October City, Egypt",
        bullets: [],
      },
      {
        id: uid(),
        enabled: true,
        title: "Front-End & Cross-Platform Mobile Development Trainee",
        dates: "Jan 2026 – Jul 2026",
        org: "Information Technology Institute (ITI) – ICC",
        location: "Damanhour, Egypt",
        bullets: bullets("Intensive program building web and React Native apps with state management and REST APIs."),
      },
    ],
    sections: SECTION_KEYS.map((key) => ({ id: uid(), key, enabled: true, title: DEFAULT_SECTION_TITLES[key] })),
    settings: {
      defaultFileName: "ahmed_abdelhafiez_frontend_developer",
      outputDir: "~/code/resume",
    },
  }
}
