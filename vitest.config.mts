import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => {
  // `npm run check:model` проверяет настоящую модель, поэтому ему нужен ключ.
  const isModelCheck = mode === "model";
  if (isModelCheck) process.loadEnvFile(".env.local");

  return {
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    test: isModelCheck
      ? { include: ["tests/model/*.check.ts"], testTimeout: 60_000 }
      : { include: ["tests/**/*.test.ts"] },
  };
});
