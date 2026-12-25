import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getServerAuthUser } from "@/lib/owner";
import { StudentDealsClient } from "@/components/StudentDealsClient";

async function DealsGate() {
  const user = await getServerAuthUser();

  if (!user?.email || !user.isOwner) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <ShieldAlert className="mx-auto h-8 w-8 text-rose-500" />
        <h1 className="text-2xl font-semibold">Admin access required</h1>
        <p className="text-sm text-muted-foreground">
          This section is restricted to the site administrator.
        </p>
        <Link
          href="/"
          className="inline-flex rounded-full bg-surface px-5 py-2.5 text-sm font-medium shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
        >
          Back to home
        </Link>
      </div>
    );
  }

  return <StudentDealsClient />;
}

export default function StudentDealsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Checking access...
        </div>
      }
    >
      <DealsGate />
    </Suspense>
  );
}
