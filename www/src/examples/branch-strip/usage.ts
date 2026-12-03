import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { BranchStrip } from "../../../../src/kit/BranchStrip.ts"
import type { CheckRun } from "../../../../src/kit/Checks.ts"

const Message = UiSchema.TaggedEnum({ ToggledChecks: { open: Schema.Boolean }, ClickedCreatePullRequest: {} })

// above the composer: the actions are your buttons, the popover holds your Checks
export const Strip = (h: Html.H<typeof Message.Type>, checks: ReadonlyArray<CheckRun>, checksOpen: boolean) =>
	BranchStrip(h, {
		id: "ws-4", base: "main", head: "maya/settings-dark-mode", additions: 85, deletions: 12,
		checks, checksOpen, toggledChecks: (open) => Message.ToggledChecks({ open }),
		actions: [Button(h, { size: "sm", tone: "primary" }).on("click", Message.ClickedCreatePullRequest()).children("Create PR")],
	})
