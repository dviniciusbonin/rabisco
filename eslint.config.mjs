import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  // Next's presets include typescript-eslint, React and a11y rules; they apply to every workspace.
  ...nextVitals,
  ...nextTs,
  {
    settings: { next: { rootDir: "apps/web" } },
  },
  {
    // Icons are rendered by ImageResponse (Satori), where next/image does not apply.
    files: ["apps/web/src/app/apple-icon.tsx", "apps/web/src/app/icons/**"],
    rules: { "@next/next/no-img-element": "off" },
  },
  globalIgnores(["**/node_modules/**", "**/.next/**", "**/dist/**", "**/next-env.d.ts", ".github/modernize/**"]),
]);
