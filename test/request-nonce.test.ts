import { expect, it, vi } from "vitest"
import { makeRequestNonce } from "../src/kit/RequestNonce.ts"

it("separates request prefixes without a wall clock when randomUUID is unavailable", () => {
	let sample = 0
	const getRandomValues = vi.fn((bytes: Uint8Array) => bytes.fill(++sample))
	vi.stubGlobal("crypto", { getRandomValues })
	const clock = vi.spyOn(Date, "now")
	let first: string
	let second: string
	let clockReads: number
	try {
		first = makeRequestNonce()
		second = makeRequestNonce()
		clockReads = clock.mock.calls.length
	} finally {
		clock.mockRestore()
		vi.unstubAllGlobals()
	}

	expect(clockReads).toBe(0)
	expect(getRandomValues).toHaveBeenCalledTimes(2)
	expect(first).toBe("01".repeat(16))
	expect(second).toBe("02".repeat(16))
})
