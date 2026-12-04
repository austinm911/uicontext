import { defineConfig } from "vitest/config"

// Tests of the terminal and native views, and of the shared cores they run. Those hosts take
// components built on `effect/ui`; until this repo's imports move there from `@effect/ui`, the alias
// loads one copy of the framework for both.
export default defineConfig({
	resolve: { alias: [{ find: /^@effect\/ui(?=\/|$)/u, replacement: "effect/ui" }] },
	test: { include: ["test/hosts/**/*.test.ts"] },
})
