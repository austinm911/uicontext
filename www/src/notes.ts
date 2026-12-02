// What each component page says about the keyboard, screen readers and agents. Plain sentences about
// using the component, for the page's Accessibility section.

export const accessibility: Readonly<Record<string, ReadonlyArray<string>>> = {
	editor: [
		"The page is one `textbox` with `aria-multiline`; the `/` and `@` menus keep focus in the text and mark the active option with `aria-activedescendant`.",
		"Escape chooses the blocks the caret is in: Up and Down move, Shift extends, Alt+Shift+Up and Down move them, Mod+D duplicates, Backspace deletes and Enter goes back to the text.",
		"Mod+/ opens the block menu, and Escape then Tab reaches the add button and the handle, so nothing the pointer does needs the pointer.",
		"Each comment bubble names how many comments it holds and the text they're about.",
	],
	"page-tree": [
		"Each section is a WAI-ARIA tree and one Tab stop: Up and Down move, Right opens or moves in, Left closes or moves out, Home and End jump, and typing jumps to a title.",
		"F2 renames in place (Enter keeps it, Escape cancels) and Shift+F10 opens a row's menu. Alt with the arrow keys moves a page, and focus follows it.",
		"Drops show a line before or after a row, or highlight the row for inside, and every drag has a keyboard twin.",
	],
	breadcrumbs: [
		"A `nav` landmark named Breadcrumb holding an ordered list; the page itself is `aria-current=\"page\"`.",
		"Folded steps sit in a menu button that names how many it holds.",
	],
	"page-title": [
		"The title is a labelled text field; Enter or Down at its end moves into the page's body.",
		"Add icon and Add cover show on hover and on keyboard focus. The icon and cover pickers are popovers that close with Escape.",
		"A database page's properties are a description list of names and values.",
	],
	"inline-database": [
		"The views are tabs: one Tab stop, the arrow keys move between them and show each.",
		"The title is a button that turns into a field; Enter keeps the new name and Escape cancels.",
	],
	button: [
		"Renders a native `<button>`, so Enter and Space press it and it joins the tab order. `ButtonLink` renders a real `<a>` with the same look.",
		"An icon-only button needs an `aria-label`.",
	],
	"form-controls": [
		"Each field connects its label, hint and error to the control with `for`, `aria-describedby` and `aria-invalid`.",
		"Errors are announced as they appear. Forms set `novalidate`, so your validation decides what to show.",
	],
	dialog: [
		"A modal `<dialog>` in the top layer: focus moves inside and stays there, and the page behind takes no presses and is hidden from screen readers.",
		"Escape and a click on the dimmed page send `onClose`; your Model decides whether it closes. An alert dialog closes only on Escape or its buttons.",
		"Menus opened from inside it and toasts posted while it's open show above it and stay usable.",
		"Name it with a title and describe it with `labelledBy` and `describedBy`, or give it a `label`.",
	],
	tabs: [
		"Follows the tabs pattern: arrow keys move between tabs, Home and End jump to the ends, Enter or Space selects.",
		"Each panel is labelled by its tab. Set `keepMounted` on a tab whose panel holds unsaved input.",
	],
	thread: [
		"The thread is a list; each message names its author and time for screen readers, and agent messages say who they acted for.",
		"Message actions appear on hover and on keyboard focus, and always on touch screens.",
		"Agents can read recent messages and take an action, naming the message it applies to.",
	],
	composer: [
		"Enter sends and Shift+Enter adds a line. The send button says why it's disabled when you can't send.",
		"A refused message keeps its draft, so the person can fix it and send again.",
	],
	approval: [
		"The exact action shows before the choices, so the person reads what they're allowing.",
		"An answer applies only to the action named by `digest`: an agent can't answer a different action than the one it read.",
		"After an answer the card says who answered and when, and its buttons go away.",
	],
	table: [
		"A grid: arrow keys move between cells and headers, Enter or F2 edits, typing starts an edit, Escape cancels, Tab saves and moves on.",
		"Mod+C copies the selected cells, and pasting tab-separated text fills a block.",
		"Shift+F10 on a header opens its column actions; Alt+Left and Alt+Right resize a column.",
		"A refused edit puts the old value back and says why.",
		"A cell that can't be edited is read-only, and says why as its description and in a tip under it while it has focus, by keyboard or touch.",
	],
	board: [
		"Each card is a button. Mod+Left and Mod+Right move it between columns; Alt+Up and Alt+Down reorder it in a column.",
		"Every move is announced, and a refused move puts the card back with the reason.",
		"A locked card says why when it has focus or is tapped, and screen readers read the reason as its description.",
	],
	list: [
		"A tree grid: arrows move between rows and cells, Enter edits or opens, Space or X selects, Shift extends the selection, Mod+A selects all.",
		"Only the rows in view are rendered, so long lists stay fast for every reader.",
		"A locked cell, a refused edit or a note on a value shows its reason when the cell has focus or is tapped, and is read as the cell's description.",
	],
	calendar: [
		"Previous, Today and Next move by a month; PageUp and PageDown do the same from anywhere in the calendar, and Shift moves by a year.",
		"The month is a table: each weekday is a column header, each day says its full date, and today is marked as the current date.",
		"Each record is a link or a button named by its title; its other fields are in its tooltip.",
	],
	timeline: [
		"Each bar is focusable and says its dates and what blocks it. A locked bar says why when it has focus or is tapped.",
		"On a narrow screen the titles take less room, so the bars keep most of the width.",
	],
	detail: [
		"Each field is a button that opens its editor; Escape closes it without saving.",
		"A read-only field says why when it has focus or is tapped, read as its description, and a refused edit restores the old value.",
	],
	"command-menu": [
		"⌘K or Ctrl+K opens it anywhere on the page. Arrows move, Enter runs, Escape goes back a level or closes.",
		"The input is a combobox and the commands its listbox, so screen readers announce the active command.",
		"Disabled commands stay in the list and say why they can't run.",
	],
	canvas: [
		"Each step is a button that says its number, kind and title, and whether its setup is open (`aria-pressed`).",
		"A step moves from its handle without a pointer: press the handle to pick it up, the arrow keys move it, the handle again drops it and Escape cancels. Each move is announced.",
		"Removing a step asks first, and every add button names the step it adds after.",
	],
	mapper: [
		"Setup, fields and test are fieldsets with legends; each field's hint, sample data and error are tied to it with `aria-describedby`.",
		"A text field sends its value when you leave it, so typing never sends a request per key.",
		"The test result is announced when it arrives.",
	],
	routine: [
		"Each routine is a labelled card; its schedule, time zone and next run are a description list, and every time is a `<time>`.",
		"Editing a schedule is a form: the app's reading of it and its next runs are announced as you type.",
		"Deleting asks first, and agents must name the routine they end.",
	],
	settings: [
		"The page title is the page's `h1`, and each section is a region named by its heading.",
		"Sections hold native controls, so they keep the browser's keyboard and form behavior.",
	],
	"setting-list": [
		"On and off rows are switches (`role=\"switch\"`); choice rows are native selects. Each is described by its row's description.",
		"A row waiting on the app is marked busy, and a refusal is announced under it.",
		"A read-only list says why once, above it.",
	],
	scope: [
		"The setting is a fieldset with radios for a few options or a select for many; where its value comes from is tied to it with `aria-describedby`.",
		"Locked options stay in the list and say why they can't be chosen.",
		"The tree is a `nav` of links, the scope being edited marked `aria-current=\"page\"`.",
	],
	members: [
		"Roles are native selects named for the person they change.",
		"Removing someone asks first, inline; the invite link is copied with a button that says whether it worked.",
		"Refusals are announced, and agents must name the person they remove.",
	],
	connect: [
		"Each connector is a labelled group; its status is text, never color alone.",
		"Disconnecting asks first and says what stops.",
		"The catalog's search is a `search` landmark, and its count of results is announced as you filter.",
	],
	secret: [
		"The value is a masked input with a Show button (`aria-pressed`); nothing typed is kept after it's sent.",
		"Saved secrets show their name and who saved them, never their value.",
		"A value shown once is selected when focused, and copying it says whether it worked.",
	],
	audit: [
		"The log is a captioned table; each time is a `<time>` in the reader's time zone.",
		"Filters are native selects inside a `search` landmark, and loading older entries is announced.",
	],
	usage: [
		"Usage is a native `<meter>` whose text says the figures, and near or at the limit is said in words too.",
		"The limit editor is a form with a labelled number input; an invalid limit is announced and marked `aria-invalid`.",
	],
	gate: [
		"The prompt is a note beside the feature, or a named region over a screen, with its next step as a real button or link.",
	],
	"compact-dashboard": [
		"Tables have a header row with `scope=\"col\"`, and fields tie their label, description and error to the control.",
	],
	"compact-page-header": [
		"The title is the page's `h1`; with `focus`, it takes focus after navigation so screen readers start there.",
		"The breadcrumb is a `nav` landmark named Breadcrumb.",
	],
	runs: [
		"The history is a captioned table with times in the reader's time zone.",
		"Replaying a run that has side effects, and deleting runs, ask first.",
		"Agents must name the runs they replay or delete.",
	],
}
