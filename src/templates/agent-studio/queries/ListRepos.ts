import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Repo } from "../domain/Workspace.ts"
import { Workspaces } from "../services/Workspaces.ts"

/** The repositories a workspace can start in, with their branches. */
export class ListRepos extends Query.Service<ListRepos>()("agent-studio/ListRepos", {
	success: Schema.Array(Repo),
	staleTime: "5 minutes",
}) {
	static readonly layer = this.toLayer(Workspaces.useSync((workspaces) => () => workspaces.repos))
}
