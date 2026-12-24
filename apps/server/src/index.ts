import { fileURLToPath } from "node:url";
import { SERVER_PORT, WEB_PORT } from "@rabisco/shared";
import { createRabiscoServer } from "./createServer";
import { loadWordBank } from "./game/words";
import { getLanAddresses } from "./network";

const port = Number(process.env.SERVER_PORT ?? SERVER_PORT);
const webPort = Number(process.env.WEB_PORT ?? WEB_PORT);
// src/index.ts (dev) e dist/index.js (produção) ficam no mesmo nível, logo "../words" funciona nos dois.
const wordsDir = process.env.WORDS_DIR ?? fileURLToPath(new URL("../words", import.meta.url));

const words = loadWordBank(wordsDir);
const server = createRabiscoServer({ words, webPort });

server
  .listen(port)
  .then(() => {
    const lan = getLanAddresses();
    const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;
    const green = (s: string) => `\x1b[32m${s}\x1b[0m`;
    const lines = [
      "",
      green(bold("🎨 Rabisco! iniciado com sucesso!")),
      "",
      `   Local:      ${bold(`http://localhost:${webPort}`)}`,
      ...(lan.length > 0
        ? lan.map((ip, i) => `   ${i === 0 ? "Rede local:" : "            "} ${bold(`http://${ip}:${webPort}`)}`)
        : ["   Rede local: nenhum endereço IPv4 encontrado (no Docker, defina LAN_IP com o IP do computador)"]),
      "",
      `   Servidor multiplayer na porta ${port} · ${words.length} palavras carregadas`,
      "   Abra o endereço da rede local no navegador dos celulares (mesmo Wi-Fi).",
      "",
    ];
    console.log(lines.join("\n"));
  })
  .catch((error: unknown) => {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "EADDRINUSE") {
      console.error(`A porta ${port} já está em uso. Feche a outra instância do Rabisco! ou defina SERVER_PORT.`);
    } else {
      console.error("Falha ao iniciar o servidor:", error);
    }
    process.exit(1);
  });

const shutdown = () => {
  void server.close().finally(() => process.exit(0));
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
