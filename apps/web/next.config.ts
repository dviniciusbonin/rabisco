import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

// Em modo dev, o Next bloqueia scripts acessados por outro host, o que deixa a página
// "morta" nos celulares. Liberamos os IPs atuais e todas as faixas de rede privada,
// para que trocar de Wi-Fi (e de IP) com o servidor rodando continue funcionando.
const lanHosts = Object.values(networkInterfaces())
  .flatMap((entries) => entries ?? [])
  .filter((entry) => entry.family === "IPv4" && !entry.internal)
  .map((entry) => entry.address);
const privateRanges = ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"];

const nextConfig: NextConfig = {
  transpilePackages: ["@rabisco/shared"],
  allowedDevOrigins: [...lanHosts, ...privateRanges],
  devIndicators: false,
  // Não gerar AGENTS.md automaticamente no projeto.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
