import { Mount, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Queue, Schema, Stream } from "effect"
import { Button } from "../Button.ts"
import { sx } from "../Sx.ts"
import { color, radius, shadow, space } from "../tokens.stylex.ts"

const styles = stylex.create({
	root: {
		position: "relative",
		display: "grid",
		gridTemplateRows: "minmax(0, 1fr)",
		minWidth: 0,
		minHeight: 0,
	},
	viewport: {
		minWidth: 0,
		minHeight: 0,
		overflowY: "auto",
		scrollBehavior: "auto",
		paddingInlineEnd: space.xxs,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: -2,
	},
	limit: (height: number) => ({ maxHeight: `${height}px` }),
	content: { display: "flow-root" },
	actions: {
		position: "absolute",
		insetInline: 0,
		insetBlockEnd: space.md,
		display: "flex",
		justifyContent: "center",
		pointerEvents: "none",
	},
	jump: {
		pointerEvents: "auto",
		borderRadius: radius.full,
		backgroundColor: { default: color.overlay, ":hover": color.raised },
		boxShadow: shadow.md,
	},
})

const Message = UiSchema.TaggedEnum({
	FollowingChanged: { following: Schema.Boolean },
	ClickedJump: {},
})

const bottomTolerance = 2

const watchScrollport = (viewport: HTMLElement, resized: () => void, scrolled: () => void) => {
	const resize = new ResizeObserver(resized)
	resize.observe(viewport)
	const content = viewport.firstElementChild
	if (content !== null) resize.observe(content)
	viewport.addEventListener("scroll", scrolled, { passive: true })
	return () => {
		resize.disconnect()
		viewport.removeEventListener("scroll", scrolled)
	}
}

const jumpToBottom = (viewport: HTMLElement, focus: boolean) => {
	viewport.scrollTop = viewport.scrollHeight
	if (focus) viewport.focus({ preventScroll: true })
}

export interface ConversationScrollState {
	readonly following: boolean
	readonly canJump: boolean
}

function attachScrollport(viewport: HTMLElement, report: (state: ConversationScrollState) => void) {
	let following = false
	let lastTop = viewport.scrollTop
	let lastState: ConversationScrollState | undefined

	const sync = (scrolled: boolean) => {
		if (viewport.clientHeight === 0) return
		const top = viewport.scrollTop
		const bottom = viewport.scrollHeight - viewport.clientHeight
		const atBottom = bottom - top <= bottomTolerance
		if (!atBottom && lastTop - top > bottomTolerance) following = false
		// Growing a page that initially fits must leave it at the top. A resize or an
		// upward clamp from shrinking content doesn't count as arriving at the end.
		if (scrolled && atBottom && bottom > bottomTolerance && top > lastTop) following = true
		if (following && !atBottom) viewport.scrollTop = bottom
		if (scrolled || following) lastTop = viewport.scrollTop
		const canJump = !following && bottom > bottomTolerance
		if (lastState?.following === following && lastState.canJump === canJump) return
		lastState = { following, canJump }
		report(lastState)
	}

	const dispose = watchScrollport(viewport, () => sync(false), () => sync(true))
	sync(false)
	return {
		jump: () => {
			following = true
			jumpToBottom(viewport, true)
			sync(false)
		},
		dispose,
	}
}

/**
 * Attach follow behavior to an existing named, focusable overflow region. Its stable first
 * child should contain the growing content. Map the reported state with `Mount.map` and
 * increment `jump` on activation of the app's Jump to latest button when `canJump` is true.
 * Mounting preserves the initial scroll position. Only an explicit jump moves focus.
 */
export const AttachConversationViewport = Mount.makeStream("ConversationViewport.Attach", { args: { jump: Schema.Number } },
	(viewport: HTMLElement, initial, changes) => Stream.callback<ConversationScrollState>(Effect.fnUntraced(function* (queue) {
		const observer = yield* Effect.acquireRelease(
			Effect.sync(() => attachScrollport(viewport, (state) => Queue.offerUnsafe(queue, state))),
			(observer) => Effect.sync(observer.dispose),
		)
		let lastJump = initial.jump
		yield* Stream.runForEach(changes, ({ jump }) => Effect.sync(() => {
			if (jump === lastJump) return
			lastJump = jump
			observer.jump()
		})).pipe(Effect.forkScoped)
	})),
)

