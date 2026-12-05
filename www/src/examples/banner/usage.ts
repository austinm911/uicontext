import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Banner } from "../../../../src/Banner.ts"

const Message = UiSchema.TaggedEnum({ DismissedNews: {} })

export const News = (h: Html.H<typeof Message.Type>) =>
	Banner(h, { tone: "info", title: "Exports now include comments.", action: { label: "See what's new", href: "/changelog" }, onDismiss: Message.DismissedNews() })
