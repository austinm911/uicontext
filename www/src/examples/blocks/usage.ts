import type { Html } from "@effect/ui/html"
import type { Block } from "../../../../src/kit/Blocks.ts"
import { BlocksView } from "../../../../src/kit/EditorBlocks.ts"

// the blocks your app saved from the editor, drawn read-only
export const PublishedPage = <M>(h: Html.H<M>, page: { readonly title: string; readonly blocks: ReadonlyArray<Block> }) =>
	BlocksView(h, { blocks: page.blocks, label: page.title })
