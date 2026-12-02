import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { SettingsBody, type SettingsSaveState, SettingsSaveBar, SettingsSection } from "../../../../src/kit/Settings.ts"

export const ProfileSettings = <M, C extends View.Children<M>>(
	h: Html.H<M>,
	fields: C,
	save: { readonly state: SettingsSaveState; readonly changes: number; readonly onSave: M; readonly onDiscard: M },
) =>
	SettingsBody(h, {
		title: "Profile",
		children: [
			SettingsSection(h, { title: "About you", card: "padded", children: fields }),
			SettingsSaveBar(h, save),
		],
	})
