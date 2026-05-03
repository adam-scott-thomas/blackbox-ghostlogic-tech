import Link from "next/link";
import { redirect } from "next/navigation";

import { auth, signOut } from "@/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.blackbox_session_token) redirect("/");

  async function doSignOut() {
    "use server";
    // Best-effort revoke on Blackbox side. The Auth.js cookie clears
    // regardless; the server-side revocation is a forensic event.
    try {
      const { logout } = await import("@/lib/api");
      await logout(session!.blackbox_session_token);
    } catch (err) {
      console.error("[dashboard] Blackbox logout failed:", err);
    }
    await signOut({ redirectTo: "/" });
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-800 bg-zinc-950/60 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <Link href="/dashboard" className="font-bold tracking-tight">
            <span className="text-brand-light">GhostLogic</span>
            <span className="ml-1 text-zinc-300">Blackbox</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/dashboard" className="text-zinc-300 hover:text-white">
              Dashboard
            </Link>
            <Link
              href="/dashboard/audit"
              className="text-zinc-300 hover:text-white"
            >
              Audit
            </Link>
            <span className="text-xs text-zinc-500">{session.user.email}</span>
            <form action={doSignOut}>
              <button
                type="submit"
                className="rounded-md border border-zinc-700 px-3 py-1 text-xs text-zinc-300 transition hover:bg-zinc-800"
              >
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
