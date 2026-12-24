"use client";

import { useRouter } from "next/navigation";
import { Button, FullScreenMessage } from "./ui";

export function RoomError({ message }: { message: string }) {
  const router = useRouter();
  return (
    <FullScreenMessage>
      <div className="max-w-sm rounded-3xl border-[3px] border-ink bg-paper p-6 shadow-pop-lg">
        <p className="font-display text-2xl font-bold text-berry">Ops! 😬</p>
        <p className="mt-2 text-lg font-semibold">{message}</p>
      </div>
      <Button variant="accent" size="lg" onClick={() => router.push("/")}>
        Voltar ao início
      </Button>
    </FullScreenMessage>
  );
}
