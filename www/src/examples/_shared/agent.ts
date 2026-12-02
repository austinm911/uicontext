import { Effect } from "effect"
import { AgentRegistry, type Json } from "../../../../src/agent/Agent.ts"
import { AgentPolicy, makeTools } from "../../../../src/agent/AgentPage.ts"

// Stands in for a browser agent in the examples: it calls the page's own tools, as an agent does
// through WebMCP, so the examples work in any browser. In an app, agents call these tools themselves.

type ToolName = "page_snapshot" | "page_query" | "page_act"

/** Calls one of the page's tools with the given allow list, and resolves with its JSON result. */
export const callTool = (name: ToolName, input: { readonly [key: string]: Json }, allow: ReadonlyArray<string>) =>
	Effect.gen(function* () {
		const registry = yield* AgentRegistry
		const policy = yield* AgentPolicy
		const tool = makeTools({ registry, allow: { actions: allow }, policy }).find((t) => t.name === name)!
		return yield* Effect.promise((signal) => tool.execute(input, signal))
	})

/** The first step's error from a `page_act` result, or undefined when every step ran. */
export const errorOf = (result: Json): string | undefined => {
	const top = result as { readonly error?: string; readonly results?: ReadonlyArray<{ readonly error?: string }> }
	return top.error ?? top.results?.find((r) => r.error !== undefined)?.error
}

/** What happened, for the person: `done` when it ran, `denied` when nobody allowed it, or the error. */
export const outcomeOf = (result: Json, words: { readonly done: string; readonly denied: string }): string => {
	const error = errorOf(result)
	if (error === undefined) return words.done
	return error.includes("confirm") ? words.denied : error
}
