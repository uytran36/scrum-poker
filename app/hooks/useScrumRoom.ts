"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  applyAction,
  makeInitialRoomState,
  pruneParticipants,
  touchParticipant,
  upsertParticipant,
} from "../lib/room";
import type { RoomAction, RoomState, WireMessage } from "../lib/types";

type Options = {
  roomId: string;
  clientId: string;
  name: string;
};

export function useScrumRoom({ roomId, clientId, name }: Options) {
  const channelName = useMemo(() => `scrum-poker:${roomId}`, [roomId]);
  const wsUrl = useMemo(() => {
    const env = process.env.NEXT_PUBLIC_WS_URL;
    if (env && env.trim().length > 0) return env;
    // Local default; will fail in prod unless configured.
    return "ws://localhost:3001";
  }, []);

  // Important: do NOT assume we're host until the room confirms it.
  // Otherwise a joining tab can ignore the real host's STATE due to timestamps.
  const [state, setState] = useState<RoomState>(() => ({
    ...makeInitialRoomState(roomId, clientId),
    hostId: "",
    updatedAt: 0,
  }));
  const [connected, setConnected] = useState(false);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const transportRef = useRef<"ws" | "bc" | null>(null);
  const isHost = state.hostId === clientId;
  const isHostRef = useRef(false);

  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);

  const broadcastState = (next: RoomState) => {
    const msg: WireMessage = { type: "STATE", roomId, state: next };
    if (transportRef.current === "ws") {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
      return;
    }
    const channel = channelRef.current;
    if (channel) channel.postMessage(msg);
  };

  const send = (msg: WireMessage) => {
    if (transportRef.current === "ws") {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
      return;
    }
    const channel = channelRef.current;
    if (channel) channel.postMessage(msg);
  };

  const dispatch = (action: RoomAction) => {
    if (isHost) {
      setState((prev) => {
        let next = prev;
        if (action.type === "SET_VOTE") next = applyAction(next, action);
        else if (action.type === "REVEAL") next = applyAction(next, action);
        else if (action.type === "RESET") next = applyAction(next, action);
        else if (action.type === "UPDATE_TICKET")
          next = applyAction(next, action);
        broadcastState(next);
        return next;
      });
      return;
    }

    send({ type: "ACTION", roomId, fromClientId: clientId, action });
  };

  useEffect(() => {
    let cleanup: (() => void) | null = null;

    const startBroadcastChannel = () => {
      transportRef.current = "bc";
      const channel = new BroadcastChannel(channelName);
      channelRef.current = channel;

      const hello: WireMessage = {
        type: "HELLO",
        roomId,
        clientId,
        name,
        at: Date.now(),
      };
      channel.postMessage(hello);
      setConnected(true);

      const becameHostTimer = window.setTimeout(() => {
        // If nobody replied with a newer state yet, assume host role.
        setState((prev) => {
          if (prev.hostId && prev.hostId !== clientId) return prev;
          const next = upsertParticipant(prev, clientId, name);
          const hosted = { ...next, hostId: clientId, updatedAt: Date.now() };
          isHostRef.current = true;
          broadcastState(hosted);
          return hosted;
        });
      }, 500);

      const onMessage = (event: MessageEvent<WireMessage>) => {
        const msg = event.data;
        if (!msg || msg.roomId !== roomId) return;

        if (msg.type === "STATE") {
          window.clearTimeout(becameHostTimer);
          setState((prev) => {
            const amHost = prev.hostId === clientId;
            if (!amHost) return msg.state;
            if (msg.state.updatedAt > prev.updatedAt) return msg.state;
            return prev;
          });
          return;
        }

        // Host-side handling
        if (msg.type === "HELLO") {
          if (!isHostRef.current) return;
          setState((prev) => {
            const withParticipant = upsertParticipant(
              prev,
              msg.clientId,
              msg.name,
            );
            broadcastState(withParticipant);
            return withParticipant;
          });
          return;
        }

        if (msg.type === "PING") {
          if (!isHostRef.current) return;
          setState((prev) => {
            let next = touchParticipant(prev, msg.clientId);
            next = pruneParticipants(next, 10_000);
            broadcastState(next);
            return next;
          });
          return;
        }

        if (msg.type === "ACTION") {
          if (!isHostRef.current) return;
          setState((prev) => {
            let next = prev;
            next = upsertParticipant(
              next,
              msg.fromClientId,
              prev.participants[msg.fromClientId]?.name ?? "Anonymous",
            );
            next = applyAction(next, msg.action);
            broadcastState(next);
            return next;
          });
          return;
        }
      };

      channel.addEventListener("message", onMessage);

      const pingInterval = window.setInterval(() => {
        const ping: WireMessage = {
          type: "PING",
          roomId,
          clientId,
          at: Date.now(),
        };
        channel.postMessage(ping);
      }, 1500);

      cleanup = () => {
        window.clearTimeout(becameHostTimer);
        window.clearInterval(pingInterval);
        channel.removeEventListener("message", onMessage);
        channel.close();
        channelRef.current = null;
        transportRef.current = null;
        setConnected(false);
      };
    };

    const startWebSocket = () => {
      transportRef.current = "ws";
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      const hello: WireMessage = {
        type: "HELLO",
        roomId,
        clientId,
        name,
        at: Date.now(),
      };

      const becameHostTimer = window.setTimeout(() => {
        // If server is unreachable, fall back to BroadcastChannel.
        if (ws.readyState !== WebSocket.OPEN) {
          try {
            ws.close();
          } catch {
            // ignore
          }
          wsRef.current = null;
          startBroadcastChannel();
        }
      }, 700);

      ws.addEventListener("open", () => {
        window.clearTimeout(becameHostTimer);
        setConnected(true);
        ws.send(JSON.stringify(hello));
      });

      ws.addEventListener("message", (event) => {
        let msg: WireMessage;
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }
        if (!msg || msg.roomId !== roomId) return;
        if (msg.type === "STATE") {
          setState(msg.state);
        }
      });

      ws.addEventListener("close", () => {
        setConnected(false);
        // If WS drops after being used, fall back to BroadcastChannel for same-browser.
        if (transportRef.current === "ws") {
          wsRef.current = null;
          startBroadcastChannel();
        }
      });

      const pingInterval = window.setInterval(() => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const ping: WireMessage = {
          type: "PING",
          roomId,
          clientId,
          at: Date.now(),
        };
        ws.send(JSON.stringify(ping));
      }, 1500);

      cleanup = () => {
        window.clearTimeout(becameHostTimer);
        window.clearInterval(pingInterval);
        try {
          ws.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
        transportRef.current = null;
        setConnected(false);
      };
    };

    // Prefer WebSocket for cross-browser; fallback to BroadcastChannel.
    startWebSocket();

    return () => {
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelName, roomId, clientId, wsUrl]);

  // Keep our own participant record up-to-date (host does this anyway; non-host does local update for UI).
  useEffect(() => {
    setState((prev) => upsertParticipant(prev, clientId, name));
  }, [clientId, name]);

  return {
    state,
    isHost,
    connected,
    dispatch,
  };
}
