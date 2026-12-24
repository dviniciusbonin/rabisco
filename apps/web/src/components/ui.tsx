"use client";

import { Crown, Loader2, Pencil, Wifi, WifiOff } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { PublicPlayer } from "@rabisco/shared";
import { usePhoto } from "@/lib/photos";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

type ButtonVariant = "primary" | "secondary" | "accent" | "ghost" | "danger";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-berry text-white",
  secondary: "bg-white text-ink",
  accent: "bg-sun text-ink",
  danger: "bg-white text-berry",
  ghost: "bg-white/10 text-white border-white/30 shadow-none hover:bg-white/20",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "md" | "lg";
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 rounded-2xl border-[3px] border-ink font-display font-semibold shadow-pop transition-all duration-100",
        "hover:-translate-y-0.5 hover:brightness-105 active:translate-y-1 active:shadow-none",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:active:shadow-pop",
        size === "lg" ? "min-h-14 px-6 text-xl" : "min-h-12 px-4 text-lg",
        VARIANTS[variant],
        className,
      )}
    >
      {loading ? <Loader2 className="size-5 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-3xl border-[3px] border-ink bg-paper p-5 shadow-pop-lg", className)}>{children}</div>
  );
}

const LOGO_COLORS = ["#e63946", "#ff8c42", "#ffd23f", "#2ec27e", "#3a86ff", "#8338ec", "#ff5da2", "#ffd23f"];

export function Logo({ size = "md" }: { size?: "sm" | "md" | "xl" }) {
  const text = "Rabisco!";
  const sizes = { sm: "text-3xl", md: "text-6xl", xl: "text-7xl sm:text-8xl" };
  return (
    <div className="inline-flex items-center gap-2" aria-label="Rabisco!">
      <span aria-hidden className={cn("font-display font-bold tracking-tight", sizes[size])}>
        {text.split("").map((letter, i) => (
          <span
            key={i}
            className="inline-block"
            style={{
              color: LOGO_COLORS[i % LOGO_COLORS.length],
              transform: `rotate(${i % 2 === 0 ? -5 : 4}deg) translateY(${i % 3 === 0 ? 2 : -1}px)`,
              textShadow: "0 3px 0 #1f1534, 2px 0 0 #1f1534, -2px 0 0 #1f1534, 0 -2px 0 #1f1534",
            }}
          >
            {letter}
          </span>
        ))}
      </span>
      <Pencil
        aria-hidden
        className={cn(
          "animate-wiggle text-sun drop-shadow-[0_3px_0_#1f1534]",
          size === "sm" ? "size-6" : size === "md" ? "size-11" : "size-14",
        )}
        strokeWidth={3}
      />
    </div>
  );
}

/** Each player gets a stable dance move on the TV, so the dancing is not uniform. */
export function danceMove(playerId: string): number {
  let sum = 0;
  for (const char of playerId) sum += char.charCodeAt(0);
  return sum % 3;
}

export function AvatarBubble({
  player,
  size = "md",
  className,
}: {
  player: Pick<PublicPlayer, "id" | "avatar" | "connected" | "nickname">;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
}) {
  const sizes = {
    sm: "size-9 text-lg",
    md: "size-12 text-2xl",
    lg: "size-16 text-4xl",
    xl: "size-24 border-4 text-5xl",
    "2xl": "size-32 border-4 text-6xl",
  };
  const photo = usePhoto(player.id);
  return (
    <span
      title={player.nickname}
      data-move={danceMove(player.id)}
      className={cn(
        "avatar-dance relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-ink shadow-pop-sm",
        sizes[size],
        !player.connected && "opacity-40 grayscale",
        className,
      )}
      style={{ background: player.avatar.color }}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- data URL, nothing for next/image to optimize
        <img src={photo} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden>{player.avatar.emoji}</span>
      )}
    </span>
  );
}

export function HostCrown({ className }: { className?: string }) {
  return (
    <span title="Anfitrião" className={cn("inline-flex items-center text-tangerine", className)}>
      <Crown className="size-4 fill-sun" strokeWidth={2.5} />
    </span>
  );
}

export function ConnectionBadge({ connected }: { connected: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-xs font-bold",
        connected ? "border-mint/60 bg-mint/15 text-mint" : "animate-pulse border-berry/60 bg-berry/20 text-white",
      )}
    >
      {connected ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
      {connected ? "Conectado" : "Reconectando…"}
    </span>
  );
}

export function FullScreenMessage({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
      <Logo size="md" />
      {children}
    </main>
  );
}
