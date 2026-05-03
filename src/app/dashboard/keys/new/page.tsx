import { redirect } from "next/navigation";
import Link from "next/link";

import { auth } from "@/auth";
import { listEndpoints, mintKey } from "@/lib/api";
import { MintKeyForm } from "./MintForm";

export default async function NewKeyPage({
  searchParams,
}: {
  searchParams: { minted?: string };
}) {
  const session = await auth();
  const token = session!.blackbox_session_token;
  const endpoints = await listEndpoints(token);

  if (endpoints.length === 0) {
    return (
      <div className="max-w-md space-y-4">
        <Link
          href="/dashboard"
          className="text-xs text-zinc-500 hover:text-zinc-300"
        >
          ← Back to dashboard
        </Link>
        <p className="text-sm text-zinc-400">
          You need at least one endpoint before you can mint a key.{" "}
          <Link
            href="/dashboard/endpoints/new"
            className="text-brand-light hover:underline"
          >
            Create one →
          </Link>
        </p>
      </div>
    );
  }

  async function submit(formData: FormData) {
    "use server";
    const s = await auth();
    if (!s?.blackbox_session_token) redirect("/");
    const endpoint_id = formData.get("endpoint_id") as string;
    const agent_id = (formData.get("agent_id") as string).trim() || "logicd";
    const types = (formData.get("allowed_event_types") as string)
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const r = await mintKey(s.blackbox_session_token, {
      endpoint_id,
      agent_id,
      allowed_event_types: types.length ? types : ["tool_event"],
    });
    // Redirect to a one-time-display query string. Plaintext is in URL ONLY
    // here, on the user's own browser, on a server-rendered page that's
    // never cached. After the user navigates away it's gone forever.
    redirect(
      `/dashboard/keys/new?minted=${encodeURIComponent(r.plaintext_key)}`,
    );
  }

  const minted = searchParams.minted;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="text-xs text-zinc-500 hover:text-zinc-300"
        >
          ← Back to dashboard
        </Link>
        <h2 className="mt-2 text-xl font-semibold">Mint agent key</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Returns a bearer token bound to (endpoint, agent, allowed event
          types). The plaintext is displayed exactly once.
        </p>
      </div>

      {minted ? (
        <div className="space-y-4 rounded-xl border border-amber-900/60 bg-amber-950/20 p-5">
          <div>
            <p className="text-sm font-medium text-amber-200">
              Copy this now — it will not be shown again.
            </p>
            <p className="mt-1 text-xs text-amber-300/70">
              Store in 1Password (or your secret manager). Paste into{" "}
              <code className="font-mono">logicd install</code> when prompted
              for an API key.
            </p>
          </div>
          <code className="block break-all rounded-md border border-amber-900/40 bg-black px-3 py-3 font-mono text-sm text-amber-100">
            {minted}
          </code>
          <Link
            href="/dashboard"
            className="inline-block rounded-md bg-amber-700 px-4 py-2 text-sm font-medium text-amber-50 hover:bg-amber-600"
          >
            Done — go to dashboard
          </Link>
        </div>
      ) : (
        <MintKeyForm action={submit} endpoints={endpoints} />
      )}
    </div>
  );
}
