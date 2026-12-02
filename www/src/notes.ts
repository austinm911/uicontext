// What each component page says about the keyboard, screen readers and agents. Plain sentences about
// using the component, for the page's Accessibility section.

export const accessibility: Readonly<Record<string, ReadonlyArray<string>>> = {
	button: [
		"Renders a native `<button>`, so Enter and Space press it and it joins the tab order. `ButtonLink` renders a real `<a>` with the same look.",
		"An icon-only button needs an `aria-label`.",
	],
	"form-controls": [
		"Each field connects its label, hint and error to the control with `for`, `aria-describedby` and `aria-invalid`.",
		"Errors are announced as they appear. Forms set `novalidate`, so your validation decides what to show.",
	],
	dialog: [
		"A native modal `<dialog>`: focus moves inside and stays there, and the rest of the page is inert.",
		"Escape and a click on the backdrop send `onClose`; your Model decides whether it closes.",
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
	],
	board: [
		"Each card is a button. Mod+Left and Mod+Right move it between columns; Alt+Up and Alt+Down reorder it in a column.",
		"Every move is announced, and a refused move puts the card back with the reason.",
	],
	list: [
		"A tree grid: arrows move between rows and cells, Enter edits or opens, Space or X selects, Shift extends the selection, Mod+A selects all.",
		"Only the rows in view are rendered, so long lists stay fast for every reader.",
	],
	detail: [
		"Each field is a button that opens its editor; Escape closes it without saving.",
		"Read-only fields say why in their tooltip, and a refused edit restores the old value.",
	],
	"command-menu": [
		"⌘K or Ctrl+K opens it anywhere on the page. Arrows move, Enter runs, Escape goes back a level or closes.",
		"The input is a combobox and the commands its listbox, so screen readers announce the active command.",
		"Disabled commands stay in the list and say why they can't run.",
	],
	runs: [
		"The history is a captioned table with times in the reader's time zone.",
		"Replaying a run that has side effects, and deleting runs, ask first.",
		"Agents must name the runs they replay or delete.",
	],
}
