import type { Html } from "@effect/ui/html"
import { type AvatarPerson, AvatarGroup } from "../../../../src/Avatar.ts"

export const Reviewers = <M>(h: Html.H<M>, reviewers: ReadonlyArray<AvatarPerson>) =>
	AvatarGroup(h, { props: { label: "Reviewers", people: reviewers, max: 4 } })
