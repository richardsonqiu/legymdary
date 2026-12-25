import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Pickers and pop-ups are our own (components/pickers.tsx, components/dialogs.tsx), never the browser's.
    files: ["app/**/*.tsx", "components/**/*.tsx"],
    rules: {
      "no-restricted-globals": ["error", ...["alert", "confirm", "prompt"].map((name) => ({ name, message: "Use components/dialogs.tsx." }))],
      "no-restricted-properties": ["error", ...["alert", "confirm", "prompt"].map((property) => ({ object: "window", property, message: "Use components/dialogs.tsx." }))],
      "no-restricted-syntax": [
        "error",
        { selector: "JSXOpeningElement[name.name='select']", message: "Use Select from components/pickers.tsx." },
        { selector: "JSXAttribute[name.name='type'][value.value=/^(date|time|month|week|datetime-local|color)$/]", message: "Use DateField or TimeField from components/pickers.tsx." },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Workspaces are linted/type-checked by their own tooling.
    "packages/**",
    "apps/**",
    // macOS AppleDouble metadata files (created on the external/exFAT volume).
    "**/._*",
  ]),
]);

export default eslintConfig;
