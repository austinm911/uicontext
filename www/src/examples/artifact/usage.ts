import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ArtifactCard } from "../../../../src/Artifact.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({ OpenedArtifact: { id: Schema.String } })

export const PatchCard = (h: Html.H<typeof Message.Type>) =>
	ArtifactCard(h, {
		props: { id: "patch-412", kind: "code", title: "retry.ts", detail: "src/payments · 16 lines" },
		// without `href`, opening asks the app: show an ArtifactViewer in a Sheet or a page
		onEmit: only({ RequestedOpen: ({ id }) => Message.OpenedArtifact({ id }) }),
	})
