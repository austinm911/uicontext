import type { Member } from "../../../../src/kit/Members.ts"
import { aleksandra, christopher, j, fox, xiuying, bot, longEmail } from "./worst-case.ts"

// Members with the worst realistic names and addresses.

export const worstMembers: ReadonlyArray<Member> = [
	{ ...aleksandra, email: longEmail, role: "admin" },
	{ ...christopher, email: "first.last+billing-notifications@example.com", role: "member" },
	{ ...j, email: "a@b.test", role: "member" },
	{ ...fox, role: "member" },
	{ ...xiuying, email: "wang.xiuying@example.com", role: "member" },
	{ id: "relay", name: bot.name, kind: "agent", role: "member" },
]
