import { describe, expect, it } from "vitest"
import { only } from "../src/Emit.ts"

type Event = { readonly _tag: "Saved"; readonly id: string } | { readonly _tag: "Closed" }

describe("only", () => {
	it("calls the handler for its event and ignores the rest", () => {
		const onEmit: (event: Event) => string | undefined = only({ Saved: ({ id }) => `saved ${id}` })
		expect(onEmit({ _tag: "Saved", id: "a" })).toBe("saved a")
		expect(onEmit({ _tag: "Closed" })).toBeUndefined()
	})

	it("takes its events from where it is passed", () => {
		// @ts-expect-error not one of the events
		const onEmit: (event: Event) => string | undefined = only({ Opened: () => "opened" })
		expect(onEmit({ _tag: "Closed" })).toBeUndefined()
	})
})
