import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Gate } from "../../../../src/Gate.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail } from "../_shared/worst-case.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 320px)", display: "flex", flexDirection: "column", gap: space.lg } })

// a long feature, plan and detail in a narrow column with both actions; a limit far over with big
// numbers; one long German word; an address with nowhere to break; a one-letter feature with
// nothing else; Arabic right to left
export const UpgradePromptWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Gate(h, {
			key: "card",
			props: {
				agentId: "gate-worst-card",
				feature: "Version history and audit exports for every workspace",
				kind: "plan",
				needs: "the Enterprise plan with the Compliance and Data Residency add-on",
				detail: `Business keeps 30 days of history. Enterprise keeps it for 10 years and exports it to auditors; ask ${longEmail} to upgrade.`,
				action: { label: "Ask an owner to upgrade to Enterprise" },
				secondary: { label: "Compare every plan and add-on", href: "#plans" },
			},
		}),
		Gate(h, {
			key: "limit",
			props: {
				agentId: "gate-worst-limit",
				feature: "Runs",
				kind: "limit",
				limit: { used: 1_284_330, limit: 1_000_000, unit: "tasks" },
				action: { label: "Upgrade" },
				layout: "banner",
			},
		}),
		Gate(h, { key: "german", props: { agentId: "gate-worst-german", feature: germanLabel, kind: "role", needs: "ein Administrator", status: "requested", layout: "inline" } }),
		Gate(h, { key: "x", props: { agentId: "gate-worst-x", feature: "X", kind: "waitlist", status: "waitlisted" } }),
		h.div.attrs({ dir: "rtl" }).children(
			Gate(h, { key: "rtl", props: { agentId: "gate-worst-rtl", feature: "سجل الإصدارات", kind: "region", needs: "منطقة الاتحاد الأوروبي", layout: "inline" } }),
		),
	)

export const example = { title: "Worst case" }
