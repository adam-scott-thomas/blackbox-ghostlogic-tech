import { redirect } from "next/navigation";

import { auth, signIn } from "@/auth";

export default async function LandingPage({
  searchParams,
}: {
  searchParams: { redirect_to?: string };
}) {
  const session = await auth();
  if (session?.blackbox_session_token) {
    redirect(searchParams.redirect_to ?? "/dashboard");
  }

  async function signInWithGoogle() {
    "use server";
    await signIn("google", {
      redirectTo: searchParams.redirect_to ?? "/dashboard",
    });
  }
  async function signInWithGitHub() {
    "use server";
    await signIn("github", {
      redirectTo: searchParams.redirect_to ?? "/dashboard",
    });
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">
            <span className="text-brand-light">GhostLogic</span> Blackbox
          </h1>
          <p className="mt-3 text-sm text-zinc-400">
            Forensic capture for AI-agent coding sessions. Mint a scoped key,
            paste it into <code className="font-mono text-zinc-300">logicd</code>,
            and your sessions ship to a hash-chained audit trail you control.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-6">
          <form action={signInWithGoogle}>
            <button
              type="submit"
              className="w-full rounded-md bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100"
            >
              Continue with Google
            </button>
          </form>
          <form action={signInWithGitHub}>
            <button
              type="submit"
              className="w-full rounded-md bg-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-zinc-700"
            >
              Continue with GitHub
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-zinc-500">
          By signing in, you agree to keep your forensic chain. Apache-2.0.
        </p>
      </div>
    </main>
  );
}
