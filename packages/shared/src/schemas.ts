import { z } from "zod";
import { YOUTUBE_PLAYLIST_ID, YOUTUBE_VIDEO_ID } from "./youtube";
import {
  GUESS_MAX_LENGTH,
  PHOTO_MAX_LENGTH,
  MAX_BRUSH_SIZE,
  MAX_POINTS_PER_CHUNK,
  MIN_BRUSH_SIZE,
  NICKNAME_MAX_LENGTH,
  ROOM_CODE_LENGTH,
} from "./constants";

export const nicknameSchema = z
  .string()
  .transform((value) => value.replace(/\s+/g, " ").trim())
  .pipe(
    z
      .string()
      .min(1, "Digite um apelido")
      .max(NICKNAME_MAX_LENGTH, `Use no máximo ${NICKNAME_MAX_LENGTH} caracteres`),
  );

export const roomCodeSchema = z
  .string()
  .transform((value) => value.trim().toUpperCase())
  .pipe(z.string().regex(new RegExp(`^[A-Z]{${ROOM_CODE_LENGTH}}$`), "Código inválido"));

const tokenSchema = z.string().min(10).max(64);

export const createRoomSchema = z.object({ nickname: nicknameSchema });

export const joinRoomSchema = z.object({
  code: roomCodeSchema,
  nickname: nicknameSchema,
  token: tokenSchema.optional(),
});

export const watchRoomSchema = z.object({ code: roomCodeSchema });

const musicSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("video"), id: z.string().regex(YOUTUBE_VIDEO_ID) }),
  z.object({ kind: z.literal("playlist"), id: z.string().regex(YOUTUBE_PLAYLIST_ID) }),
]);

/** Partial: only the fields sent are changed. */
export const settingsSchema = z.object({
  difficulty: z.enum(["misto", "facil", "medio", "dificil"]).optional(),
  music: musicSchema.nullable().optional(),
});

const coordinate = z.number().finite().min(0).max(1);

export const strokeChunkSchema = z.object({
  strokeId: z.string().min(1).max(32),
  tool: z.enum(["pencil", "eraser"]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  size: z.number().finite().min(MIN_BRUSH_SIZE).max(MAX_BRUSH_SIZE),
  points: z.array(z.tuple([coordinate, coordinate])).min(1).max(MAX_POINTS_PER_CHUNK),
});

export const guessSchema = z.object({
  text: z
    .string()
    .transform((value) => value.trim())
    .pipe(z.string().min(1).max(GUESS_MAX_LENGTH)),
});

export const photoSchema = z.object({
  photo: z
    .string()
    .max(PHOTO_MAX_LENGTH, "Foto grande demais")
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/, "Foto inválida")
    .nullable(),
});
