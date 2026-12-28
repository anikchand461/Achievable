export type Region =
  | "Online"
  | "India"
  | "USA"
  | "Canada"
  | "Europe"
  | "Asia-Pacific";

export interface Hackathon {
  id: string;
  title: string;
  organizer: string;
  location: string;
  region: Region;
  deadlineIso: string;
  deadlineLabel: string;
  url: string;
  thumbnailUrl?: string;
  tags: string[];
}

export interface Program {
  id: string;
  title: string;
  organizer: string;
  mode: string;
  status: "Applications open" | "Opens soon" | "Seasonal";
  timeline: string;
  stipend: string;
  description: string;
  url: string;
}

export function getHackathonStatus(
  deadlineIso: string,
  now: Date = new Date()
): { label: string; isUrgent: boolean; isExpired: boolean; daysLeft: number } {
  const deadline = new Date(deadlineIso);
  const diffMs = deadline.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs <= 0) {
    return { label: "Ended", isUrgent: false, isExpired: true, daysLeft: 0 };
  }
  if (daysLeft <= 1) {
    return { label: "Closes today", isUrgent: true, isExpired: false, daysLeft: 1 };
  }
  if (daysLeft <= 7) {
    return {
      label: `${daysLeft} days left`,
      isUrgent: true,
      isExpired: false,
      daysLeft,
    };
  }
  return {
    label: `${daysLeft} days left`,
    isUrgent: false,
    isExpired: false,
    daysLeft,
  };
}

export const HACKATHONS: Hackathon[] = [
  {
    id: "beachhack-8",
    title: "BeachHack Season 8",
    organizer: "Christ College of Engineering",
    location: "Thrissur, India",
    region: "India",
    deadlineIso: "2026-12-25T23:59:00+05:30",
    deadlineLabel: "Fri, 25 Dec 2026, 11:59 pm IST",
    url: "https://www.beachhack.in",
    tags: ["In-person", "24h", "Students"],
  },
  {
    id: "slay-hacks-2026",
    title: "SLAY HACKS 2026",
    organizer: "Devpost Community",
    location: "Online",
    region: "Online",
    deadlineIso: "2026-12-26T03:30:00+05:30",
    deadlineLabel: "Sat, 26 Dec 2026, 3:30 am IST",
    url: "https://slayy-hacks.devpost.com/",
    tags: ["Online", "Global", "AI"],
  },
  {
    id: "dataforge-esummit",
    title: "DataForge (E-Summit 2027)",
    organizer: "IIT Roorkee",
    location: "Roorkee, India",
    region: "India",
    deadlineIso: "2026-12-27T23:59:00+05:30",
    deadlineLabel: "Sun, 27 Dec 2026, 11:59 pm IST",
    url: "https://www.esummit.in/",
    tags: ["Data & ML", "Campus", "Prizes"],
  },
  {
    id: "uofthacks-14",
    title: "UofTHacks 14",
    organizer: "University of Toronto",
    location: "Toronto, Canada",
    region: "Canada",
    deadlineIso: "2027-01-04T23:59:00-05:00",
    deadlineLabel: "Mon, 4 Jan 2027, 11:59 pm EST",
    url: "https://uofthacks.com",
    tags: ["In-person", "Hardware", "Web"],
  },
  {
    id: "nus-hacknroll",
    title: "Hack&Roll 2027",
    organizer: "NUS Hackers",
    location: "Singapore",
    region: "Asia-Pacific",
    deadlineIso: "2027-01-07T23:59:00+08:00",
    deadlineLabel: "Thu, 7 Jan 2027, 11:59 pm SGT",
    url: "https://hacknroll.nushackers.org",
    tags: ["Asia-Pacific", "24h", "Open"],
  },
  {
    id: "kshitij-iit-kgp",
    title: "Kshitij (IIT Kharagpur) Tech & Hack Events",
    organizer: "IIT Kharagpur",
    location: "Kharagpur, West Bengal (~2h from Haldia)",
    region: "India",
    deadlineIso: "2027-01-12T23:59:00+05:30",
    deadlineLabel: "Tue, 12 Jan 2027, 11:59 pm IST",
    url: "https://ktj.in",
    tags: ["West Bengal", "In-person", "Flagship"],
  },
  {
    id: "srijan-jadavpur",
    title: "Srijan (Jadavpur University) Coding & Hacks",
    organizer: "Jadavpur University",
    location: "Kolkata, West Bengal",
    region: "India",
    deadlineIso: "2027-01-25T23:59:00+05:30",
    deadlineLabel: "Mon, 25 Jan 2027, 11:59 pm IST",
    url: "https://www.srijanju.in",
    tags: ["Kolkata", "West Bengal", "Students"],
  },
  {
    id: "treehacks-2027",
    title: "TreeHacks 2027",
    organizer: "Stanford University",
    location: "Stanford, CA",
    region: "USA",
    deadlineIso: "2027-01-10T23:59:00-08:00",
    deadlineLabel: "Sun, 10 Jan 2027, 11:59 pm PST",
    url: "https://treehacks.com",
    tags: ["In-person", "Travel grants", "Flagship"],
  },
  {
    id: "ethglobal-agentic",
    title: "ETHGlobal Agentic Build",
    organizer: "ETHGlobal",
    location: "Online",
    region: "Online",
    deadlineIso: "2027-01-15T23:59:00Z",
    deadlineLabel: "Fri, 15 Jan 2027, 11:59 pm UTC",
    url: "https://ethglobal.com/events",
    tags: ["Online", "Agents", "Web3"],
  },
  {
    id: "junction-winter",
    title: "Junction Europe Sprint",
    organizer: "Junction",
    location: "Helsinki, Finland",
    region: "Europe",
    deadlineIso: "2027-01-20T23:59:00+02:00",
    deadlineLabel: "Wed, 20 Jan 2027, 11:59 pm EET",
    url: "https://hackjunction.com",
    tags: ["Europe", "DeepTech", "In-person"],
  },
];

