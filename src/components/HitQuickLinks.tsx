import { ArrowUpRight, Bell, BookOpen, Building2, GraduationCap } from "lucide-react";

const HIT_PORTALS = [
  {
    title: "HIT Official Website & Notices",
    subtitle: "Academic notices, circulars, and campus announcements",
    url: "https://www.hithaldia.ac.in",
    icon: Bell,
  },
  {
    title: "Aryabhatta Central Library (OPAC)",
    subtitle: "75,000+ books, journals, and digital e-resources",
    url: "https://www.hithaldia.ac.in",
    icon: BookOpen,
  },
  {
    title: "NPTEL / SWAYAM Credit Courses",
    subtitle: "4 / 8 / 12-week IIT courses for MAKAUT Honours & MAR",
    url: "https://onlinecourses.nptel.ac.in",
    icon: GraduationCap,
  },
  {
    title: "MAKAUT Exam & Form Portal",
    subtitle: "Exam schedules, admit cards, and semester results",
    url: "https://makautexam.net",
    icon: Building2,
  },
];

export function HitQuickLinks() {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
          HIT Official Portals &amp; Campus Links
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Direct bookmarks for notices, central library, NPTEL credits, and
          exam forms.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {HIT_PORTALS.map((portal) => {
          const Icon = portal.icon;
          return (
            <a
              key={portal.title}
              href={portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-surface group flex flex-col justify-between rounded-2xl p-4"
            >
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-surface-2 text-brand-text">
                    <Icon className="h-4 w-4" />
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-faint group-hover:text-foreground transition-colors" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  {portal.title}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {portal.subtitle}
                </p>
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}
