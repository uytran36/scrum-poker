"use client";

import Link from "next/link";
import { use, useEffect, useMemo, useRef, useState } from "react";
import { Deck } from "../../components/Deck";
import { PokerCard } from "../../components/PokerCard";
import {
  getDisplayName,
  getOrCreateClientId,
  setDisplayName,
} from "../../lib/storage";
import { safeRandomId } from "../../lib/id";
import type { DeckValue } from "../../lib/types";
import { useScrumRoom } from "../../hooks/useScrumRoom";

function RoomClient({ roomId }: { roomId: string }) {
  const [name, setName] = useState(() => getDisplayName() || "");
  const clientId = useMemo(() => getOrCreateClientId(safeRandomId), []);

  const effectiveName = name.trim() || "Anonymous";
  const { state, isHost, connected, dispatch } = useScrumRoom({
    roomId,
    clientId,
    name: effectiveName,
  });

  const myVote: DeckValue | null = state.votes[clientId] ?? null;
  const participants = Object.values(state.participants).sort(
    (a, b) => a.joinedAt - b.joinedAt,
  );

  const tableCenterRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);

  const shareUrl = window.location.href;

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm text-zinc-500">Scrum Poker Room</div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">
                {roomId}
              </h1>
              {isHost ? (
                <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                  Host
                </span>
              ) : null}
              <span className="text-xs text-zinc-500">
                {connected ? "synced" : "offline"}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <label className="text-sm text-zinc-500">Display name</label>
              <input
                value={name}
                onChange={(e) => {
                  const v = e.target.value;
                  setName(v);
                  setDisplayName(v);
                }}
                placeholder="Your name"
                className="sp-input w-48"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="sp-btn sp-btn--ghost"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(shareUrl);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1200);
                  } catch {
                    // ignore
                  }
                }}
              >
                {copied ? "Copied" : "Copy room link"}
              </button>
              <Link href="/" className="sp-btn sp-btn--ghost">
                Exit
              </Link>
            </div>
          </div>
        </header>

        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_280px]">
          <main className="space-y-4">
            <section className="sp-panel">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Context (Ticket)</h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    Ticket id/name, description and link for estimation.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="sp-btn sp-btn--green"
                    disabled={!isHost}
                    onClick={() => dispatch({ type: "REVEAL" })}
                    title={
                      !isHost ? "Only host can reveal" : "Reveal all cards"
                    }
                  >
                    Reveal
                  </button>
                  <button
                    type="button"
                    className="sp-btn sp-btn--danger"
                    disabled={!isHost}
                    onClick={() => dispatch({ type: "RESET" })}
                    title={!isHost ? "Only host can reset" : "Reset round"}
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label className="sp-label">Ticket</label>
                  <input
                    value={state.ticket.ticketId}
                    readOnly={!isHost}
                    onChange={(e) =>
                      dispatch({
                        type: "UPDATE_TICKET",
                        ticket: { ticketId: e.target.value },
                      })
                    }
                    placeholder="e.g. ABC-123"
                    className="sp-input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="sp-label">Link</label>
                  <input
                    value={state.ticket.link}
                    readOnly={!isHost}
                    onChange={(e) =>
                      dispatch({
                        type: "UPDATE_TICKET",
                        ticket: { link: e.target.value },
                      })
                    }
                    placeholder="https://..."
                    className="sp-input"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="sp-label">Description</label>
                  <textarea
                    value={state.ticket.description}
                    readOnly={!isHost}
                    onChange={(e) =>
                      dispatch({
                        type: "UPDATE_TICKET",
                        ticket: { description: e.target.value },
                      })
                    }
                    placeholder="Describe the work to estimate..."
                    className="sp-textarea"
                    rows={3}
                  />
                </div>

                {state.ticket.link ? (
                  <div className="sm:col-span-3">
                    <a
                      href={state.ticket.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Open ticket link
                    </a>
                  </div>
                ) : null}
              </div>
            </section>

            <section className="sp-table">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Table</h2>
                <div className="text-sm text-zinc-500">
                  {state.reveal ? "Revealed" : "Hidden"}
                </div>
              </div>

              <div ref={tableCenterRef} className="mt-4 sp-table__center">
                <div className="sp-table__ring" />
                <div className="sp-table__cards">
                  {participants.length === 0 ? (
                    <div className="text-sm text-zinc-500">
                      Waiting for participants…
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                      {participants.map((p) => {
                        const v = state.votes[p.id] ?? null;
                        const hasVote = v !== null;
                        return (
                          <div key={p.id} className="sp-seat">
                            <div className="mb-2 flex items-center justify-between">
                              <div className="truncate text-sm font-medium">
                                {p.name}
                              </div>
                              <div className="text-xs text-zinc-500">
                                {p.id === state.hostId ? "host" : ""}
                              </div>
                            </div>
                            {hasVote ? (
                              <PokerCard
                                label={v as DeckValue}
                                faceDown={!state.reveal}
                              />
                            ) : (
                              <div className="sp-empty">No card</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </section>

            <section className="sp-panel">
              <h2 className="text-base font-semibold">Your deck</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Hover to float. Click to play a card to the table.
              </p>
              <div className="mt-4">
                <Deck
                  selected={myVote}
                  tableTargetRef={tableCenterRef}
                  onPick={(v) => {
                    const next = myVote === v ? null : v;
                    dispatch({ type: "SET_VOTE", clientId, value: next });
                  }}
                />
              </div>
            </section>
          </main>

          <aside className="space-y-4">
            <section className="sp-panel">
              <h2 className="text-base font-semibold">Participants</h2>
              <div className="mt-3 space-y-2">
                {participants.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{p.name}</div>
                      <div className="truncate text-xs text-zinc-500">
                        {p.id === clientId ? "you" : ""}
                      </div>
                    </div>
                    <div className="text-xs text-zinc-500">
                      {state.votes[p.id] ? "voted" : "…"}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="sp-panel">
              <h2 className="text-base font-semibold">Notes</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-500">
                <li>
                  Open this room in multiple tabs to simulate team members.
                </li>
                <li>Only host can Reveal/Reset and edit ticket context.</li>
                <li>Cards stay face-down until Reveal to reduce anchoring.</li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function RoomPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId: rawRoomId } = use(params);
  const roomId = (rawRoomId ?? "").toUpperCase();

  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="min-h-screen grid place-items-center bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
        <div className="sp-panel">
          <div className="text-sm text-zinc-500">Scrum Poker Room</div>
          <div className="mt-1 text-xl font-semibold">{roomId}</div>
          <div className="mt-2 text-sm text-zinc-500">Loading…</div>
        </div>
      </div>
    );
  }

  return <RoomClient roomId={roomId} />;
}
