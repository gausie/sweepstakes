import { useState, type FormEvent } from "react";
import { useSweepstakes } from "~/storage/useSweepstakes";

export default function ParticipantList() {
  const { participants, addParticipant, removeParticipant, state } = useSweepstakes();
  const [name, setName] = useState("");
  const hasDraw = state.draw !== null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    addParticipant(name);
    setName("");
  }

  return (
    <div className="space-y-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
      <h3 className="text-sm font-semibold">
        Players{" "}
        <span className="font-normal text-gray-500">({participants.length})</span>
      </h3>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add a player…"
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-900"
        />
        <button
          type="submit"
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-white"
        >
          Add
        </button>
      </form>

      {participants.length === 0 ? (
        <p className="text-sm text-gray-500">No players yet. Add everyone in the sweepstake.</p>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {participants.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-2 text-sm">
              <span>{p.name}</span>
              <button
                type="button"
                onClick={() => removeParticipant(p.id)}
                className="text-xs text-gray-400 hover:text-red-600"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {hasDraw && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Changing players has cleared the current draw — run it again below.
        </p>
      )}
    </div>
  );
}
