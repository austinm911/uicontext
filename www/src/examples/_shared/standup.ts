import type { TranscriptSegment } from "../../../../src/TranscriptPlayer.ts"

// a short standup and what was said in it, line by line
export const standupAudio = "/media/standup.mp3"

export const standup: ReadonlyArray<TranscriptSegment> = [
	{ start: 0.3, end: 4.04, speaker: "Ada Okafor", text: "Morning. Quick one today. Wei, how's the export fix?" },
	{ start: 4.44, end: 11.03, speaker: "Wei Chen", text: "It's merged. The timeout came from a missing index on export jobs. Exports now finish in under two seconds." },
	{ start: 11.43, end: 13.64, speaker: "Ada Okafor", text: "Great. Are any customers still waiting?" },
	{ start: 14.04, end: 17.69, speaker: "Wei Chen", text: "Three. I'll rerun their jobs this morning and reply on each ticket." },
	{ start: 18.09, end: 21.53, speaker: "Priya Raman", text: "I can take the replies, if you send me the ticket numbers." },
	{ start: 21.93, end: 25.13, speaker: "Ada Okafor", text: "Perfect. Priya, where are we on the checkout redesign?" },
	{ start: 25.53, end: 32, speaker: "Priya Raman", text: "The review notes are in. The pay button color and the contrast on the terms line are fixed. Card marks land tomorrow." },
	{ start: 32.4, end: 35.56, speaker: "Ada Okafor", text: "Then let's ship it on Thursday. Thanks, everyone." },
]
