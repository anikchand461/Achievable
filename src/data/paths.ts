export interface LearningPath {
  slug: string;
  title: string;
  subtitle: string;
  audience: string;
  duration: string;
  steps: {
    stepTitle: string;
    description: string;
    shelfSlug: string;
    resourceSlugs: string[];
  }[];
}

export const LEARNING_PATHS: LearningPath[] = [
  {
    slug: "cs-foundations",
    title: "CS Foundations",
    subtitle: "Build rock-solid computer science fundamentals from scratch.",
    audience: "1st–2nd year students & self-taught devs",
    duration: "8–12 weeks",
    steps: [
      {
        stepTitle: "1. Programming & Problem Solving",
        description:
          "Start with Harvard CS50x for broad CS intuition, then master developer tooling with MIT Missing Semester.",
        shelfSlug: "cs-core",
        resourceSlugs: ["harvard-cs50", "missing-semester"],
      },
      {
        stepTitle: "2. Core Systems: Hardware to OS",
        description:
          "Understand how computers execute code, manage memory, and schedule threads.",
        shelfSlug: "cs-core",
        resourceSlugs: ["nand2tetris", "ostep"],
      },
      {
        stepTitle: "3. Data Structures & Algorithms",
        description:
          "Practice core patterns systematically instead of random grinding.",
        shelfSlug: "dsa",
        resourceSlugs: ["striver-a2z-dsa-sheet", "visualgo"],
      },
    ],
  },
  {
    slug: "full-stack-builder",
    title: "Full-Stack Builder",
    subtitle: "Go from HTML/CSS to shipping production web apps with databases.",
    audience: "Builders & hackathon participants",
    duration: "6–10 weeks",
    steps: [
      {
        stepTitle: "1. Frontend Fundamentals",
        description:
          "Learn semantic HTML, modern CSS, JavaScript, and React by building real projects.",
        shelfSlug: "frontend",
        resourceSlugs: ["the-odin-project", "mdn-web-docs"],
      },
      {
        stepTitle: "2. Backend, APIs & SQL",
        description:
          "Master REST/GraphQL, authentication, and relational database queries.",
        shelfSlug: "backend",
        resourceSlugs: ["full-stack-open", "sqlbolt"],
      },
      {
        stepTitle: "3. Design & Deployment",
        description:
          "Polish your UI and learn containers so your projects look and run like production software.",
        shelfSlug: "design",
        resourceSlugs: ["refactoring-ui", "docker-getting-started"],
      },
    ],
  },
  {
    slug: "ai-engineer",
    title: "AI Engineer",
    subtitle: "From neural network math to RAG, agents, and LLM inference.",
    audience: "Developers building with LLMs & ML systems",
    duration: "6–8 weeks",
    steps: [
      {
        stepTitle: "1. Deep Learning from First Principles",
        description:
          "Understand backpropagation and transformers visually and in PyTorch.",
        shelfSlug: "ai-ml",
        resourceSlugs: [
          "3blue1brown-neural-networks",
          "karpathy-neural-networks-zero-to-hero",
        ],
      },
      {
        stepTitle: "2. Agents, RAG & Tooling",
        description:
          "Design reliable agent loops, evals, and portable MCP/SKILL.md integrations.",
        shelfSlug: "ai-engineering",
        resourceSlugs: [
          "anthropic-building-effective-agents",
          "mcp-servers-directory",
        ],
      },
      {
        stepTitle: "3. LLM Serving & Performance",
        description:
          "Read the foundational papers behind modern fast inference engines.",
        shelfSlug: "ai-engineering",
        resourceSlugs: ["flashattention-2-paper", "orca-continuous-batching"],
      },
    ],
  },
  {
    slug: "interview-career",
    title: "Interviews & Open Source",
    subtitle: "Prepare for coding rounds, system design, and OSS fellowships.",
    audience: "Internship & new-grad applicants",
    duration: "4–8 weeks",
    steps: [
      {
        stepTitle: "1. Pattern-Based DSA & Mock Rounds",
        description:
          "Cover high-yield patterns and practice explaining solutions out loud.",
        shelfSlug: "dsa",
        resourceSlugs: ["neetcode-150", "pramp-mock-interviews"],
      },
      {
        stepTitle: "2. System Design & Resumes",
        description:
          "Learn scaling trade-offs and tighten your resume before applying.",
        shelfSlug: "system-design",
        resourceSlugs: ["system-design-primer", "tech-interview-handbook"],
      },
      {
        stepTitle: "3. Open Source Contributions",
        description:
          "Land your first merged PRs ahead of GSoC, LFX, and Outreachy.",
        shelfSlug: "open-source-programs",
        resourceSlugs: ["first-contributions", "good-first-issue"],
      },
    ],
  },
];