function observeViewport(viewport: HTMLElement, report: (following: boolean) => void) {
	let following = true
	let previousTop = viewport.scrollTop

	const follow = (next: boolean) => {
		if (following === next) return
		following = next
		report(next)
	}

	const sync = () => {
		if (viewport.clientHeight === 0) return
		const top = viewport.scrollTop
		const bottom = viewport.scrollHeight - viewport.clientHeight
		if (bottom - top <= bottomTolerance) {
			follow(true)
			previousTop = bottom
			return
		}
		// Growth alone leaves the previous scroll position in place. Only actual upward
		// movement pauses following, even when a scroll and a resize arrive in one frame.
		if (previousTop - top > bottomTolerance) follow(false)
		if (following) viewport.scrollTop = bottom
		previousTop = viewport.scrollTop
	}

	const dispose = watchScrollport(viewport, sync, sync)
	sync()

	return {
		jump: (focus: boolean) => {
			// the Jump button disappears once following, so focus moves to the region it scrolled; a send
			// leaves focus in the composer
			jumpToBottom(viewport, focus)
			sync()
		},
		dispose,
	}
}

const ObserveViewport = Mount.makeStream("ConversationViewport.Observe", { args: { jump: Schema.Number, latest: Schema.optional(Schema.String) } },
	(viewport: HTMLElement, initial, changes) => Stream.callback<typeof Message.Type>(Effect.fnUntraced(function* (queue) {
		const observer = yield* Effect.acquireRelease(
			Effect.sync(() => observeViewport(viewport, (following) => Queue.offerUnsafe(queue, Message.FollowingChanged({ following })))),
			(observer) => Effect.sync(observer.dispose),
		)
		let lastJump = initial.jump
		let lastLatest = initial.latest
		yield* Stream.runForEach(changes, ({ jump, latest }) => Effect.sync(() => {
			// the reader asked for the newest, or sent something of their own: either way, go there
			if (jump === lastJump && latest === lastLatest) return
			const asked = jump !== lastJump
			lastJump = jump
			lastLatest = latest
			observer.jump(asked)
		})).pipe(Effect.forkScoped)
	})),
)

/** A bounded conversation region that follows new content until the reader scrolls back.
 * Place a chronological transcript in the content slot and the composer outside the viewport.
 * Set maxHeight in CSS pixels or let a constrained parent size the viewport.
 */
export const ConversationViewport = Html.component({
	name: "ConversationViewport",
	props: Schema.Struct({
		/** the region's accessible name: "Conversation with the agent" */
		label: Schema.String,
		/** the tallest the viewport grows, in CSS pixels; without it, a constrained parent sizes it */
		maxHeight: Schema.optional(Schema.Number),
		/**
		 * The id of the reader's own newest message. When it changes (they sent something), the view
		 * jumps to the bottom and follows again, even if they had scrolled back.
		 */
		latest: Schema.optional(Schema.String),
	}),
	model: Schema.Struct({ following: Schema.Boolean, jump: Schema.Number }),
	message: Message,
	slots: ["content"],
	restore: false,
}).make({
	init: () => ({ following: true, jump: 0 }),
	update: {
		FollowingChanged: ($, { following }) => $.evolve({ following }),
		ClickedJump: ($) => $.evolve({ jump: (jump) => jump + 1 }),
	},
	view: (h, model) => {
		const { label, maxHeight } = h.props
		return h.div.attrs(sx(styles.root)).children(
			h.div.key("viewport")
				.attrs({ role: "region", "aria-label": label, tabindex: "0", ...sx(styles.viewport, maxHeight !== undefined && styles.limit(maxHeight)) })
				.onMount(ObserveViewport({ jump: model.jump, latest: h.props.latest }))
				.children(h.div.attrs(sx(styles.content)).children(h.slots.content)),
			!model.following && h.div.key("actions").attrs(sx(styles.actions)).children(
				Button(h, { style: styles.jump }).on("click", Message.ClickedJump()).children(
					h.svg.attrs({ viewBox: "0 0 16 16", width: "14", height: "14", fill: "none", "aria-hidden": "true" }).children(
						h.path.attrs({ d: "M8 3v10M3.5 8.5 8 13l4.5-4.5", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round", "stroke-linejoin": "round" }),
					),
					"Jump to latest",
				),
			),
		)
	},
})
