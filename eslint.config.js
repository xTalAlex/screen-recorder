import babelParser from "@babel/eslint-parser";
import compat from "eslint-plugin-compat";

export default [
  {
    files: ["src/**/*.ts"],
    ...compat.configs["flat/recommended"],
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: {
          babelrc: false,
          configFile: false,
          presets: ["@babel/preset-typescript"],
        },
        ecmaVersion: "latest",
        sourceType: "module",
      },
    },
  },
];
