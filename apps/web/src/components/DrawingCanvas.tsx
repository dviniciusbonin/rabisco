"use client";

import { useEffect, useRef } from "react";
import { CANVAS_BACKGROUND, MAX_POINTS_PER_CHUNK, type Point, type Tool } from "@rabisco/shared";
import { renderAll, renderChunk, type DrawingStore } from "@/lib/drawing";
import { getSocket } from "@/lib/socket";
import { cn } from "./ui";

const WIDTH = 1200;
const HEIGHT = 900;
const FLUSH_INTERVAL_MS = 40;
const MIN_DISTANCE = 0.0015;

export interface Brush {
  tool: Tool;
  color: string;
  size: number;
}

function randomStrokeId(): string {
  return Math.random().toString(36).slice(2, 12);
}

/**
 * Canvas com resolução lógica fixa (4:3) escalado via CSS. Coordenadas trafegam
 * normalizadas (0..1), então qualquer tamanho de tela vê o mesmo desenho.
 */
export function DrawingCanvas({
  store,
  canDraw,
  brush,
  className,
}: {
  store: DrawingStore;
  canDraw: boolean;
  brush?: Brush;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const brushRef = useRef(brush);
  useEffect(() => {
    brushRef.current = brush;
  }, [brush]);

  // Renderiza a partir do store (traços remotos, sincronização e os próprios traços).
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    renderAll(ctx, store.all());
    return store.subscribe((event) => {
      if (event.type === "reset") renderAll(ctx, store.all());
      else renderChunk(ctx, event.chunk, event.previous);
    });
  }, [store]);

  // Captura de ponteiro (mouse, toque e caneta) para o desenhista.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canDraw) return;

    let active: { strokeId: string; brush: Brush; last: Point; pending: Point[] } | null = null;
    let pointerId: number | null = null;

    const flush = () => {
      if (!active || active.pending.length === 0) return;
      getSocket().emit("draw:chunk", {
        strokeId: active.strokeId,
        tool: active.brush.tool,
        color: active.brush.color,
        size: active.brush.size,
        points: active.pending,
      });
      active.pending = [];
    };
    const timer = window.setInterval(flush, FLUSH_INTERVAL_MS);

    const toPoint = (event: PointerEvent): Point => {
      const rect = canvas.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      return [Math.round(x * 10000) / 10000, Math.round(y * 10000) / 10000];
    };

    const addPoint = (point: Point) => {
      if (!active) return;
      store.apply({ strokeId: active.strokeId, ...active.brush, points: [point] });
      active.pending.push(point);
      active.last = point;
      if (active.pending.length >= MAX_POINTS_PER_CHUNK - 8) flush();
    };

    const onDown = (event: PointerEvent) => {
      const current = brushRef.current;
      if (!current || pointerId !== null) return;
      event.preventDefault();
      pointerId = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
      const point = toPoint(event);
      active = {
        strokeId: randomStrokeId(),
        brush: { ...current, color: current.tool === "eraser" ? CANVAS_BACKGROUND : current.color },
        last: point,
        pending: [],
      };
      addPoint(point);
    };

    const onMove = (event: PointerEvent) => {
      if (!active || event.pointerId !== pointerId) return;
      event.preventDefault();
      const events = typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : [event];
      for (const e of events.length > 0 ? events : [event]) {
        const point = toPoint(e);
        if (Math.hypot(point[0] - active.last[0], point[1] - active.last[1]) >= MIN_DISTANCE) addPoint(point);
      }
    };

    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      flush();
      active = null;
      pointerId = null;
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    return () => {
      flush();
      window.clearInterval(timer);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, [canDraw, store]);

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      className={cn(
        "block aspect-[4/3] w-full rounded-2xl border-[3px] border-ink bg-white shadow-pop",
        canDraw ? "cursor-crosshair touch-none" : "pointer-events-none",
        className,
      )}
    />
  );
}
