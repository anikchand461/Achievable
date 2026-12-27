export interface FeatureAnnouncementLink {
  label: string;
  href: string;
}

export interface FeatureAnnouncement {
  /** Unique identifier; bump this whenever a new feature is added so returning users see the update once. */
  id: string;
  badge: string;
  title: string;
  message: string;
  links: FeatureAnnouncementLink[];
}

/**
 * Add new feature releases at the top of this list.
 * The first entry is automatically displayed below the welcome message.
 */
export const FEATURE_ANNOUNCEMENTS: FeatureAnnouncement[] = [
  {
    id: "2026-12-library-sgpa-cheatsheets",
    badge: "New Features",
    title: "Engineering Library, SGPA Tracker & Cheat Sheets are live",
    message:
      "Explore free DOAB & Open Library books with Virtual Labs, calculate your SGPA/CGPA, browse 15+ cheat sheets, check the Research Desk, or unwind in the Fun Zone.",
    links: [
      { label: "Engineering Library", href: "/library" },
      { label: "SGPA Tracker", href: "/sgpa" },
      { label: "Cheat Sheets", href: "/cheatsheets" },
      { label: "Research Desk", href: "/research" },
      { label: "Fun Zone", href: "/fun" },
    ],
  },
];

export const LATEST_FEATURE_ANNOUNCEMENT: FeatureAnnouncement | null =
  FEATURE_ANNOUNCEMENTS[0] ?? null;
