import { Html } from "effect/ui/html"
import { Schema } from "effect"
import composerSource from "../../verification/registry-consumer/cases/composer/src/entry.ts?raw"
import toolsSource from "../../verification/registry-consumer/cases/contracts/src/entry.ts?raw"
import editorSource from "../../verification/registry-consumer/cases/contracts/src/notes.ts?raw"
import tableSource from "../../verification/registry-consumer/cases/contracts/src/workflows.ts?raw"
import { CodeLines } from "./Code.ts"
import { sourceHref } from "./components.ts"
import { contracts, type ContractSlug } from "./ComponentContracts.ts"
import { highlight } from "./Highlight.ts"

const source: Record<ContractSlug, string> = {
	editor: editorSource,
	"data-grid": tableSource,
	composer: composerSource,
	"agent-tools": toolsSource,
}

export const ContractExample = Html.component({
	name: "ContractExample",
	props: Schema.Struct({ slug: Schema.Literals(Object.keys(contracts) as Array<ContractSlug>) }),
	model: Schema.Null,
	message: Schema.Never,
}).make({
	init: () => null,
	update: {},
	view: (h) => {
		const slug = h.props.slug
		const { file, fixture } = contracts[slug]
		return h.details.attr("class", "contract-example").children(
			h.summary.children("View a complete app example"),
			CodeLines(h, { lines: highlight(source[slug].trimEnd()), lang: "ts", label: `${file}, a complete example` }),
			h.a.attr("href", sourceHref(`verification/registry-consumer/cases/${fixture}/src/${file}`)).children(file + " on GitHub"),
		)
	},
})
