import { Html, HtmlServer } from "@effect/ui/html"
import { TestHost } from "@effect/ui/testing"
import { Effect, Layer, Schema, type Scope } from "effect"
import * as Agent from "../src/agent/Agent.ts"
import { makeTools } from "../src/agent/AgentPage.ts"

// Shared by the editing and navigation kit tests: render a view to server HTML, and drive a page's
// agent contracts through the real page tools on TestHost.

/** The server-rendered HTML of a stateless view. */
export const serverHtml = (view: (h: Html.H<never>) => any) => {
	const Host = Html.component({ name: "Host", model: Schema.Struct({}), message: Schema.Never }).make({
		init: () => ({}),
		update: ($) => $.model,
		view: (h) => h.div.children(view(h as Html.H<never>) as any),
	})
	return renderHtml(Host, {})
}

/** The server-rendered HTML of a component. */
export const renderHtml = (component: any, props: unknown) =>
	Effect.runPromise(HtmlServer.renderToHtml(component, props) as Effect.Effect<{ readonly html: string }>).then(
		(r) => r.html,
	)

/** Mounts a page on TestHost with a live agent registry and every action allowed. */
export const agentPage = (page: any, props: unknown, actions: ReadonlyArray<string>) =>
	Effect.gen(function* () {
		const registry = Agent.makeRegistry()
		const activity: Array<unknown> = []
		const tools = makeTools({
			registry,
			allow: { actions },
			policy: { decide: () => Effect.succeed("allow") },
			onActivity: (a) => activity.push(a),
		})
		const call = (name: string) => (input: any) =>
			Effect.promise(() =>
				tools.find((t) => t.name === name)!.execute(input, new AbortController().signal),
			) as Effect.Effect<any>
		const root = yield* (
			TestHost.mount(page, props) as Effect.Effect<
				TestHost.TestRoot<any, any, any, any>,
				never,
				TestHost.TestHost | Scope.Scope
			>
		).pipe(Effect.provide(Layer.succeed(Agent.AgentRegistry, registry)))
		yield* TestHost.settle
		return {
			root,
			registry,
			activity,
			snapshot: () => call("page_snapshot")({}),
			query: (id: string) => call("page_query")({ id }),
			act: (...steps: ReadonlyArray<unknown>) => call("page_act")({ steps }),
		}
	})

export const run = <A, E>(effect: Effect.Effect<A, E, TestHost.TestHost | Scope.Scope>) =>
	Effect.runPromise(effect.pipe(Effect.scoped, Effect.provide(TestHost.layer())))
