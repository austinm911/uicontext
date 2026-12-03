import type { Html } from "@effect/ui/html"
import { changeCount, DiffStat } from "../../../../src/kit/DiffStat.ts"

// count the lines from the two texts, or pass the numbers your code host reports
export const FileStat = <M>(h: Html.H<M>, before: string, after: string) => DiffStat(h, { ...changeCount(before, after), boxed: true })
