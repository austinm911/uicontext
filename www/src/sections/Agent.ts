import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { AgentCard, AgentEditor } from "../../../src/kit/AgentEditor.ts"
import { sx } from "../../../src/Sx.ts"
import { space } from "../../../src/tokens.stylex.ts"
import { Section } from "../Section.ts"

// K-AGENT: agents as cards in a gallery, and one agent's settings. The section owns the values, as an
// app would: every change the editor asks for is applied here and comes back through props.

const Message = UiSchema.TaggedEnum({
	Starred: { id: Schema.String, on: Schema.Boolean },
	Asked: { id: Schema.String },
	Saved: {
		name: Schema.optional(Schema.String),
		description: Schema.optional(Schema.String),
		instructions: Schema.optional(Schema.String),
	},
	ChoseModel: { model: Schema.String },
	ToggledTool: { tool: Schema.String, on: Schema.Boolean },
	Chose: { choice: Schema.String, value: Schema.String },
	AddedSource: {},
	RemovedSource: { source: Schema.String },
	Published: {},
	Deleted: {},
})

const styles = stylex.create({
	cards: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 260px), 1fr))", gap: space.md },
})

const sources = [
	{ id: "playbook", label: "Sales playbook", detail: "Page · 12 subpages", href: "#playbook" },
	{ id: "accounts", label: "Accounts", detail: "Database" },
	{ id: "pricing", label: "Pricing FAQ", detail: "Page" },
]

