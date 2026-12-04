import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Folder, FoldersTag } from "../domain/Workflow.ts"
import { Workflows } from "../services/Workflows.ts"

/** The folders workflows are filed in, in the order they were made. */
export class ListFolders extends Query.Service<ListFolders>()("automation-builder/ListFolders", {
	success: Schema.Array(Folder),
	staleTime: "30 seconds",
	tags: [FoldersTag],
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => () => workflows.folders))
}
