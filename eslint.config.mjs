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
    // generated copy of design/walkthrough (scripts/sync-walkthrough.mjs)
    "public/walkthrough/**",
    // the museum kit (three.js r187 and the Draco decoder are vendored) and its generated copy
    "design/museum/**",
    "public/museum/**",
  ]),
]);

export default eslintConfig;
