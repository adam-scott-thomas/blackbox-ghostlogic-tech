import Link from "next/link";

import { auth } from "@/auth";
import { listEndpoints, listKeys, revokeKey } from "@/lib/api";
import { nsToISO, nsToRelative, shortHash } from "@/lib/format";
import { revalidatePath } from "next/cache";

export default async function DashboardPage() {
  const session = await auth();
  const token = session!.blackbox_session_token;

  const [endpoints, keys] = await Promise.all([
    listEndpoints(token),
    listKeys(token, false),
  ]);

  async function doRevoke(formData: FormData) {
    "use server";
    const kid = formData.get("key_id") as string;
    if (!kid) return;
    const s = await auth();
    await revokeKey(s!.blackbox_session_token, kid);
    revalidatePath("/dashboard");
  }

  return (
    <div className="space-y-10">
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Endpoints</h2>
          <div className="flex gap-2">
            <Link
              href="/dashboard/enroll"
              className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium hover:bg-brand-dark"
            >
              Enroll device
            </Link>
            <Link
              href="/dashboard/endpoints/new"
              className="rounded-md border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800"
            >
              + Manual
            </Link>
          </div>
        </div>
        <p className="mt-1 text-sm text-zinc-500">
          Each machine you run <code className="font-mono">logicd</code> on is
          one endpoint. Keys are scoped to (endpoint, agent).
        </p>
        <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800">
          {endpoints.length === 0 ? (
            <div className="p-6 text-sm text-zinc-500">
              No endpoints yet. Create one, then mint a key for it.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-zinc-900/40 text-left text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Platform</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {endpoints.map((e) => (
                  <tr key={e.endpoint_id} className="hover:bg-zinc-900/30">
                    <td className="px-4 py-3 font-medium">
                      <Link
                        href={`/dashboard/endpoints/${e.endpoint_id}`}
                        className="text-brand-light hover:underline"
                      >
                        {e.endpoint_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-zinc-400">
                      {e.platform ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-zinc-400">
                      {nsToISO(e.created_ns)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-500">
                      {e.endpoint_id.slice(0, 8)}…
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Agent keys</h2>
          <Link
            href="/dashboard/keys/new"
            className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium hover:bg-brand-dark"
          >
            Mint new key
          </Link>
        </div>
        <p className="mt-1 text-sm text-zinc-500">
          Bearer tokens. Plaintext is shown <em>once</em> at mint time. Keys are
          stored hashed; you cannot recover one — revoke and re-mint instead.
        </p>
        <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800">
          {keys.length === 0 ? (
            <div className="p-6 text-sm text-zinc-500">
              No active keys. Mint one to start ingesting from a daemon.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-zinc-900/40 text-left text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Prefix</th>
                  <th className="px-4 py-3">Endpoint</th>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">Allowed types</th>
                  <th className="px-4 py-3">Last seen</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {keys.map((k) => (
                  <tr key={k.key_id}>
                    <td className="px-4 py-3 font-mono text-xs">
                      {shortHash(k.key_prefix, 16)}
                    </td>
                    <td className="px-4 py-3">{k.endpoint_name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{k.agent_id}</td>
                    <td className="px-4 py-3 text-zinc-400">
                      {k.allowed_event_types.join(", ") || "any"}
                    </td>
                    <td className="px-4 py-3 text-zinc-400">
                      {nsToRelative(k.last_seen_ns)}
                    </td>
                    <td className="px-4 py-3 text-zinc-400">
                      {nsToISO(k.created_ns)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <form action={doRevoke}>
                        <input
                          type="hidden"
                          name="key_id"
                          value={k.key_id}
                        />
                        <button
                          type="submit"
                          className="rounded-md border border-red-900/60 bg-red-950/30 px-2.5 py-1 text-xs text-red-300 transition hover:bg-red-950/60"
                        >
                          Revoke
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
