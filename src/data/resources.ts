export type ResourceType = "Course" | "Tool" | "Article" | "Book" | "Sheet";
export type PricingTier = "Free" | "Freemium" | "Paid";
export type ResourceLevel = "Beginner" | "Intermediate" | "Advanced";

export interface PlaylistOption {
  label: string;
  playlistId?: string;
  url?: string;
  branches?: string[];
}

export interface Resource {
  slug: string;
  title: string;
  url: string;
  domain: string;
  shelf: string;
  type: ResourceType;
  pricing: PricingTier;
  level?: ResourceLevel;
  embedPlaylistId?: string;
  playlists?: PlaylistOption[];
  totalLectures?: number;
  summary: string;
  review: string;
  score: number; // out of 9
  tags: string[];
  addedAt: string;
  isThisWeek?: boolean;
}

export const RESOURCES: Resource[] = [
  // DSA & Problem Solving
  {
    slug: "striver-a2z-dsa-sheet",
    title: "Striver's A2Z DSA Sheet",
    url: "https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2",
    domain: "takeuforward.org",
    shelf: "dsa",
    type: "Sheet",
    pricing: "Free",
    summary:
      "450+ structured DSA problems ordered from basics to dynamic programming and graphs, with video walkthroughs.",
    review:
      "One of the most structured free DSA tracks available. Each topic builds cleanly on the last, making it easy to stay consistent without wondering what to solve next.",
    score: 9,
    tags: ["DSA", "Interview Prep", "C++", "Java"],
    addedAt: "2026-12-10",
  },
  {
    slug: "neetcode-150",
    title: "NeetCode 150 & Roadmap",
    url: "https://neetcode.io/roadmap",
    domain: "neetcode.io",
    shelf: "dsa",
    type: "Sheet",
    pricing: "Freemium",
    summary:
      "Visual pattern-based DSA roadmap with 150 curated problems, free video explanations, and optional pro system design tracks.",
    review:
      "Best-in-class for recognizing problem patterns quickly. The free roadmap and YouTube solutions cover everything needed for coding interviews; Pro adds extra courses.",
    score: 9,
    tags: ["Patterns", "LeetCode", "Roadmap"],
    addedAt: "2026-12-12",
  },
  {
    slug: "visualgo",
    title: "VisuAlgo",
    url: "https://visualgo.net",
    domain: "visualgo.net",
    shelf: "dsa",
    type: "Tool",
    pricing: "Free",
    summary:
      "Interactive algorithm and data structure visualiser built by NUS for sorting, trees, graphs, and shortest paths.",
    review:
      "Seeing pointer updates and graph traversals step by step beats static diagrams every time. Essential when debugging mental models for trees and DP.",
    score: 8,
    tags: ["Visualiser", "Graphs", "Sorting"],
    addedAt: "2026-11-28",
  },
  {
    slug: "leetcode",
    title: "LeetCode",
    url: "https://leetcode.com",
    domain: "leetcode.com",
    shelf: "dsa",
    type: "Tool",
    pricing: "Freemium",
    summary:
      "Standard online judge for coding interviews, weekly contests, and company-tagged practice.",
    review:
      "The free tier has more than enough problems and weekly contests. Premium is only worth it right before targeted company loops.",
    score: 8,
    tags: ["Online Judge", "Contests", "Interviews"],
    addedAt: "2026-11-15",
  },

  // CS Core
  {
    slug: "harvard-cs50",
    title: "Harvard CS50x",
    url: "https://cs50.harvard.edu/x",
    domain: "cs50.harvard.edu/x",
    shelf: "cs-core",
    type: "Course",
    pricing: "Free",
    summary:
      "Harvard's famous intro to computer science, free online: C, Python, SQL, and how computers actually work.",
    review:
      "Unmatched production quality and problem sets. Even experienced self-taught devs pick up sharper mental models on memory, pointers, and abstraction.",
    score: 9,
    tags: ["Computer Science", "C", "Python", "SQL"],
    addedAt: "2026-12-01",
  },
  {
    slug: "ostep",
    title: "Operating Systems: Three Easy Pieces",
    url: "https://pages.cs.wisc.edu/~remzi/OSTEP/",
    domain: "pages.cs.wisc.edu",
    shelf: "cs-core",
    type: "Book",
    pricing: "Free",
    summary:
      "The gold-standard OS textbook covering virtualization, concurrency, and persistence—free as chapter PDFs.",
    review:
      "Clear, conversational, and deeply technical without unnecessary jargon. Every backend or systems engineer should read the concurrency chapters.",
    score: 9,
    tags: ["OS", "Concurrency", "Systems"],
    addedAt: "2026-11-20",
  },
  {
    slug: "nand2tetris",
    title: "Nand2Tetris",
    url: "https://www.nand2tetris.org",
    domain: "nand2tetris.org",
    shelf: "cs-core",
    type: "Course",
    pricing: "Free",
    summary:
      "Build a modern computer system from NAND gates up to an assembler, VM, compiler, and operating system.",
    review:
      "Turns hardware-to-software abstraction from magic into concrete engineering. Part I is completely free and life-changing for CS fundamentals.",
    score: 9,
    tags: ["Architecture", "Compilers", "Hardware"],
    addedAt: "2026-11-18",
  },

  // System Design
  {
    slug: "system-design-primer",
    title: "System Design Primer",
    url: "https://github.com/donnemartin/system-design-primer",
    domain: "github.com",
    shelf: "system-design",
    type: "Sheet",
    pricing: "Free",
    summary:
      "Open-source guide to designing large-scale systems, covering caching, sharding, load balancers, and classic interview prompts.",
    review:
      "Still the cleanest free starting point for distributed systems concepts and trade-off checklists.",
    score: 8,
    tags: ["Distributed Systems", "Architecture", "GitHub"],
    addedAt: "2026-12-03",
  },
  {
    slug: "systemdesign-academy",
    title: "systemdesign.academy",
    url: "https://systemdesign.academy",
    domain: "systemdesign.academy",
    shelf: "system-design",
    type: "Course",
    pricing: "Freemium",
    summary:
      "System design and AI engineering courses with 18 free foundation lessons, a free starter track for students, and paid deeper modules.",
    review:
      "Great bridge between basic diagrams and real production trade-offs. The free foundation track alone covers core scaling patterns cleanly.",
    score: 8,
    tags: ["System Design", "AI Systems", "Freemium"],
    addedAt: "2026-12-22",
    isThisWeek: true,
  },
  {
    slug: "ddia-book",
    title: "Designing Data-Intensive Applications",
    url: "https://dataintensive.net",
    domain: "dataintensive.net",
    shelf: "system-design",
    type: "Book",
    pricing: "Paid",
    summary:
      "Martin Kleppmann's definitive book on replication, partitioning, consensus, and stream processing.",
    review:
      "Worth every cent. It explains the 'why' behind modern databases, Kafka, and distributed consensus better than any blog series.",
    score: 9,
    tags: ["Databases", "Distributed Systems", "Book"],
    addedAt: "2026-11-10",
  },
  {
    slug: "bytebytego",
    title: "ByteByteGo",
    url: "https://bytebytego.com",
    domain: "bytebytego.com",
    shelf: "system-design",
    type: "Course",
    pricing: "Freemium",
    summary:
      "Visual system design newsletter (free) and paid interactive platform covering payments, chat, and scale.",
    review:
      "The free newsletter diagrams are great for quick intuition; the paid tier is helpful if you prefer visual walkthroughs over textbooks.",
    score: 8,
    tags: ["Diagrams", "Architecture", "Newsletter"],
    addedAt: "2026-12-05",
  },

  // Tools & Workflow
  {
    slug: "missing-semester",
    title: "MIT Missing Semester of Your CS Education",
    url: "https://missing.csail.mit.edu",
    domain: "missing.csail.mit.edu",
    shelf: "tools-workflow",
    type: "Course",
    pricing: "Free",
    summary:
      "MIT lectures on shell scripting, Vim, Git, debugging, profiling, and security tools universities skip.",
    review:
      "Every student should watch this in their first year. Pays back hours every week in terminal and Git fluency.",
    score: 9,
    tags: ["Git", "Shell", "Vim", "CLI"],
    addedAt: "2026-11-25",
  },
  {
    slug: "excalidraw",
    title: "Excalidraw",
    url: "https://excalidraw.com",
    domain: "excalidraw.com",
    shelf: "tools-workflow",
    type: "Tool",
    pricing: "Freemium",
    summary:
      "Fast, hand-drawn style collaborative whiteboard for architecture diagrams and system design sketches.",
    review:
      "Zero friction in the browser and open-source. Excalidraw+ adds cloud workspaces, but the free canvas does 95% of what you need.",
    score: 9,
    tags: ["Diagrams", "Whiteboard", "Open Source"],
    addedAt: "2026-12-08",
  },
  {
    slug: "learngitbranching",
    title: "Learn Git Branching",
    url: "https://learngitbranching.js.org",
    domain: "learngitbranching.js.org",
    shelf: "tools-workflow",
    type: "Tool",
    pricing: "Free",
    summary:
      "Interactive visual sandbox for mastering Git rebase, cherry-pick, merge, and remote branches.",
    review:
      "Makes Git's commit graph click in under an hour. Ideal before your first team internship or open-source PR.",
    score: 9,
    tags: ["Git", "Interactive", "Beginner Friendly"],
    addedAt: "2026-11-12",
  },

  // Frontend
  {
    slug: "openpwa",
    title: "OpenPWA",
    url: "https://openpwa.net",
    domain: "openpwa.net",
    shelf: "frontend",
    type: "Tool",
    pricing: "Free",
    summary:
      "A reference for Progressive Web Apps: what installable web apps can do, browser capability support, and practical guides.",
    review:
      "Clean, up-to-date capability matrix that saves hours of digging through scattered MDN and WebKit notes.",
    score: 8,
    tags: ["PWA", "Web APIs", "Browsers"],
    addedAt: "2026-12-24",
    isThisWeek: true,
  },
  {
    slug: "the-odin-project",
    title: "The Odin Project",
    url: "https://www.theodinproject.com",
    domain: "theodinproject.com",
    shelf: "frontend",
    type: "Course",
    pricing: "Free",
    summary:
      "Project-driven full-stack web development curriculum with zero hand-holding—HTML, CSS, JS, React, and Node.",
    review:
      "Forces you to read docs, use Git locally, and build real projects instead of copy-pasting tutorials.",
    score: 9,
    tags: ["HTML", "CSS", "JavaScript", "React"],
    addedAt: "2026-11-19",
  },
  {
    slug: "frontend-masters",
    title: "Frontend Masters",
    url: "https://frontendmasters.com",
    domain: "frontendmasters.com",
    shelf: "frontend",
    type: "Course",
    pricing: "Paid",
    summary:
      "Deep-dive engineering workshops on JavaScript internals, TypeScript, React performance, and CSS architecture.",
    review:
      "Taught by framework authors and senior engineers. Pricey for students unless claimed via the GitHub Student Developer Pack (6 months free!).",
    score: 9,
    tags: ["TypeScript", "React", "Performance"],
    addedAt: "2026-12-02",
  },
  {
    slug: "mdn-web-docs",
    title: "MDN Web Docs",
    url: "https://developer.mozilla.org",
    domain: "developer.mozilla.org",
    shelf: "frontend",
    type: "Article",
    pricing: "Free",
    summary:
      "Canonical reference for HTML, CSS, JavaScript, and Web APIs with live examples and browser compatibility tables.",
    review:
      "The first tab to open for any web standard question. Clearer and more accurate than random blog posts.",
    score: 9,
    tags: ["Reference", "CSS", "Web APIs"],
    addedAt: "2026-11-05",
  },

  // Backend
  {
    slug: "full-stack-open",
    title: "Full Stack Open",
    url: "https://fullstackopen.com/en/",
    domain: "fullstackopen.com",
    shelf: "backend",
    type: "Course",
    pricing: "Free",
    summary:
      "University of Helsinki's modern web engineering course covering REST, GraphQL, TypeScript, testing, and CI/CD.",
    review:
      "Rigorous exercises and realistic backend testing. A standout free university-grade curriculum.",
    score: 9,
    tags: ["Node.js", "REST", "GraphQL", "Testing"],
    addedAt: "2026-11-22",
  },
  {
    slug: "codecrafters",
    title: "CodeCrafters",
    url: "https://codecrafters.io",
    domain: "codecrafters.io",
    shelf: "backend",
    type: "Tool",
    pricing: "Freemium",
    summary:
      "Build Redis, Git, Docker, HTTP servers, and SQLite from scratch in your own language with automated test suites.",
    review:
      "One of the best ways to level up from CRUD apps to real systems programming. Monthly free challenges are available.",
    score: 9,
    tags: ["Systems", "Protocols", "Hands-on"],
    addedAt: "2026-12-14",
  },
  {
    slug: "roadmap-sh-backend",
    title: "roadmap.sh Backend Path",
    url: "https://roadmap.sh/backend",
    domain: "roadmap.sh",
    shelf: "backend",
    type: "Sheet",
    pricing: "Freemium",
    summary:
      "Interactive skill tree for backend developers covering networking, databases, auth, caching, and message queues.",
    review:
      "Great for spotting blind spots in your backend knowledge. The roadmap and linked articles are free.",
    score: 8,
    tags: ["Roadmap", "APIs", "Auth"],
    addedAt: "2026-11-30",
  },

  // Design
  {
    slug: "refactoring-ui",
    title: "Refactoring UI",
    url: "https://www.refactoringui.com",
    domain: "refactoringui.com",
    shelf: "design",
    type: "Book",
    pricing: "Paid",
    summary:
      "Practical UI design playbook written for developers by the creators of Tailwind CSS—hierarchy, spacing, color, and typography.",
    review:
      "If you are a developer who wants your side projects to stop looking like wireframes, this is the fastest ROI book out there.",
    score: 9,
    tags: ["UI Design", "Typography", "Tailwind"],
    addedAt: "2026-11-16",
  },
  {
    slug: "lucide-icons",
    title: "Lucide Icons",
    url: "https://lucide.dev",
    domain: "lucide.dev",
    shelf: "design",
    type: "Tool",
    pricing: "Free",
    summary:
      "Crisp, consistent open-source icon library with React, Vue, Svelte, and SVG support.",
    review:
      "Lightweight, tree-shakeable, and clean at 16px–24px. Our default icon set for developer tools.",
    score: 9,
    tags: ["Icons", "SVG", "Open Source"],
    addedAt: "2026-11-08",
  },
  {
    slug: "figma-education",
    title: "Figma",
    url: "https://www.figma.com",
    domain: "figma.com",
    shelf: "design",
    type: "Tool",
    pricing: "Freemium",
    summary:
      "Collaborative interface design, prototyping, and Dev Mode inspection—free starter tier and free Pro for students.",
    review:
      "Industry standard for UI/UX. Students can unlock Professional features for free with a verified edu email.",
    score: 9,
    tags: ["Prototyping", "UI/UX", "Collaboration"],
    addedAt: "2026-12-04",
  },

  // AI Engineering
  {
    slug: "flashattention-2-paper",
    title: "FlashAttention-2 (paper)",
    url: "https://arxiv.org/abs/2307.08691",
    domain: "arxiv.org/abs/2307.08691",
    shelf: "ai-engineering",
    type: "Article",
    pricing: "Free",
    summary:
      "Tri Dao's follow-up to FlashAttention: better work partitioning across GPU thread blocks and warps, roughly doubling attention speed.",
    review:
      "Required reading if you touch LLM inference or training kernels. Clear explanation of IO-aware attention.",
    score: 9,
    tags: ["CUDA", "Inference", "Transformers"],
    addedAt: "2026-12-23",
    isThisWeek: true,
  },
  {
    slug: "orca-continuous-batching",
    title: "Orca: continuous batching for LLM serving (OSDI '22)",
    url: "https://www.usenix.org/conference/osdi22/presentation/yu",
    domain: "usenix.org/conference",
    shelf: "ai-engineering",
    type: "Article",
    pricing: "Free",
    summary:
      "The OSDI 2022 paper that introduced iteration-level scheduling, now called continuous batching, used by vLLM and TGI.",
    review:
      "Explains the single biggest throughput breakthrough in modern LLM serving stacks.",
    score: 9,
    tags: ["LLM Serving", "Batching", "vLLM"],
    addedAt: "2026-12-21",
    isThisWeek: true,
  },
  {
    slug: "anthropic-building-effective-agents",
    title: "Building Effective Agents",
    url: "https://www.anthropic.com/engineering/building-effective-agents",
    domain: "anthropic.com",
    shelf: "ai-engineering",
    type: "Article",
    pricing: "Free",
    summary:
      "Practical patterns for workflows vs. autonomous agents, tool design, and keeping agent loops simple and debuggable.",
    review:
      "Cuts through agent hype with concrete architectural patterns you can ship in plain code without heavy frameworks.",
    score: 9,
    tags: ["Agents", "Workflows", "Tool Use"],
    addedAt: "2026-12-11",
  },
  {
    slug: "deeplearning-ai-short-courses",
    title: "DeepLearning.AI Short Courses",
    url: "https://www.deeplearning.ai/short-courses/",
    domain: "deeplearning.ai",
    shelf: "ai-engineering",
    type: "Course",
    pricing: "Freemium",
    summary:
      "1–2 hour hands-on courses on RAG, evals, fine-tuning, and agentic workflows with hosted Jupyter notebooks.",
    review:
      "Fast way to test new AI patterns in a weekend. Most short courses are free to audit with working notebooks.",
    score: 8,
    tags: ["RAG", "Evals", "Notebooks"],
    addedAt: "2026-12-06",
  },

  // Agent Skills
  {
    slug: "agentskills-specification",
    title: "Agent Skills (SKILL.md) Specification",
    url: "https://agentskills.io",
    domain: "agentskills.io",
    shelf: "agent-skills",
    type: "Article",
    pricing: "Free",
    summary:
      "Open format for packaging reusable instructions, scripts, and references into portable SKILL.md folders for coding agents.",
    review:
      "Clean, minimal spec that works across CLI and IDE agents without lock-in.",
    score: 8,
    tags: ["SKILL.md", "Agents", "Standard"],
    addedAt: "2026-12-18",
  },
  {
    slug: "mcp-servers-directory",
    title: "Model Context Protocol (MCP) Docs & Servers",
    url: "https://modelcontextprotocol.io",
    domain: "modelcontextprotocol.io",
    shelf: "agent-skills",
    type: "Tool",
    pricing: "Free",
    summary:
      "Official protocol docs and reference servers for connecting AI agents to local files, databases, and APIs.",
    review:
      "Essential reference for building safe, scoped tool integrations for coding assistants.",
    score: 9,
    tags: ["MCP", "Tooling", "Protocol"],
    addedAt: "2026-12-09",
  },

  // AI & ML
  {
    slug: "karpathy-neural-networks-zero-to-hero",
    title: "Neural Networks: Zero to Hero",
    url: "https://karpathy.ai/zero-to-hero.html",
    domain: "karpathy.ai",
    shelf: "ai-ml",
    type: "Course",
    pricing: "Free",
    summary:
      "Andrej Karpathy's series building micrograd, makemore, and a GPT from scratch in Python and PyTorch.",
    review:
      "The gold standard for understanding backprop, layernorm, and attention from first principles.",
    score: 9,
    tags: ["PyTorch", "Transformers", "Deep Learning"],
    addedAt: "2026-11-29",
  },
  {
    slug: "3blue1brown-neural-networks",
    title: "3Blue1Brown: Neural Networks & Attention",
    url: "https://www.3blue1brown.com/topics/neural-networks",
    domain: "3blue1brown.com",
    shelf: "ai-ml",
    type: "Course",
    pricing: "Free",
    summary:
      "Visual, intuitive math animations explaining gradient descent, backpropagation, and how transformers process tokens.",
    review:
      "Unbeatable visual intuition before diving into equations or PyTorch code.",
    score: 9,
    tags: ["Math", "Intuition", "Transformers"],
    addedAt: "2026-11-14",
  },

  // Mobile
  {
    slug: "react-native-docs",
    title: "React Native & Expo Docs",
    url: "https://docs.expo.dev",
    domain: "docs.expo.dev",
    shelf: "mobile",
    type: "Article",
    pricing: "Freemium",
    summary:
      "Modern cross-platform iOS and Android development with file-based routing, native modules, and cloud builds.",
    review:
      "Expo makes React Native dramatically smoother to ship. Local builds are free; EAS cloud builds have a generous free tier.",
    score: 9,
    tags: ["React Native", "Expo", "iOS", "Android"],
    addedAt: "2026-12-07",
  },
  {
    slug: "flutter-codelabs",
    title: "Flutter Official Codelabs",
    url: "https://docs.flutter.dev/codelabs",
    domain: "docs.flutter.dev",
    shelf: "mobile",
    type: "Course",
    pricing: "Free",
    summary:
      "Guided hands-on labs for building responsive mobile and desktop apps with Dart and Flutter widgets.",
    review:
      "Well-maintained and fast to follow if you want a single codebase with smooth 60fps UI.",
    score: 8,
    tags: ["Flutter", "Dart", "Cross-platform"],
    addedAt: "2026-11-21",
  },

  // Data
  {
    slug: "sqlbolt",
    title: "SQLBolt",
    url: "https://sqlbolt.com",
    domain: "sqlbolt.com",
    shelf: "data",
    type: "Course",
    pricing: "Free",
    summary:
      "Interactive browser-based SQL lessons covering SELECT, JOINs, aggregations, and schema updates.",
    review:
      "Takes 2 hours to finish and fixes 90% of shaky SQL fundamentals.",
    score: 9,
    tags: ["SQL", "Interactive", "Databases"],
    addedAt: "2026-11-11",
  },
  {
    slug: "postgres-guide",
    title: "PostgreSQL Tutorial & Neon Docs",
    url: "https://www.postgresqltutorial.com",
    domain: "postgresqltutorial.com",
    shelf: "data",
    type: "Article",
    pricing: "Free",
    summary:
      "Practical PostgreSQL reference covering indexes, CTEs, window functions, JSONB, and query tuning.",
    review:
      "Clear examples for every Postgres feature you actually use in production.",
    score: 8,
    tags: ["PostgreSQL", "CTEs", "Indexing"],
    addedAt: "2026-11-27",
  },

  // Cloud & DevOps
  {
    slug: "sadservers",
    title: "SadServers",
    url: "https://sadservers.com",
    domain: "sadservers.com",
    shelf: "cloud-devops",
    type: "Tool",
    pricing: "Freemium",
    summary:
      "LeetCode for Linux debugging—SSH into broken servers and fix real Nginx, systemd, disk, and networking issues.",
    review:
      "Hands-on Linux troubleshooting you cannot learn from multiple-choice quizzes. Free scenarios are plenty to start.",
    score: 9,
    tags: ["Linux", "Debugging", "SRE"],
    addedAt: "2026-12-13",
  },
  {
    slug: "docker-getting-started",
    title: "Docker Official Workshop",
    url: "https://docs.docker.com/get-started/workshop/",
    domain: "docs.docker.com",
    shelf: "cloud-devops",
    type: "Course",
    pricing: "Free",
    summary:
      "Step-by-step guide to containers, multi-stage Dockerfiles, volumes, and Compose.",
    review:
      "Concise and practical—gets you containerizing a real app cleanly without outdated flags.",
    score: 8,
    tags: ["Docker", "Containers", "Compose"],
    addedAt: "2026-11-24",
  },

  // Security
  {
    slug: "portswigger-web-security-academy",
    title: "PortSwigger Web Security Academy",
    url: "https://portswigger.net/web-security",
    domain: "portswigger.net",
    shelf: "security",
    type: "Course",
    pricing: "Free",
    summary:
      "Interactive labs on XSS, SQL injection, CSRF, SSRF, OAuth flaws, and authentication bypasses.",
    review:
      "Arguably the best free cybersecurity learning platform on the internet, built by the creators of Burp Suite.",
    score: 9,
    tags: ["AppSec", "OWASP", "Labs"],
    addedAt: "2026-12-01",
  },
  {
    slug: "picoctf",
    title: "picoCTF",
    url: "https://picoctf.org",
    domain: "picoctf.org",
    shelf: "security",
    type: "Tool",
    pricing: "Free",
    summary:
      "Year-round beginner-to-intermediate CTF challenges from Carnegie Mellon covering crypto, binary, web, and forensics.",
    review:
      "Friendly entry point into security competitions with an always-on practice gym.",
    score: 8,
    tags: ["CTF", "Crypto", "Forensics"],
    addedAt: "2026-11-17",
  },

  // Jobs & Interviews
  {
    slug: "tech-interview-handbook",
    title: "Tech Interview Handbook",
    url: "https://www.techinterviewhandbook.org",
    domain: "techinterviewhandbook.org",
    shelf: "jobs-interviews",
    type: "Sheet",
    pricing: "Free",
    summary:
      "Curated guide to SWE resumes, behavioral stories, Grind 75 schedules, and offer negotiation.",
    review:
      "Focused, realistic, and free of LinkedIn fluff. The resume checklist alone fixes common rejection reasons.",
    score: 9,
    tags: ["Resumes", "Behavioral", "Negotiation"],
    addedAt: "2026-12-02",
  },
  {
    slug: "pramp-mock-interviews",
    title: "Pramp (Peer Mock Interviews)",
    url: "https://www.pramp.com",
    domain: "pramp.com",
    shelf: "jobs-interviews",
    type: "Tool",
    pricing: "Freemium",
    summary:
      "Live peer-to-peer mock interviews for coding, system design, and behavioral rounds.",
    review:
      "Practicing out loud under a 45-minute clock exposes habits that solo LeetCode never reveals.",
    score: 8,
    tags: ["Mock Interviews", "Live Practice"],
    addedAt: "2026-11-26",
  },

  // Open Source & Programs
  {
    slug: "first-contributions",
    title: "First Contributions",
    url: "https://firstcontributions.github.io",
    domain: "firstcontributions.github.io",
    shelf: "open-source-programs",
    type: "Tool",
    pricing: "Free",
    summary:
      "5-minute walkthrough to fork, branch, commit, and open your first GitHub pull request.",
    review:
      "Removes the intimidation of opening PR #1, with links to beginner-friendly open-source repos.",
    score: 8,
    tags: ["Open Source", "GitHub", "First PR"],
    addedAt: "2026-11-19",
  },
  {
    slug: "good-first-issue",
    title: "Good First Issue",
    url: "https://goodfirstissue.dev",
    domain: "goodfirstissue.dev",
    shelf: "open-source-programs",
    type: "Tool",
    pricing: "Free",
    summary:
      "Aggregates active open-source repositories tagged with beginner-friendly issues, filterable by language.",
    review:
      "Great starting point before GSoC or LFX applications when you need real merged PRs.",
    score: 8,
    tags: ["GSoC", "Issues", "Open Source"],
    addedAt: "2026-12-15",
  },

  // HIT & MAKAUT Core
  {
    slug: "nptel-swayam-moocs",
    title: "NPTEL / SWAYAM Credit Courses",
    url: "https://onlinecourses.nptel.ac.in",
    domain: "onlinecourses.nptel.ac.in",
    shelf: "hit-makaut",
    type: "Course",
    pricing: "Freemium",
    summary:
      "IIT/IISc university courses for MAKAUT MOOCs credits and MAR points—free to learn, ₹1000 for proctored exam certificate.",
    review:
      "Essential for HIT / MAKAUT B.Tech honours and mandatory MOOCs credits. Pick courses like Python, DBMS, Cloud Computing, or Deep Learning early in the semester.",
    score: 9,
    tags: ["MAKAUT", "MOOCs", "MAR", "HIT Haldia"],
    addedAt: "2026-12-24",
    isThisWeek: true,
  },
  {
    slug: "makaut-pyq-archive",
    title: "MAKAUT Previous Year Question Papers & Syllabus",
    url: "https://makautexam.net",
    domain: "makautexam.net",
    shelf: "hit-makaut",
    type: "Sheet",
    pricing: "Free",
    summary:
      "Official MAKAUT syllabus, academic calendar, and semester question paper patterns for CSE, IT, ECE, and AIML.",
    review:
      "Pair past 5 years of MAKAUT questions with standard textbooks (OSTEP, Korth DBMS, Cormen) to score well in semester exams without cramming.",
    score: 8,
    tags: ["MAKAUT", "PYQ", "Semester Exams", "HIT Haldia"],
    addedAt: "2026-12-20",
  },
  {
    slug: "indiabix-aptitude",
    title: "IndiaBIX Aptitude & Campus Placement Prep",
    url: "https://www.indiabix.com",
    domain: "indiabix.com",
    shelf: "hit-makaut",
    type: "Tool",
    pricing: "Free",
    summary:
      "Quantitative aptitude, logical reasoning, verbal ability, and technical MCQs for TCS NQT, Infosys, Cognizant, and Accenture.",
    review:
      "Still one of the quickest free drills to clear Round-1 online aptitude tests during campus placement season at HIT.",
    score: 8,
    tags: ["Placements", "TCS NQT", "Aptitude", "HIT Haldia"],
    addedAt: "2026-12-18",
  },
  {
    slug: "gate-smashers-cs",
    title: "Gate Smashers Core CS Playlists",
    url: "https://www.youtube.com/@GateSmashers/playlists",
    domain: "youtube.com",
    shelf: "hit-makaut",
    type: "Course",
    pricing: "Free",
    embedPlaylistId: "PLxCzCOWd7aiGz9donHRrE9I3Mwn6XdP8p",
    playlists: [
      {
        label: "Operating Systems",
        playlistId: "PLxCzCOWd7aiGz9donHRrE9I3Mwn6XdP8p",
        branches: ["CSE", "IT", "AIML"],
      },
      {
        label: "DBMS",
        playlistId: "PLxCzCOWd7aiFAN6I8CuViBuCdJgiOkT2Y",
        branches: ["CSE", "IT", "AIML"],
      },
      {
        label: "Computer Networks",
        playlistId: "PLxCzCOWd7aiGFBD2-2joCpWOLUrDLvVV_",
        branches: ["CSE", "IT", "AIML", "ECE"],
      },
      {
        label: "TOC / FLAT",
        playlistId: "PLxCzCOWd7aiFM9Lj5G9G_76adtyb4ef7i",
        branches: ["CSE", "IT"],
      },
      {
        label: "Compiler Design",
        playlistId: "PLxCzCOWd7aiEKtKSIHYusizkESC42diyc",
        branches: ["CSE", "IT"],
      },
      {
        label: "DAA (Algorithms)",
        playlistId: "PLxCzCOWd7aiHcmS4i14bI0VrMbZTUvlTa",
        branches: ["CSE", "IT", "AIML"],
      },
      {
        label: "COA (Computer Architecture)",
        playlistId: "PLxCzCOWd7aiHMonh3G6QNKq53C6oNXGrX",
        branches: ["CSE", "IT", "ECE", "EE"],
      },
      {
        label: "Software Engineering",
        playlistId: "PLxCzCOWd7aiEed7SKZBnC6ypFDWYLRvB2",
        branches: ["CSE", "IT"],
      },
      {
        label: "Discrete Mathematics",
        playlistId: "PLxCzCOWd7aiH2wwES9vPWsEL6ipTaUSl3",
        branches: ["CSE", "IT", "AIML", "ECE"],
      },
    ],
    summary:
      "Fast, exam-oriented video playlists for OS, DBMS, Computer Networks, TOC/FLAT, Compiler Design, COA, DAA, SE, and Discrete Math.",
    review:
      "Go-to revision resource for MAKAUT semester exams and placement technical rounds when you need concepts explained clearly in short videos.",
    score: 8,
    level: "Intermediate",
    tags: ["OS", "DBMS", "CN", "FLAT", "COA", "DAA", "MAKAUT"],
    addedAt: "2026-12-16",
  },
  {
    slug: "pw-semester-wallah",
    title: "PW College & Semester Wallah",
    url: "https://www.youtube.com/@BTech_bypw/playlists",
    domain: "youtube.com",
    shelf: "hit-makaut",
    type: "Course",
    pricing: "Free",
    embedPlaylistId: "PLxgZQoSe9cg0df_GxVjz3DD_Gck5tMXAd",
    playlists: [
      {
        label: "C++ & DSA Foundation Course",
        playlistId: "PLxgZQoSe9cg0df_GxVjz3DD_Gck5tMXAd",
        branches: ["CSE", "IT", "AIML"],
      },
      {
        label: "Engineering Mathematics (Semester Revision)",
        url: "https://www.youtube.com/@BTech_bypw/search?query=Engineering+Mathematics",
        branches: ["CSE", "IT", "AIML", "ECE", "EE", "ME", "CE", "CHE"],
      },
      {
        label: "Fundamentals of Electronics Engineering",
        url: "https://www.youtube.com/@BTech_bypw/search?query=Electronics",
        branches: ["ECE", "EE", "CSE", "IT"],
      },
      {
        label: "Engineering Physics & Electrical Basics",
        url: "https://www.youtube.com/@BTech_bypw/search?query=Physics",
        branches: ["EE", "ECE", "ME", "CE", "CHE"],
      },
      {
        label: "Programming Languages One-Shot",
        url: "https://www.youtube.com/@BTech_bypw/search?query=Programming",
        branches: ["CSE", "IT", "AIML", "ECE"],
      },
    ],
    summary:
      "Physics Wallah B.Tech & Semester Wallah playlists covering C++, DSA, Engineering Mathematics, Physics, and university exam one-shots.",
    review:
      "Great structured Hindi/Hinglish lectures for 1st–4th year semester exams and coding foundations alongside Excalidraw notes.",
    score: 8,
    level: "Beginner",
    tags: ["PW", "Semester Wallah", "C++", "DSA", "MAKAUT"],
    addedAt: "2026-12-27",
  },
  {
    slug: "gajendra-purohit-maths",
    title: "Dr. Gajendra Purohit — Engineering Maths",
    url: "https://www.youtube.com/@gajendrapurohit/playlists",
    domain: "youtube.com",
    shelf: "hit-makaut",
    type: "Course",
    pricing: "Free",
    playlists: [
      {
        label: "Engineering Mathematics I, II & III",
        url: "https://www.youtube.com/@gajendrapurohit/search?query=Engineering+Mathematics",
        branches: ["CSE", "IT", "AIML", "ECE", "EE", "ME", "CE", "CHE"],
      },
      {
        label: "Linear Algebra & Matrices",
        url: "https://www.youtube.com/@gajendrapurohit/search?query=Linear+Algebra",
        branches: ["CSE", "IT", "AIML", "ECE", "EE", "ME", "CE"],
      },
      {
        label: "Discrete Mathematics",
        url: "https://www.youtube.com/@gajendrapurohit/search?query=Discrete+Mathematics",
        branches: ["CSE", "IT", "AIML"],
      },
      {
        label: "Probability & Statistics",
        url: "https://www.youtube.com/@gajendrapurohit/search?query=Probability+and+Statistics",
        branches: ["CSE", "IT", "AIML", "ECE", "EE", "CHE"],
      },
    ],
    summary:
      "Complete Engineering Mathematics I, II & III, Linear Algebra, Calculus, Differential Equations, Probability, and Discrete Maths.",
    review:
      "One of the clearest university-exam and GATE mathematics channels for MAKAUT B.Tech Maths modules.",
    score: 9,
    level: "Beginner",
    tags: ["Engineering Maths", "Linear Algebra", "Calculus", "GATE", "MAKAUT"],
    addedAt: "2026-12-27",
  },
  {
    slug: "jaipal-vishwakarma-maths",
    title: "Jaipal & Bhagwan Singh Vishwakarma Maths",
    url: "https://www.youtube.com/@BhagwanSinghVishwakarma/playlists",
    domain: "youtube.com",
    shelf: "hit-makaut",
    type: "Course",
    pricing: "Free",
    embedPlaylistId: "PLbFCE9PA9MyRmHO8IKlgVjISXG6uHtNk3",
    playlists: [
      {
        label: "Surveying (Civil Engineering)",
        playlistId: "PLbFCE9PA9MyRmHO8IKlgVjISXG6uHtNk3",
        branches: ["CE"],
      },
      {
        label: "Engineering Geology",
        playlistId: "PLdM-WZokR4tZoAqn1B6Py_cYYnQ78lQS3",
        branches: ["CE"],
      },
      {
        label: "Engineering Mathematics & Matrices",
        url: "https://www.youtube.com/@BhagwanSinghVishwakarma/playlists",
        branches: ["CSE", "IT", "AIML", "ECE", "EE", "ME", "CE", "CHE"],
      },
    ],
    summary:
      "Step-by-step university Engineering Mathematics & core subject playlists (Matrices, Calculus, Numerical Methods, Civil & Core).",
    review:
      "Helpful for semester-exam problem-solving walkthroughs with clear handwritten derivations.",
    score: 8,
    level: "Beginner",
    tags: ["Engineering Maths", "Matrices", "Numerical Methods", "MAKAUT"],
    addedAt: "2026-12-27",
  },
  {
    slug: "neso-digital-ece",
    title: "Neso Academy — Digital Electronics (ECE/EE)",
    url: "https://www.youtube.com/playlist?list=PLBlnK6fEyqRjMH3mWf6kwqiTbT798eAOm",
    domain: "youtube.com",
    shelf: "hit-makaut",
    type: "Course",
    pricing: "Free",
    embedPlaylistId: "PLBlnK6fEyqRjMH3mWf6kwqiTbT798eAOm",
    playlists: [
      {
        label: "Digital Electronics (202 Lectures)",
        playlistId: "PLBlnK6fEyqRjMH3mWf6kwqiTbT798eAOm",
        branches: ["ECE", "EE", "CSE", "IT"],
      },
    ],
    summary:
      "Complete Digital Logic Design & Digital Electronics lecture series for ECE, EE, and CSE semester exams and GATE.",
    review:
      "Gold-standard Indian engineering playlist for Boolean algebra, K-maps, combinational & sequential circuits.",
    score: 9,
    level: "Beginner",
    tags: ["ECE", "EE", "Digital Electronics", "GATE", "MAKAUT"],
    addedAt: "2026-12-27",
  },
  {
    slug: "tikles-academy-core",
    title: "Tikle's Academy — Mechanics & Basic Electrical",
    url: "https://www.youtube.com/playlist?list=PLDN15nk5uLiAyM7MbRBF1eIFC8y5vMRxI",
    domain: "youtube.com",
    shelf: "hit-makaut",
    type: "Course",
    pricing: "Free",
    embedPlaylistId: "PLDN15nk5uLiAyM7MbRBF1eIFC8y5vMRxI",
    playlists: [
      {
        label: "Engineering Mechanics (ME / CE)",
        playlistId: "PLDN15nk5uLiAyM7MbRBF1eIFC8y5vMRxI",
        branches: ["ME", "CE"],
      },
      {
        label: "Basic Electrical Engineering (EE / ECE / 1st Yr)",
        playlistId: "PLDN15nk5uLiCSOqr7-rUz6-GtdTAjlvul",
        branches: ["EE", "ECE", "CSE", "IT", "ME", "CE", "CHE"],
      },
    ],
    summary:
      "Popular Indian B.Tech playlists for Engineering Mechanics, Basic Electrical Engineering, and 1st/2nd-year core subjects.",
    review:
      "Clear numerical problem-solving for ME, CE, EE, and first-year MAKAUT semester exams.",
    score: 8,
    level: "Beginner",
    tags: ["ME", "CE", "EE", "Engineering Mechanics", "Basic Electrical", "MAKAUT"],
    addedAt: "2026-12-27",
  },
  {
    slug: "codewithharry-foundations",
    title: "CodeWithHarry — 100 Days of Python",
    url: "https://www.youtube.com/playlist?list=PLu0W_9lII9agwh1XjRt242xIpHhPT2llg",
    domain: "youtube.com",
    shelf: "cs-core",
    type: "Course",
    pricing: "Free",
    level: "Beginner",
    embedPlaylistId: "PLu0W_9lII9agwh1XjRt242xIpHhPT2llg",
    totalLectures: 100,
    summary:
      "100-video Hindi/English Python course from absolute basics to OOP, modules, and mini-projects.",
    review:
      "One of India's most popular free starting points for first-year engineering students learning Python.",
    score: 8,
    tags: ["Beginner Friendly", "Indian Course", "Python"],
    addedAt: "2026-12-26",
    isThisWeek: true,
  },
  {
    slug: "codewithharry-sigma-web",
    title: "CodeWithHarry — Sigma Web Development",
    url: "https://www.youtube.com/playlist?list=PLu0W_9lII9agq5TrH9XLIKQvv0iaF2X3w",
    domain: "youtube.com",
    shelf: "frontend",
    type: "Course",
    pricing: "Free",
    level: "Beginner",
    embedPlaylistId: "PLu0W_9lII9agq5TrH9XLIKQvv0iaF2X3w",
    totalLectures: 130,
    summary:
      "Complete beginner-to-project Web Development playlist covering HTML, CSS, JavaScript, Node.js, and React.",
    review:
      "Structured, practical Hindi web development series ideal for building your first full-stack sites.",
    score: 8,
    tags: ["Beginner Friendly", "Indian Course", "Web", "HTML/CSS/JS"],
    addedAt: "2026-12-27",
  },
  {
    slug: "love-babbar-dsa-playlist",
    title: "CodeHelp — Complete C++ & DSA Track",
    url: "https://www.youtube.com/playlist?list=PLDzeHZWIZsTryvtXdMr6rPh4IDexB5NIA",
    domain: "youtube.com",
    shelf: "dsa",
    type: "Course",
    pricing: "Free",
    level: "Intermediate",
    embedPlaylistId: "PLDzeHZWIZsTryvtXdMr6rPh4IDexB5NIA",
    totalLectures: 149,
    summary:
      "Structured 140+ lecture C++ & DSA placement playlist covering arrays, recursion, trees, graphs, and dynamic programming.",
    review:
      "Widely trusted by Indian engineering students for moving from basic syntax to intermediate interview problem solving.",
    score: 8,
    tags: ["DSA", "C++", "Placements", "Indian Course"],
    addedAt: "2026-12-26",
  },
  {
    slug: "mit-6824-distributed-systems",
    title: "MIT 6.824 Distributed Systems",
    url: "https://pdos.csail.mit.edu/6.824/",
    domain: "pdos.csail.mit.edu",
    shelf: "system-design",
    type: "Course",
    pricing: "Free",
    level: "Advanced",
    summary:
      "MIT's graduate-level course on fault tolerance, Raft consensus, MapReduce, Spanner, and distributed transactions.",
    review:
      "Gold-standard advanced systems engineering course with real Go labs and research papers.",
    score: 9,
    tags: ["Distributed Systems", "Raft", "Go", "MIT"],
    addedAt: "2026-12-26",
  },
  {
    slug: "apna-college-java-dsa",
    title: "Apna College — Java & DSA",
    url: "https://www.youtube.com/playlist?list=PLfqMhTWNBTe3LtFWcvwpqTkUSlB32kJop",
    domain: "youtube.com",
    shelf: "dsa",
    type: "Course",
    pricing: "Free",
    level: "Beginner",
    embedPlaylistId: "PLfqMhTWNBTe3LtFWcvwpqTkUSlB32kJop",
    totalLectures: 40,
    summary:
      "Beginner-friendly Java and foundational Data Structures & Algorithms playlist with step-by-step dry runs.",
    review:
      "One of the clearest starting points for Indian first- and second-year students learning DSA in Java.",
    score: 8,
    tags: ["Beginner Friendly", "Indian Course", "Java", "DSA"],
    addedAt: "2026-12-26",
  },
  {
    slug: "apna-college-web-dev",
    title: "Apna College — Web Development",
    url: "https://www.youtube.com/playlist?list=PLfqMhTWNBTe0PY9xunOzsP5kmYIz2Hu7i",
    domain: "youtube.com",
    shelf: "frontend",
    type: "Course",
    pricing: "Free",
    level: "Beginner",
    embedPlaylistId: "PLfqMhTWNBTe0PY9xunOzsP5kmYIz2Hu7i",
    totalLectures: 75,
    summary:
      "Complete beginner Web Development playlist covering HTML, CSS, JavaScript, and responsive layouts.",
    review:
      "Easy-to-follow web fundamentals series for students building their first portfolio and frontend projects.",
    score: 8,
    tags: ["Beginner Friendly", "Indian Course", "Frontend", "Web"],
    addedAt: "2026-12-27",
  },
  {
    slug: "campusx-100-days-ml",
    title: "CampusX — 100 Days of Machine Learning",
    url: "https://www.youtube.com/playlist?list=PLKnIA16_Rmvbr7zKYQuBfsVkjoLcJgxHH",
    domain: "youtube.com",
    shelf: "ai-ml",
    type: "Course",
    pricing: "Free",
    level: "Intermediate",
    embedPlaylistId: "PLKnIA16_Rmvbr7zKYQuBfsVkjoLcJgxHH",
    totalLectures: 100,
    summary:
      "In-depth Indian Machine Learning playlist covering math intuition, scikit-learn, feature engineering, and end-to-end ML.",
    review:
      "Best free Indian resource for moving beyond basic Python into real Machine Learning engineering.",
    score: 9,
    tags: ["Machine Learning", "Indian Course", "Python"],
    addedAt: "2026-12-26",
    isThisWeek: true,
  },
  {
    slug: "campusx-100-days-dl",
    title: "CampusX — 100 Days of Deep Learning",
    url: "https://www.youtube.com/playlist?list=PLKnIA16_RmvYuZauWaPlRTC54KxSNLtNn",
    domain: "youtube.com",
    shelf: "ai-ml",
    type: "Course",
    pricing: "Free",
    level: "Intermediate",
    embedPlaylistId: "PLKnIA16_RmvYuZauWaPlRTC54KxSNLtNn",
    totalLectures: 70,
    summary:
      "Focused Deep Learning playlist covering ANN, CNN, RNN, LSTM, and Transformers with clear math and Keras/PyTorch.",
    review:
      "Great follow-up to 100 Days of ML for mastering neural networks and deep learning architectures.",
    score: 9,
    tags: ["Deep Learning", "Neural Networks", "Indian Course"],
    addedAt: "2026-12-27",
  },
  {
    slug: "chai-aur-code-fullstack",
    title: "Chai aur Code — JavaScript",
    url: "https://www.youtube.com/playlist?list=PLu71SKxNbfoBuX3f4EOACle2y-tRC5Q37",
    domain: "youtube.com",
    shelf: "frontend",
    type: "Course",
    pricing: "Free",
    level: "Intermediate",
    embedPlaylistId: "PLu71SKxNbfoBuX3f4EOACle2y-tRC5Q37",
    totalLectures: 51,
    summary:
      "Deep-dive Hinglish JavaScript series covering closures, promises, async/await, prototypes, and DOM.",
    review:
      "Best free Hindi/Hinglish series for truly understanding JavaScript internals before jumping into frameworks.",
    score: 9,
    tags: ["JavaScript", "Frontend", "Indian Course"],
    addedAt: "2026-12-26",
  },
  {
    slug: "chai-aur-react",
    title: "Chai aur Code — React with Projects",
    url: "https://www.youtube.com/playlist?list=PLu71SKxNbfoDqgPchmvIsL4hTnJIrtige",
    domain: "youtube.com",
    shelf: "frontend",
    type: "Course",
    pricing: "Free",
    level: "Intermediate",
    embedPlaylistId: "PLu71SKxNbfoDqgPchmvIsL4hTnJIrtige",
    totalLectures: 36,
    summary:
      "Project-based React course covering hooks, Context API, React Router, Redux Toolkit, and production builds.",
    review:
      "Practical, modern React series that teaches real state management and app structure.",
    score: 9,
    tags: ["React", "Frontend", "Indian Course"],
    addedAt: "2026-12-27",
  },
  {
    slug: "chai-aur-backend",
    title: "Chai aur Code — Backend (Node & MongoDB)",
    url: "https://www.youtube.com/playlist?list=PLu71SKxNbfoBGh_8p_NS-ZAh6v7HhYqHW",
    domain: "youtube.com",
    shelf: "backend",
    type: "Course",
    pricing: "Free",
    level: "Intermediate",
    embedPlaylistId: "PLu71SKxNbfoBGh_8p_NS-ZAh6v7HhYqHW",
    totalLectures: 28,
    summary:
      "Production-grade backend engineering with Node.js, Express, MongoDB, JWT auth, and file uploads.",
    review:
      "Ideal bridge from basic Express APIs to building a real-world backend architecture.",
    score: 9,
    tags: ["Backend", "Node.js", "MongoDB", "Indian Course"],
    addedAt: "2026-12-27",
  },
  {
    slug: "swayam-plus-india",
    title: "SWAYAM Plus (GoI & IIT Madras)",
    url: "https://swayam-plus.swayam2.ac.in/",
    domain: "swayam-plus.swayam2.ac.in",
    shelf: "cs-core",
    type: "Course",
    pricing: "Free",
    level: "Beginner",
    summary:
      "Ministry of Education & IIT Madras employability portal with industry-curated courses and NCrF credit alignment.",
    review:
      "Official Government of India platform connecting college students with free industry-backed skill tracks.",
    score: 8,
    tags: ["Government of India", "IIT Madras", "Free", "Credits"],
    addedAt: "2026-12-26",
  },
  {
    slug: "infosys-springboard",
    title: "Infosys Springboard",
    url: "https://infyspringboard.onwingspan.com/",
    domain: "infyspringboard.onwingspan.com",
    shelf: "cloud-devops",
    type: "Course",
    pricing: "Free",
    level: "Beginner",
    summary:
      "Free upskilling platform with AI, Cloud, Cybersecurity, coding playgrounds, and virtual proctored certificates.",
    review:
      "Completely free for Indian students with recognized industry certificates and hands-on labs.",
    score: 8,
    tags: ["Indian Course", "Certificates", "Cloud", "AI"],
    addedAt: "2026-12-26",
  },
  {
    slug: "futureskills-prime",
    title: "FutureSkills Prime (MeitY & NASSCOM)",
    url: "https://www.futureskillsprime.in/",
    domain: "futureskillsprime.in",
    shelf: "ai-engineering",
    type: "Course",
    pricing: "Freemium",
    level: "Intermediate",
    summary:
      "MeitY & NASSCOM digital skilling hub for AI, IoT, Big Data, and Blockchain with government-backed badges.",
    review:
      "Strong intermediate career track with recognized badges and GoI incentive pathways on approved certifications.",
    score: 8,
    tags: ["NASSCOM", "MeitY", "AI", "Certifications"],
    addedAt: "2026-12-26",
  },
];

