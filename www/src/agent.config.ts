import type { AllowList, TaskTool } from "../../src/agent/AgentPage.ts"
import * as AiChatAgent from "../../src/templates/ai-chat/agent.ts"
import * as AnalyticsAgent from "../../src/templates/analytics/agent.ts"
import * as AutomationBuilderAgent from "../../src/templates/automation-builder/agent.ts"
import * as BotConsoleAgent from "../../src/templates/bot-console/agent.ts"
import * as CodingAgentAgent from "../../src/templates/coding-agent/agent.ts"
import * as CrmAgent from "../../src/templates/crm/agent.ts"
import * as DesignToolAgent from "../../src/templates/design-tool/agent.ts"
import * as DocWorkspaceAgent from "../../src/templates/doc-workspace/agent.ts"
import * as IssueTrackerAgent from "../../src/templates/issue-tracker/agent.ts"
import * as PersonalAssistantAgent from "../../src/templates/personal-assistant/agent.ts"
import * as StorefrontAgent from "../../src/templates/storefront/agent.ts"
import * as TablesAgent from "../../src/templates/tables/agent.ts"
import * as TeamAssistantAgent from "../../src/templates/team-assistant/agent.ts"
import * as TeamChatAgent from "../../src/templates/team-chat/agent.ts"
import * as WhiteboardAgent from "../../src/templates/whiteboard/agent.ts"

// The app templates' own tools, so an agent can operate a template in its preview as it would the
// installed app. Each template's agent.ts lists them.
const templates = [AiChatAgent, IssueTrackerAgent, DocWorkspaceAgent, AutomationBuilderAgent, TablesAgent, CrmAgent, AnalyticsAgent, StorefrontAgent, CodingAgentAgent,
	PersonalAssistantAgent, TeamAssistantAgent, TeamChatAgent, BotConsoleAgent, DesignToolAgent, WhiteboardAgent]

export const tasks: ReadonlyArray<TaskTool> = templates.flatMap((template) => template.tasks)

// These actions can change the gallery’s in-memory examples.
export const allow: AllowList = {
	tasks: tasks.map((task) => task.name),
	actions: [...new Set([...templates.flatMap((template) => template.allow.actions), 
		"AccountMenu.*",
		"Activity.*",
		"AgentCard.*",
		"AgentEditor.*",
		"AppShell.*",
		"Approval.*",
		"Artifact.*",
		"ArtifactViewer.*",
		"Ask.*",
		"AuditLog.*",
		"Board.*",
		"Calendar.*",
		"CommandMenu.*",
		"Comments.*",
		"Composer.*",
		"ComputerView.*",
		"ConnectorCard.*",
		"ConnectorCatalog.*",
		"DemoTrash.*",
		"Detail.*",
		"Diff.*",
		"Editor.*",
		"ErrorBanner.*",
		"FileEditor.*",
		"FileTree.*",
		"FieldEditor.*",
		"FilterBar.*",
		"FormView.*",
		"Gallery.*",
		"Gate.*",
		"Inbox.*",
		"InlineAi.*",
		"List.*",
		"Members.*",
		"MemoryViewer.*",
		"Nav.*",
		"Picker.*",
		"PlainRules.*",
		"PullRequestCard.*",
		"RoutineCard.*",
		"RunDetail.*",
		"RunHistory.*",
		"ScopeSetting.*",
		"Search.*",
		"SecretField.*",
		"SettingList.*",
		"Share.*",
		"ShownOnce.*",
		"SkillLibrary.*",
		"StepConfigurator.*",
		"Suggestion.*",
		"Summary.*",
		"Table.*",
		"Conversation.*",
		"Timeline.*",
		"ToolRules.*",
		"UsageLimit.*",
		"Vault.*",
		"ViewToolbar.*",
		"WorkflowCanvas.*",
	])],
}
