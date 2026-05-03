import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import {
  BlackboxApiError,
  getEndpoint,
  getEndpointEvents,
  revokeKey,
  verifyAudit,
} from "@/lib/api";
import { nsToISO, nsToRelative, shortHash } from "@/lib/format";

export default async function EndpointDetailPage({
  params,
}: {
  params: { endpointId: string };
}) {
  const session = await auth();
  const token = session!.blackbox_session_token;
  const endpointId = params.endpointId;

  let detail: Awaited<ReturnType<typeof getEndpoint>>;
  try {
    detail = await getEndpoint(token, endpointId);
  } catch (e) {
    if (e instanceof BlackboxApiError && e.status === 404) notFound();
    throw e;
  }

  const [events, audit] = await Promise.all([
    getEndpointEvents(token, endpointId, 50),
    verifyAudit(token),
  ]);

  const activeKey = detail.keys.find((k) => k.revoked_ns === null);
  const fallbackLastSeen = Math.max(
    ...detail.keys.map((k) => k.last_seen_ns ?? 0),
    0,
  );
  const lastSeenNs =
    activeKey?.last_seen_ns ?? (fallbackLastSeen > 0 ? fallbackLastSeen : null);

  async function doRevoke(formData: FormData) {
    "use server";
    const kid = formData.get("key_id") as string;
    if (!kid) return;
    const s = await auth();
    if (!s?.blackbox_session_token) redirect("/");
    await revokeKey(s.blackbox_session_token, kid);
    revalidatePath(`/dashboard/endpoints/${endpointId}`);
  }

  return (
    <div className="space-y-8">
      <div>
        <Link href="/dashboard" className="text-xs text-zinc-500 hover:text-zinc-300">
          ← All endpoints
        </Link>
        <h2 className="mt-2 text-2xl font-semibold">
          {detail.endpoint.endpoint_name}
        </h2>
        <p className="mt-1 text-xs text-zinc-500 font-mono">
          endpoint_id: {endpointId}
        </p>
      </div>

      {/* Status panel */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="hostname" value={detail.endpoint.endpoint_name} mono />
        <Stat label="platform" value={detail.endpoint.platform ?? "—"} />
        <Stat
          label="last seen"
          value={lastSeenNs ? nsToRelative(lastSeenNs) : "never"}
        />
        <Stat
          label="status"
          value={
            activeKey
              ? lastSeenNs && Date.now() - Math.floor(lastSeenNs / 1_000_000) < 5 * 60_000
                ? "active"
                : "idle"
              : "no active key"
          }
          tone={activeKey ? "ok" : "warn"}
        />
      </div>

      {/* Audit chain status */}
      <div
        className={`rounded-xl border p-4 ${
          audit.valid
            ? "border-emerald-900/60 bg-emerald-950/20"
            : "border-red-900/60 bg-red-950/20"
        }`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              audit.valid ? "bg-emerald-400" : "bg-red-400"
            }`}
          />
          <span className="text-sm font-medium">
            Account-wide audit chain: {audit.valid ? "VALID" : "BROKEN"}
          </span>
          <span className="ml-auto text-xs text-zinc-400">
            head_seq <span className="font-mono">{audit.head_seq}</span> ·{" "}
            head <span className="font-mono">{shortHash(audit.head_hash, 12)}</span>
          </span>
        </div>
      </div>

      {/* Keys */}
      <section>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">
          Agent keys
        </h3>
        <div className="mt-2 overflow-hidden rounded-xl border border-zinc-800">
          {detail.keys.length === 0 ? (
            <div className="p-4 text-sm text-zinc-500">No keys yet.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-zinc-900/40 text-left text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-2">Prefix</th>
                  <th className="px-4 py-2">Agent</th>
                  <th className="px-4 py-2">Allowed</th>
                  <th className="px-4 py-2">Created</th>
                  <th className="px-4 py-2">Last seen</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {detail.keys.map((k) => {
                  const revoked = k.revoked_ns !== null;
                  return (
                    <tr key={k.key_id}>
                      <td className="px-4 py-2 font-mono text-xs">
                        {shortHash(k.key_prefix, 16)}
                      </td>
                      <td className="px-4 py-2 font-mono text-xs">{k.agent_id}</td>
                      <td className="px-4 py-2 text-zinc-400">
                        {k.allowed_event_types.join(", ") || "any"}
                      </td>
                      <td className="px-4 py-2 text-zinc-400">
                        {nsToISO(k.created_ns)}
                      </td>
                      <td className="px-4 py-2 text-zinc-400">
                        {nsToRelative(k.last_seen_ns)}
                      </td>
                      <td className="px-4 py-2">
                        <span
                          className={
                            revoked
                              ? "rounded bg-red-950/40 px-2 py-0.5 text-xs text-red-300"
                              : "rounded bg-emerald-950/40 px-2 py-0.5 text-xs text-emerald-300"
                          }
                        >
                          {revoked ? "revoked" : "active"}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right">
                        {!revoked && (
                          <form action={doRevoke}>
                            <input type="hidden" name="key_id" value={k.key_id} />
                            <button
                              type="submit"
                              className="rounded-md border border-red-900/60 bg-red-950/30 px-2 py-1 text-xs text-red-300 hover:bg-red-950/60"
                            >
                              Revoke
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Recent events */}
      <section>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">
          Recent events
        </h3>
        <p className="mt-1 text-xs text-zinc-500">
          Server-stamped feed (filtered by{" "}
          <code className="font-mono">_endpoint_id</code>). Payloads are stripped
          unless you opt in via <code className="font-mono">privacy.include_payload</code>.
        </p>
        <div className="mt-2 overflow-hidden rounded-xl border border-zinc-800">
          {events.length === 0 ? (
            <div className="p-4 text-sm text-zinc-500">
              No recent events from this endpoint. Start the daemon and wait
              for the next heartbeat.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-zinc-900/40 text-left text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-2">When (UTC)</th>
                  <th className="px-4 py-2">Type</th>
                  <th className="px-4 py-2">Source</th>
                  <th className="px-4 py-2">File</th>
                  <th className="px-4 py-2">Line</th>
                  <th className="px-4 py-2">SHA256</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {events.map((e) => (
                  <tr key={e.event_id}>
                    <td className="px-4 py-2 text-zinc-400">{nsToISO(e.ts_ns)}</td>
                    <td className="px-4 py-2 font-mono text-xs">
                      {e.event_type}
                      {e.subtype ? `:${e.subtype}` : ""}
                    </td>
                    <td className="px-4 py-2 font-mono text-xs">{e.source}</td>
                    <td className="px-4 py-2 font-mono text-xs text-zinc-300">
                      {e.file_path}
                    </td>
                    <td className="px-4 py-2 font-mono text-xs">{e.line_number}</td>
                    <td className="px-4 py-2 font-mono text-xs text-zinc-500">
                      {shortHash(e.sha256)}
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

function Stat({
  label,
  value,
  mono,
  tone,
}: {
  label: string;
  value: string;
  mono?: boolean;
  tone?: "ok" | "warn";
}) {
  const toneClass =
    tone === "ok"
      ? "text-emerald-300"
      : tone === "warn"
      ? "text-amber-300"
      : "text-zinc-100";
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3">
      <div className="text-xs uppercase tracking-wide text-zinc-500">
        {label}
      </div>
      <div className={`mt-1 ${mono ? "font-mono" : ""} ${toneClass}`}>
        {value}
      </div>
    </div>
  );
}
