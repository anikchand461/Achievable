export interface Shelf {
  slug: string;
  name: string;
  description: string;
  group: "Foundations" | "Build" | "Career";
}

export const SHELVES: Shelf[] = [
  {
    slug: "dsa",
    name: "DSA & Problem Solving",
    description: "Sheets, judges, patterns, visualisers",
    group: "Foundations",
  },
  {
    slug: "cs-core",
    name: "CS Core",
    description: "OS, DBMS, networks, OOP",
    group: "Foundations",
  },
  {
    slug: "system-design",
    name: "System Design",
    description: "Primers, case studies, deep dives",
    group: "Foundations",
  },
  {
    slug: "tools-workflow",
    name: "Tools & Workflow",
    description: "Git, terminal, editors, AI coding",
    group: "Build",
  },
  {
    slug: "frontend",
    name: "Frontend",
    description: "HTML, CSS, JavaScript, frameworks",
    group: "Build",
  },
  {
    slug: "backend",
    name: "Backend",
    description: "APIs, auth, servers, queues",
    group: "Build",
  },
  {
    slug: "design",
    name: "Design",
    description: "Inspiration, fonts, icons, UI kits",
    group: "Build",
  },
  {
    slug: "ai-engineering",
    name: "AI Engineering",
    description: "Agents, RAG, evals, inference",
    group: "Build",
  },
  {
    slug: "agent-skills",
    name: "Agent Skills",
    description: "SKILL.md skills, safety-reviewed",
    group: "Build",
  },
  {
    slug: "ai-ml",
    name: "AI & ML",
    description: "Maths, deep learning, LLMs, research",
    group: "Foundations",
  },
  {
    slug: "mobile",
    name: "Mobile",
    description: "Android, iOS, Flutter, React Native",
    group: "Build",
  },
  {
    slug: "data",
    name: "Data",
    description: "SQL, databases, analytics, pipelines",
    group: "Build",
  },
  {
    slug: "cloud-devops",
    name: "Cloud & DevOps",
    description: "Linux, Docker, Kubernetes, CI/CD",
    group: "Build",
  },
  {
    slug: "security",
    name: "Security",
    description: "Web security, CTFs, networks",
    group: "Build",
  },
  {
    slug: "jobs-interviews",
    name: "Jobs & Interviews",
    description: "OAs, resumes, mock rounds",
    group: "Career",
  },
  {
    slug: "open-source-programs",
    name: "Open Source & Programs",
    description: "First PRs, GSoC, LFX, hackathons",
    group: "Career",
  },
  {
    slug: "hit-makaut",
    name: "Semester Materials",
    description: "MAKAUT PYQs, NPTEL MOOCs, aptitude, and semester prep",
    group: "Career",
  },
];

export function getShelfBySlug(slug: string): Shelf | undefined {
  return SHELVES.find((s) => s.slug === slug);
}
