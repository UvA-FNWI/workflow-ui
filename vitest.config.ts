import path from "path";
import {defineConfig} from "vitest/config";

export default defineConfig({
    resolve: {
        alias: {
            "~": path.resolve(__dirname, "src"),
        },
    },
    test: {
        // Let jsdom provide localStorage in the test workers.
        execArgv: ["--no-experimental-webstorage"],
        environment: "jsdom",
        include: ["src/**/*.test.{ts,tsx}"],
        setupFiles: ["@testing-library/jest-dom/vitest"],
    },
});
