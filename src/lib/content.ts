// Seed content for the site. This is the single source of truth used by:
//   1. `npm run seed`  -> pushes everything into Supabase
//   2. The public site -> used as a fallback when Supabase is unreachable
// Once the database is seeded, edit content from /admin instead of here.
// Source: Shanmukh_Chavvakula_Resume_2026-09.pdf. The phone number is deliberately left out.

export type Project = {
  id?: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  highlights: string[];
  tech: string[];
  link_url: string | null;
  repo_url: string | null;
  image_url: string | null;
  year: string | null;
  featured: boolean;
  published: boolean;
  sort_order: number;
  // Added in 0002_redesign_fields.sql; optional so rows from before the migration still type-check.
  security_note?: string | null;
  award?: string | null;
  status_label?: string | null;
  // Added in 0003_project_pages.sql: the case study on /projects/<slug>.
  context?: string | null;
  my_role?: string | null;
  team?: string | null;
  problem?: string | null;
  steps?: string[] | null;
  /** "value | label" per line, e.g. "156 | unit tests". */
  stats?: string[] | null;
  learnings?: string[] | null;
};

export type ExperienceKind = "work" | "research" | "education" | "activity" | "credential";

export type Experience = {
  id?: string;
  slug: string;
  organization: string;
  role: string;
  period: string;
  location: string | null;
  summary: string;
  highlights: string[];
  kind: ExperienceKind;
  published: boolean;
  sort_order: number;
  // Added in 0002_redesign_fields.sql.
  statement?: string | null;
  status_label?: string | null;
  image_url?: string | null;
};

export type SkillGroup = {
  id?: string;
  slug: string;
  name: string;
  items: string[];
  published: boolean;
  sort_order: number;
};

export type Setting = { key: string; value: string };

export const settings: Setting[] = [
  { key: "name", value: "Shanmukh Chavvakula" },
  { key: "full_name", value: "Shanmukh Chavvakula" },
  { key: "hero_name", value: "Shanmukh Chavvakula" },
  { key: "hero_headline", value: "Secure by design." },
  { key: "hero_copy", value: "Cybersecurity student at Kennesaw State. I build products and then try to break them." },
  { key: "title", value: "Cybersecurity Student" },
  { key: "school", value: "Kennesaw State University" },
  { key: "degree", value: "B.S. Cybersecurity, expected December 2027" },
  { key: "location", value: "Marietta, Georgia" },
  { key: "availability", value: "Open to Summer 2027 cybersecurity internships" },
  { key: "availability_detail", value: "Marietta, GA · Security+ in progress" },
  { key: "email", value: "shajith.shanmukh@gmail.com" },
  { key: "github_url", value: "" },
  { key: "linkedin_url", value: "" },
  { key: "resume_url", value: "/resume.pdf" },
  { key: "security_1", value: "Application Security" },
  {
    key: "security_1_detail",
    value: "This site's admin panel requires an authenticator code at three layers: the request proxy, every server action, and Postgres row level security.",
  },
  { key: "security_2", value: "Cryptography & Data Protection" },
  {
    key: "security_2_detail",
    value: "Silent Consensus encrypts every phone number with AES-256-GCM and finds users by keyed HMAC hash, so plaintext numbers are never stored.",
  },
  { key: "security_3", value: "Linux & System Hardening" },
  {
    key: "security_3_detail",
    value: "Placed 5th in Georgia at CyberPatriot securing Windows and Linux systems, specializing in Linux hardening.",
  },
  { key: "security_4", value: "Threat Modeling" },
  {
    key: "security_4_detail",
    value: "SaathiFly's default-deny Firestore rules were designed around a 15-point security checklist before any app code was written.",
  },
  {
    key: "awards",
    value: "2nd Place, SHPE Vibra ATL Hackathon (Alivio)\nAP Scholar with Distinction\nCyberPatriot, 5th in Georgia",
  },
  // Which case study backs each Security line ("See it in …" link). A project slug, or empty for none.
  { key: "security_1_project", value: "portfolio" },
  { key: "security_2_project", value: "hush" },
  { key: "security_3_project", value: "" },
  { key: "security_4_project", value: "saathifly" },
  // What a role used, one entry per line, for the Skills chart (stack_<experience slug>); a role's text adds the
  // skills it names. Oracle's are the two internship projects (the APEX credit score app, the detection model).
  { key: "stack_oracle", value: "Oracle APEX\nSQL\nOracle Cloud Infrastructure\nPython\nMongoDB\nTailwind CSS" },
  { key: "stack_coderschool", value: "Python\nJava\nJavaScript\nHTML\nCSS\nScratch\nUnity" },
];

