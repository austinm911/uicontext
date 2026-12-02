import type { Html } from "@effect/ui/html"
import { Skeleton, SkeletonGroup } from "../../../../src/Skeleton.ts"

export const CommentLoading = <M>(h: Html.H<M>) =>
	SkeletonGroup(h, { label: "Loading comments" }).children(
		Skeleton(h, { shape: "circle" }),
		Skeleton(h, { text: "base", lines: 3 }),
	)
