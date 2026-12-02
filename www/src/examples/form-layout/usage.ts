import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { FieldGrid, FormBody, FormSection, LeaveGuard, SaveBar } from "../../../../src/forms/FormLayout.ts"

// Sections beside or above their fields, two fields to a row, and the save bar last in the form.
// LeaveGuard holds back links and asks before the tab closes while there are unsaved changes.
export const ProfileForm = <M, A extends View.Children<M>, B extends View.Children<M>>(
	h: Html.H<M>,
	options: { readonly name: A; readonly email: B; readonly dirty: boolean; readonly changes: number; readonly saving: boolean; readonly onSubmit: M; readonly onDiscard: M; readonly onLeave: (href: string) => M },
) =>
	h.form.attrs({ novalidate: "" }).on("submit", options.onSubmit).children(
		LeaveGuard(h, { when: options.dirty, onLeave: options.onLeave }),
		FormBody(h, [
			FormSection(h, { title: "Profile", description: "Shown to everyone in the workspace.", children: [FieldGrid(h, [options.name, options.email])] }),
		]),
		SaveBar(h, { state: options.saving ? "saving" : options.dirty ? "dirty" : "clean", changes: options.changes, onDiscard: options.onDiscard }),
	)
