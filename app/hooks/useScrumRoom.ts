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

  // Important: do NOT assume we're host until the room confirms it.
  // Otherwise a joining tab can ignore the real host's STATE due to timestamps.
  const [state, setState] = useState<RoomState>(() => ({
    ...makeInitialRoomState(roomId, clientId),
    hostId: "",
    updatedAt: 0,
  }));
  const [connected, setConnected] = useState(false);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const isHost = state.hostId === clientId;
  const isHostRef = useRef(false);

  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);

  const broadcastState = (next: RoomState) => {
    const channel = channelRef.current;
    if (!channel) return;
    const msg: WireMessage = { type: "STATE", roomId, state: next };
    channel.postMessage(msg);
  };

  const send = (msg: WireMessage) => {
    const channel = channelRef.current;
    if (!channel) return;
    channel.postMessage(msg);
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
          // Ensure the sender exists.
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

    return () => {
      window.clearTimeout(becameHostTimer);
      window.clearInterval(pingInterval);
      channel.removeEventListener("message", onMessage);
      channel.close();
      channelRef.current = null;
      setConnected(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelName, roomId, clientId]);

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
