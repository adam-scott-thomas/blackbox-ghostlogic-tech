import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { mintEnrollmentToken } from "@/lib/api";
import { nsToISO } from "@/lib/format";

export default async function EnrollTokenPage({
  searchParams,
}: {
  searchParams: { token?: string; expires?: string };
}) {
  async function submit(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session?.blackbox_session_token) redirect("/");
    const hint = (formData.get("endpoint_name_hint") as string).trim();
    const r = await mintEnrollmentToken(session.blackbox_session_token, {
      endpoint_name_hint: hint || null,
    });
    redirect(
      `/dashboard/enroll?token=${encodeURIComponent(r.token)}&expires=${r.expires_ns}`,
    );
  }

  const token = searchParams.token;
  const expires = searchParams.expires
    ? Number.parseInt(searchParams.expires, 10)
    : null;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/dashboard" className="text-xs text-zinc-500 hover:text-zinc-300">
          ← Back to dashboard
        </Link>
        <h2 className="mt-2 text-xl font-semibold">Enroll a device</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Mint a one-shot enrollment token, paste it into{" "}
          <code className="font-mono">logicd enroll --token …</code> on the
          device. The daemon trades the token for a scoped agent key, writes
          a locked config, and starts shipping.
        </p>
      </div>

      {token ? (
        <div className="space-y-4 rounded-xl border border-amber-900/60 bg-amber-950/20 p-5">
          <div>
            <p className="text-sm font-medium text-amber-200">
              Copy this token now — single-use, expires{" "}
              {expires ? nsToISO(expires) : "in 24 hours"}.
            </p>
          </div>
          <code className="block break-all rounded-md border border-amber-900/40 bg-black px-3 py-3 font-mono text-sm text-amber-100">
            {token}
          </code>
          <div className="rounded-md border border-zinc-800 bg-black/40 p-3">
            <p className="text-xs uppercase tracking-wide text-zinc-500">
              On the device:
            </p>
            <pre className="mt-2 overflow-x-auto text-xs leading-relaxed text-zinc-200">
              <code>{`pip install ghostlogic-agent-watchdog
logicd enroll --token ${token}
logicd run --config <path-it-prints>`}</code>
            </pre>
          </div>
          <Link
            href="/dashboard"
            className="inline-block rounded-md bg-amber-700 px-4 py-2 text-sm font-medium text-amber-50 hover:bg-amber-600"
          >
            Done — back to dashboard
          </Link>
        </div>
      ) : (
        <form action={submit} className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <div>
            <label className="block text-xs font-medium text-zinc-400">
              Endpoint name hint <span className="text-zinc-600">(optional)</span>
            </label>
            <input
              type="text"
              name="endpoint_name_hint"
              placeholder="HP_Envy"
              className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-sm"
            />
            <p className="mt-1 text-xs text-zinc-500">
              The daemon defaults to <code className="font-mono">socket.gethostname()</code>.
              Override here if you want a friendlier display name.
            </p>
          </div>
          <button
            type="submit"
            className="rounded-md bg-brand px-4 py-2 text-sm font-medium hover:bg-brand-dark"
          >
            Mint enrollment token
          </button>
        </form>
      )}
    </div>
  );
}
