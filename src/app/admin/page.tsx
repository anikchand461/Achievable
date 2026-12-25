import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { AdminClient } from "@/components/AdminClient";
import { getServerAuthUser } from "@/lib/owner";

async function AdminGate() {
  const adminConfigured = Boolean(process.env.ADMIN_EMAIL?.trim());

  if (!adminConfigured) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-500" />
        <h1 className="text-2xl font-semibold">Owner email not configured</h1>
        <p className="text-sm text-muted-foreground">
          Add <code className="font-mono text-xs">ADMIN_EMAIL=your-email@gmail.com</code>{" "}
          to <code className="font-mono text-xs">.env.local</code> (or your
          hosting environment variables) to unlock owner access.
        </p>
      </div>
    );
  }

  const user = await getServerAuthUser();

  if (!user?.email) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <ShieldAlert className="mx-auto h-8 w-8 text-brand-text" />
        <h1 className="text-2xl font-semibold">Owner sign-in required</h1>
        <p className="text-sm text-muted-foreground">
          Sign in with your owner Google account to access the admin dashboard.
        </p>
        <Link
          href="/login"
          className="inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Sign in with Google
        </Link>
      </div>
    );
  }

  if (!user.isOwner) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <ShieldAlert className="mx-auto h-8 w-8 text-rose-500" />
        <h1 className="text-2xl font-semibold">Access restricted</h1>
        <p className="text-sm text-muted-foreground">
          Signed in as <code className="font-mono text-xs">{user.email}</code>,
          which is not authorized for owner controls.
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

  return <AdminClient />;
}

export default function AdminQueuePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-muted-foreground">
          Checking owner access...
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}
