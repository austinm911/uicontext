import { Command, Component, Router, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { SkeletonList } from "../../../../Skeleton.ts"
import { sx } from "../../../../Sx.ts"
import { frame, PageBar } from "../../../../AppFrame.ts"
import { PageSection } from "../../../../PageTree.ts"
import { TreeTag } from "../../domain/Doc.ts"
import { DocWorkspaceRoute, SIDEBAR } from "../../routes.ts"
import { Docs, DocsLive } from "../../services/Docs.ts"
import { sampleClock } from "../../../shared/clock.ts"
import { formatTime } from "../../../../domain/Time.ts"
import { localeSource } from "../../../../Locale.ts"

// `/today`: the daily note. It asks for today's page (made the first time) and replaces itself with
// it, so the link is the same every day and Back skips this stop.

const TodayMessage = UiSchema.TaggedEnum({ FoundNote: { id: Schema.String } })

/** Today's note, by the reader's own calendar day; its title is that day in words. */
export class OpenDailyNote extends Command.Service<OpenDailyNote>()("doc-workspace/OpenDailyNote", {
	/** where a new note goes in the tree */
	args: { section: PageSection },
	success: TodayMessage,
	invalidates: () => [TreeTag],
}) {
	static readonly layer = this.toLayer(Docs.useSync((docs) => ({ section }) => Effect.gen(function* () {
		const date = new Date(yield* sampleClock)
		const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
		const title = formatTime(date, { locale: "en" }, { weekday: "long", month: "long", day: "numeric" })
		return TodayMessage.FoundNote({ id: yield* docs.dailyNote({ day, title, section }) })
	})))
}

export const TodayPageNoDeps = Html.component({
	name: "TodayPage",
	props: Schema.Struct({}),
	model: Schema.Struct({}),
	message: TodayMessage,
	reads: { locale: localeSource },
}).make({
	init: ($) => $.set({}).run(OpenDailyNote.make({ section: "private" })),
	update: {
		FoundNote: ($, { id }) => $.run(Router.replace(DocWorkspaceRoute, DocWorkspaceRoute.Page({ params: { id } })).pipe(Command.asNoop)),
	},
	view: (h) => h.div.attrs(sx(frame.page)).children(PageBar(h, { sidebarId: SIDEBAR, trail: [{ label: "Today" }] }), SkeletonList(h, { label: "Opening today’s note", shape: "text", count: 4 })),
})

export const TodayPage = TodayPageNoDeps.pipe(Component.provide(OpenDailyNote.layer.pipe(Layer.provide(DocsLive))))