export const projects: Project[] = [
  {
    // Slug kept from the first entry so re-seeding updates the same row. The page lives at /projects/hush.
    slug: "hush",
    title: "Silent Consensus",
    tagline: "A messaging app with Hush, an AI mediator that plans what the whole group can say yes to.",
    description:
      "Started at HackGT 13 as Quiet Consensus and rebuilt messaging-first. When a plan forms or stalls in a chat, Hush checks in with each person privately about budget, food, timing, and getting around, finds real places that fit everyone, and posts one plan only after everyone confirms.",
    highlights: [
      "Phone numbers stored as keyed HMAC hashes plus AES-256-GCM ciphertext; calendar links and tokens encrypted",
      "Locations rounded to about 1 km before they're stored",
      "Row level security on every table, signed httpOnly cookies, two-step login, and remote device logout",
      "SSRF-guarded calendar fetching, signature-verified Twilio webhooks, and rate limits on public forms",
      "Shared files are deleted after 7 days, and Hush can't read one unless its sender says yes",
      "Payments run through Stripe in test mode only, so no real money ever moves",
    ],
    tech: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "Prisma",
      "Supabase Postgres",
      "Zod 4",
      "Meta, xAI and OpenRouter models",
      "Google Places",
      "Ticketmaster",
      "Twilio Verify",
      "Stripe (test mode)",
      "Vitest",
      "Puppeteer",
    ],
    link_url: "https://silentconsensus.world",
    repo_url: "https://github.com/Flash0529/silent-consensus",
    image_url: null,
    year: "2026",
    featured: true,
    published: true,
    sort_order: 1,
    security_note: "`allowlist-only` group views, encrypted phone numbers, and anonymous IDs in every group prompt",
    award: null,
    status_label: "New",
    context: "HackGT 13 · September 2026",
    my_role:
      "Built the marketing website, the CI/CD pipeline, and the core features that got the web app running, and owned the security model.",
    team: "Shamit Basu, Akarsh Duddu, and Sidhaarth Ragavan",
    problem:
      "67% of Americans have skipped plans because of cost, and 56% never told loved ones that money was the reason (CFP Board, 2026). Group chats plan for the loudest person, so friends with a quiet limit, like a budget, a religious diet, sobriety, or a disability, say they're busy and slowly drift away. At work, the loudest voice decides for everyone.",
    steps: [
      "Friends talk normally in a group chat or DM.",
      "When a plan starts forming or gets stuck, Hush opens a private chat with each member.",
      "Each person answers on their own: whether they can come, what they can spend, what they eat, and how they get around.",
      "Hush pools the answers anonymously and finds real places and events that fit everyone.",
      "Everyone confirms before one plan posts to the group, and a quiet chip-in covers anyone who's short.",
    ],
    stats: [
      "156 | unit tests, plus an end-to-end browser check",
      "3 | AI providers in a fallback chain",
      "3 | calendar services it reads for free time: iCloud, Google, and Outlook",
    ],
    learnings: [
      "Security works best as a design decision. A single allowlist and a test that fails on any leak protect more than a carefully worded prompt ever could.",
      "AI output is untrusted input. Every response is validated against a schema, and a bad one falls through to the next provider.",
      "Tiny edge cases matter. Trimming text once split an emoji and left a plan asking nobody anything, so a failed plan start now rolls back.",
    ],
  },
  {
    slug: "alivio",
    title: "Alivio",
    tagline: "Reads a medical bill, finds the overcharges, and writes the dispute for you.",
    description:
      "Built with a team of four and live at alivio.ink. Alivio reads bills with GPT-4o-mini vision, compares every line item against CMS Medicare rates, and generates a personalized dispute script in English or Spanish.",
    highlights: [
      "Supabase Auth in front of every user's bills and dispute history",
      "A dispute history that tracks each contested bill and how it turned out",
      "A charity care check that flags non-profit hospitals required to offer financial aid",
      "Patients' legal rights in plain language, on five rotating cards",
    ],
    tech: [
      "React 19",
      "Vite 5",
      "Tailwind CSS 4",
      "Framer Motion",
      "Supabase Auth",
      "OpenAI GPT-4o-mini",
      "CMS Medicare data",
      "PDF.js",
      "Docker",
      "nginx",
      "Cloudflare",
    ],
    link_url: "https://alivio.ink",
    repo_url: "https://github.com/Flash0529/alivio",
    image_url: null,
    year: "2026",
    featured: true,
    published: true,
    sort_order: 2,
    security_note: "`supabase auth` in front of billing data, served through an nginx reverse proxy behind Cloudflare",
    award: "2nd Place · SHPE Vibra ATL",
    status_label: null,
    context: "SHPE Vibra ATL Hackathon · April 2026",
    my_role:
      "Frontend and AI integration: the React app, the GPT-4o-mini vision integration, the overcharge analysis, and the camera scanner.",
    team: "Aashrith (research and pitch), Bhavya (community and Spanish content), and Shamit (infrastructure)",
    problem:
      "Medical bills are full of errors, yet only 14% of patients ever dispute one. For Spanish-speaking families, the bill also arrives in a language they may barely read, with CPT codes nobody explains, and 41% of Hispanic adults are uninsured or underinsured.",
    steps: [
      "Take a photo of the bill or upload a PDF, multi-page included.",
      "GPT-4o-mini vision reads every charge and its CPT code.",
      "Each line is compared with the Medicare rate for the same code.",
      "Overcharges are flagged line by line.",
      "Alivio writes exactly what to say on the phone, in English or Spanish.",
    ],
    stats: [
      "$22,555 | in overcharges found on a single bill",
      "60 s | from photo to dispute script",
      "30–60% | typical reduction when a bill is disputed",
    ],
    learnings: [
      "Production is where the real bugs live. A cached MIME header, uploads that hung without an error, and an nginx config lost on every container restart only appeared after deploying.",
      "Numbers win arguments. A CPT code, the Medicare rate, and the patient's rights in one script is what gets a billing office to negotiate.",
      "Build for the people using it. Camera-first scanning and a full English and Spanish toggle mattered as much as the model.",
    ],
  },
  {
    slug: "spatialsurge",
    title: "SpatialSurge",
    tagline: "Mixed-reality surgical training on the PICO 4 Ultra with an AI voice coach.",
    description:
      "Built at Georgia Tech's ImmerseGT hackathon for the PICO Spatial SDK track. Trainees practice procedures in mixed reality while an AI voice coach tracks their progress and answers questions.",
    highlights: [
      "Every API key kept out of source control in a git-ignored config injected at build time",
      "One Android APK with five panel activities, each declared as its own spatial container",
      "A Jetpack Compose UI per panel, built on Material 3",
      "Microphone audio captured and packed as WAV for Scribe, with playback for the coach's replies",
      "Runs on the PICO 4 Ultra and in the PICO emulator",
    ],
    tech: ["Kotlin", "Jetpack Compose", "PICO Spatial SDK", "Google Gemini", "ElevenLabs Scribe and TTS", "Snowflake SQL API", "OkHttp"],
    link_url: null,
    repo_url: null,
    image_url: null,
    year: "2026",
    featured: true,
    published: true,
    sort_order: 3,
    security_note: "`key-pair jwt` auth to Snowflake instead of stored passwords, API keys kept out of source control",
    award: null,
    status_label: null,
    context: "ImmerseGT at Georgia Tech · April 2026",
    my_role:
      "Built the headset app: five spatial panels in Kotlin and Jetpack Compose, the Gemini coach, ElevenLabs voice, and the Snowflake connection.",
    team: null,
    problem:
      "Surgery is a spatial skill. Anatomy is three-dimensional, a trainee's hands need to stay free, and they need the anatomy, the procedure steps, and a coach in view at the same time, which a flat screen can't give them.",
    steps: [
      "Pick a verified procedure on the Home panel and tap Begin Training.",
      "Four more panels open around you: 3D anatomy, procedure steps, the AI coach, and voice status. Grab any of them to move it.",
      "Ask the coach out loud. ElevenLabs Scribe transcribes, Gemini answers, and ElevenLabs speaks the reply.",
      "The steps panel tracks where you are while the coach talks you through the next step.",
      "Expand the anatomy into full immersive mode when you need it, then send it back beside the other panels.",
    ],
    stats: [
      "5 | spatial panels, each its own window",
      "2 | ElevenLabs models: one to listen, one to speak",
      "0 | database passwords stored in the app",
    ],
    learnings: [
      "Designing for a headset starts with where things sit around you, not with a screen.",
      "Speech recognition is a product decision. Scribe handled surgical jargon better than the headset's own recognizer, and that decided the stack.",
      "When the trainee's hands are busy, voice has to be the main interface, not an add-on.",
    ],
  },
  {
    slug: "portfolio",
    title: "This portfolio",
    tagline: "The site you're on, with an admin panel that assumes someone is trying to get in.",
    description:
      "An Apple-style portfolio built with Next.js 16, React Three Fiber, GSAP ScrollTrigger, Lenis, and Tailwind CSS 4 on a Supabase backend, with an admin panel to manage content.",
    highlights: [
      "Nonce-based CSP, frame blocking, HSTS, SameSite cookies, origin-checked server actions, login rate limiting, and generic auth errors",
      "No self-signup: only accounts listed in an admins table can write, and only after an authenticator code",
      "Session cookies are httpOnly, Secure, and SameSite, and no Supabase client runs in the browser",
      "Every admin input is validated with Zod and again by Postgres check constraints",
    ],
    tech: ["Next.js 16", "TypeScript", "React Three Fiber", "GSAP", "Lenis", "Tailwind CSS 4", "Supabase", "Zod"],
    link_url: null,
    repo_url: null,
    image_url: null,
    year: "2026",
    featured: true,
    published: true,
    sort_order: 4,
    security_note: "`aal2` MFA at the proxy, server actions, and RLS, behind a nonce-based CSP",
    award: null,
    status_label: "In progress",
    context: "Personal project · 2026",
    my_role: "Everything: the design, the 3D hero, the front end, the admin panel, and the security model.",
    team: null,
    problem:
      "A security student's portfolio should prove what it claims. So this site had to feel like an Apple product page while its admin panel assumes someone is trying to get in.",
    steps: [
      "Content lives in Supabase and renders on the server, with built-in copy as a fallback if the database is unreachable.",
      "One real 3D laptop carries the homepage: scrolling opens its lid, glides it into place, and turns it toward each project in turn.",
      "Its screen is a canvas texture of real captures that slides between projects, and the scene renders only while something moves.",
      "Content is edited in an admin panel that needs a password and an authenticator code.",
    ],
    stats: [
      "3 | layers check the authenticator code",
      "1 | fresh CSP nonce per request",
      "5 | tables, all behind row level security",
      "0 | third-party requests for the 3D scene",
    ],
    learnings: [
      "Make features fit the security policy, not the other way round. Every time a library wanted a looser policy, there was a way to do without it.",
      "Check at every layer. If the proxy were ever misconfigured, the server actions and the database would still say no.",
      "Dev mode can hide production failures. It allows eval for hot reload, so 3D changes are only trusted after a production build.",
    ],
  },
  {
    slug: "saathifly",
    title: "SaathiFly",
    tagline: "Matching elderly Indian travelers with familiar companions on the same US to India flights.",
    description:
      "A startup, starting in metro Atlanta, that pairs elderly travelers with culturally familiar companions flying the same route. Founder roadmap, waitlist page, and MVP screen specs are done ahead of an iOS and Google Play launch.",
    highlights: [
      "Identity documents in a private storage bucket; the database keeps only file paths and the last 4 digits of ID numbers",
      "Passport numbers, ID photos, and medical details never sit in the general-read profile, so a mistake in its rules can't leak them",
      "Nobody can verify themselves: only an admin writes a verification, after a manual review",
      "Accounts are deactivated, never deleted, and messages can't be deleted either",
      "Trip logs are kept apart from matches, so emergency and notification code never touches payment fields",
    ],
    tech: ["React Native", "Firestore", "Firebase Storage", "Cloud Functions"],
    link_url: null,
    repo_url: null,
    image_url: null,
    year: "In development",
    featured: false,
    published: true,
    sort_order: 5,
    security_note: "`default-deny` Firestore rules, ID documents in a private bucket, PII kept apart from public profiles",
    award: null,
    status_label: "In development",
    context: "Startup · Metro Atlanta",
    my_role: "Founder: the roadmap, the Firestore data model and security rules, the waitlist page, and the MVP screen specs.",
    team: null,
    problem:
      "An elderly parent flying from Atlanta to Hyderabad can face a 20-hour journey with a connection through an airport they don't know, in a language they may not speak. Their children can't always fly with them.",
    steps: [
      "Families post a parent's route, dates, language, and how much help they need. Companions post their own upcoming trips.",
      "Matching finds verified companions on the same route, filtered by language and how much help is needed.",
      "Both sides chat, confirm expectations, and add family to a live trip loop.",
      "Payment is held until the trip is complete.",
    ],
    stats: [
      "15 | security checklist items built into the data model",
      "5 | MVP screens specified field by field",
      "12 h | matching window on the same route",
    ],
    learnings: [
      "Lock the data model before the UI. Designing collections around the security checklist first meant the rules never had to be retrofitted.",
      "Design for the hardest user first. If a 72-year-old traveler can use a screen in a busy airport, anyone can.",
      "Mark guesses as guesses. A field like gender preference is carried as data, not logic, until a real pilot shows it's needed.",
    ],
  },
];

