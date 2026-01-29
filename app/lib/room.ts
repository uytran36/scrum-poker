import type { DeckValue, RoomAction, RoomState, Ticket } from "./types";

export function defaultTicket(): Ticket {
  return {
    ticketId: "",
    description: "",
    link: "",
  };
}

export function makeInitialRoomState(
  roomId: string,
  hostId: string,
): RoomState {
  return {
    roomId,
    hostId,
    reveal: false,
    ticket: defaultTicket(),
    participants: {},
    votes: {},
    updatedAt: Date.now(),
  };
}

export function applyAction(state: RoomState, action: RoomAction): RoomState {
  const now = Date.now();

  if (action.type === "SET_VOTE") {
    return {
      ...state,
      votes: {
        ...state.votes,
        [action.clientId]: action.value as DeckValue | null,
      },
      updatedAt: now,
    };
  }

  if (action.type === "REVEAL") {
    return { ...state, reveal: true, updatedAt: now };
  }

  if (action.type === "RESET") {
    const clearedVotes: Record<string, null> = {};
    for (const participantId of Object.keys(state.participants)) {
      clearedVotes[participantId] = null;
    }
    return { ...state, reveal: false, votes: clearedVotes, updatedAt: now };
  }

  if (action.type === "UPDATE_TICKET") {
    return {
      ...state,
      ticket: { ...state.ticket, ...action.ticket },
      updatedAt: now,
    };
  }

  return state;
}

export function upsertParticipant(
  state: RoomState,
  clientId: string,
  name: string,
): RoomState {
  const now = Date.now();
  const existing = state.participants[clientId];

  return {
    ...state,
    participants: {
      ...state.participants,
      [clientId]: {
        id: clientId,
        name: name || existing?.name || "Anonymous",
        joinedAt: existing?.joinedAt ?? now,
        lastSeenAt: now,
      },
    },
    votes: {
      ...state.votes,
      [clientId]: state.votes[clientId] ?? null,
    },
    updatedAt: now,
  };
}

export function touchParticipant(
  state: RoomState,
  clientId: string,
): RoomState {
  if (!state.participants[clientId]) return state;
  const now = Date.now();
  return {
    ...state,
    participants: {
      ...state.participants,
      [clientId]: {
        ...state.participants[clientId],
        lastSeenAt: now,
      },
    },
    updatedAt: now,
  };
}

export function pruneParticipants(
  state: RoomState,
  maxAgeMs: number,
): RoomState {
  const cutoff = Date.now() - maxAgeMs;
  const nextParticipants: RoomState["participants"] = {};
  const nextVotes: RoomState["votes"] = {};

  for (const [id, p] of Object.entries(state.participants)) {
    if (p.lastSeenAt >= cutoff) {
      nextParticipants[id] = p;
      nextVotes[id] = state.votes[id] ?? null;
    }
  }

  if (
    Object.keys(nextParticipants).length ===
      Object.keys(state.participants).length &&
    Object.keys(nextVotes).length === Object.keys(state.votes).length
  ) {
    return state;
  }

  return {
    ...state,
    participants: nextParticipants,
    votes: nextVotes,
    updatedAt: Date.now(),
  };
}
