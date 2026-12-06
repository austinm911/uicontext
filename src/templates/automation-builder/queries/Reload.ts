import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetAssistant } from "./GetAssistant.ts"
import { GetRun } from "./GetRun.ts"
import { GetSettings } from "./GetSettings.ts"
import { GetUsage } from "./GetUsage.ts"
import { GetWorkflow } from "./GetWorkflow.ts"
import { ListConnections } from "./ListConnections.ts"
import { ListFolders } from "./ListFolders.ts"
import { ListHistory } from "./ListHistory.ts"
import { ListRuns } from "./ListRuns.ts"
import { ListTemplates } from "./ListTemplates.ts"
import { ListVersions } from "./ListVersions.ts"
import { ListWorkflows } from "./ListWorkflows.ts"

/** Asks for every read again: a page's Try again after a failed load. */
export const ReloadWorkflows = Command.make("automation-builder/ReloadWorkflows", {}, () =>
	Effect.as(Effect.all([
		ListWorkflows.invalidate(), ListFolders.invalidate(), GetWorkflow.invalidate(), GetAssistant.invalidate(), ListVersions.invalidate(), ListConnections.invalidate(),
		ListRuns.invalidate(), GetRun.invalidate(), ListHistory.invalidate(), GetSettings.invalidate(), GetUsage.invalidate(), ListTemplates.invalidate(),
	]), Component.noop))
