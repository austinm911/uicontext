import type { Html } from "effect/ui/html"
import { AgentCreate } from "../../../../src/AgentCreate.ts"
import { refused } from "../../../../src/domain/Outcome.ts"
import { bot, germanLabel, longEmail } from "../_shared/worst-case.ts"

// a long name and job, a name with nowhere to break, an address in the job, emoji, Chinese, Arabic, a
// one-letter name, and a refusal that runs long
export const NewAgentWorstCase = <M>(h: Html.H<M>) =>
	AgentCreate(h, {
		props: {
			agentId: "agent-create-worst",
			persona: { shape: "triangle", color: "brown" },
			outcome: refused("create", `You already have an agent called ${bot.name}. Pick another name, or open that agent and give it this job instead.`),
			suggestions: [
				{ id: "relay", name: bot.name, job: `Reads every escalation sent to ${longEmail}, finds the account, drafts a reply in the customer's language and asks you before anything goes out.`, persona: { shape: "hexagon", color: "teal" } },
				{ id: "german", name: `${germanLabel}prüfer`, job: "Prüft jeden Morgen die Benachrichtigungseinstellungen.", persona: { shape: "square", color: "amber" } },
				{ id: "fox", name: "🦊", job: "🗓️ ✅ 📬", persona: { shape: "blob", color: "orange" } },
				{ id: "cjk", name: "日程管理アシスタント", job: "毎朝、チームの予定を確認して会議の準備をします。", persona: { shape: "cloud", color: "pink" } },
				{ id: "rtl", name: "مساعد المبيعات", job: "يرسل التقرير الأسبوعي إلى الفريق كل يوم أحد.", persona: { shape: "drop", color: "blue" } },
				{ id: "j", name: "J", job: "", persona: { shape: "pill", color: "gray" } },
			],
		},
	})

export const example = { title: "Worst case", stage: "fill" }
