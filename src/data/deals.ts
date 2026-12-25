export type DealCategory =
  | "AI tools"
  | "Code & cloud"
  | "Design"
  | "Courses & productivity"
  | "Food"
  | "Shopping"
  | "Travel"
  | "Music & video";

export interface StudentDeal {
  id: string;
  provider: string;
  title: string;
  category: DealCategory;
  badge: string;
  isFree: boolean;
  region: "Worldwide" | "India" | "USA" | "UK & EU";
  summary: string;
  url: string;
}

export const DEAL_CATEGORIES: DealCategory[] = [
  "AI tools",
  "Code & cloud",
  "Design",
  "Courses & productivity",
  "Food",
  "Shopping",
  "Travel",
  "Music & video",
];

export const STUDENT_DEALS: StudentDeal[] = [
  {
    id: "google-ai-plus",
    provider: "Google",
    title: "Google AI Plus student plan",
    category: "AI tools",
    badge: "Free for 1 year",
    isFree: true,
    region: "Worldwide",
    summary: "Gemini Advanced, NotebookLM Plus, and 2 TB Google One storage for verified students.",
    url: "https://one.google.com",
  },
  {
    id: "github-student-pack",
    provider: "GitHub",
    title: "GitHub Student Developer Pack",
    category: "Code & cloud",
    badge: "Free",
    isFree: true,
    region: "Worldwide",
    summary: "Free GitHub Pro, Copilot, DigitalOcean credits, Namecheap domain, Frontend Masters, and 70+ partner offers.",
    url: "https://education.github.com/pack",
  },
  {
    id: "figma-education",
    provider: "Figma",
    title: "Figma for Education",
    category: "Design",
    badge: "Free",
    isFree: true,
    region: "Worldwide",
    summary: "Figma Professional, FigJam, and Dev Mode completely free for verified students and educators.",
    url: "https://www.figma.com/education/",
  },
  {
    id: "spotify-student",
    provider: "Spotify",
    title: "Spotify Premium Student",
    category: "Music & video",
    badge: "Student price",
    isFree: false,
    region: "Worldwide",
    summary: "Half-price Premium Individual for college students with SheerID verification.",
    url: "https://www.spotify.com/student/",
  },
  {
    id: "jetbrains-student",
    provider: "JetBrains",
    title: "JetBrains All Products Pack",
    category: "Code & cloud",
    badge: "Free",
    isFree: true,
    region: "Worldwide",
    summary: "IntelliJ IDEA Ultimate, PyCharm Pro, WebStorm, CLion, and DataGrip free with .edu or ISIC.",
    url: "https://www.jetbrains.com/community/education/",
  },
  {
    id: "cursor-student",
    provider: "Perplexity / AI",
    title: "Perplexity Pro Student Discount",
    category: "AI tools",
    badge: "Student price",
    isFree: false,
    region: "Worldwide",
    summary: "Discounted Pro access for deep research, citations, and multi-model switching.",
    url: "https://www.perplexity.ai",
  },
  {
    id: "notion-plus",
    provider: "Notion",
    title: "Notion Plus for Students",
    category: "Courses & productivity",
    badge: "Free",
    isFree: true,
    region: "Worldwide",
    summary: "Unlimited blocks, file uploads, and 30-day version history free with an academic email.",
    url: "https://www.notion.so/product/notion-for-education",
  },
  {
    id: "azure-students",
    provider: "Microsoft",
    title: "Azure for Students",
    category: "Code & cloud",
    badge: "Free $100 credit",
    isFree: true,
    region: "Worldwide",
    summary: "$100 in Azure credits + free tier VMs and databases with no credit card required.",
    url: "https://azure.microsoft.com/en-us/free/students/",
  },
  {
    id: "canva-campus",
    provider: "Canva",
    title: "Canva for Campus / Education",
    category: "Design",
    badge: "Free",
    isFree: true,
    region: "Worldwide",
    summary: "Templates, brand kits, and presentation tools for university clubs and student projects.",
    url: "https://www.canva.com/education/",
  },
  {
    id: "apple-music-student",
    provider: "Apple",
    title: "Apple Music Student + Apple TV+",
    category: "Music & video",
    badge: "Student price",
    isFree: false,
    region: "Worldwide",
    summary: "Discounted Apple Music subscription that bundles Apple TV+ at no extra charge.",
    url: "https://www.apple.com/apple-music/",
  },
  {
    id: "amazon-prime-student",
    provider: "Amazon",
    title: "Prime Student (6-month trial + 50% off)",
    category: "Shopping",
    badge: "Student price",
    isFree: false,
    region: "USA",
    summary: "6-month free trial then half-off Prime shipping, Prime Video, and student exclusives.",
    url: "https://www.amazon.com/amazonprime",
  },
  {
    id: "student-universe",
    provider: "StudentUniverse",
    title: "Student flight & rail fares",
    category: "Travel",
    badge: "Student price",
    isFree: false,
    region: "Worldwide",
    summary: "Verified student airfares and flexible change policies on major international carriers.",
    url: "https://www.studentuniverse.com",
  },
  {
    id: "youtube-premium-student-india",
    provider: "YouTube",
    title: "YouTube Premium Student (India)",
    category: "Music & video",
    badge: "Student price",
    isFree: false,
    region: "India",
    summary: "Ad-free YouTube + YouTube Music at student pricing (~₹89/mo) with SheerID college ID verification (works with HIT ID).",
    url: "https://www.youtube.com/premium/student",
  },
  {
    id: "unidays-food",
    provider: "UNiDAYS / Campus Perks",
    title: "Student meal & coffee discounts",
    category: "Food",
    badge: "Student price",
    isFree: false,
    region: "India",
    summary: "10–25% off partner cafes, quick-service restaurants, and delivery passes with student ID.",
    url: "https://www.myunidays.com",
  },
];
