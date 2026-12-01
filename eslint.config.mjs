import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // design reference sources (three.js r128 prototypes), not app code
    "design/**",
    // the museum (three.js r187 and the Draco decoder are vendored) and its generated copy (scripts/sync-museum.mjs)
    "design/museum/**",
    "public/museum/**",
  ]),
]);

export default eslintConfig;
