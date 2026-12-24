import { randomRoomCode } from "../ids";
import { Room, type Broadcaster, type RoomOptions } from "./Room";

export interface RoomManagerOptions extends RoomOptions {
  /** Por quanto tempo uma sala sem ninguém conectado é mantida antes de ser apagada. */
  emptyRoomTtlMs: number;
}

export class RoomManager {
  private readonly rooms = new Map<string, Room>();
  private readonly emptyTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(
    private readonly out: Broadcaster,
    private readonly options: RoomManagerOptions,
  ) {}

  create(): Room {
    let code = randomRoomCode();
    while (this.rooms.has(code)) code = randomRoomCode();
    const room = new Room(code, this.out, this.options);
    this.rooms.set(code, room);
    this.scheduleCleanupIfEmpty(code);
    return room;
  }

  get(code: string): Room | undefined {
    const room = this.rooms.get(code);
    if (room) this.cancelCleanup(code);
    return room;
  }

  get size(): number {
    return this.rooms.size;
  }

  scheduleCleanupIfEmpty(code: string): void {
    const room = this.rooms.get(code);
    if (!room || room.connectedCount() > 0 || this.emptyTimers.has(code)) return;
    this.emptyTimers.set(
      code,
      setTimeout(() => {
        this.emptyTimers.delete(code);
        if (room.connectedCount() === 0) this.delete(code);
      }, this.options.emptyRoomTtlMs),
    );
  }

  delete(code: string): void {
    this.cancelCleanup(code);
    this.rooms.get(code)?.dispose();
    this.rooms.delete(code);
  }

  dispose(): void {
    for (const code of [...this.rooms.keys()]) this.delete(code);
  }

  private cancelCleanup(code: string): void {
    const timer = this.emptyTimers.get(code);
    if (timer) clearTimeout(timer);
    this.emptyTimers.delete(code);
  }
}
