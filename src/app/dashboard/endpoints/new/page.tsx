import { redirect } from "next/navigation";
import Link from "next/link";

import { auth } from "@/auth";
import { createEndpoint } from "@/lib/api";

export default function NewEndpointPage() {
  async function submit(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session?.blackbox_session_token) redirect("/");

    const endpoint_name = (formData.get("endpoint_name") as string).trim();
    const platform = (formData.get("platform") as string).trim();
    if (!endpoint_name) return;
    await createEndpoint(session.blackbox_session_token, {
      endpoint_name,
      platform: platform || null,
    });
    redirect("/dashboard");
  }

  return (
    <div className="max-w-md space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="text-xs text-zinc-500 hover:text-zinc-300"
        >
          ← Back to dashboard
        </Link>
        <h2 className="mt-2 text-xl font-semibold">New endpoint</h2>
        <p className="mt-1 text-sm text-zinc-500">
          One endpoint per machine. The name should match{" "}
          <code className="font-mono">socket.gethostname()</code> on the box —
          the daemon ships its hostname as <code>endpoint_name</code>, and the
          server rejects mismatches.
        </p>
      </div>
      <form action={submit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-zinc-400">
            Endpoint name
          </label>
          <input
            type="text"
            name="endpoint_name"
            required
            placeholder="HP_Envy"
            className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-400">
            Platform <span className="text-zinc-600">(optional)</span>
          </label>
          <select
            name="platform"
            className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm"
            defaultValue=""
          >
            <option value="">—</option>
            <option value="windows">windows</option>
            <option value="macos">macos</option>
            <option value="linux">linux</option>
          </select>
        </div>
        <button
          type="submit"
          className="w-full rounded-md bg-brand px-4 py-2 text-sm font-medium hover:bg-brand-dark"
        >
          Create
        </button>
      </form>
    </div>
  );
}
