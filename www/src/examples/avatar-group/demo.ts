import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AvatarGroup } from "../../../../src/Avatar.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { reviewers } from "../_shared/people.ts"

const styles = stylex.create({
	card: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		gap: space.lg,
		inlineSize: "min(100%, 26rem)",
		paddingInline: space.xl,
		paddingBlock: space.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	text: { display: "grid", minInlineSize: 0 },
	title: { fontSize: font.base, fontWeight: 500, color: color.fg },
	meta: { fontSize: font.sm, color: color.muted },
})

// a pull request's reviewers: four faces, then "+4" opens everyone with their status
export const PullRequestReviewers = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.card)).children(
		h.div.attrs(sx(styles.text)).children(
			h.span.attrs(sx(styles.title)).children("Retry failed card payments"),
			h.span.attrs(sx(styles.meta)).children("7 reviewers · 3 approved"),
		),
		AvatarGroup(h, { props: { label: "Reviewers", people: reviewers, max: 4, size: "md" } }),
	)

export const example = { title: "Reviewers" }