export const AgentSection = Html.component({
	name: "AgentSection",
	props: Schema.Struct({ example: Schema.String }),
	model: Schema.Struct({
		primary: Schema.String,
		asked: Schema.Boolean,
		name: Schema.String,
		description: Schema.String,
		instructions: Schema.String,
		model: Schema.String,
		tools: Schema.Array(Schema.String),
		access: Schema.String,
		fallback: Schema.String,
		knowledge: Schema.Array(Schema.String),
		changed: Schema.Boolean,
		deleted: Schema.Boolean,
	}),
	message: Message,
}).make({
	init: () => ({
		primary: "research",
		asked: false,
		name: "Lead researcher",
		description: "Looks up each new lead and fills in the company",
		instructions:
			"When a lead arrives, find their company on the web and add its size, industry and website to {Company}.\nIf you can't find it, say so; don't guess.",
		model: "balanced",
		tools: ["web", "update"],
		access: "team",
		fallback: "say",
		knowledge: ["playbook", "accounts"],
		changed: true,
		deleted: false,
	}),
	update: {
		Starred: ($, { id, on }) => $.evolve({ primary: on ? id : "" }),
		Asked: ($) => $.evolve({ asked: true }),
		Saved: ($, s) =>
			$.evolve({
				name: s.name ?? $.model.name,
				description: s.description ?? $.model.description,
				instructions: s.instructions ?? $.model.instructions,
				changed: true,
			}),
		ChoseModel: ($, { model }) => $.evolve({ model, changed: true }),
		ToggledTool: ($, { tool, on }) =>
			$.evolve({ tools: (t) => (on ? [...t, tool] : t.filter((x) => x !== tool)), changed: true }),
		Chose: ($, { choice, value }) =>
			$.evolve(choice === "access" ? { access: value, changed: true } : { fallback: value, changed: true }),
		AddedSource: ($) =>
			$.evolve({
				knowledge: (k) => [...k, ...sources.flatMap((s) => (k.includes(s.id) ? [] : [s.id])).slice(0, 1)],
				changed: true,
			}),
		RemovedSource: ($, { source }) => $.evolve({ knowledge: (k) => k.filter((x) => x !== source), changed: true }),
		Published: ($) => $.evolve({ changed: false }),
		Deleted: ($) => $.evolve({ deleted: true }),
	},
	view: (h, model) =>
		Section(h, {
			title: h.props.example === "agent-editor" ? "Edit an agent" : "Agent tools",
			kit: "K-AGENT",
			note: "Cards for a gallery, with a primary star and request access. The editor keeps name, description and instructions as drafts until Save; the model, tools, choices and knowledge ask at once. Native select, radios and checkboxes in fieldsets; read-only disables the fieldset. Delete asks for the name.",
			children: [
				h.props.example !== "agent-editor" &&
					h.div.attrs(sx(styles.cards)).children(
						AgentCard(h, {
							key: "research",
							props: {
								id: "research",
								name: model.name,
								description: model.description,
								status: { tone: "success", label: "Active" },
								owner: "Ada Lovelace",
								facts: [`${model.tools.length} tools`, "Last run 2 hr ago"],
								href: "#agent-research",
								primary: { on: model.primary === "research" },
								agentId: "gallery-agent-card-research",
							},
							onEmit: {
								RequestedPrimary: ({ id, on }) => Message.Starred({ id, on }),
								RequestedAccess: ({ id }) => Message.Asked({ id }),
							},
						}),
						AgentCard(h, {
							key: "triage",
							props: {
								id: "triage",
								name: "Support triage",
								description: "Sorts new tickets by urgency and routes them to the right team",
								picture: { emoji: "🛟" },
								status: { tone: "warning", label: "Needs you" },
								owner: "Shared with Support",
								facts: ["Last run 5 min ago"],
								href: "#agent-triage",
								primary: { on: false, disabled: "A team agent can't be your primary agent." },
								agentId: "gallery-agent-card-triage",
							},
							onEmit: {
								RequestedPrimary: ({ id, on }) => Message.Starred({ id, on }),
								RequestedAccess: ({ id }) => Message.Asked({ id }),
							},
						}),
						AgentCard(h, {
							key: "finance",
							props: {
								id: "finance",
								name: "Month-end close",
								description: "Reconciles invoices against the ledger",
								status: { tone: "neutral", label: "Draft" },
								owner: "Grace Hopper",
								access: model.asked ? "requested" : "request",
								agentId: "gallery-agent-card-finance",
							},
							onEmit: {
								RequestedPrimary: ({ id, on }) => Message.Starred({ id, on }),
								RequestedAccess: ({ id }) => Message.Asked({ id }),
							},
						}),
					),
				!model.deleted &&
					AgentEditor(h, {
						props: {
							id: "research",
							agentId: "gallery-agent-editor",
							name: model.name,
							description: model.description,
							instructions: {
								value: model.instructions,
								hint: "Type what it should do in plain words. Insert a field to use the lead's data.",
								maxLength: 4000,
								tokens: [
									{ insert: "{Company}", label: "Company" },
									{ insert: "{Email}", label: "Email" },
									{ insert: "{Lead source}", label: "Lead source" },
								],
							},
							model: {
								value: model.model,
								hint: "Smarter models cost more tasks per run.",
								options: [
									{ value: "fast", label: "Fast", note: "1x tasks", description: "Quick answers for simple lookups." },
									{
										value: "balanced",
										label: "Balanced",
										note: "3x tasks",
										description: "Good at research across several pages.",
									},
									{ value: "deep", label: "Deep reasoning", note: "5x tasks", disabled: "Restricted by your admin" },
								],
							},
							choices: [
								{
									id: "access",
									label: "Who can use it",
									value: model.access,
									options: [
										{ value: "me", label: "Only me" },
										{
											value: "team",
											label: "Sales team",
											description: "Members of Sales can run it and see its runs.",
										},
										{
											value: "workspace",
											label: "Everyone in the workspace",
											disabled: "Workspace-wide agents are turned off by an owner.",
										},
									],
								},
								{
									id: "fallback",
									label: "When it can't find an answer",
									value: model.fallback,
									options: [
										{
											value: "say",
											label: "Say it couldn't find it",
											description: "The run ends and the lead is left as it was.",
										},
										{
											value: "ask",
											label: "Ask the lead's owner",
											description: "It sends the owner a question and waits.",
										},
									],
								},
							],
							tools: {
								hint: "What it may do while it runs.",
								items: [
									{
										id: "web",
										label: "Search the web",
										description: "Read public pages.",
										on: model.tools.includes("web"),
									},
									{
										id: "update",
										label: "Update records",
										description: "Change fields on the lead it was given.",
										on: model.tools.includes("update"),
									},
									{
										id: "email",
										label: "Send email",
										on: model.tools.includes("email"),
										disabled: "Your admin turned email off for agents.",
									},
								],
							},
							knowledge: {
								hint: "Pages and databases it reads before it answers.",
								items: sources.filter((s) => model.knowledge.includes(s.id)),
								addLabel: model.knowledge.length < sources.length ? "Add page" : undefined,
							},
							version: model.changed
								? { state: "changed", label: "v3", note: "Running work keeps the version it started with." }
								: { state: "published", label: "v4", note: "Running work keeps the version it started with." },
							can: ["edit", "publish", "delete"],
							deletion: {
								consequences: "Its runs, routines and memory are deleted with it. This can't be undone.",
								confirmName: true,
								label: "Delete agent",
							},
						},
						onEmit: {
							RequestedSave: (s) => Message.Saved(s),
							RequestedModel: ({ model }) => Message.ChoseModel({ model }),
							RequestedTool: ({ tool, on }) => Message.ToggledTool({ tool, on }),
							RequestedChoice: ({ choice, value }) => Message.Chose({ choice, value }),
							RequestedAddKnowledge: () => Message.AddedSource(),
							RequestedRemoveKnowledge: ({ source }) => Message.RemovedSource({ source }),
							RequestedPublish: () => Message.Published(),
							RequestedEdit: () => Message.Published(),
							RequestedDelete: () => Message.Deleted(),
						},
					}),
			],
		}),
})

/** What agents may do in this section: collected into the docs' allow list (agent.config.ts). */
