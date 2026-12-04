import { Mount } from "@effect/ui"
import { Effect, Queue, Stream } from "effect"
import { motion } from "../../../tokens.stylex.ts"

// Swipe a row on a touch screen: left to archive, right to snooze. While the finger is down the row
// follows it 1:1, past either end it resists; on release it goes on if it moved far enough or fast
// enough, and springs back otherwise. A vertical move is a scroll and is left alone, and so is
// anything but touch or a pen. The row's element carries `data-swipe-row` with its id; the part that
// moves is its `[data-swipe-face]`, and the row's `data-swipe` says which action shows under it.

export interface Swiped {
	readonly id: string
	readonly action: "archive" | "snooze"
}

const VELOCITY = 0.11 // px per ms: a flick this fast counts, however short
const DISTANCE = 0.35 // of the row's width

export const SwipeRows = Mount.makeStream("SwipeRows", {}, (node: HTMLElement) =>
	Stream.callback<Swiped>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				let drag: {
					readonly pointer: number; readonly row: HTMLElement; readonly face: HTMLElement; readonly id: string
					readonly x: number; readonly y: number; axis: "none" | "x" | "y"; dx: number; samples: Array<{ x: number; t: number }>
				} | null = null
				let swallowClick = false
				const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches
				const settle = (face: HTMLElement, to: number, done?: () => void) => {
					face.style.transition = `transform ${reduced() ? "0s" : to === 0 ? motion.exit : motion.enter} ${motion.easeOut}`
					face.style.transform = to === 0 ? "" : `translateX(${to}px)`
					const finish = () => {
						face.style.transition = ""
						done?.()
					}
					if (reduced()) finish()
					else face.addEventListener("transitionend", finish, { once: true })
				}
				const down = (event: PointerEvent) => {
					if (event.pointerType === "mouse" || drag !== null || !event.isPrimary) return
					const row = (event.target as Element | null)?.closest<HTMLElement>("[data-swipe-row]")
					const face = row?.querySelector<HTMLElement>("[data-swipe-face]")
					if (row == null || face == null || !node.contains(row)) return
					drag = { pointer: event.pointerId, row, face, id: row.dataset["swipeRow"]!, x: event.clientX, y: event.clientY, axis: "none", dx: 0, samples: [{ x: event.clientX, t: event.timeStamp }] }
				}
				const move = (event: PointerEvent) => {
					if (drag === null || event.pointerId !== drag.pointer) return
					const dx = event.clientX - drag.x
					const dy = event.clientY - drag.y
					if (drag.axis === "none") {
						if (Math.hypot(dx, dy) < 8) return
						drag.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? "x" : "y"
						if (drag.axis === "x") {
							// keeps the moves coming if the finger leaves the row
							try {
								drag.face.setPointerCapture(event.pointerId)
							} catch {
								// a pointer the browser no longer tracks: the row still follows the moves it gets
							}
							drag.face.style.transition = "none"
						}
					}
					if (drag.axis !== "x") return
					const width = drag.row.offsetWidth
					// past 60% of the row it resists, as a rubber band would
					const limit = width * 0.6
					const eased = Math.abs(dx) <= limit ? dx : Math.sign(dx) * (limit + (Math.abs(dx) - limit) * 0.25)
					drag.dx = dx
					drag.row.dataset["swipe"] = dx < 0 ? "archive" : "snooze"
					drag.face.style.transform = `translateX(${eased}px)`
					drag.samples = [...drag.samples.filter((s) => event.timeStamp - s.t < 100), { x: event.clientX, t: event.timeStamp }]
				}
				const up = (event: PointerEvent) => {
					if (drag === null || event.pointerId !== drag.pointer) return
					const current = drag
					drag = null
					if (current.axis !== "x") return
					swallowClick = true
					const first = current.samples[0]!
					const last = current.samples[current.samples.length - 1]!
					const velocity = last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0
					const width = current.row.offsetWidth
					const far = Math.abs(current.dx) > width * DISTANCE
					const fast = Math.abs(velocity) > VELOCITY && Math.sign(velocity) === Math.sign(current.dx)
					if (event.type === "pointercancel" || (!far && !fast)) {
						settle(current.face, 0, () => delete current.row.dataset["swipe"])
						return
					}
					const action = current.dx < 0 ? "archive" : "snooze"
					if (action === "archive") {
						settle(current.face, -width, () => {
							Queue.offerUnsafe(queue, { id: current.id, action })
							// if the row stays (the archive was refused), it slides back
							setTimeout(() => {
								if (!current.face.isConnected) return
								settle(current.face, 0, () => delete current.row.dataset["swipe"])
							}, 1500)
						})
					} else {
						// a snooze asks when first, so the row comes back while the picker opens
						Queue.offerUnsafe(queue, { id: current.id, action })
						settle(current.face, 0, () => delete current.row.dataset["swipe"])
					}
				}
				const click = (event: MouseEvent) => {
					if (!swallowClick) return
					swallowClick = false
					event.preventDefault()
					event.stopPropagation()
				}
				const reset = () => {
					swallowClick = false
				}
				node.addEventListener("pointerdown", down)
				node.addEventListener("pointermove", move)
				node.addEventListener("pointerup", up)
				node.addEventListener("pointercancel", up)
				node.addEventListener("click", click, { capture: true })
				node.addEventListener("pointerdown", reset, { capture: true })
				return () => {
					node.removeEventListener("pointerdown", down)
					node.removeEventListener("pointermove", move)
					node.removeEventListener("pointerup", up)
					node.removeEventListener("pointercancel", up)
					node.removeEventListener("click", click, { capture: true })
					node.removeEventListener("pointerdown", reset, { capture: true })
				}
			}),
			(cleanup) => Effect.sync(cleanup),
		),
	))
