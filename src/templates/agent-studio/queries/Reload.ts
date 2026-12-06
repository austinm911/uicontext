import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetWorkspace } from "./GetWorkspace.ts"
import { ListRepos } from "./ListRepos.ts"
import { ListWorkspaces } from "./ListWorkspaces.ts"

/** Asks for every read again: Try again after a failed load. */
export const ReloadStudio = Command.make("agent-studio/ReloadStudio", {}, () =>
	Effect.as(Effect.all([ListWorkspaces.invalidate(), ListRepos.invalidate(), GetWorkspace.invalidate()]), Component.noop))
