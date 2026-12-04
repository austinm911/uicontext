import { Subscription } from "@effect/ui"
import { Effect, Queue, Stream } from "effect"

// Page keys: the single-key shortcuts an app answers from anywhere (c for compose, j and k to move,
// g then i to go to the inbox). Every template and kit piece registers them here, so they share
// one rule: a key someone types into something never runs a shortcut. A page key is left alone when
// focus is in a text field, an editor or a role=textbox; inside a dialog, menu, listbox or popover;
// inside a region that owns its keys (a compose window, a composer: spread `ownKeys` on it); while
// a modal is open anywhere; mid-composition; or once an element has taken the key.
//
//   subscriptions: () => [pageKeys("Mail", [{ key: "c", message: Msg.PressedCompose() }])]
//
// Keys with Ctrl, Cmd or Alt aren't page keys; a raw document listener that answers one of those
// still checks `takesPageKey` before it answers a plain key.

/** One page shortcut: a key, or keys pressed in turn ("g" then "i"), and what it asks for. */
export type PageKey<M> = {
	readonly message: M
	/** when set, the key matches only with Shift down (true) or up (false); unset, either */
	readonly shift?: boolean
	/** whether a held key repeats it; off by default */
	readonly repeat?: boolean
} & ({ readonly key: string; readonly keys?: never } | { readonly keys: readonly [string, ...Array<string>]; readonly key?: never })

/** Spread on a region whose keys are its own, such as a compose window: page keys stay off inside it. */
export const ownKeys = { "data-own-keys": "" } as const

const textInputs = new Set(["", "text", "search", "email", "url", "tel", "password", "number", "date", "datetime-local", "month", "time", "week"])

/** Whether `target` takes typed text: a text field, a select, an editor or a role=textbox. */
export const isTypingTarget = (target: EventTarget | null): boolean => {
	if (!(target instanceof Element)) return false
	if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true
	if (target instanceof HTMLInputElement) return textInputs.has(target.type)
	if (target instanceof HTMLElement && target.isContentEditable) return true
	return target.closest("[role=textbox], [role=searchbox], [role=spinbutton]") !== null
}

// A surface that's leaving (its exit animation runs) no longer holds the keyboard.
const leaving = (element: Element) => element.closest("[data-ending-style]") !== null

const layer = "dialog[open], [role=dialog], [role=alertdialog], [role=menu], [role=listbox], [popover]"
const modal = "dialog:modal, [aria-modal=true]"

/**
 * Whether a keydown is free to run a page shortcut: nothing took it, it isn't typed into anything,
 * and no dialog, popover or region that owns its keys stands between it and the page.
 */
export const takesPageKey = (event: KeyboardEvent): boolean => {
	if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return false
	const target = event.target instanceof Element ? event.target : null
	if (isTypingTarget(target)) return false
	if (target?.closest("[data-own-keys]") != null) return false
	const surface = target?.closest(layer)
	// a toast is a dialog in the top layer, but it never takes typing
	if (surface != null && !leaving(surface) && surface.closest("[data-toast-viewport]") === null) return false
	const document = target?.ownerDocument ?? globalThis.document
	return ![...document.querySelectorAll(modal)].some((open) => !leaving(open) && open.checkVisibility())
}

// How long a key sequence waits for its next key.
const SEQUENCE_MS = 1000

const keysOf = <M>(row: PageKey<M>): ReadonlyArray<string> => (row.keys === undefined ? [row.key] : row.keys)

const fits = <M>(row: PageKey<M>, press: KeyboardEvent, at: number) =>
	keysOf(row)[at] === press.key && (row.shift === undefined || row.shift === press.shiftKey) && (!press.repeat || row.repeat === true)

/**
 * The page's single-key shortcuts and key sequences, as a Subscription. A row fires only when
 * `takesPageKey` says the key is free, and the key's default is cancelled when a row takes it.
 * Rows match in order; a sequence waits a second for its next key.
 */
export const pageKeys = <M>(name: string, table: ReadonlyArray<PageKey<M>>): Subscription.Subscription<M> =>
	Subscription.make(`PageKeys/${name}`, JSON.stringify(table.map((row) => [keysOf(row), row.shift ?? null, row.repeat ?? false, row.message])), () =>
		Stream.callback<M>((queue) =>
			Effect.acquireRelease(
				Effect.sync(() => {
					let pending: Array<KeyboardEvent> = []
					let last = 0
					const match = (presses: ReadonlyArray<KeyboardEvent>) => {
						const open = table.filter((row) => keysOf(row).length >= presses.length && presses.every((p, i) => fits(row, p, i)))
						const done = open.find((row) => keysOf(row).length === presses.length)
						return { done, waiting: open.some((row) => keysOf(row).length > presses.length) }
					}
					const keydown = (event: KeyboardEvent) => {
						if (!takesPageKey(event) || ["Shift", "Control", "Alt", "Meta", "AltGraph"].includes(event.key)) return
						const runs = event.timeStamp - last <= SEQUENCE_MS && pending.length > 0 ? [[...pending, event], [event]] : [[event]]
						last = event.timeStamp
						for (const presses of runs) {
							const { done, waiting } = match(presses)
							if (done === undefined && !waiting) continue
							event.preventDefault()
							pending = done === undefined ? presses : []
							if (done !== undefined) Queue.offerUnsafe(queue, done.message)
							return
						}
						pending = []
					}
					document.addEventListener("keydown", keydown)
					return keydown
				}),
				(keydown) => Effect.sync(() => document.removeEventListener("keydown", keydown)),
			),
		),
	)
