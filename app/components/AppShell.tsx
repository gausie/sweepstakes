import { useEffect, useRef } from "react";
import { Link, Outlet } from "react-router";
import { useSweepstakes } from "~/storage/useSweepstakes";
import Nav from "./Nav";
import RefreshButton from "./RefreshButton";

export default function AppShell() {
  const { isLoaded, refreshing, refresh } = useSweepstakes();
  const triggered = useRef(false);

  // Auto-load tournament data once on first visit (no cached data yet).
  useEffect(() => {
    if (!isLoaded && !refreshing && !triggered.current) {
      triggered.current = true;
      void refresh();
    }
  }, [isLoaded, refreshing, refresh]);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-50">
      <header className="border-b border-gray-200 bg-white/80 backdrop-blur dark:border-gray-800 dark:bg-gray-900/80">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-bold">
            <span className="text-xl" aria-hidden>
              ⚽
            </span>
            <span>World Cup 2026 Sweepstakes</span>
          </Link>
          <Nav />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">
        <Outlet />
      </main>

      <footer className="mx-auto flex max-w-4xl flex-col gap-1 px-4 py-6 text-xs text-gray-400">
        <RefreshButton />
        <p>
          No accounts, no server — everything is saved in your browser. Results
          via the{" "}
          <a
            href="https://github.com/rezarahiminia/worldcup2026"
            className="underline"
            target="_blank"
            rel="noreferrer"
          >
            worldcup2026
          </a>{" "}
          open data feed.
        </p>
      </footer>
    </div>
  );
}
