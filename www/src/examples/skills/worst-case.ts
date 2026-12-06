import type { Html } from "effect/ui/html"
import { type Skill, SkillLibrary } from "../../../../src/Skills.ts"
import { germanLabel, longTitle, longUrl } from "../_shared/worst-data.ts"

// a long name and description, a name with nowhere to break, Chinese and Arabic, emoji, a body that
// runs long, one that failed, one read-only, an empty description, and forty more at the limit
const skills: ReadonlyArray<Skill> = [
	{
		id: "long",
		name: longTitle,
		description: `Use when a customer writes in about an invoice. Read ${longUrl} first, then check the legal entity and the registration number before you change anything.`,
		body: Array.from({ length: 40 }, (_, i) => `${i + 1}. Check the next line item against the ledger and note any difference.`).join("\n"),
		draft: true,
		origin: "Written by the Relay Customer Escalations Assistant from Tuesday's session with Aleksandra Wiśniewska-Kowalczyk",
	},
	{ id: "unbroken", name: `${germanLabel}aktualisierung`, description: "", enabled: true, version: "v1284", usage: "Used in 1,284 runs this week", published: true, unsynced: true },
	{ id: "cjk", name: "請求書の確認", description: "請求書が届いたら、金額と取引先を確認してください。", enabled: true, isDefault: true },
	{ id: "rtl", name: "مراجعة الفواتير", description: "استخدم هذه المهارة عند وصول فاتورة جديدة.", enabled: false },
	{ id: "emoji", name: "🚀", description: "🦊", enabled: true },
	{ id: "failed", name: "Upgrade a dependency", description: "Use when a package needs a new major version.", enabled: true, error: "Couldn't load this skill's file. It may have been moved or deleted." },
	{ id: "managed", name: "Review a pull request", description: "Use when asked to review.", enabled: true, origin: "From acme/platform-engineering-shared-configuration", readOnly: { tone: "neutral", text: "Managed by the platform team. Change it in the shared repository.", href: "#repo", linkLabel: "Open the repository" } },
	...Array.from({ length: 40 }, (_, i): Skill => ({ id: `skill-${i}`, name: `Runbook ${i + 1}`, description: "Use when the on-call page names this service.", enabled: i % 3 !== 0 })),
]

export const SkillsWorstCase = <M>(h: Html.H<M>) =>
	SkillLibrary(h, {
		props: {
			id: "worst",
			agentId: "skills-worst",
			label: "Skills",
			skills,
			scopes: [
				{ id: "personal", label: "Personal" },
				{ id: "team", label: "Customer Escalations and Billing Operations" },
				{ id: "org", label: "Northwind Industries Holdings" },
				{ id: "repo", label: "acme/web" },
			],
			scope: "team",
			can: ["create", "edit", "delete", "publish", "sync", "enable", "default", "accept", "import"],
			limit: { used: 200, max: 200 },
		},
	})

export const example = { title: "Worst case" }
