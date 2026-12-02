import type { Html } from "@effect/ui/html"
import { NoticeView, StatusBadge } from "../../../../src/kit/Status.ts"

export const RunState = <M>(h: Html.H<M>) => StatusBadge(h, { tone: "info", label: "Running" })

export const PausedNotice = <M>(h: Html.H<M>) =>
	NoticeView(h, { tone: "warning", text: "This workflow is paused.", href: "/workflows/invoice-sync/settings", linkLabel: "Resume" })
