import type {
  Ack,
  ChatMessage,
  JoinResult,
  PublicRoomState,
  RoomSettings,
  SecretWord,
  ServerInfo,
  Stroke,
  StrokeChunk,
  WatchResult,
} from "./types";

export interface ClientToServerEvents {
  "server:info": (callback: (info: ServerInfo) => void) => void;
  "room:create": (payload: { nickname: string }, callback: (ack: Ack<JoinResult>) => void) => void;
  "room:join": (
    payload: { code: string; nickname: string; token?: string },
    callback: (ack: Ack<JoinResult>) => void,
  ) => void;
  "room:watch": (payload: { code: string }, callback: (ack: Ack<WatchResult>) => void) => void;
  /** Cria uma sala exibida na TV; o primeiro jogador a entrar vira anfitrião. */
  "room:createForTv": (callback: (ack: Ack<WatchResult>) => void) => void;
  "room:leave": () => void;
  "room:settings": (payload: Partial<RoomSettings>) => void;
  "game:start": (callback: (ack: Ack<null>) => void) => void;
  "game:lobby": () => void;
  "draw:chunk": (chunk: StrokeChunk) => void;
  "draw:clear": () => void;
  "turn:hint": () => void;
  /** O desenhista desiste do desenho atual e a vez passa para o próximo. */
  "turn:skip": () => void;
  "guess:submit": (payload: { text: string }) => void;
  /** Sets or removes (null) the sender's photo. */
  "player:photo": (payload: { photo: string | null }) => void;
}

export interface ServerToClientEvents {
  "room:state": (state: PublicRoomState) => void;
  "turn:word": (word: SecretWord) => void;
  "draw:chunk": (chunk: StrokeChunk) => void;
  "draw:clear": () => void;
  "draw:sync": (strokes: Stroke[]) => void;
  "chat:message": (message: ChatMessage) => void;
  "chat:history": (messages: ChatMessage[]) => void;
  /** Photos by player id; sent on join and whenever one changes. */
  "room:photos": (photos: Record<string, string>) => void;
  /** Sent only to the guesser: right letters, wrong or missing accents. */
  "guess:accent": () => void;
}
