import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Button } from "../../../../../Button.ts"
import { accepted, Outcome, pending, refused } from "../../../../../domain/Outcome.ts"
import { FormField, Input, Select, Textarea } from "../../../../../FormControls.ts"
import { AgentAvatar } from "../../../../../kit/AgentEditor.ts"
import { SettingList } from "../../../../../kit/SettingList.ts"
import { SettingsSection } from "../../../../../kit/Settings.ts"
import { sx } from "../../../../../Sx.ts"
import { color, font, space } from "../../../../../tokens.stylex.ts"
import { frame, PageBar, TemplateIcon } from "../../../../shared/Frame.ts"
import { Bot, BotProfile, BotsTag, models, type Permissions } from "../../../domain/Bot.ts"
import { GetPermissions } from "../../../queries/GetPermissions.ts"
import { botHref } from "../../../routes.ts"
import { Bots, BotsLive } from "../../../services/Bots.ts"

// `/bots/:bot/settings`: who a bot is and what it may do. Its name, purpose, model and standing
// instructions; switches for what it may do on its own (browse, run code, send email, buy things);
// and whether it's the workspace's primary bot.

const PermissionKey = Schema.Literals(["browse", "code", "email", "purchases"])

export const BotSettingsPageMessage = UiSchema.TaggedEnum({
	UpdatedProfile: { field: Schema.Literals(["name", "role", "model", "instructions"]), value: Schema.String },
	SubmittedProfile: {},
	ClickedDiscard: {},
	RequestedSwitchPermissions: { id: Schema.String, on: Schema.Boolean },
	ClickedMakePrimary: {},
	SucceededSaveProfile: {},
	FailedSaveProfile: { reason: Schema.String },
	SucceededSetPermission: { id: Schema.String },
	FailedSetPermission: { id: Schema.String, reason: Schema.String },
	CompletedMakePrimary: {},
})

export class SaveProfile extends Command.Service<SaveProfile>()("bot-console/SaveProfile", {
	args: { bot: Schema.String, profile: BotProfile },
	success: BotSettingsPageMessage,
	invalidates: () => [BotsTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot, profile }) =>
		bots.saveProfile(bot, profile).pipe(Effect.match({
			onSuccess: () => BotSettingsPageMessage.SucceededSaveProfile(),
			onFailure: (error) => BotSettingsPageMessage.FailedSaveProfile({ reason: error._tag === "BotRefused" ? error.reason : "This bot no longer exists." }),
		}))))
}

export class SetPermission extends Command.Service<SetPermission>()("bot-console/SetPermission", {
	args: { bot: Schema.String, key: PermissionKey, on: Schema.Boolean },
	success: BotSettingsPageMessage,
	invalidates: () => [BotsTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot, key, on }) =>
		bots.setPermission(bot, key, on).pipe(Effect.match({
			onSuccess: () => BotSettingsPageMessage.SucceededSetPermission({ id: key }),
			onFailure: (error) => BotSettingsPageMessage.FailedSetPermission({ id: key, reason: error._tag === "BotRefused" ? error.reason : "This bot no longer exists." }),
		}))))
}

/** The settings page's own write of the primary bot; the sidebar's star has its own. */
export class MakeBotPrimary extends Command.Service<MakeBotPrimary>()("bot-console/MakeBotPrimary", {
	args: { bot: Schema.String },
	success: BotSettingsPageMessage,
	invalidates: () => [BotsTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot }) =>
		bots.makePrimary(bot).pipe(Effect.match({ onSuccess: () => BotSettingsPageMessage.CompletedMakePrimary(), onFailure: () => BotSettingsPageMessage.CompletedMakePrimary() }))))
}

