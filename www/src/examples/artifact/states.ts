import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ArtifactCard } from "../../../../src/Artifact.ts"
import { sx } from "../../../../src/Sx.ts"
import { forge } from "./artifacts.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.md, inlineSize: "min(100%, 30rem)" },
})

const none = { RequestedOpen: () => undefined, RequestedAction: () => undefined }

export const ArtifactStates = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		ArtifactCard(h, {
			key: "generating",
			props: { agentId: "artifact-states:generating", id: "migration", kind: "code", title: "Migration plan", status: "generating", progress: 0.4, detail: "Reading 38 tables", attribution: { actor: forge } },
			onEmit: none,
		}),
		ArtifactCard(h, {
			key: "draft",
			props: { agentId: "artifact-states:draft", id: "release-notes", kind: "document", title: "Release notes 2.14", status: "draft", detail: "Edited 4 minutes ago" },
			onEmit: none,
		}),
		ArtifactCard(h, {
			key: "failed",
			props: { agentId: "artifact-states:failed", id: "load-test", kind: "report", title: "Load test report", status: "failed", notice: "The staging cluster stopped answering after 6 minutes. Run it again once it's back." },
			onEmit: none,
		}),
		ArtifactCard(h, {
			key: "deleted",
			props: { agentId: "artifact-states:deleted", id: "old-schema", kind: "file", title: "orders_schema_v1.sql", status: "deleted", detail: "Deleted yesterday" },
			onEmit: none,
		}),
	)

export const example = {
	title: "While it's made, and after",
	description: "A card says when the work is still running, a draft, failed with the reason, or gone.",
	order: 1,
}
