import { Context, Duration, Effect, Layer, Ref, Stream } from "effect"
import type { ThreadMessage } from "../../../kit/Thread.ts"
import { roundTrip, SampleLatency } from "../../shared/sample.ts"
import {
	type AgendaEvent, type Answer, assistant, AssistantRefused, person, type Proposal, type Question, type Task, TaskNotFound,
} from "../domain/Assistant.ts"
import { replyTo, seedAgenda, seedConversation, seedProposals, seedTasks } from "./seed.ts"

// Every read and write the personal assistant makes goes through this service. Queries and Commands
// capture it; no page or component names it. To use your backend (your model provider for `ask`,
// your calendar and task APIs for the rest), implement `Assistant` and point `AssistantLive` at it.

export class Assistant extends Context.Service<Assistant, {
	readonly conversation: Effect.Effect<ReadonlyArray<ThreadMessage>>
	/**
	 * Asks the assistant: stores the question, then streams the reply a piece at a time. The reply is
	 * stored when the stream ends, or as far as it got when the person stops it.
	 */
	readonly ask: (question: Question) => Stream.Stream<string>
	readonly agenda: Effect.Effect<ReadonlyArray<AgendaEvent>>
	readonly tasks: Effect.Effect<ReadonlyArray<Task>>
	readonly addTask: (title: string) => Effect.Effect<Task, AssistantRefused>
	readonly setTaskDone: (id: string, done: boolean) => Effect.Effect<Task, TaskNotFound>
	readonly proposals: Effect.Effect<ReadonlyArray<Proposal>>
	/** Records a decision on a proposal, and applies an approved one. */
	readonly answer: (answer: Answer) => Effect.Effect<Proposal, AssistantRefused>
}>()("personal-assistant/Assistant") {
	/** An in-memory day with sample data, a short delay on every call, and a reply streamed word by word. */
	static readonly sample = Layer.effect(Assistant, Effect.gen(function* () {
		const conversation = yield* Ref.make(seedConversation)
		const agenda = yield* Ref.make(seedAgenda)
		const tasks = yield* Ref.make(seedTasks)
		const proposals = yield* Ref.make(seedProposals)
		const nextTask = yield* Ref.make(1)
		const append = (message: ThreadMessage) =>
			Ref.update(conversation, (all) => (all.some((m) => m.id === message.id) ? all : [...all, message]))
		return Assistant.of({
			conversation: roundTrip(Ref.get(conversation)),
			ask: ({ id, replyId, text, at }) => Stream.unwrap(Effect.gen(function* () {
				yield* append({ id, actor: person, at, body: text })
				const reply = replyTo(text, yield* Ref.get(agenda), yield* Ref.get(tasks))
				const written = yield* Ref.make("")
				const pause = yield* Effect.service(SampleLatency)
				const words = reply.split(/(?<=\s)/u)
				// the first word waits for the round trip, as a model's first token does
				yield* roundTrip(Effect.void)
				return Stream.fromIterable(words).pipe(
					Stream.mapEffect((word) => (pause > 0 ? Effect.as(Effect.sleep(Duration.millis(28)), word) : Effect.succeed(word))),
					Stream.tap((word) => Ref.update(written, (so) => so + word)),
					Stream.ensuring(Effect.flatMap(Ref.get(written), (body) =>
						body === "" ? Effect.void : append({ id: replyId, actor: assistant, at, body: body === reply ? body : `${body}\n\n_Stopped._` }))),
				)
			})),
			agenda: roundTrip(Ref.get(agenda)),
			tasks: roundTrip(Ref.get(tasks)),
			addTask: (title) => roundTrip(Effect.gen(function* () {
				const trimmed = title.trim()
				if (trimmed === "") return yield* new AssistantRefused({ reason: "A task needs a name." })
				const task: Task = { id: `task-${yield* Ref.getAndUpdate(nextTask, (n) => n + 1)}`, title: trimmed, due: "Today", done: false }
				yield* Ref.update(tasks, (all) => [...all, task])
				return task
			})),
			setTaskDone: (id, done) => roundTrip(Effect.gen(function* () {
				const task = (yield* Ref.get(tasks)).find((t) => t.id === id)
				if (task === undefined) return yield* new TaskNotFound({ id })
				const changed = { ...task, done }
				yield* Ref.update(tasks, (all) => all.map((t) => (t.id === id ? changed : t)))
				return changed
			})),
			proposals: roundTrip(Ref.get(proposals)),
			answer: ({ id, digest, choice, at }) => roundTrip(Effect.gen(function* () {
				const proposal = (yield* Ref.get(proposals)).find((p) => p.id === id)
				if (proposal === undefined || proposal.digest !== digest) {
					return yield* new AssistantRefused({ reason: "This proposal changed. Review it again before you answer." })
				}
				if (proposal.state._tag !== "Pending") return yield* new AssistantRefused({ reason: "This proposal was already answered." })
				if (!proposal.choices.some((c) => c.id === choice)) return yield* new AssistantRefused({ reason: "That isn’t one of the choices." })
				const answered: Proposal = { ...proposal, state: { _tag: "Answered", choice, actor: person, at } }
				yield* Ref.update(proposals, (all) => all.map((p) => (p.id === id ? answered : p)))
				if (id === "prep-time" && choice === "approve") {
					yield* Ref.update(agenda, (all) => all.map((event) => (event.id === "prep" ? { ...event, time: "10:30 AM" } : event)))
				}
				return answered
			})),
		})
	}))
}

/** The implementation the app runs. Swap in your backend's Layer here. */
export const AssistantLive = Assistant.sample
