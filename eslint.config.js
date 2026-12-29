import babelParser from "@babel/eslint-parser";
import js from "@eslint/js";
import compat from "eslint-plugin-compat";

const parserOptions = {
  requireConfigFile: false,
  babelOptions: {
    babelrc: false,
    configFile: false,
    presets: ["@babel/preset-typescript"],
  },
  ecmaVersion: "latest",
  sourceType: "module",
};

export default [
  {
    files: ["src/**/*.ts"],
    ...compat.configs["flat/recommended"],
    languageOptions: {
      parser: babelParser,
      parserOptions,
    },
  },
  {
    files: ["src/**/*.ts", "test/**/*.ts"],
    ...js.configs.recommended,
    languageOptions: {
      parser: babelParser,
      parserOptions,
    },
    rules: {
      ...js.configs.recommended.rules,
      "no-undef": "off",
      "no-unused-vars": "off",
    },
  },
];
