import type { Actor } from "../../../../src/domain/Actor.ts"
import type { AuditEntry } from "../../../../src/kit/Audit.ts"
import type { Member, MemberRole } from "../../../../src/kit/Members.ts"

// The Northwind Freight workspace: its people, their roles, and a month of its audit log. The
// people and entries are made from fixed lists, so every visitor sees the same workspace.

export const ana: Actor = { id: "ana", name: "Ana Lopez", kind: "person" }
export const ben: Actor = { id: "ben", name: "Ben Okafor", kind: "person" }
export const mira: Actor = { id: "mira", name: "Mira Patel", kind: "person" }
export const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
export const digest: Actor = { id: "digest", name: "Monday digest", kind: "routine" }
export const billing: Actor = { id: "billing-sync", name: "Billing sync", kind: "integration" }

export const roles: ReadonlyArray<MemberRole> = [
	{ value: "owner", label: "Owner", description: "Everything, including billing and deleting the workspace." },
	{ value: "admin", label: "Admin", description: "Members, connections and settings. Not billing." },
	{ value: "member", label: "Member", description: "Builds and runs automations. Can't change workspace settings." },
	{ value: "guest", label: "Guest", description: "Sees only what's shared with them." },
]

const first = ["Ana", "Ben", "Mira", "Tomás", "Yuki", "Priya", "Owen", "Leila", "Jonas", "Amara", "Diego", "Hana", "Felix", "Sana", "Noor", "Ravi"]
const last = ["Lopez", "Okafor", "Patel", "Novak", "Tanaka", "Iyer", "Brennan", "Haddad", "Berg", "Mensah", "Ruiz", "Kim", "Wagner", "Qureshi", "Ali", "Shah"]

/** `count` people of Northwind Freight: Ana owns it, a few admins, mostly members, some guests. */
export const people = (count: number): ReadonlyArray<Member> =>
	Array.from({ length: count }, (_, i) => {
		if (i === 0) return { ...ana, email: "ana@northwind.example", role: "owner" }
		if (i === 1) return { ...ben, email: "ben@northwind.example", role: "admin" }
		if (i === 2) return { ...mira, email: "mira@northwind.example", role: "member" }
		const given = first[i % first.length] ?? "Sam"
		const family = last[Math.floor(i / first.length) % last.length] ?? "Lee"
		const id = `p${i}`
		return {
			id,
			name: `${given} ${family}`,
			kind: "person" as const,
			email: `${given.toLowerCase().replace("á", "a")}.${family.toLowerCase()}${i > 255 ? i : ""}@northwind.example`,
			role: i % 23 === 0 ? "admin" : i % 11 === 0 ? "guest" : "member",
			...(i % 37 === 0 ? { gone: "Deactivated" } : {}),
		}
	})

const actions: ReadonlyArray<Omit<AuditEntry, "id" | "at">> = [
	{ actor: ben, action: "Changed the role of", target: { label: "Mira Patel" }, kind: "members", place: "Workspace", result: { status: "succeeded" }, detail: "Member → Admin" },
	{ actor: scout, onBehalfOf: ana, via: "a routine", action: "Posted a reply in", target: { label: "#support" }, kind: "messages", place: "#support", result: { status: "succeeded" } },
	{ actor: scout, onBehalfOf: ben, action: "Called", target: { label: "api.payments.example" }, kind: "network", place: "api.payments.example", result: { status: "refused", reason: "Outside the allowed hosts" } },
	{ actor: ana, action: "Rotated the secret", target: { label: "CRM_API_KEY" }, kind: "secrets", place: "Production", result: { status: "succeeded" } },
	{ actor: digest, action: "Sent the weekly digest to", target: { label: "#sales" }, kind: "routines", place: "#sales", result: { status: "succeeded" }, detail: "3 tasks" },
	{ actor: billing, action: "Synced invoices from", target: { label: "Ledger" }, kind: "connections", place: "Billing", result: { status: "failed", reason: "The connection expired" } },
	{ actor: ana, action: "Signed in from", target: { label: "a new device" }, kind: "sessions", place: "Lisbon, Portugal", result: { status: "info", label: "Recorded" }, rowAction: "End session" },
	{ actor: scout, onBehalfOf: mira, via: "MCP", action: "Asked to delete", target: { label: "Q3 forecast" }, kind: "records", place: "Finance", result: { status: "waiting", label: "Held for approval" } },
	{ actor: mira, action: "Turned off", target: { label: "Exports" }, kind: "settings", place: "Workspace", result: { status: "succeeded" } },
	{ actor: ben, action: "Invited", target: { label: "owen.brennan@northwind.example" }, kind: "members", place: "Workspace", result: { status: "succeeded" }, detail: "as Member" },
]

const pad = (n: number) => String(n).padStart(2, "0")

/** `count` entries, newest first, about 40 minutes apart, from midday on Dec 1, 2026 backwards. */
export const auditEntries = (count: number): ReadonlyArray<AuditEntry> =>
	Array.from({ length: count }, (_, i) => {
		const minutes = i * 41
		const at = new Date(Date.UTC(2026, 11, 1, 12, 0) - minutes * 60_000)
		const template = actions[(i * 7) % actions.length]!
		return {
			...template,
			id: `e${i}`,
			at: `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}T${pad(at.getUTCHours())}:${pad(at.getUTCMinutes())}:00Z`,
		}
	})
