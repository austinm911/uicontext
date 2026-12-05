// The pages with a Keyboard section, kept apart from the tables so the docs' entry chunk doesn't load
// them: keymaps.ts imports the record views' keymaps.
const slugs = new Set([
	"sortable-list", "inline-edit", "autocomplete",
	"menu", "dialog", "sheet", "popover", "picker", "time-zone-picker", "tag-input", "command-menu", "tabs",
	"segmented-control", "radio-group", "rating", "accordion", "slider", "number-input", "one-time-code", "carousel",
	"resizable", "toast", "date-field", "date-picker", "date-range-picker", "date-time-picker", "page-tree", "nav",
	"menubar",
	"layer-tree", "list", "board", "table", "data-table", "calendar", "timeline", "editor", "composer", "comments",
	"canvas-viewport", "canvas",
	"action-toolbar", "navigation-menu",
	"multi-select", "context-menu", "toggle-group", "tree-view",
])

export const hasKeyboard = (slug: string): boolean => slugs.has(slug)
