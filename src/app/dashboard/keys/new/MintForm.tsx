import type { Endpoint } from "@/lib/api";

export function MintKeyForm({
  action,
  endpoints,
}: {
  action: (formData: FormData) => Promise<void>;
  endpoints: Endpoint[];
}) {
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-zinc-400">
          Endpoint
        </label>
        <select
          name="endpoint_id"
          required
          className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm"
          defaultValue=""
        >
          <option value="" disabled>
            — choose an endpoint —
          </option>
          {endpoints.map((e) => (
            <option key={e.endpoint_id} value={e.endpoint_id}>
              {e.endpoint_name}
              {e.platform ? ` (${e.platform})` : ""}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-zinc-400">
          Agent ID
        </label>
        <input
          type="text"
          name="agent_id"
          defaultValue="logicd"
          className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm"
        />
        <p className="mt-1 text-xs text-zinc-500">
          The daemon's <code className="font-mono">CAPTURED_BY</code> value.
          Default <code className="font-mono">logicd</code>.
        </p>
      </div>
      <div>
        <label className="block text-xs font-medium text-zinc-400">
          Allowed event types
        </label>
        <input
          type="text"
          name="allowed_event_types"
          defaultValue="tool_event"
          className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm"
        />
        <p className="mt-1 text-xs text-zinc-500">
          Comma-separated. Daemon-shipped event types not in this list are
          rejected (403).
        </p>
      </div>
      <button
        type="submit"
        className="w-full rounded-md bg-brand px-4 py-2 text-sm font-medium hover:bg-brand-dark"
      >
        Mint key
      </button>
    </form>
  );
}
