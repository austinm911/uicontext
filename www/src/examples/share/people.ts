import type { ShareCandidate, ShareEntry, ShareProps } from "../../../../src/kit/Share.ts"

// Who can open the "Checkout retries" spec at Northwind Freight, and who else is in the workspace.

export const roles: ShareProps["roles"] = [
	{ value: "view", label: "Can view", description: "Read and copy" },
	{ value: "comment", label: "Can comment", description: "Read and discuss" },
	{ value: "edit", label: "Can edit", description: "Change the page" },
	{ value: "full", label: "Full access", description: "Edit and share" },
]

export const entries: ReadonlyArray<ShareEntry> = [
	{ id: "ada", name: "Ada Lovelace", detail: "ada@northwind.example", kind: "person", role: "full", lockedReason: "Owner", you: true },
	{ id: "ben", name: "Ben Okafor", detail: "ben@northwind.example", kind: "person", role: "edit" },
	{
		id: "payments",
		name: "Payments team",
		detail: "6 members",
		kind: "group",
		role: "comment",
		source: "Inherited from Engineering",
		lockedReason: "Change it on Engineering",
	},
	{ id: "scout", name: "Scout", detail: "Agent · acts with this access", kind: "agent", role: "view" },
]

export const candidates: ReadonlyArray<ShareCandidate> = [
	{ id: "mira", name: "Mira Patel", detail: "mira@northwind.example", kind: "person" },
	{ id: "theo", name: "Theo Robinson", detail: "theo@northwind.example", kind: "person" },
	{ id: "maya", name: "Maya Chen", detail: "maya@northwind.example", kind: "person" },
	{ id: "support", name: "Support", detail: "23 members", kind: "group" },
	{ id: "relay", name: "Relay", detail: "Agent", kind: "agent" },
]

export const generalOptions: NonNullable<ShareProps["general"]>["options"] = [
	{ value: "invited", label: "Only people invited", description: "Only the people above can open it." },
	{ value: "workspace", label: "Everyone at Northwind Freight", description: "Anyone in the workspace can find and open it." },
	{ value: "link", label: "Anyone with the link", description: "Anyone who has the link can open it, no sign-in needed." },
]

export const link = "https://docs.northwind.example/p/checkout-retries"
