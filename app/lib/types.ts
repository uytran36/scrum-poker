export type DeckValue =
  | "0.5"
  | "1"
  | "2"
  | "3"
  | "5"
  | "8"
  | "13"
  | "COFFEE"
  | "?";

export type Ticket = {
  ticketId: string;
  description: string;
  link: string;
};

export type Participant = {
  id: string;
  name: string;
  joinedAt: number;
  lastSeenAt: number;
};

export type RoomState = {
  roomId: string;
  hostId: string;
  reveal: boolean;
  ticket: Ticket;
  participants: Record<string, Participant>;
  votes: Record<string, DeckValue | null>;
  updatedAt: number;
};

export type RoomAction =
  | { type: "SET_VOTE"; clientId: string; value: DeckValue | null }
  | { type: "REVEAL" }
  | { type: "RESET" }
  | { type: "UPDATE_TICKET"; ticket: Partial<Ticket> };

export type WireMessage =
  | {
      type: "HELLO";
      roomId: string;
      clientId: string;
      name: string;
      at: number;
    }
  | { type: "PING"; roomId: string; clientId: string; at: number }
  | { type: "STATE"; roomId: string; state: RoomState }
  | {
      type: "ACTION";
      roomId: string;
      fromClientId: string;
      action: RoomAction;
    };
