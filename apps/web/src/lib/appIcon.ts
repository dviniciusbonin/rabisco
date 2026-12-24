/** Arte do ícone do app (lápis rabiscando), em SVG 512×512. */
function artwork(): string {
  return `
    <path d="M78 392 C 128 330, 168 452, 218 390 S 306 330, 340 404" fill="none" stroke="#ffd23f" stroke-width="26" stroke-linecap="round"/>
    <g transform="rotate(40 256 236)" stroke="#1f1534" stroke-width="14" stroke-linejoin="round">
      <rect x="206" y="62" width="100" height="56" rx="18" fill="#ff5da2"/>
      <rect x="206" y="112" width="100" height="30" fill="#c9d2e3"/>
      <rect x="206" y="142" width="100" height="190" fill="#e63946"/>
      <path d="M206 332 L306 332 L256 424 Z" fill="#fff1d6"/>
      <path d="M238 391 L274 391 L256 424 Z" fill="#1f1534"/>
    </g>`;
}

export function appIconSvg({ maskable }: { maskable: boolean }): string {
  // Ícones "maskable" precisam de fundo sangrando e arte dentro da zona segura (80%).
  const background = maskable
    ? `<rect width="512" height="512" fill="#2b1d63"/>`
    : `<rect width="512" height="512" rx="112" fill="#2b1d63"/>`;
  const art = maskable ? `<g transform="translate(51 51) scale(0.8)">${artwork()}</g>` : artwork();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${background}${art}</svg>`;
}

export function appIconDataUri(options: { maskable: boolean }): string {
  return `data:image/svg+xml;base64,${Buffer.from(appIconSvg(options)).toString("base64")}`;
}
