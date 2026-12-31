import makautBtechPyqs from "./makaut-btech-pyqs.json";
import hitDrivePyqs from "./hit-drive-pyqs.json";

export type HitBranch = "CSE" | "IT" | "AIML" | "ECE" | "CHE" | "EE" | "ME" | "CE";

export const SNU_BRANCHES = ["CSE", "AIML", "CS", "CSBS", "AIDS", "ECE"] as const;

export interface PyqPaper {
  id: string;
  code: string;
  subject: string;
  branch: HitBranch | "Common" | (string & {});
  semester: number;
  years: string;
  url: string;
  resourceSlug?: string;
  updatedAt: string;
  scope?: "hit" | "snu" | "makaut";
  college?: string;
}

export interface DepartmentHub {
  branch: HitBranch;
  fullName: string;
  portalUrl: string;
  portalLabel: string;
  notesNote: string;
  recommendedSlugs: string[];
}

export const HIT_BRANCHES: HitBranch[] = [
  "CSE",
  "IT",
  "AIML",
  "ECE",
  "CHE",
  "EE",
  "ME",
  "CE",
];

export const DEPARTMENT_HUBS: Record<HitBranch, DepartmentHub> = {
  CSE: {
    branch: "CSE",
    fullName: "Computer Science & Engineering",
    portalUrl: "https://hitcse.in/2025-26/",
    portalLabel: "hitcse.in (Direct PDFs)",
    notesNote: "Public Sem 3–8 PYQ PDFs + study materials hosted on hitcse.in.",
    recommendedSlugs: [
      "gate-smashers-cs",
      "pw-semester-wallah",
      "gajendra-purohit-maths",
      "striver-a2z-dsa-sheet",
      "ostep",
      "sqlbolt",
    ],
  },
  IT: {
    branch: "IT",
    fullName: "Information Technology",
    portalUrl: "https://www.hithaldia.ac.in",
    portalLabel: "hithaldia.ac.in · IT Dept",
    notesNote: "Core CS/IT subjects share Sem 3–7 bundles with CSE on hitcse.in; add IT-specific Drive links via + Add PYQ.",
    recommendedSlugs: [
      "gate-smashers-cs",
      "pw-semester-wallah",
      "gajendra-purohit-maths",
      "full-stack-open",
      "striver-a2z-dsa-sheet",
      "nptel-swayam-moocs",
    ],
  },
  AIML: {
    branch: "AIML",
    fullName: "CSE (AI & Machine Learning)",
    portalUrl: "https://hitcse.in/2025-26/",
    portalLabel: "hitcse.in (Shared CSE/AI)",
    notesNote: "Foundational CS papers align with CSE Sem 3–6; paired with AI/ML core tracks.",
    recommendedSlugs: [
      "gate-smashers-cs",
      "pw-semester-wallah",
      "gajendra-purohit-maths",
      "karpathy-neural-networks-zero-to-hero",
      "3blue1brown-neural-networks",
      "nptel-swayam-moocs",
    ],
  },
  ECE: {
    branch: "ECE",
    fullName: "Electronics & Communication Engg.",
    portalUrl: "https://ecehithaldia.in/",
    portalLabel: "ecehithaldia.in",
    notesNote: "Syllabus, lab manuals & demo question bank on ecehithaldia.in + shared 5th Sem paper on hitcse.in.",
    recommendedSlugs: [
      "neso-digital-ece",
      "tikles-academy-core",
      "gajendra-purohit-maths",
      "gate-smashers-cs",
      "nand2tetris",
      "nptel-swayam-moocs",
    ],
  },
  CHE: {
    branch: "CHE",
    fullName: "Chemical Engineering",
    portalUrl: "https://hitche.in/study-material/",
    portalLabel: "hitche.in/study-material",
    notesNote: "Official faculty lecture videos & courseware on hitche.in; use + Add PYQ to attach Drive/PDF sets.",
    recommendedSlugs: [
      "gajendra-purohit-maths",
      "pw-semester-wallah",
      "nptel-swayam-moocs",
      "makaut-pyq-archive",
    ],
  },
  EE: {
    branch: "EE",
    fullName: "Electrical Engineering",
    portalUrl: "https://www.hithaldia.ac.in",
    portalLabel: "hithaldia.ac.in · EE Dept",
    notesNote: "NPTEL Electrical & Control Systems courses + MAKAUT syllabus archive.",
    recommendedSlugs: [
      "tikles-academy-core",
      "neso-digital-ece",
      "gajendra-purohit-maths",
      "pw-semester-wallah",
      "nptel-swayam-moocs",
      "makaut-pyq-archive",
    ],
  },
  ME: {
    branch: "ME",
    fullName: "Mechanical Engineering",
    portalUrl: "https://www.hithaldia.ac.in",
    portalLabel: "hithaldia.ac.in · ME Dept",
    notesNote: "NPTEL Thermodynamics, Fluid & Design courses + MAKAUT syllabus archive.",
    recommendedSlugs: [
      "tikles-academy-core",
      "gajendra-purohit-maths",
      "pw-semester-wallah",
      "nptel-swayam-moocs",
      "makaut-pyq-archive",
    ],
  },
  CE: {
    branch: "CE",
    fullName: "Civil Engineering",
    portalUrl: "https://www.hithaldia.ac.in",
    portalLabel: "hithaldia.ac.in · CE Dept",
    notesNote: "NPTEL Structural & Geotechnical courses + MAKAUT syllabus archive.",
    recommendedSlugs: [
      "jaipal-vishwakarma-maths",
      "tikles-academy-core",
      "gajendra-purohit-maths",
      "nptel-swayam-moocs",
      "makaut-pyq-archive",
    ],
  },
};

export const MAKAUT_PYQS: PyqPaper[] = [
  ...(makautBtechPyqs as PyqPaper[]),
  {
    id: "makaut-com-archive",
    code: "MAKAUT-COM",
    subject: "MAKAUT.com B.Tech Past Question Papers Archive (3+ Years)",
    branch: "Common",
    semester: 3,
    years: "2018 – 2025",
    url: "https://www.makaut.com/",
    updatedAt: "2026-12-27",
    scope: "makaut",
  },
  {
    id: "makaut-syllabus-official",
    code: "MAKAUT-SYL",
    subject: "MAKAUT Official B.Tech Syllabus PDFs (AICTE / NEP)",
    branch: "Common",
    semester: 1,
    years: "2020 – 2026",
    url: "https://makautexam.net/aicte_details_UG.html",
    updatedAt: "2026-12-27",
    scope: "makaut",
  },
];

export const HIT_PYQS: PyqPaper[] = hitDrivePyqs as PyqPaper[];
