import js from "@eslint/js";
import compat from "eslint-plugin-compat";
import tseslint from "typescript-eslint";

const parserOptions = {
  projectService: true,
  tsconfigRootDir: import.meta.dirname,
};

const languageOptions = {
  parser: tseslint.parser,
  parserOptions,
};

export default [
  {
    files: ["src/**/*.ts"],
    ...compat.configs["flat/recommended"],
    languageOptions,
  },
  {
    files: ["src/**/*.ts", "test/**/*.ts"],
    ...js.configs.recommended,
    languageOptions,
    plugins: { "@typescript-eslint": tseslint.plugin },
    rules: {
      ...js.configs.recommended.rules,
      "no-undef": "off",
      "no-unused-vars": "off",
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
    },
  },
];
