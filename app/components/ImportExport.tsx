import { useRef, useState, type ChangeEvent } from "react";
import { useSweepstakes } from "~/storage/useSweepstakes";

function downloadJson(filename: string, text: string) {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Backup / share a sweepstake. Exports the players, draw, scoring choice and
// overrides as a JSON file; importing restores them (results are re-fetched).
export default function ImportExport() {
  const { exportState, importState, participants } = useSweepstakes();
  const fileInput = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ tone: "ok" | "error"; message: string } | null>(null);

  function handleExport() {
    downloadJson("worldcup-sweepstake.json", exportState());
    setStatus({ tone: "ok", message: "Exported worldcup-sweepstake.json" });
  }

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-importing the same file
    if (!file) return;
    try {
      const text = await file.text();
      const result = importState(text);
      setStatus(
        result.ok
          ? { tone: "ok", message: "Imported successfully." }
          : { tone: "error", message: result.error ?? "Import failed." },
      );
    } catch {
      setStatus({ tone: "error", message: "Couldn’t read that file." });
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
      <div>
        <h3 className="text-sm font-semibold">Backup &amp; share</h3>
        <p className="mt-1 text-xs text-gray-500">
          Save this sweepstake to a file, or load one someone shared with you.
          Results aren’t included — they reload automatically.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleExport}
          disabled={participants.length === 0}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-800"
        >
          Export
        </button>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
        >
          Import
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          onChange={handleFile}
          className="hidden"
        />
      </div>

      {status && (
        <p
          className={
            status.tone === "ok"
              ? "text-xs text-emerald-600 dark:text-emerald-400"
              : "text-xs text-red-600 dark:text-red-400"
          }
        >
          {status.message}
        </p>
      )}
    </div>
  );
}
