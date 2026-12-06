import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { TranscriptPlayer, type TranscriptSegment } from "../../../../src/TranscriptPlayer.ts"
import { sx } from "../../../../src/Sx.ts"
import { longUrl } from "../_shared/worst-case.ts"
import { standup, standupAudio } from "../_shared/standup.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 44rem)" } })

// nine speakers, more than there are colors, so hues repeat
const speakers = [
	"Christopher Alexander Montgomery III", "J", "王秀英", "محمد عبد الرحمن", "🦊 Fox",
	"Aleksandra Wiśniewska-Kowalczyk", "Đặng Thị Ngọc Hân", "Konstantin Oberhauser-Wettstein", "Relay Customer Escalations Assistant",
]

const hardLines: ReadonlyArray<TranscriptSegment> = [
	...standup,
	{ start: 36, end: 36, speaker: "J", text: "Um." },
	{ start: 37, end: 95, speaker: speakers[0]!, text: "So the export numbers, and bear with me because this goes on a while, came in at 1,284,903 rows for Northwind alone, which is ten times what we planned for, and the job that writes them out still holds every row in memory before it streams, so on the largest accounts it runs out at about the eight hundred thousandth row and starts again from the top, which is why customers saw it spin for an hour and then fail with nothing in their inbox." },
	{ start: 96, end: 101, speaker: speakers[2]!, text: "我同意，我们下周四之前修好。" },
	{ start: 102, end: 108, speaker: speakers[3]!, text: "سأرسل الرابط إلى العملاء بعد الاجتماع، شكراً للجميع." },
	{ start: 109, end: 112, speaker: speakers[4]!, text: `The ticket is ${longUrl}` },
	{ start: 113, end: 3_725, speaker: speakers[8]!, text: "Summary posted to #standup. 🎉" },
]

// 300 short lines after that, so the list scrolls a long way and the clock passes an hour
const filler = Array.from({ length: 300 }, (_, i): TranscriptSegment => ({
	start: 3_726 + i * 4,
	end: 3_729 + i * 4,
	speaker: speakers[i % speakers.length]!,
	text: i % 7 === 0 ? "Yes." : "Agreed, let's move on to the next item on the list.",
}))

// nine speakers with long, one-letter, Chinese and Arabic names; a minute-long line; a line of no
// length; a URL with nowhere to break; and 314 lines running past an hour
export const TranscriptPlayerWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		TranscriptPlayer(h, {
			key: "worst",
			props: { id: "transcript-worst", label: "Northwind Industries Holdings quarterly all-hands, 1 December", src: standupAudio, segments: [...hardLines, ...filler] },
		}),
	)

export const example = { title: "Worst case" }
