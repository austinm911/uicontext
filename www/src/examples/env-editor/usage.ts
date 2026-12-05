import type { Html } from "effect/ui/html"
import { EnvEditor, type EnvVar } from "../../../../src/EnvEditor.ts"

export const Settings = <M>(h: Html.H<M>, env: ReadonlyArray<EnvVar>, onChange: (vars: ReadonlyArray<EnvVar>, valid: boolean) => M) =>
	EnvEditor(h, { props: { label: "Environment variables", value: env }, onEmit: { RequestedChange: ({ value, valid }) => onChange(value, valid) } })
