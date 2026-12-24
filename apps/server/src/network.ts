import { existsSync } from "node:fs";
import { networkInterfaces } from "node:os";

function priority(address: string): number {
  if (address.startsWith("192.168.")) return 0;
  if (address.startsWith("10.")) return 1;
  if (address.startsWith("172.")) return 2;
  return 3;
}

/**
 * LAN IPv4 addresses of this machine, most likely first.
 * LAN_IP overrides detection. Inside Docker the container's interfaces are
 * not the host's, so they are ignored.
 */
export function getLanAddresses(): string[] {
  const forced = process.env.LAN_IP?.trim();
  if (forced) return [forced];
  if (existsSync("/.dockerenv")) return [];

  const addresses: string[] = [];
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal && !entry.address.startsWith("169.254.")) {
        addresses.push(entry.address);
      }
    }
  }
  return [...new Set(addresses)].sort((a, b) => priority(a) - priority(b));
}
