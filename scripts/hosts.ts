// Pieces that run beyond the browser. Each has a core, `<Piece>.core.ts`, with its Model, messages,
// update and Commands and no host, and a view per host: the browser's beside the core in src/kit,
// the terminal's in src/tui and native's in src/native. The registry installs them as
//
//   <name>-core     the core alone, to write a view for another host
//   <name>-tui      the core and the terminal view
//   <name>-native   the core and the native view
//
// while <name> stays the core and the browser view, as it always installed.

type Host = "tui" | "native"

export interface MultiHostPiece {
	readonly title: string
	readonly core: string
	readonly views: Readonly<Partial<Record<Host, readonly string[]>>>
}

export const hostTitles: Readonly<Record<Host, string>> = { tui: "terminal", native: "native" }

export const multiHost: Readonly<Record<string, MultiHostPiece>> = {
	"command-menu": {
		title: "Command Menu",
		core: "src/kit/CommandMenu.core.ts",
		views: { tui: ["src/tui/CommandMenu.ts"] },
	},
	inbox: {
		title: "Inbox",
		core: "src/kit/Inbox.core.ts",
		views: { tui: ["src/tui/Inbox.ts"], native: ["src/native/Inbox.ts"] },
	},
	composer: {
		title: "Composer",
		core: "src/kit/Composer.core.ts",
		views: { tui: ["src/tui/Composer.ts", "src/tui/Conversation.ts"] },
	},
}

/** Folders whose files load only on their host: the browser's "all" item leaves them out. */
export const hostFolders = ["src/tui/", "src/native/"]
