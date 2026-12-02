import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { buttonStyle } from "../../../../Button.ts"
import { formatAge } from "../../../../domain/Time.ts"
import { PersonaAvatar } from "../../../../kit/Persona.ts"
import { TaskTree } from "../../../../kit/TaskTree.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, radius, space } from "../../../../tokens.stylex.ts"
import { TemplateIcon } from "../../../shared/Frame.ts"
import { type Assistant, type Task, timeZone } from "../../domain/Assistant.ts"
import { homeHref, newHref, taskHref } from "../../routes.ts"
import { possessive } from "../../../shared/words.ts"

// `/assistants/:assistant` on a phone: one assistant's tasks, newest first, between the list of
// assistants and a task's thread. (On a wide screen the route shows the assistant's newest task.)

const styles = stylex.create({
	root: { display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0, minHeight: 0, backgroundColor: color.raised },
	head: { display: "flex", alignItems: "center", gap: space.sm, minHeight: 52, paddingInline: space.sm, borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	back: { display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: radius.md, color: color.muted },
	title: { flexGrow: 1, margin: 0, fontSize: font.base, fontWeight: 600 },
	body: { display: "flex", flexDirection: "column", gap: space.md, padding: space.md, overflowY: "auto" },
	newTask: { justifyContent: "center", textDecoration: "none" },
	empty: { margin: 0, padding: space.xl, color: color.muted, fontSize: font.sm, textAlign: "center" },
})

export const AssistantPage = <M>(h: Html.H<M>, options: { readonly assistant: Assistant; readonly tasks: ReadonlyArray<Task>; readonly now: string }) => {
	const { assistant } = options
	const own = options.tasks.filter((t) => t.assistant === assistant.id)
	return h.section.attrs({ "aria-labelledby": "assistant-title", ...sx(styles.root) }).children(
		h.header.attrs(sx(styles.head)).children(
			h.a.attrs({ href: homeHref, "aria-label": "Assistants", ...sx(styles.back) }).children(TemplateIcon(h, "back", 18)),
			PersonaAvatar(h, { persona: assistant.persona, size: "sm" }),
			h.h1.attrs({ id: "assistant-title", ...sx(styles.title) }).children(assistant.name),
		),
		h.div.attrs(sx(styles.body)).children(
			h.a.attrs({ href: newHref, ...sx(...buttonStyle({ size: "md" }), styles.newTask) }).children(TemplateIcon(h, "plus", 15), "New task"),
			own.length === 0
				? h.p.attrs(sx(styles.empty)).children(`${assistant.name} has no tasks yet.`)
				: TaskTree(h, {
					label: `${possessive(assistant.name)} tasks`,
					sections: [{ id: "tasks", assistants: [{
						id: assistant.id, name: assistant.name, persona: assistant.persona, href: taskHref(own[0]!.id), starred: assistant.starred,
						tasks: own.map((t) => ({ id: t.id, title: t.title, href: taskHref(t.id), age: formatAge(t.at, options.now, { timeZone }), routine: t.routine, unread: t.unread })),
					}] }],
				}),
		),
	)
}
