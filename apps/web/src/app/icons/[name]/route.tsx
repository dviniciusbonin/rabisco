import { ImageResponse } from "next/og";
import { appIconDataUri } from "@/lib/appIcon";

const ICONS: Record<string, { size: number; maskable: boolean }> = {
  "icon-192.png": { size: 192, maskable: false },
  "icon-512.png": { size: 512, maskable: false },
  "maskable-512.png": { size: 512, maskable: true },
};

export const dynamic = "force-static";

export function generateStaticParams() {
  return Object.keys(ICONS).map((name) => ({ name }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const icon = ICONS[(await params).name];
  if (!icon) return new Response("Not found", { status: 404 });
  return new ImageResponse(
    <img src={appIconDataUri({ maskable: icon.maskable })} width={icon.size} height={icon.size} alt="" />,
    { width: icon.size, height: icon.size },
  );
}
