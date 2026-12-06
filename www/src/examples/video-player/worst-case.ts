import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { VideoPlayer, type VideoChapter, type VideoCue } from "../../../../src/VideoPlayer.ts"
import { cameraFile, longTitle } from "../_shared/worst-data.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 48rem)" },
	phone: { inlineSize: "min(100%, 16rem)" },
})

// 40 chapters in 40 seconds: marks a second apart, and names long, short, Arabic and Chinese
const names = [longTitle, "x", "مقدمة المنتج والتسعير", "第三季度回顾", "🎉", "Benachrichtigungseinstellungen"]
const chapters: ReadonlyArray<VideoChapter> = Array.from({ length: 40 }, (_, i) => ({ start: i, label: i < names.length ? names[i]! : `Step ${i + 1}` }))

// a caption three lines long, one in Arabic, and one with nowhere to break
const captions: ReadonlyArray<VideoCue> = [
	{ start: 0, end: 6, text: "So what we're looking at here is the export screen for Northwind Industries Holdings, and you'll notice that the total at the bottom reads $1,284,903.57, which is wrong by exactly one cent." },
	{ start: 6, end: 12, text: "سنرسل التقرير إلى جميع العملاء بعد انتهاء الاجتماع." },
	{ start: 12, end: 18, text: "https://example.com/workspaces/acme/exports/9f8e7d6c5b4a3e2d1c0b?format=csv&include=all" },
]

// a portrait phone recording named with no spaces at a phone's width, then a wide video with 40
// chapters and long captions switched on
export const VideoPlayerWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		h.div.key("phone").attrs(sx(styles.phone)).children(
			VideoPlayer(h, {
				key: "phone",
				props: { id: "worst-phone", label: cameraFile, src: "/launch.mp4", width: 1080, height: 1920 },
				onEmit: { ReachedChapter: () => undefined, Finished: () => undefined },
			}),
		),
		VideoPlayer(h, {
			key: "chapters",
			props: { id: "worst-chapters", label: longTitle, src: "/launch.mp4", poster: "/launch-poster.jpg", width: 1920, height: 1080, chapters, captions, captionsOn: true },
			onEmit: { ReachedChapter: () => undefined, Finished: () => undefined },
		}),
	)

export const example = { title: "Worst case" }