export const experiences: Experience[] = [
  {
    slug: "coderschool",
    organization: "TheCoderSchool",
    role: "Code Coach",
    period: "Dec 2025 to present",
    location: "Marietta, GA",
    summary:
      "Teaching Python, Java, Scratch, Unity, HTML, CSS, and JavaScript one-on-one and in small groups, with lesson plans adapted to each student's level and pace.",
    highlights: [
      "Built an automated weekly workflow that pulls each student's schedule and latest progress notes to generate lesson plan PDFs, Python starter code, and multi-week showcase projects",
      "Kept students' personal information out of it: plans are built only from the session schedule and each student's latest coding progress note, nothing confidential goes into them, and nothing is generated until I approve every outline",
    ],
    kind: "work",
    published: true,
    sort_order: 2,
    statement: "Lesson plans for every student, generated every week.",
    status_label: null,
    image_url: null,
  },
  {
    slug: "oracle",
    organization: "Oracle",
    role: "Intern",
    period: "Aug 2024 to May 2025",
    location: null,
    summary: "A year building on Oracle Cloud Infrastructure and APEX with a team of student interns.",
    highlights: [
      "Built a credit score application on Oracle APEX that tracks a customer's score from payment history",
      "Co-developed a lung and colon cancer detection model",
      "Prepared and presented research on the ethics of AI integration",
    ],
    kind: "work",
    published: true,
    sort_order: 3,
    statement: "A year inside Oracle, building on OCI and APEX.",
    status_label: null,
    image_url: null,
  },
  {
    slug: "ksu",
    organization: "Kennesaw State University",
    role: "B.S. Cybersecurity",
    period: "Expected Dec 2027",
    location: "Kennesaw, GA",
    summary: "HOPE Scholarship recipient. Coursework in risk management, digital forensics, cryptography and PKI, network security, and operating systems.",
    highlights: [],
    kind: "education",
    published: true,
    sort_order: 4,
  },
  {
    slug: "south-forsyth",
    organization: "South Forsyth High School",
    role: "Computer Science Pathway",
    period: "Class of 2025",
    location: "Cumming, GA",
    summary: "Graduated with honors (4.0+ GPA), completed the IB Career Program, and earned AP Scholar with Distinction.",
    highlights: [],
    kind: "education",
    published: true,
    sort_order: 5,
  },
  {
    slug: "cyberpatriot",
    organization: "CyberPatriot",
    role: "Competitor",
    period: "2023 to 2025",
    location: null,
    summary: "Placed 5th in Georgia at the state level in my first year, specializing in securing Linux systems.",
    highlights: [],
    kind: "activity",
    published: true,
    sort_order: 6,
  },
  {
    slug: "beta-club",
    organization: "BETA Club",
    role: "Secretary",
    period: "2023 to 2025",
    location: null,
    summary: "Tracked volunteering hours for 500+ members and automated approval and tracking with Excel.",
    highlights: [],
    kind: "activity",
    published: true,
    sort_order: 7,
  },
  {
    slug: "security-plus",
    organization: "CompTIA",
    role: "Security+ (SY0-701)",
    period: "Exam planned for winter 2026 to 2027",
    location: null,
    summary: "Preparing for the exam.",
    highlights: [],
    kind: "credential",
    published: true,
    sort_order: 8,
    status_label: "In progress",
  },
  {
    slug: "oracle-db-cert",
    organization: "Oracle",
    role: "Databases for Developers: Foundations, Level 1",
    period: "2025",
    location: null,
    summary: "Earned during the Oracle internship.",
    highlights: [],
    kind: "credential",
    published: true,
    sort_order: 9,
  },
];

export const skillGroups: SkillGroup[] = [
  {
    slug: "languages",
    name: "Languages",
    items: ["Python", "Java", "Kotlin", "JavaScript and TypeScript", "SQL"],
    published: true,
    sort_order: 2,
  },
  {
    slug: "frontend",
    name: "Frameworks",
    items: ["React and Next.js", "Jetpack Compose", "Node.js and Express", "Tailwind CSS"],
    published: true,
    sort_order: 3,
  },
  {
    slug: "backend",
    name: "Data",
    items: ["Supabase and PostgreSQL", "MongoDB and Mongoose", "Firestore", "Prisma", "Snowflake"],
    published: true,
    sort_order: 4,
  },
  {
    slug: "cloud-tools",
    name: "Cloud and tools",
    items: ["Oracle Cloud Infrastructure", "Docker and nginx", "Cloudflare", "Git and GitHub", "AI APIs (OpenAI, Gemini, ElevenLabs)"],
    published: true,
    sort_order: 5,
  },
];
