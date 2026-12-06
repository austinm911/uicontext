import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["v", "h", "f", "r", "o", "l", "t", "s", "p", "e", "c"], does: "Pick a tool: select, hand, frame, rectangle, ellipse, line, text, sticky, pen, eraser, comment" },
		{ keys: ["space"], does: "Hold and drag to pan" },
		{ keys: ["mod+=", "mod+-"], does: "Zoom in or out" },
		{ keys: ["shift+0", "shift+1", "shift+2"], does: "Zoom to 100%, to fit everything, or to fit the selection" },
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "Nudge the selection a pixel; with Shift, ten" },
		{ keys: ["enter", "shift+enter"], does: "Select the children, or the parent" },
		{ keys: ["mod+a"], does: "Select everything" },
		{ keys: ["backspace", "delete"], does: "Delete the selection" },
		{ keys: ["mod+d"], does: "Duplicate the selection" },
		{ keys: ["mod+g", "mod+shift+g"], does: "Group or ungroup" },
		{ keys: ["mod+]", "mod+["], does: "Bring forward or send backward" },
		{ keys: ["mod+z", "mod+shift+z"], does: "Undo or redo" },
		{ keys: ["escape"], does: "Cancel a drag or a tool, leave a group, then clear the selection" },
	],
	accessibility: [
		"An `application` with the role description “canvas”, named by `label`: one Tab stop that takes its own keys. A hidden status line reads the selection (“Title selected”, “3 layers selected”, “Nothing selected”).",
		"Comment pins are toggle buttons (`aria-pressed`) read as their author, first comment and count; the zoom buttons and the minimap are named. Pair it with a Layer Tree so screen reader users get a list of the layers.",
		"Agents can read the first 80 shapes, the selection, the tool and the zoom, select shapes and zoom; adding, nudging and commands need edit access, and deleting needs a person to confirm.",
	],
	worstCase: "worst-case.ts",
}
