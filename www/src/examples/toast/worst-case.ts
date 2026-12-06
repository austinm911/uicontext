import type { Html } from "effect/ui/html"
import { ToastPreview } from "../../../../src/Toast.ts"
import { germanLabel, longEmail, longFile, longTitle } from "../_shared/worst-data.ts"

// a title that wraps, an address and a file name with nowhere to break, a long German word with an
// action, a one-letter title, emoji, Chinese and Arabic, and a big count
export const ToastWorstCase = <M>(h: Html.H<M>) =>
	ToastPreview(h, {
		toasts: [
			{ id: "long", title: longTitle, description: `Sent to ${longEmail}.`, variant: "success" },
			{ id: "file", title: "Upload failed", description: `${longFile} is larger than 1,024 MB.`, variant: "danger", action: "Try again" },
			{ id: "german", title: `${germanLabel} gespeichert`, action: "Rückgängig machen" },
			{ id: "x", title: "x" },
			{ id: "emoji", title: "🎉 1,284 issues archived", action: "Undo" },
			{ id: "cjk", title: "已保存更改" },
			{ id: "rtl", title: "تم حفظ التغييرات", description: "يمكنك التراجع خلال خمس ثوانٍ." },
		],
	})

export const example = { title: "Worst case" }
