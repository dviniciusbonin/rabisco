import { ImageResponse } from "next/og";
import { appIconDataUri } from "@/lib/appIcon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// O iOS arredonda os cantos sozinho, então usamos a versão de fundo inteiro.
export default function AppleIcon() {
  return new ImageResponse(
    <img src={appIconDataUri({ maskable: true })} width={180} height={180} alt="" />,
    size,
  );
}
