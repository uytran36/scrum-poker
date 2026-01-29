"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getDisplayName, setDisplayName } from "./lib/storage";

function normalizeRoomCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

export default function Home() {
  const router = useRouter();
  // Avoid reading localStorage during render to prevent SSR/CSR hydration mismatches.
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const canContinue = name.trim().length > 0;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(getDisplayName());
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <div className="mx-auto flex min-h-screen w-full max-w-4xl items-center px-4 py-10">
        <main className="w-full">
          <div className="sp-panel">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm text-zinc-500">Scrum Poker</div>
                <h1 className="mt-1 text-3xl font-semibold tracking-tight">
                  Start a session
                </h1>
                <p className="mt-2 text-sm text-zinc-500">
                  Enter a display name, then create a room or join an existing
                  one.
                </p>
              </div>
              <div className="text-sm text-zinc-500">
                <span className="font-medium">Tip:</span> open multiple tabs to
                simulate a team.
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="sp-label">Display name</label>
                <input
                  value={name}
                  onChange={(e) => {
                    const v = e.target.value;
                    setName(v);
                    setDisplayName(v);
                  }}
                  placeholder="e.g. Linh, Minh, Alex"
                  className="sp-input"
                />
                <div className="mt-2 text-xs text-zinc-500">
                  Stored locally in this browser.
                </div>
              </div>

              <div>
                <label className="sp-label">Join room</label>
                <div className="flex gap-2">
                  <input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    placeholder="Room code (e.g. AB12CD)"
                    className="sp-input"
                  />
                  <button
                    type="button"
                    className="sp-btn"
                    disabled={
                      !canContinue || normalizeRoomCode(joinCode).length === 0
                    }
                    onClick={() => {
                      const code = normalizeRoomCode(joinCode);
                      if (!code) return;
                      router.push(`/room/${code}`);
                    }}
                  >
                    Join
                  </button>
                </div>
                <div className="mt-2 text-xs text-zinc-500">
                  You can also paste a full room link.
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Link
                href="/room/new"
                className={
                  "sp-btn sp-btn--primary " +
                  (!canContinue ? "pointer-events-none opacity-50" : "")
                }
                onClick={(e) => {
                  if (!canContinue) e.preventDefault();
                }}
              >
                Create room
              </Link>

              <div className="text-xs text-zinc-500">
                By continuing you agree to share your name only within the room
                (in-browser).
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
