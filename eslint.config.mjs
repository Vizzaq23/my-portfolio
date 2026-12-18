import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // Standalone React documents use normal anchors outside the App Router.
    files: ["cave/src/**/*.tsx"],
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
  {
    files: ["scripts/*.cjs", "public/worlds/home-magicpixel/*.cjs"],
    languageOptions: { sourceType: "commonjs" },
    rules: {
      "@typescript-eslint/no-require-imports": ["error", {
        allow: [
          "^(?:node:)?(?:fs(?:/promises)?|path|crypto)$",
          "^sharp$",
          "^\\./palettes\\.json$",
        ],
      }],
    },
  },
  {
    rules: {
      "@next/next/no-img-element": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "prefer-const": "off",
    },
  },
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      // The cave has its own compiler, dependencies and browser bundles.
      "cave/node_modules/**",
      "cave/tools/*.cjs",
      "public/cave/app.js",
      "public/cave/world.js",
      // Pinned third-party modules. npm run lint checks their syntax and integrity separately.
      "public/atlas/walk-preview/vendor/BufferGeometryUtils.js",
      "public/atlas/walk-preview/vendor/GLTFLoader.js",
      "public/atlas/walk-preview/vendor/three.module.js",
    ],
  },
];

export default eslintConfig;
