import { ESLint } from "eslint"
import { describe, expect, it } from "vitest"
import { keyedChange } from "../src/Motion.ts"
import { reducedMotion, semantic } from "../tokens/source.ts"

// The motion tokens hold the craft rules as numbers, and the lint rules keep code on the tokens.

const ms = (value: string) => {
	const match = /^(\d+(?:\.\d+)?)(ms|s)$/u.exec(value)
	if (match === null) throw new Error(`Not a duration: ${value}`)
	return Number(match[1]) * (match[2] === "s" ? 1000 : 1)
}
const { motion } = semantic

describe("motion tokens", () => {
	it("keeps interface motion under 300ms, and drawers under 500ms", () => {
		for (const key of ["fast", "base", "slow", "enter", "exit", "move"] as const) expect(ms(motion[key]), key).toBeLessThan(300)
		expect(ms(motion.drawer)).toBeLessThanOrEqual(500)
	})

	it("leaves faster than it comes", () => {
		expect(ms(motion.exit)).toBeLessThan(ms(motion.enter))
		expect(ms(motion.slow)).toBeLessThan(ms(motion.drawer))
	})

	it("uses custom curves that land softly, none of them easing in", () => {
		for (const key of ["ease", "easeOut", "easeInOut", "easeDrawer"] as const) {
			const match = /^cubic-bezier\(([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)\)$/u.exec(motion[key])
			expect(match, key).not.toBeNull()
			// the second control point sits early and at the top: the curve settles, where an ease-in
			// (0.42, 0, 1, 1) is still speeding up as it arrives
			expect(Number(match![3]), key).toBeLessThanOrEqual(0.32)
			expect(Number(match![4]), key).toBe(1)
		}
		// strong, not the built-in ease-out (0, 0, 0.58, 1): it covers most of the way at once
		expect(Number(/^cubic-bezier\([\d.]+, ([\d.]+)/u.exec(motion.easeOut)![1])).toBeGreaterThanOrEqual(0.9)
	})

	it("presses and grows subtly, never from nothing", () => {
		expect(Number(motion.press)).toBeGreaterThanOrEqual(0.95)
		expect(Number(motion.press)).toBeLessThan(1)
		expect(Number(motion.pop)).toBeGreaterThanOrEqual(0.9)
		expect(Number(motion.pop)).toBeLessThan(1)
	})

	it("drops travel and growth for reduced motion but keeps fade timing", () => {
		expect(reducedMotion).toEqual({ move: "0ms", press: "1", pop: "1", shift: "0px" })
		for (const key of ["fast", "base", "enter", "exit"] as const) expect(key in reducedMotion).toBe(false)
	})
})

describe("keyedChange", () => {
	it("skips the animation for a popup the keyboard opened or closed, not for a press", () => {
		for (const reason of ["input-change", "list-navigation", "escape-key", "focus-out"]) expect(keyedChange(reason), reason).toBe(true)
		for (const reason of ["trigger-press", "input-press", "outside-press", "item-press"]) expect(keyedChange(reason), reason).toBe(false)
	})
})

describe("motion lint rules", () => {
	const eslint = new ESLint({ cwd: process.cwd() })
	const lint = async (style: string) => {
		const code = `import * as stylex from "@stylexjs/stylex"\nimport { motion } from "./tokens.stylex.ts"\nexport const styles = stylex.create({ a: { ${style} } })\n`
		const [result] = await eslint.lintText(code, { filePath: "src/MotionProbe.ts" })
		return result!.messages.filter((m) => m.ruleId === "no-restricted-syntax").length
	}

	it.each([
		["transitionProperty: \"all\""],
		["transform: { default: \"none\", \":is([data-starting-style])\": \"scale(0)\" }"],
		["transitionTimingFunction: \"ease-out\""],
		["animationTimingFunction: \"cubic-bezier(0.4, 0, 0.2, 1)\""],
		["transitionDuration: \"300ms\""],
		["animationDuration: \"180ms\""],
		["transitionProperty: \"opacity, height\""],
		["transitionProperty: \"margin-inline-start\""],
		["transform: { default: \"none\", \":active\": \"scale(0.95)\" }"],
	])("flags %s", async (style) => {
		expect(await lint(style)).toBe(1)
	})

	it.each([
		["transitionProperty: \"opacity, transform\", transitionDuration: motion.enter, transitionTimingFunction: motion.easeOut"],
		["transform: { default: \"none\", \":active\": `scale(${motion.press})` }"],
		["animationDuration: \"1.2s\", animationTimingFunction: \"linear\""],
		["transitionDuration: \"0s\""],
		["transform: \"scaleX(0)\""],
	])("allows %s", async (style) => {
		expect(await lint(style)).toBe(0)
	})
}, 60_000)