export const PROGRAMS: Program[] = [
  {
    id: "winter-of-code-6",
    title: "Winter of Code 6.0",
    organizer: "GDG on Campus & Devfolio",
    mode: "Online · Devfolio",
    status: "Applications open",
    timeline: "Dec – Feb",
    stipend: "Swag & Mentorship",
    description:
      "Beginner-friendly open-source mentorship program connecting students with curated OSS orgs over winter break.",
    url: "https://devfolio.co",
  },
  {
    id: "gsoc-2027",
    title: "Google Summer of Code (GSoC)",
    organizer: "Google Open Source",
    mode: "Online · Global",
    status: "Opens soon",
    timeline: "Org list Feb · Student apps Mar–Apr",
    stipend: "$1,500 – $6,000",
    description:
      "12+ week paid open-source coding program. Start picking an org and merging PRs in December–January.",
    url: "https://summerofcode.withgoogle.com",
  },
  {
    id: "lfx-mentorship",
    title: "LFX Mentorship (Spring Term)",
    organizer: "Linux Foundation / CNCF",
    mode: "Online · Global",
    status: "Opens soon",
    timeline: "Spring apps open Jan–Feb",
    stipend: "$3,000 – $6,600",
    description:
      "Work directly with Kubernetes, Prometheus, Meshery, and CNCF maintainers on production cloud-native codebases.",
    url: "https://mentorship.lfx.linuxfoundation.org",
  },
  {
    id: "outreachy",
    title: "Outreachy Internships",
    organizer: "Software Freedom Conservancy",
    mode: "Online · Remote",
    status: "Seasonal",
    timeline: "May & Dec cohorts",
    stipend: "$7,000",
    description:
      "Paid remote internships in open source and open science for people subject to systemic bias and underrepresented groups.",
    url: "https://www.outreachy.org",
  },
  {
    id: "mlh-fellowship",
    title: "MLH Fellowship",
    organizer: "Major League Hacking",
    mode: "Online · Global",
    status: "Applications open",
    timeline: "Spring, Summer & Fall",
    stipend: "Need-based stipend",
    description:
      "12-week remote externship alternative where fellows contribute to major open-source projects in small pods.",
    url: "https://fellowship.mlh.io",
  },
];
