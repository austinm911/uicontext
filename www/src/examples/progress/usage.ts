import type { Html } from "@effect/ui/html"
import { Progress } from "../../../../src/Progress.ts"

export const UploadProgress = <M>(h: Html.H<M>, sent: number) =>
	Progress(h, { label: "Uploading 3 of 5 files", value: sent })
