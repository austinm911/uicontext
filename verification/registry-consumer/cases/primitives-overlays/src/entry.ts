import { UiSchema } from "effect/ui"
import { BrowserHost, Html } from "effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { Checkbox } from "./ui/uicontext/components/Checkbox.ts"
import { Menu } from "./ui/uicontext/components/Menu.ts"
import { Sheet } from "./ui/uicontext/components/Sheet.ts"
import { Switch } from "./ui/uicontext/components/Switch.ts"
import { showToast, Toaster, ToastProvider } from "./ui/uicontext/components/Toast.ts"
import "./base.css"

document.documentElement.style.colorScheme = new URLSearchParams(location.search).get("theme") === "dark" ? "dark" : "light"

// The app's body, inside the Toaster, so its update can post toasts.
const BodyMessage = UiSchema.TaggedEnum({
	ToggledDigest: { checked: Schema.Boolean },
	ToggledTerms: { checked: Schema.Boolean },
	PickedMenu: { value: Schema.String },
	ToggledMenu: { value: Schema.String, checked: Schema.Boolean },
	OpenedSheet: {},
	ClosedSheet: {},
})

const Body = Html.component({
	name: "RegistryPrimitivesBody",
	props: Schema.Struct({ undone: Schema.Number }),
	model: Schema.Struct({ digest: Schema.Boolean, terms: Schema.Boolean, pinned: Schema.Boolean, sheet: Schema.Boolean, last: Schema.String }),
	message: BodyMessage,
}).make({
	init: () => ({ digest: false, terms: false, pinned: false, sheet: false, last: "" }),
	update: {
		ToggledDigest: ($, { checked }) => $.evolve({ digest: checked }),
		ToggledTerms: ($, { checked }) => $.evolve({ terms: checked }),
		PickedMenu: ($, { value }) =>
			$.evolve({ last: value }).send(ToastProvider, showToast({ id: `picked:${value}`, title: `Archived ${value}`, variant: "success" })),
		ToggledMenu: ($, { checked }) => $.evolve({ pinned: checked }),
		OpenedSheet: ($) => $.evolve({ sheet: true }),
		ClosedSheet: ($) => $.evolve({ sheet: false }),
	},
	view: (h, model) =>
		h.div.children(
			Switch(h, { checked: model.digest, label: "Weekly digest", onToggle: (checked) => BodyMessage.ToggledDigest({ checked }) }),
			Checkbox(h, { checked: model.terms, label: "Accept the terms", onToggle: (checked) => BodyMessage.ToggledTerms({ checked }) }),
			Menu(h, {
				props: {
					label: "Issue actions",
					entries: [
						{ _tag: "Item", value: "issue", label: "Archive", shortcut: "mod+a" },
						{ _tag: "Checkbox", value: "pinned", label: "Pinned", checked: model.pinned },
					],
				},
				onEmit: {
					RequestedPick: ({ value }) => BodyMessage.PickedMenu({ value }),
					RequestedToggle: ({ value, checked }) => BodyMessage.ToggledMenu({ value, checked }),
					RequestedPickRadio: () => undefined,
				},
			}),
			Sheet(h, {
				open: model.sheet,
				title: "Filters",
				onRequestedOpen: BodyMessage.OpenedSheet(),
				onRequestedClose: BodyMessage.ClosedSheet(),
				trigger: (sheet) => sheet.trigger(h.button).children("Open filters"),
				children: [h.p.children("Pick filters.")],
			}),
			h.output.attrs({ "aria-label": "State" }).children(
				`digest=${model.digest} terms=${model.terms} pinned=${model.pinned} last=${model.last} undone=${h.props.undone}`,
			),
		),
})

const AppMessage = UiSchema.TaggedEnum({ ClickedUndo: {} })
const App = Html.component({ name: "RegistryPrimitives", model: Schema.Struct({ undone: Schema.Number }), message: AppMessage }).make({
	init: () => ({ undone: 0 }),
	update: { ClickedUndo: ($) => $.evolve({ undone: (n) => n + 1 }) },
	view: (h, model) =>
		Toaster(h, {
			action: () => ({ label: "Undo", message: AppMessage.ClickedUndo() }),
			children: [Body(h, { props: { undone: model.undone } })],
		}),
})

Effect.runFork(Layer.launch(BrowserHost.mount(App, {}, document.querySelector("main")!)))
