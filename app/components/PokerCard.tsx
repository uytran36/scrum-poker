"use client";

import type { DeckValue } from "../lib/types";

function displayValue(value: DeckValue): string {
  if (value === "COFFEE") return "COFFEE";
  return value;
}

export function PokerCard({
  label,
  faceDown,
  selected,
  onClick,
  className,
}: {
  label: DeckValue;
  faceDown?: boolean;
  selected?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "sp-card " +
        (faceDown ? "sp-card--down " : "sp-card--up ") +
        (selected ? "sp-card--selected " : "") +
        (className ?? "")
      }
      aria-label={faceDown ? "Hidden card" : `Card ${label}`}
    >
      <span className="sp-card__inner">
        {faceDown ? "" : displayValue(label)}
      </span>
    </button>
  );
}
