// The text of every example file, for the Code tab. Vite inlines each file as a string, so the code a
// page shows is the code its preview runs.
import approval from "./approval.ts?raw"
import breadcrumbs from "./breadcrumbs.ts?raw"
import pageTitle from "./page-title.ts?raw"
import pageTree from "./page-tree.ts?raw"
import specPage from "./spec-page.ts?raw"
import board from "./board.ts?raw"
import buttonSizes from "./button-sizes.ts?raw"
import button from "./button.ts?raw"
import commandMenu from "./command-menu.ts?raw"
import composer from "./composer.ts?raw"
import data from "./data.ts?raw"
import detail from "./detail.ts?raw"
import dialog from "./dialog.ts?raw"
import formControls from "./form-controls.ts?raw"
import list from "./list.ts?raw"
import runsDetail from "./runs-detail.ts?raw"
import runs from "./runs.ts?raw"
import table from "./table.ts?raw"
import tabs from "./tabs.ts?raw"
import threadApproval from "./thread-approval.ts?raw"
import thread from "./thread.ts?raw"

export const sources: Readonly<Record<string, string>> = {
	approval,
	breadcrumbs,
	"page-title": pageTitle,
	"page-tree": pageTree,
	"spec-page": specPage,
	board,
	button,
	"button-sizes": buttonSizes,
	"command-menu": commandMenu,
	composer,
	data,
	detail,
	dialog,
	"form-controls": formControls,
	list,
	runs,
	"runs-detail": runsDetail,
	table,
	tabs,
	thread,
	"thread-approval": threadApproval,
}

/** An example as you'd write it in your app: imports point at where the registry installs the source. */
export const displaySource = (source: string) =>
	source
		.replaceAll('"../../../src/', '"./ui/uicontext/components/')
		.replaceAll('"../../../registry/', '"./ui/uicontext/')
		.replace(/\n+$/u, "")