const styles = stylex.create({
	body: { display: "flex", flexDirection: "column", gap: 36, width: "100%", maxWidth: 760, marginInline: "auto", boxSizing: "border-box",
		paddingTop: space.xl, paddingBottom: 64, paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg } },
	intro: { display: "flex", alignItems: "center", gap: space.lg },
	title: { margin: 0, fontSize: font.xl, fontWeight: 600, letterSpacing: "-0.01em", color: color.fg },
	lead: { margin: 0, color: color.muted, fontSize: font.sm, lineHeight: 1.5 },
	form: { display: "flex", flexDirection: "column", gap: space.lg },
	two: { display: "grid", gridTemplateColumns: { default: "1fr 1fr", "@container (max-width: 640px)": "1fr" }, gap: space.lg },
	instructions: { minHeight: 120, lineHeight: 1.55 },
	footer: { display: "flex", alignItems: "center", justifyContent: "flex-end", gap: space.sm, flexWrap: "wrap" },
	status: { marginInlineEnd: "auto", fontSize: font.sm, color: color.muted },
	error: { marginInlineEnd: "auto", fontSize: font.sm, color: color.danger },
	primary: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, flexWrap: "wrap", paddingBlock: space.lg },
	star: { display: "inline-flex", alignItems: "center", gap: space.sm, color: color.fg, fontSize: font.sm, fontWeight: 500 },
})

const BotSettingsPageModel = Schema.Struct({
	draft: Schema.NullOr(BotProfile),
	saving: Schema.Boolean,
	saved: Schema.Boolean,
	error: Schema.NullOr(Schema.String),
	outcomes: Schema.Record(Schema.String, Outcome),
	promoting: Schema.Boolean,
})

const profileOf = (bot: Bot): BotProfile => ({ name: bot.name, role: bot.role, model: bot.model, instructions: bot.instructions })

const permissionRows = [
	{ id: "browse", label: "Browse the web", description: "Open pages and read them on its computer.", whenOff: "It answers from what it already knows." },
	{ id: "code", label: "Run code", description: "Run scripts in a sandbox to analyze data.", whenOff: "It can't compute or chart." },
	{ id: "email", label: "Send email", description: "Send messages from your workspace address. Each one asks you first.", whenOff: "It drafts emails for you to send." },
	{ id: "purchases", label: "Make purchases", description: "Buy subscriptions and services up to the spending limit.", whenOff: "It stops at checkout and asks you." },
] as const

