import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema } from "effect"
import { Skill, SkillLibrary } from "../../../../src/kit/Skills.ts"

export const example = {
	title: "A coding agent's skills",
	description:
		"Search, switch skills on and off, edit one in place, accept the draft the agent wrote, or import a SKILL.md file. Imports arrive as drafts.",
	order: 1,
}

const seed: ReadonlyArray<Skill> = [
	{
		id: "flaky",
		name: "Fix a flaky test",
		description: "Use when a test passes on rerun. Find the race; never add a retry or a sleep.",
		body: "1. Run the test 20 times and note the failures.\n2. Look for timers, shared state and order.\n3. Fix the cause and run it 20 times again.",
		draft: true,
		origin: "Written by Forge from Tuesday's session",
	},
	{ id: "migrate", name: "Write a database migration", description: "Use when a change needs a new column or table. Migrations are reversible.", body: "Write the up and the down. Test both on a copy of production.", enabled: true, version: "v3", usage: "Used in 4 runs this week" },
	{ id: "review", name: "Review a pull request", description: "Use when asked to review. Comment on correctness first, style last.", body: "Read the description, then the tests, then the code.", enabled: true, published: true, version: "v7", usage: "Used in 31 runs this week" },
	{ id: "release", name: "Write release notes", description: "Use before tagging a release. Group changes by who they affect.", body: "Features, fixes, then breaking changes with how to migrate.", enabled: false },
	{ id: "deps", name: "Upgrade a dependency", description: "Use when a package needs a new major version. Read the changelog first.", enabled: true, origin: "From the platform team", readOnly: { tone: "neutral", text: "Managed by the platform team." } },
]

const Message = UiSchema.TaggedEnum({
	Saved: { skill: Schema.NullOr(Schema.String), name: Schema.String, description: Schema.String, body: Schema.String },
	Enabled: { skill: Schema.String, on: Schema.Boolean },
	Accepted: { skill: Schema.String },
	Declined: { skill: Schema.String },
	Deleted: { skill: Schema.String },
	PickedSkillFiles: { files: Schema.Array(Schema.instanceOf(File)) },
	Imported: { skills: Schema.Array(Schema.Struct({ name: Schema.String, description: Schema.String, body: Schema.String })) },
})

// Reads each Markdown file: `name:` and `description:` from its front matter, the rest as the body.
const ReadSkills = Command.make("ReadSkillFiles", { args: { files: Schema.Array(Schema.instanceOf(File)) } }, ({ files }) =>
	Effect.forEach(files, (file) =>
		Effect.promise(() => file.text()).pipe(
			Effect.map((text) => {
				const front = /^---\n([\s\S]*?)\n---\n?/u.exec(text)
				const field = (key: string) => new RegExp(`^${key}:\\s*(.+)$`, "mu").exec(front?.[1] ?? "")?.[1]?.trim()
				return {
					name: field("name") ?? file.name.replace(/\.md$/u, ""),
					description: field("description") ?? "Imported skill",
					body: front === null ? text : text.slice(front[0].length),
				}
			}),
		),
	).pipe(Effect.map((skills) => Message.Imported({ skills }))),
)

const update = (skills: ReadonlyArray<Skill>, id: string, change: (s: Skill) => Skill) =>
	skills.map((s) => (s.id === id ? change(s) : s))

export const CodingSkills = Html.component({
	name: "CodingSkills",
	model: Schema.Struct({ skills: Schema.Array(Skill), next: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ skills: seed, next: 1 }),
	update: {
		Saved: ($, s) =>
			s.skill === null
				? $.evolve({
						skills: (all) => [{ id: `new-${$.model.next}`, name: s.name, description: s.description, body: s.body, enabled: true }, ...all],
						next: (n) => n + 1,
					})
				: $.evolve({ skills: (all) => update(all, s.skill!, (x) => ({ ...x, name: s.name, description: s.description, body: s.body })) }),
		Enabled: ($, { skill, on }) => $.evolve({ skills: (all) => update(all, skill, (x) => ({ ...x, enabled: on })) }),
		Accepted: ($, { skill }) =>
			$.evolve({ skills: (all) => update(all, skill, (x) => ({ ...x, draft: false, enabled: true, origin: "Taught by you" })) }),
		Declined: ($, { skill }) => $.evolve({ skills: (all) => all.filter((x) => x.id !== skill) }),
		Deleted: ($, { skill }) => $.evolve({ skills: (all) => all.filter((x) => x.id !== skill) }),
		PickedSkillFiles: ($, { files }) => $.evolve({}).run(ReadSkills.make({ files })),
		Imported: ($, { skills }) =>
			$.evolve({
				skills: (all) => [...skills.map((s, i) => ({ id: `imported-${$.model.next + i}`, ...s, draft: true, origin: "Imported" })), ...all],
				next: (n) => n + skills.length,
			}),
	},
	view: (h, model) =>
		SkillLibrary(h, {
			props: {
				id: "forge",
				agentId: "skills-coding",
				label: "Forge's skills",
				skills: model.skills,
				can: ["create", "edit", "delete", "enable", "accept", "import"],
				limit: { used: model.skills.length, max: 40 },
			},
			onEmit: {
				RequestedScope: () => undefined,
				RequestedSave: ({ skill, name, description, body }) => Message.Saved({ skill, name, description, body }),
				RequestedEnable: ({ skill, on }) => Message.Enabled({ skill, on }),
				RequestedPublish: () => undefined,
				RequestedSync: () => undefined,
				RequestedDefault: () => undefined,
				RequestedAccept: ({ skill }) => Message.Accepted({ skill }),
				RequestedDecline: ({ skill }) => Message.Declined({ skill }),
				RequestedDelete: ({ skill }) => Message.Deleted({ skill }),
				RequestedImport: ({ files }) => Message.PickedSkillFiles({ files }),
			},
		}),
})
