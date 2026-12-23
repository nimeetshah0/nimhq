export const site = {
  name: "Nimeet Shah",
  brand: "nimhq",
  url: "https://nimhq.com",
  repo: "https://github.com/nimeetshah0/nimhq",
  tagline: "Tools for the people who move a little faster than the software.",
  description:
    "nimhq is the headquarters of Nimeet Shah — a senior software engineer at Podium building small, sharp products: Badgy, DocTick, Pepper and a shelf of open-source experiments.",
  work: {
    title: "Senior Software Engineer",
    company: "Podium",
    url: "https://www.podium.com/",
  },
  email: "contact@nimhq.com",
  github: "https://github.com/nimeetshah0",
  githubHandle: "nimeetshah0",
  linkedin: "https://www.linkedin.com/in/nimeet-shah/",
  resume: {
    pdf: "/Nimeet_Shah_Resume.pdf",
    markdown: "/resume.md",
    filename: "Nimeet_Shah_Resume.pdf",
  },
} as const;

export const socials = [
  { id: "github", label: "GitHub", handle: "@nimeetshah0", href: site.github },
  {
    id: "linkedin",
    label: "LinkedIn",
    handle: "in/nimeet-shah",
    href: site.linkedin,
  },
  {
    id: "x",
    label: "X",
    handle: "@nimeetshah",
    href: "https://x.com/nimeetshah",
  },
  {
    id: "medium",
    label: "Medium",
    handle: "@nimeetshah",
    href: "https://medium.com/@nimeetshah",
  },
  {
    id: "mail",
    label: "Email",
    handle: site.email,
    href: `mailto:${site.email}`,
  },
] as const;

export const nav = [
  { label: "Products", href: "#products" },
  { label: "Open source", href: "#open-source" },
  { label: "Writing", href: "#writing" },
  { label: "About", href: "#about" },
] as const;

export type ProductStatus = "live" | "beta";
export type ProductLinkKind = "web" | "store" | "code";

export type Product = {
  id: string;
  name: string;
  kind: string;
  status: ProductStatus;
  tagline: string;
  description: string;
  accent: string;
  openSource: boolean;
  links: { label: string; href: string; kind: ProductLinkKind }[];
};

export const products: Product[] = [
  {
    id: "badgy",
    name: "Badgy",
    kind: "Chrome extension",
    status: "live",
    tagline: "Gmail attachments, in bulk.",
    description:
      "Download and print attachments from many Gmail emails at once — straight into an organized ZIP or your Google Drive. Runs 100% client-side.",
    accent: "#57e68b",
    openSource: false,
    links: [
      {
        label: "Chrome Web Store",
        href: "https://chromewebstore.google.com/detail/badgy-gmail-attachments-m/obhanchbaamjoipmpaccmigfofpjocde",
        kind: "store",
      },
      { label: "getbadgy.com", href: "https://getbadgy.com", kind: "web" },
    ],
  },
  {
    id: "doctick",
    name: "DocTick",
    kind: "Web app · SaaS",
    status: "live",
    tagline: "Client documents, straight to your Drive.",
    description:
      "The zero-login document checklist for accounting and professional firms. Clients upload through a magic link; files stream into your own Google Drive — no vendor cloud, no passwords.",
    accent: "#5cc8ff",
    openSource: false,
    links: [{ label: "doctick.com", href: "https://doctick.com", kind: "web" }],
  },
  {
    id: "pepper",
    name: "Pepper",
    kind: "Chrome extension · open source",
    status: "live",
    tagline: "Your companion through long PRs.",
    description:
      "Adds a categorized view to the GitHub pull-request file tree plus a keyboard-driven review story — so a 900-line AI diff reads as core changes, cosmetics, tests and generated noise.",
    accent: "#f5c451",
    openSource: true,
    links: [
      {
        label: "Chrome Web Store",
        href: "https://chromewebstore.google.com/detail/pepper/hbgljjmjbhehhgehoffdojjlejeahmhc",
        kind: "store",
      },
      {
        label: "Source",
        href: "https://github.com/nimeetshah0/pepper",
        kind: "code",
      },
    ],
  },
  {
    id: "okfit",
    name: "Okfit",
    kind: "Web app · SaaS",
    status: "live",
    tagline: "Run the whole gym, not just the front desk.",
    description:
      "All-in-one management software for gyms, yoga and Pilates studios and CrossFit boxes — memberships, billing, class scheduling, biometric attendance and staff/member apps, with AI-generated workout and diet plans.",
    accent: "#a78bfa",
    openSource: false,
    links: [{ label: "okfit.in", href: "https://okfit.in", kind: "web" }],
  },
];

/** Side projects that aren't products — kept reachable, kept small. */
export const playground: {
  id: string;
  name: string;
  href: string;
  note: string;
  source?: string;
}[] = [
  {
    id: "unicorn-island-quest",
    name: "unicorns.nimhq.com",
    href: "https://unicorns.nimhq.com",
    note: "A 3D open-world learning adventure in Three.js for Grade 2 & 3 kids",
    source: "https://github.com/nimeetshah0/unicorn-island-quest",
  },
  {
    id: "signal-or-trap",
    name: "signalortrap.nimhq.com",
    href: "https://signalortrap.nimhq.com",
    note: "A daily 5-card game — real signal or statistical trap?",
  },
  {
    id: "minesweeper",
    name: "minesweeper.nimhq.com",
    href: "https://minesweeper.nimhq.com",
    note: "The classic, rebuilt in React + TypeScript",
    source: "https://github.com/nimeetshah0/minesweeper",
  },
  {
    id: "media-player",
    name: "media-player.nimhq.com",
    href: "https://media-player.nimhq.com",
    note: "A bare-bones, Linear-inspired browser player",
  },
];
