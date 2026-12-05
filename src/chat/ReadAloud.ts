import { Effect } from "effect"

// Read Aloud: a reply spoken by the browser's voice. `speak` runs until the speech ends and stops it
// when interrupted, so a Command that runs it in "switch" mode stops one reply when another starts,
// and `Command.interrupt` is the Stop button. Code blocks are skipped: a voice reading code helps no
// one. Where the browser has no voice, it ends at once with "unavailable".
//
//   class ReadReply extends Command.Service<ReadReply>()("chat/ReadReply", { args: { id, text }, success: Msg, mode: "switch" }) {
//     static readonly layer = this.toLayer(({ id, text }) => Effect.as(speak(text), Msg.CompletedReadReply({ id })))
//   }

/** The words of a Markdown reply worth saying: no code, no link targets, no markup. */
export const speakable = (markdown: string) =>
	markdown
		.replace(/```[\s\S]*?(```|$)/gu, " Code omitted. ")
		.replace(/`([^`]+)`/gu, "$1")
		.replace(/!\[[^\]]*\]\([^)]*\)/gu, "")
		.replace(/\[([^\]]+)\]\([^)]*\)/gu, "$1")
		.replace(/^\s*\|?[-:| ]+\|[-:| ]*$/gmu, "")
		.replace(/(\*\*|\*|~~)(\S(?:[\s\S]*?\S)?)\1/gu, "$2")
		.replace(/(?<!\w)(__?)(\S(?:[\s\S]*?\S)?)\1(?!\w)/gu, "$2")
		.replace(/[|*#>~]/gu, " ")
		.replace(/\s+/gu, " ")
		.replace(/ ([.,:;!?])/gu, "$1")
		.trim()

/** Speaks `markdown` aloud and ends when the voice does; interrupting it stops the voice. */
export const speak = (markdown: string): Effect.Effect<"ended" | "unavailable"> =>
	Effect.callback<"ended" | "unavailable">((resume) => {
		if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") {
			resume(Effect.succeed("unavailable"))
			return
		}
		const utterance = new SpeechSynthesisUtterance(speakable(markdown))
		utterance.addEventListener("end", () => resume(Effect.succeed("ended")))
		utterance.addEventListener("error", () => resume(Effect.succeed("ended")))
		speechSynthesis.cancel()
		speechSynthesis.speak(utterance)
		return Effect.sync(() => speechSynthesis.cancel())
	})
