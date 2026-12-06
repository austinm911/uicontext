import { Mount } from "effect/ui"
import { Effect, Schema, Stream } from "effect"

/**
 * Moves focus to the first `target` inside this element each time `asked` changes, unless focus is
 * already inside: a list's current row once a move key is pressed elsewhere on the page.
 */
export const FocusInside = Mount.makeStream("templates/FocusInside", { args: { asked: Schema.Number, target: Schema.String } }, (node: HTMLElement, _args, changes) =>
	Stream.drop(changes, 1).pipe(
		Stream.tap(({ target }) => Effect.sync(() => {
			if (!node.contains(document.activeElement)) node.querySelector<HTMLElement>(target)?.focus()
		})),
		Stream.drain,
	))
