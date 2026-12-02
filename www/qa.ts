import { Component } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"

// Local QA harness: /qa.html?ex=editor/demo mounts one example alone.
const modules = import.meta.glob<Record<string, unknown>>(["./src/examples/*/*.ts", "!./src/examples/_shared/*.ts"])
const params = new URLSearchParams((window as any).__qaQuery ?? location.search)
const ex = params.get("ex") ?? "editor/demo"
const hosts = import.meta.glob<Record<string, unknown>>("./qa-*.ts")
const load = ex.startsWith("@") ? hosts[`./qa-${ex.slice(1)}.ts`] : modules[`./src/examples/${ex}.ts`]
if (load === undefined) throw new Error(`no example ${ex}`)
const module = await load()
const entries = Object.entries(module).filter(([k]) => k !== "example")
let component: any = entries.find(([, v]) => Component.isComponent(v))?.[1]
if (component === undefined) {
	const view = entries.find(([k, v]) => typeof v === "function" && /^[A-Z]/u.test(k))![1] as any
	component = Html.component({ name: "QaView", model: Schema.Struct({}), message: Schema.Never }).make({
		init: () => ({}),
		update: ($: any) => $.model,
		view: (h: any) => view(h),
	})
}
document.body.replaceChildren()
const root = document.createElement("div")
document.body.append(root)
root.style.padding = params.get("pad") ?? "24px"
document.body.style.background = "var(--qa-bg, Canvas)"
;(window as any).__qa = { ready: false }
Layer.launch(BrowserHost.mount(component, {} as never, root) as Layer.Layer<never>).pipe(Effect.runFork)
;(window as any).__qa.ready = true
