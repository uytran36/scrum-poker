import http from "node:http";
import process from "node:process";
import { WebSocketServer } from "ws";

/**
 * Minimal in-memory Scrum Poker WS server.
 * - Intended for local/dev use.
 * - No persistence; state resets when the server restarts.
 */

const PORT = Number(process.env.PORT_WS || 3001);

function defaultTicket() {
  return { ticketId: "", description: "", link: "" };
}

function makeInitialRoomState(roomId, hostId) {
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

function upsertParticipant(state, clientId, name) {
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

function touchParticipant(state, clientId) {
  const p = state.participants[clientId];
  if (!p) return state;
  const now = Date.now();
  return {
    ...state,
    participants: {
      ...state.participants,
      [clientId]: { ...p, lastSeenAt: now },
    },
    updatedAt: now,
  };
}

function removeParticipant(state, clientId) {
  if (!state.participants[clientId]) return state;
  const nextParticipants = { ...state.participants };
  const nextVotes = { ...state.votes };
  delete nextParticipants[clientId];
  delete nextVotes[clientId];
  return {
    ...state,
    participants: nextParticipants,
    votes: nextVotes,
    updatedAt: Date.now(),
  };
}

function applyAction(state, fromClientId, action) {
  const now = Date.now();

  if (action.type === "SET_VOTE") {
    return {
      ...state,
      votes: {
        ...state.votes,
        [action.clientId]: action.value,
      },
      updatedAt: now,
    };
  }

  // Only host can control these.
  if (fromClientId !== state.hostId) return state;

  if (action.type === "REVEAL")
    return { ...state, reveal: true, updatedAt: now };

  if (action.type === "RESET") {
    const clearedVotes = {};
    for (const id of Object.keys(state.participants)) clearedVotes[id] = null;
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

const rooms = new Map();

function getOrCreateRoom(roomId, clientId) {
  const key = String(roomId || "").toUpperCase();
  if (!rooms.has(key)) {
    rooms.set(key, {
      state: makeInitialRoomState(key, clientId),
      socketsByClientId: new Map(),
    });
  }
  return rooms.get(key);
}

function broadcastRoom(room) {
  const payload = JSON.stringify({
    type: "STATE",
    roomId: room.state.roomId,
    state: room.state,
  });
  for (const ws of room.socketsByClientId.values()) {
    if (ws.readyState === ws.OPEN) ws.send(payload);
  }
}

const server = http.createServer((_, res) => {
  res.writeHead(200, { "content-type": "text/plain" });
  res.end("scrum-poker ws server\n");
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  let room = null;
  let clientId = null;

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }

    if (!msg || !msg.type) return;

    if (msg.type === "HELLO") {
      clientId = msg.clientId;
      room = getOrCreateRoom(msg.roomId, clientId);
      room.socketsByClientId.set(clientId, ws);
      room.state = upsertParticipant(room.state, clientId, msg.name);
      // If room had no host (shouldn't) assign.
      if (!room.state.hostId) room.state.hostId = clientId;
      broadcastRoom(room);
      return;
    }

    if (!room || !clientId) return;

    if (msg.type === "PING") {
      room.state = touchParticipant(room.state, msg.clientId);
      broadcastRoom(room);
      return;
    }

    if (msg.type === "ACTION") {
      // Ensure sender exists.
      room.state = upsertParticipant(
        room.state,
        msg.fromClientId,
        room.state.participants[msg.fromClientId]?.name ?? "Anonymous",
      );
      room.state = applyAction(room.state, msg.fromClientId, msg.action);
      broadcastRoom(room);
      return;
    }
  });

  ws.on("close", () => {
    if (!room || !clientId) return;
    room.socketsByClientId.delete(clientId);
    room.state = removeParticipant(room.state, clientId);

    // Re-elect host if needed.
    if (room.state.hostId === clientId) {
      const nextHost = Object.keys(room.state.participants)[0] ?? "";
      room.state.hostId = nextHost;
      room.state.updatedAt = Date.now();
    }

    if (room.socketsByClientId.size === 0) {
      rooms.delete(room.state.roomId);
      return;
    }

    broadcastRoom(room);
  });
});

server.listen(PORT, () => {
  console.log(`[scrum-poker] ws server listening on ws://localhost:${PORT}`);
});
