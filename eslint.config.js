const { defineConfig, globalIgnores } = require("eslint/config");
const nextCoreWebVitals = require("eslint-config-next/core-web-vitals");

module.exports = defineConfig([
  ...nextCoreWebVitals,
  globalIgnores([
    ".next/**",
    ".pi/**",
    "coverage/**",
    "node_modules/**",
    "next-env.d.ts",
  ]),
]);