export function getResourceLevel(r: Resource): ResourceLevel {
  if (r.level) return r.level;
  const text = `${r.title} ${r.summary} ${r.tags.join(" ")}`.toLowerCase();
  if (
    text.includes("paper") ||
    text.includes("osdi") ||
    text.includes("distributed") ||
    text.includes("ddia") ||
    text.includes("kernel") ||
    text.includes("compiler") ||
    text.includes("llm serving") ||
    text.includes("flashattention") ||
    r.shelf === "ai-engineering"
  ) {
    return "Advanced";
  }
  if (
    text.includes("beginner") ||
    text.includes("cs50") ||
    text.includes("odin") ||
    text.includes("nptel") ||
    text.includes("swayam") ||
    text.includes("git") ||
    text.includes("sql") ||
    text.includes("intro") ||
    text.includes("foundations")
  ) {
    return "Beginner";
  }
  return "Intermediate";
}

export function getResourcesByShelf(shelfSlug: string): Resource[] {
  return RESOURCES.filter((r) => r.shelf === shelfSlug);
}

export function getResourceBySlug(slug: string): Resource | undefined {
  return RESOURCES.find((r) => r.slug === slug);
}

export function getThisWeekResources(): Resource[] {
  return RESOURCES.filter((r) => r.isThisWeek);
}
