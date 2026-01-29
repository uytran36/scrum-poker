"use client";

import { useState } from "react";
import type { DeckValue } from "../lib/types";
import { PokerCard } from "./PokerCard";

const DECK: DeckValue[] = ["0.5", "1", "2", "3", "5", "8", "13", "COFFEE", "?"];

type Flying = {
  value: DeckValue;
  from: DOMRect;
  to: { x: number; y: number };
};

type FlyStyle = React.CSSProperties & { "--tx"?: string; "--ty"?: string };

export function Deck({
  selected,
  onPick,
  tableTargetRef,
}: {
  selected: DeckValue | null;
  onPick: (v: DeckValue) => void;
  tableTargetRef: React.RefObject<HTMLElement | null>;
}) {
  const [flying, setFlying] = useState<Flying | null>(null);

  const startFly = (value: DeckValue, sourceEl: HTMLElement) => {
    const from = sourceEl.getBoundingClientRect();
    const targetEl = tableTargetRef.current;
    if (!targetEl) return;
    const r = targetEl.getBoundingClientRect();
    const target = { x: r.left + r.width / 2, y: r.top + r.height / 2 };

    const fly: Flying = {
      value,
      from,
      to: { x: target.x, y: target.y },
    };

    setFlying(fly);

    // Trigger CSS transition on next frame.
    requestAnimationFrame(() => {
      const node = document.getElementById("sp-fly");
      if (!node) return;
      node.classList.add("sp-fly--go");
    });

    window.setTimeout(() => setFlying(null), 450);
  };

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-center gap-3">
        {DECK.map((v) => (
          <div key={v} className="sp-deck-slot">
            <PokerCard
              label={v}
              selected={selected === v}
              className="sp-card--deck"
              onClick={(e) => {
                const btn = e.currentTarget as unknown as HTMLElement;
                startFly(v, btn);
                onPick(v);
              }}
            />
          </div>
        ))}
      </div>

      {flying ? (
        <div
          id="sp-fly"
          className="sp-fly"
          style={
            {
              left: flying.from.left + flying.from.width / 2,
              top: flying.from.top + flying.from.height / 2,
              // target point is in CSS vars for the transition
              "--tx": `${flying.to.x}px`,
              "--ty": `${flying.to.y}px`,
            } as FlyStyle
          }
        >
          <div className="sp-fly__card">{flying.value}</div>
        </div>
      ) : null}

      <div className="mt-3 text-center text-sm text-zinc-500">
        {selected ? (
          <span>
            Your pick:{" "}
            <span className="font-semibold text-zinc-800 dark:text-zinc-100">
              {selected}
            </span>
          </span>
        ) : (
          <span>Pick a card to vote</span>
        )}
      </div>
    </div>
  );
}
