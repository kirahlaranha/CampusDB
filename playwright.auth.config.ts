import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.auth.ts",
  use: {
    baseURL: "http://localhost:3000",
  },
  workers: 1,
  timeout: 60000,
  expect: {
    timeout: 10000,
  },
});
