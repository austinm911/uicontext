import type { Html } from "effect/ui/html"
import { PromptTemplate } from "../../../../src/PromptTemplate.ts"

export const Instructions = <M>(h: Html.H<M>, prompt: string, onChange: (text: string) => M) =>
	PromptTemplate(h, {
		props: {
			label: "Instructions",
			value: prompt,
			variables: [{ name: "customer.name", description: "The customer's first name", sample: "Ada" }],
		},
		onEmit: { RequestedChange: ({ value }) => onChange(value) },
	})
