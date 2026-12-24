import { CANVAS_BACKGROUND, type Point, type Stroke, type StrokeChunk } from "@rabisco/shared";

export type DrawEvent =
  | { type: "chunk"; chunk: StrokeChunk; previous: Point | null }
  | { type: "reset" };

/**
 * Guarda os traços do turno atual fora do React, para que o canvas possa
 * ser montado a qualquer momento (ex.: reconexão) e redesenhar tudo.
 */
export class DrawingStore {
  private strokes: Stroke[] = [];
  private index = new Map<string, Stroke>();
  private listeners = new Set<(event: DrawEvent) => void>();

  subscribe(listener: (event: DrawEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  all(): readonly Stroke[] {
    return this.strokes;
  }

  apply(chunk: StrokeChunk): void {
    let stroke = this.index.get(chunk.strokeId);
    const previous = stroke?.points[stroke.points.length - 1] ?? null;
    if (!stroke) {
      stroke = { ...chunk, points: [] };
      this.strokes.push(stroke);
      this.index.set(stroke.strokeId, stroke);
    }
    stroke.points.push(...chunk.points);
    this.emit({ type: "chunk", chunk, previous });
  }

  replace(strokes: Stroke[]): void {
    this.strokes = strokes.map((s) => ({ ...s, points: [...s.points] }));
    this.index = new Map(this.strokes.map((s) => [s.strokeId, s]));
    this.emit({ type: "reset" });
  }

  clear(): void {
    this.replace([]);
  }

  private emit(event: DrawEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}

/** Desenha um trecho de traço. Coordenadas e espessura são normalizadas (0..1 da largura). */
export function renderChunk(ctx: CanvasRenderingContext2D, chunk: StrokeChunk, previous: Point | null): void {
  const { width, height } = ctx.canvas;
  const first = chunk.points[0];
  if (!first) return;
  const color = chunk.tool === "eraser" ? CANVAS_BACKGROUND : chunk.color;
  const lineWidth = Math.max(1, chunk.size * width);

  if (!previous && chunk.points.length === 1) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(first[0] * width, first[1] * height, lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  const start = previous ?? first;
  ctx.moveTo(start[0] * width, start[1] * height);
  for (const [x, y] of chunk.points) ctx.lineTo(x * width, y * height);
  ctx.stroke();
}

export function renderAll(ctx: CanvasRenderingContext2D, strokes: readonly Stroke[]): void {
  ctx.fillStyle = CANVAS_BACKGROUND;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const stroke of strokes) renderChunk(ctx, stroke, null);
}
