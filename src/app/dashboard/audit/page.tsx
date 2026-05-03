import Link from "next/link";

import { auth } from "@/auth";
import { listAudit, verifyAudit } from "@/lib/api";
import { nsToISO, shortHash } from "@/lib/format";

export default async function AuditPage() {
  const session = await auth();
  const token = session!.blackbox_session_token;

  const [events, verification] = await Promise.all([
    listAudit(token, 200),
    verifyAudit(token),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Audit chain</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Every state transition on your account — sign-ins, key mints, key
          revocations, ingest accepts, ingest rejects — is appended to a
          per-user hash chain. Tampering is detectable.
        </p>
      </div>

      <div
        className={`rounded-xl border p-4 ${
          verification.valid
            ? "border-emerald-900/60 bg-emerald-950/20"
            : "border-red-900/60 bg-red-950/20"
        }`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              verification.valid ? "bg-emerald-400" : "bg-red-400"
            }`}
          />
          <span className="text-sm font-medium">
            {verification.valid ? "Chain integrity: VALID" : "Chain integrity: BROKEN"}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-3 text-xs text-zinc-400">
          <div>
            head_seq: <span className="font-mono text-zinc-200">{verification.head_seq}</span>
          </div>
          <div>
            head_hash:{" "}
            <span className="font-mono text-zinc-200">
              {shortHash(verification.head_hash, 16)}
            </span>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800">
        <table className="w-full text-sm">
          <thead className="bg-zinc-900/40 text-left text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3">Seq</th>
              <th className="px-4 py-3">When (UTC)</th>
              <th className="px-4 py-3">Kind</th>
              <th className="px-4 py-3">Payload</th>
              <th className="px-4 py-3">Hash</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {events.map((ev) => (
              <tr key={ev.seq} className="align-top">
                <td className="px-4 py-3 font-mono text-zinc-400">{ev.seq}</td>
                <td className="px-4 py-3 text-zinc-400">
                  {nsToISO(ev.ts_ns)}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-brand-light">
                  {ev.kind}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-300">
                  <pre className="whitespace-pre-wrap break-all">
                    {JSON.stringify(ev.payload, null, 0)}
                  </pre>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-500">
                  {shortHash(ev.line_hash)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Link
        href="/dashboard"
        className="inline-block text-xs text-zinc-500 hover:text-zinc-300"
      >
        ← Back to dashboard
      </Link>
    </div>
  );
}