export const BotSettingsPageNoDeps = Html.component({
	name: "BotSettingsPage",
	props: Schema.Struct({ bot: Bot }),
	model: BotSettingsPageModel,
	message: BotSettingsPageMessage,
	queries: { permissions: { query: GetPermissions, args: ({ props }) => ({ bot: props.bot.id }) } },
	restore: (model) => ({ ...model, saving: false, promoting: false, outcomes: {} }),
}).make({
	init: () => ({ draft: null, saving: false, saved: false, error: null, outcomes: {}, promoting: false }),
	update: {
		UpdatedProfile: ($, { field, value }) => $.evolve({ draft: { ...($.model.draft ?? profileOf($.props.bot)), [field]: value }, saved: false, error: null }),
		SubmittedProfile: ($) => $.model.draft === null || $.model.saving ? $.model
			: $.evolve({ saving: true, error: null }).run(SaveProfile.make({ bot: $.props.bot.id, profile: $.model.draft }).pipe(Command.afterRefetch("3 seconds"))),
		ClickedDiscard: ($) => $.evolve({ draft: null, error: null }),
		SucceededSaveProfile: ($) => $.evolve({ saving: false, saved: true, draft: null }),
		FailedSaveProfile: ($, { reason }) => $.evolve({ saving: false, error: reason }),
		RequestedSwitchPermissions: ($, { id, on }) => Schema.is(PermissionKey)(id)
			? $.evolve({ outcomes: (all) => ({ ...all, [id]: pending(id) }) })
				.run(SetPermission.make({ bot: $.props.bot.id, key: id, on }).pipe(Command.afterRefetch("3 seconds")))
			: $.model,
		SucceededSetPermission: ($, { id }) => $.evolve({ outcomes: (all) => ({ ...all, [id]: accepted(id) }) }),
		FailedSetPermission: ($, { id, reason }) => $.evolve({ outcomes: (all) => ({ ...all, [id]: refused(id, reason) }) }),
		ClickedMakePrimary: ($) => $.evolve({ promoting: true }).run(MakeBotPrimary.make({ bot: $.props.bot.id }).pipe(Command.afterRefetch("3 seconds"))),
		CompletedMakePrimary: ($) => $.evolve({ promoting: false }),
	},
	view: (h, model) => {
		const { bot } = h.props
		const profile = model.draft ?? profileOf(bot)
		const permissions: Permissions | undefined = AsyncResult.isSuccess(h.queries.permissions) ? h.queries.permissions.value : undefined
		const update = (field: keyof BotProfile) => ({ value }: { readonly value: string }) => BotSettingsPageMessage.UpdatedProfile({ field, value })
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, { trail: [{ label: bot.name, href: botHref("Chat", bot.id) }, { label: "Settings" }] }),
			h.div.attrs(sx(frame.scroll)).children(h.div.attrs(sx(styles.body)).children(
				h.div.attrs(sx(styles.intro)).children(
					AgentAvatar(h, { id: bot.id, name: bot.name }, "lg"),
					h.div.children(h.h1.attrs(sx(styles.title)).children(`${bot.name} settings`), h.p.attrs(sx(styles.lead)).children(bot.role)),
				),
				SettingsSection(h, {
					title: "Profile", description: "How the bot introduces itself, the model it runs on, and the instructions it follows in every chat.", card: "padded",
					children: [h.form.attrs(sx(styles.form)).on("submit", BotSettingsPageMessage.SubmittedProfile()).children(
						h.div.attrs(sx(styles.two)).children(
							FormField(h, { id: `bot-name-${bot.id}`, label: "Name" }, (attrs) => Input(h).attrs(attrs).value(profile.name).on("input", update("name"))),
							FormField(h, { id: `bot-model-${bot.id}`, label: "Model" }, (attrs) => Select(h).attrs(attrs).value(profile.model).on("change", update("model"))
								.children(models.map((m) => h.option.key(m.value).attrs({ value: m.value }).children(m.label)))),
						),
						FormField(h, { id: `bot-role-${bot.id}`, label: "What it's for" }, (attrs) => Input(h).attrs(attrs).value(profile.role).on("input", update("role"))),
						FormField(h, { id: `bot-instructions-${bot.id}`, label: "Instructions", description: "Standing rules for every chat and routine." }, (attrs) =>
							Textarea(h, { style: styles.instructions }).attrs(attrs).value(profile.instructions).on("input", update("instructions"))),
						h.div.attrs(sx(styles.footer)).children(
							model.error !== null
								? h.span.attrs({ role: "alert", ...sx(styles.error) }).children(model.error)
								: h.span.attrs({ role: "status", ...sx(styles.status) }).children(model.saving ? "Saving…" : model.saved ? "Saved" : model.draft !== null ? "Unsaved changes" : ""),
							model.draft !== null && Button(h, { size: "sm" }).on("click", BotSettingsPageMessage.ClickedDiscard()).children("Discard"),
							Button(h, { tone: "primary", size: "sm", type: "submit" }).attrs({ disabled: model.draft === null || model.saving ? "" : undefined }).children("Save changes"),
						),
					)],
				}),
				SettingsSection(h, {
					title: "Permissions", description: "What the bot may do on its own. Anything off, it asks you to do.",
					children: [permissions === undefined
						? h.p.attrs({ role: "status", ...sx(styles.status) }).children("Loading permissions…")
						: SettingList(h, {
							key: bot.id,
							props: {
								label: `${bot.name} permissions`, agentId: `bot-console-permissions:${bot.id}`,
								items: permissionRows.map((row) => ({ ...row, on: permissions[row.id], ...(model.outcomes[row.id] === undefined ? {} : { outcome: model.outcomes[row.id]! }) })),
							},
							onEmit: {
								RequestedSwitch: ({ id, on }) => BotSettingsPageMessage.RequestedSwitchPermissions({ id, on }),
								RequestedChoice: () => undefined,
							},
						})],
				}),
				SettingsSection(h, {
					title: "Primary bot", description: "The primary bot opens first, and answers the workspace's shortcuts.",
					children: [h.div.attrs(sx(styles.primary)).children(
						h.span.attrs(sx(styles.star)).children(TemplateIcon(h, "star"), bot.primary ? `${bot.name} is your primary bot.` : `${bot.name} isn't your primary bot.`),
						!bot.primary && Button(h, { size: "sm" }).attrs({ disabled: model.promoting ? "" : undefined }).on("click", BotSettingsPageMessage.ClickedMakePrimary())
							.children(model.promoting ? "Making primary…" : "Make primary"),
					)],
				}),
			)),
		)
	},
})

export const BotSettingsPage = BotSettingsPageNoDeps.pipe(Component.provide(
	Layer.mergeAll(GetPermissions.layer, SaveProfile.layer, SetPermission.layer, MakeBotPrimary.layer).pipe(Layer.provide(BotsLive)),
))
