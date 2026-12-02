// Builds the docs' API reference from each catalog item's source: the props, events and slots of
// every component (its Effect Schemas and their doc comments), the options of every view function
// (its exported `…Options` interface), what agents may do through each component's contract, and
// the files and packages the item installs.
//
// `bun scripts/api-reference.ts` writes www/src/generated/api.ts; `--check` fails when it's stale.
import { parse } from "@babel/parser"
import type * as T from "@babel/types"
import { traverseFast } from "@babel/types"
import { readFileSync, writeFileSync } from "node:fs"
import { posix } from "node:path"
import { catalog } from "./catalog.ts"

export interface ApiRow {
	readonly name: string
	readonly type: string
	readonly required: boolean
	readonly default: string | null
	readonly description: string
}
export interface ApiAction {
	readonly name: string
	readonly description: string
	readonly consequential: boolean
}
export interface ApiEntry {
	readonly name: string
	readonly kind: "component" | "function"
	readonly props: ReadonlyArray<ApiRow>
	readonly events: ReadonlyArray<ApiRow>
	readonly slots: ReadonlyArray<string>
	readonly agent: ReadonlyArray<ApiAction>
}
export interface ApiItem {
	readonly entries: ReadonlyArray<ApiEntry>
	readonly files: ReadonlyArray<string>
	readonly dependencies: ReadonlyArray<string>
}

type Registry = {
	readonly items: ReadonlyArray<{
		readonly name: string
		readonly dependencies?: ReadonlyArray<string>
		readonly files: ReadonlyArray<{ readonly path: string; readonly target: string }>
	}>
}

const output = "www/src/generated/api.ts"
const indexOutput = "www/src/generated/documented.ts"

const commentOf = (node: T.Node): string => {
	const comment = node.leadingComments?.filter((c) => c.type === "CommentBlock" && c.value.startsWith("*")).at(-1)
	if (comment === undefined) return ""
	const text = comment.value
		.replace(/^\*/u, "")
		.split("\n")
		.map((line) => line.replace(/^\s*\*\s?/u, "").trim())
		.join(" ")
		.replace(/\s+/gu, " ")
		.trim()
	return text === "" ? "" : text[0]!.toUpperCase() + text.slice(1)
}

/** "`board:<label>` by default" or "36 by default" or "true by default": the default, if the comment says it. */
const defaultOf = (description: string): string | null => {
	const quoted = /`([^`]+)` by default/u.exec(description)
	if (quoted !== null) return quoted[1]!
	const bare = /(?:^|[;:,.(]\s*)(-?[\w."'-]+) by default/u.exec(description)
	if (bare !== null && !/^(the|a|an|every|all|its|their)$/iu.test(bare[1]!)) return bare[1]!
	return null
}

const memberName = (node: T.Node): string | null =>
	node.type === "Identifier" ? node.name : node.type === "StringLiteral" ? node.value : null

/** `Schema.String` → `string`, `Schema.Array(Item)` → `Item[]`: the type a reader writes. */
const schemaType = (node: T.Node, source: string): string => {
	const text = () => source.slice(node.start!, node.end!).replace(/\s+/gu, " ")
	if (node.type === "Identifier") return node.name
	if (node.type === "MemberExpression" && node.object.type === "Identifier" && node.object.name === "Schema") {
		const name = memberName(node.property)
		switch (name) {
			case "String": return "string"
			case "Number": return "number"
			case "Boolean": return "boolean"
			case "Unknown": return "unknown"
			case "Null": return "null"
			case "Never": return "never"
			default: return name ?? text()
		}
	}
	if (node.type === "CallExpression" && node.callee.type === "MemberExpression") {
		const callee = node.callee
		const args = node.arguments
		// `X.pipe(...)`: the type is X's
		if (memberName(callee.property) === "pipe") return schemaType(callee.object, source)
		if (callee.object.type === "Identifier" && callee.object.name === "Schema") {
			const fn = memberName(callee.property)
			const arg = (i: number) => (args[i] === undefined ? "unknown" : schemaType(args[i]!, source))
			switch (fn) {
				case "optional":
				case "optionalKey":
				case "mutable":
					return arg(0)
				case "NullOr": return `${arg(0)} | null`
				case "UndefinedOr": return `${arg(0)} | undefined`
				case "Array": {
					const inner = arg(0)
					return /[ |]/u.test(inner) && !inner.startsWith("{") ? `(${inner})[]` : `${inner}[]`
				}
				case "Record": return `Record<${arg(0)}, ${arg(1)}>`
				case "Literal": return args[0] === undefined ? "unknown" : source.slice(args[0].start!, args[0].end!)
				case "Literals": {
					const list = args[0]
					if (list?.type === "ArrayExpression") {
						return list.elements.map((e) => (e === null ? "" : source.slice(e.start!, e.end!))).join(" | ")
					}
					return text()
				}
				case "Union": return args.map((a) => schemaType(a, source)).join(" | ")
				case "Struct": {
					const fields = args[0]
					if (fields?.type !== "ObjectExpression") return "object"
					const names = fields.properties.flatMap((p) => (p.type === "ObjectProperty" ? [memberName(p.key) ?? "…"] : []))
					return names.length <= 3 ? `{ ${names.join(", ")} }` : `{ ${names.slice(0, 3).join(", ")}, … }`
				}
				case "declare": return "unknown"
				default: return fn ?? text()
			}
		}
	}
	return text()
}

const isOptional = (node: T.Node): boolean => {
	if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return false
	const name = memberName(node.callee.property)
	if (name === "pipe") return isOptional(node.callee.object)
	return name === "optional" || name === "optionalKey"
}

/** The fields of `Schema.Struct({ … })` or `UiSchema.TaggedEnum({ … })`, unwrapped from `.pipe`. */
const objectArg = (node: T.Node | null | undefined): T.ObjectExpression | null => {
	if (node == null) return null
	if (node.type === "ObjectExpression") return node
	if (node.type !== "CallExpression") return null
	if (node.callee.type === "MemberExpression" && memberName(node.callee.property) === "pipe") return objectArg(node.callee.object)
	const first = node.arguments[0]
	return first?.type === "ObjectExpression" ? first : null
}

/** An object spread into another (`{ ...RecordViewEvents, … }`), with the source text it was written in. */
type Spread = (node: T.Node) => { readonly object: T.ObjectExpression; readonly source: string } | null

const noSpreads: Spread = () => null

const propsFrom = (object: T.ObjectExpression, source: string, spread: Spread = noSpreads): ReadonlyArray<ApiRow> =>
	object.properties.flatMap((p): ReadonlyArray<ApiRow> => {
		if (p.type === "SpreadElement") {
			const inner = spread(p.argument)
			return inner === null ? [] : propsFrom(inner.object, inner.source, spread)
		}
		if (p.type !== "ObjectProperty") return []
		const name = memberName(p.key)
		if (name === null) return []
		const description = commentOf(p)
		const required = !isOptional(p.value)
		return [{ name, type: schemaType(p.value, source), required, default: required ? null : defaultOf(description), description }]
	})

const eventsFrom = (object: T.ObjectExpression, source: string, spread: Spread = noSpreads): ReadonlyArray<ApiRow> =>
	object.properties.flatMap((p): ReadonlyArray<ApiRow> => {
		if (p.type === "SpreadElement") {
			const inner = spread(p.argument)
			return inner === null ? [] : eventsFrom(inner.object, inner.source, spread)
		}
		if (p.type !== "ObjectProperty") return []
		const name = memberName(p.key)
		if (name === null) return []
		const payload = p.value.type === "ObjectExpression" ? propsFrom(p.value, source) : []
		const type = payload.length === 0 ? "{}" : `{ ${payload.map((f) => `${f.name}${f.required ? "" : "?"}: ${f.type}`).join("; ")} }`
		return [{ name, type, required: false, default: null, description: commentOf(p) }]
	})

const interfaceRows = (body: T.TSInterfaceBody, source: string): ReadonlyArray<ApiRow> =>
	body.body.flatMap((member) => {
		if (member.type !== "TSPropertySignature") return []
		const name = memberName(member.key)
		if (name === null || member.typeAnnotation == null) return []
		const annotation = member.typeAnnotation.typeAnnotation
		const type = source
			.slice(annotation.start!, annotation.end!)
			.replace(/\s+/gu, " ")
			.replace(/ReadonlyArray<(\w+)>/gu, "$1[]")
			.replace(/ \| undefined$/u, "")
		const description = commentOf(member)
		const required = member.optional !== true
		return [{ name, type, required, default: required ? null : defaultOf(description), description }]
	})

/** Another file's top-level declarations, for spreads that import what they spread. */
const declarationFiles = new Map<string, { readonly source: string; readonly declarations: ReadonlyMap<string, T.Expression> }>()
const declarationsOf = (file: string) => {
	const cached = declarationFiles.get(file)
	if (cached !== undefined) return cached
	const source = readFileSync(file, "utf8")
	const ast = parse(source, { sourceType: "module", plugins: ["typescript"], attachComment: true })
	const declarations = new Map<string, T.Expression>()
	traverseFast(ast.program, (node) => {
		if (node.type === "VariableDeclarator" && node.id.type === "Identifier" && node.init != null) declarations.set(node.id.name, node.init)
	})
	const entry = { source, declarations }
	declarationFiles.set(file, entry)
	return entry
}

const entriesOf = (file: string): ReadonlyArray<ApiEntry> => {
	const source = readFileSync(file, "utf8")
	const ast = parse(source, { sourceType: "module", plugins: ["typescript"], attachComment: true })
	const declarations = new Map<string, T.Expression>()
	const interfaces = new Map<string, T.TSInterfaceDeclaration>()
	const aliases = new Map<string, T.TSType>()
	traverseFast(ast.program, (node) => {
		if (node.type === "VariableDeclarator" && node.id.type === "Identifier" && node.init != null) declarations.set(node.id.name, node.init)
		if (node.type === "TSInterfaceDeclaration") interfaces.set(node.id.name, node)
		if (node.type === "TSTypeAliasDeclaration") aliases.set(node.id.name, node.typeAnnotation)
	})
	const resolve = (node: T.Node | undefined): T.Node | undefined =>
		node?.type === "Identifier" ? (declarations.get(node.name) ?? node) : node
	// names imported from other files, so a spread of a shared object (the record views' events) resolves
	const imports = new Map<string, { readonly file: string; readonly name: string }>()
	for (const statement of ast.program.body) {
		if (statement.type !== "ImportDeclaration" || !statement.source.value.startsWith(".")) continue
		const from = posix.join(posix.dirname(file), statement.source.value)
		for (const specifier of statement.specifiers) {
			if (specifier.type === "ImportSpecifier") {
				imports.set(specifier.local.name, { file: from, name: memberName(specifier.imported) ?? specifier.local.name })
			}
		}
	}
	const unwrap = (node: T.Node | undefined): T.ObjectExpression | null =>
		node === undefined ? null : node.type === "TSAsExpression" || node.type === "TSSatisfiesExpression" ? unwrap(node.expression) : objectArg(node)
	const spread: Spread = (node) => {
		if (node.type !== "Identifier") return null
		const local = declarations.get(node.name)
		if (local !== undefined) {
			const object = unwrap(local)
			return object === null ? null : { object, source }
		}
		const imported = imports.get(node.name)
		if (imported === undefined) return null
		const other = declarationsOf(imported.file)
		const object = unwrap(other.declarations.get(imported.name))
		return object === null ? null : { object, source: other.source }
	}

	// what agents may do, per component: `Agent.contract({ component: "Board", actions: { … } })`
	const agents = new Map<string, Array<ApiAction>>()
	traverseFast(ast.program, (node) => {
		if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return
		if (memberName(node.callee.property) !== "contract") return
		const options = node.arguments[0]
		if (options?.type !== "ObjectExpression") return
		const field = (key: string) => options.properties.find((p): p is T.ObjectProperty => p.type === "ObjectProperty" && memberName(p.key) === key)
		const component = field("component")?.value
		const actions = field("actions")?.value
		if (component?.type !== "StringLiteral" || actions?.type !== "ObjectExpression") return
		const list = agents.get(component.value) ?? []
		for (const action of actions.properties) {
			if (action.type !== "ObjectProperty" || action.value.type !== "ObjectExpression") continue
			const name = memberName(action.key)
			if (name === null) continue
			const prop = (key: string) => (action.value as T.ObjectExpression).properties.find((p): p is T.ObjectProperty => p.type === "ObjectProperty" && memberName(p.key) === key)?.value
			const description = prop("description")
			const consequential = prop("consequential")
			list.push({
				name,
				description: description?.type === "StringLiteral" ? description.value : "",
				consequential: consequential?.type === "BooleanLiteral" && consequential.value,
			})
		}
		agents.set(component.value, list)
	})

	// only what the file exports is API
	const exported = new Set(ast.program.body.flatMap((statement) =>
		statement.type === "ExportNamedDeclaration" && statement.declaration?.type === "VariableDeclaration"
			? statement.declaration.declarations.flatMap((d) => (d.id.type === "Identifier" ? [d.id.name] : []))
			: []))
	// `export const Menu = Html.component({ name: "MenuButton", … }).make(…)`: documented as `Menu`
	const bindings = new Map<T.Node, string>()
	for (const statement of ast.program.body) {
		if (statement.type !== "ExportNamedDeclaration" || statement.declaration?.type !== "VariableDeclaration") continue
		for (const d of statement.declaration.declarations) {
			let init: T.Node | null | undefined = d.init
			while (init?.type === "CallExpression" && init.callee.type === "MemberExpression" && init.callee.object.type === "CallExpression") init = init.callee.object
			if (init != null && d.id.type === "Identifier") bindings.set(init, d.id.name)
		}
	}
	const entries: Array<ApiEntry> = []
	// components: `Html.component({ name: "Board", props: BoardProps, events: BoardEvents, slots: [...] })`
	traverseFast(ast.program, (node) => {
		if (node.type !== "CallExpression" || node.callee.type !== "MemberExpression") return
		if (node.callee.object.type !== "Identifier" || node.callee.object.name !== "Html" || memberName(node.callee.property) !== "component") return
		const options = node.arguments[0]
		if (options?.type !== "ObjectExpression") return
		// `{ name: "X", ...definition }`: the spread object's fields count as the call's own
		const fields = options.properties.flatMap((p): ReadonlyArray<T.ObjectProperty> => {
			if (p.type === "ObjectProperty") return [p]
			if (p.type !== "SpreadElement") return []
			const spread = resolve(p.argument)
			return spread?.type === "ObjectExpression" ? spread.properties.filter((q): q is T.ObjectProperty => q.type === "ObjectProperty") : []
		})
		const field = (key: string) => fields.find((p) => memberName(p.key) === key)?.value
		const name = field("name")
		if (name?.type !== "StringLiteral") return
		const binding = bindings.get(node) ?? (exported.has(name.value) ? name.value : undefined)
		if (binding === undefined) return
		const props = objectArg(resolve(field("props")) as T.Node | undefined)
		const events = objectArg(resolve(field("events")) as T.Node | undefined)
		const slots = field("slots")
		entries.push({
			name: binding,
			kind: "component",
			props: props === null ? [] : propsFrom(props, source, spread),
			events: events === null ? [] : eventsFrom(events, source, spread),
			slots: slots?.type === "ArrayExpression" ? slots.elements.flatMap((e) => (e?.type === "StringLiteral" ? [e.value] : [])) : [],
			agent: agents.get(name.value) ?? agents.get(binding) ?? [],
		})
	})
	// view functions: `export const Steps = <M>(h, options: { … }) => …`, or an `…Options` interface
	const typeRows = (annotation: T.TSType | undefined): ReadonlyArray<ApiRow> => {
		if (annotation === undefined) return []
		if (annotation.type === "TSTypeLiteral") return interfaceRows({ type: "TSInterfaceBody", body: annotation.members } as T.TSInterfaceBody, source)
		if (annotation.type === "TSIntersectionType") return annotation.types.flatMap(typeRows)
		if (annotation.type === "TSTypeReference" && annotation.typeName.type === "Identifier") {
			const declaration = interfaces.get(annotation.typeName.name)
			if (declaration !== undefined) return interfaceRows(declaration.body, source)
			const alias = aliases.get(annotation.typeName.name)
			return alias === undefined ? [] : typeRows(alias)
		}
		return []
	}
	for (const statement of ast.program.body) {
		if (statement.type !== "ExportNamedDeclaration" || statement.declaration?.type !== "VariableDeclaration") continue
		for (const declarator of statement.declaration.declarations) {
			if (declarator.id.type !== "Identifier" || !/^[A-Z]/u.test(declarator.id.name)) continue
			if (declarator.init?.type !== "ArrowFunctionExpression") continue
			const name = declarator.id.name
			if (entries.some((e) => e.name === name)) continue
			const options = declarator.init.params[1]
			const pattern = options?.type === "AssignmentPattern" ? options.left : options
			const annotation = pattern !== undefined && "typeAnnotation" in pattern && pattern.typeAnnotation?.type === "TSTypeAnnotation"
				? pattern.typeAnnotation.typeAnnotation : undefined
			const rows = typeRows(annotation)
			if (rows.length > 0) entries.push({ name, kind: "function", props: rows, events: [], slots: [], agent: [] })
		}
	}
	for (const [name, declaration] of interfaces) {
		if (!name.endsWith("Options")) continue
		const component = name.slice(0, -"Options".length)
		if (component === "" || entries.some((e) => e.name === component)) continue
		const rows = interfaceRows(declaration.body, source)
		if (rows.length === 0) continue
		entries.push({ name: component, kind: "function", props: rows, events: [], slots: [], agent: [] })
	}
	// documented components first, then the rest, each in source order
	return entries.filter((e) => e.props.length + e.events.length + e.agent.length > 0)
}

export const buildApi = (): Readonly<Record<string, ApiItem>> => {
	const registry = JSON.parse(readFileSync("registry.json", "utf8")) as Registry
	const result: Record<string, ApiItem> = {}
	for (const group of Object.values(catalog)) {
		for (const [slug, [, , ...sources]] of Object.entries(group)) {
			const item = registry.items.find((i) => i.name === slug)
			result[slug] = {
				// configuration and stylesheets have no API to list
				entries: sources.filter((source) => /\.[cm]?ts$/u.test(source)).flatMap(entriesOf),
				files: (item?.files ?? []).map((f) => f.target.replace(/^~\//u, "")).filter((f) => !f.endsWith("/LICENSE")),
				dependencies: (item?.dependencies ?? []).map((d) => d.replace(/@(?:https?:\/\/[^\s]+|[\d^~][^@\s]*)$/u, "")),
			}
		}
	}
	return result
}

export const renderApi = (api: Readonly<Record<string, ApiItem>>) =>
	[
		"// Generated by scripts/api-reference.ts from each catalog item's source. Do not edit by hand.",
		'import type { ApiItem } from "../../../scripts/api-reference.ts"',
		"",
		`export const api: Readonly<Record<string, ApiItem>> = ${JSON.stringify(api)}`,
		"",
	].join("\n")

/** The items with an API reference, small enough for every page's table of contents. */
export const renderDocumented = (api: Readonly<Record<string, ApiItem>>) =>
	[
		"// Generated by scripts/api-reference.ts. Do not edit by hand.",
		`export const documented: ReadonlySet<string> = new Set(${JSON.stringify(Object.keys(api).filter((slug) => (api[slug]?.entries.length ?? 0) > 0))})`,
		"",
	].join("\n")

if (import.meta.main) {
	const api = buildApi()
	const files = [[output, renderApi(api)], [indexOutput, renderDocumented(api)]] as const
	for (const [file, text] of files) {
		if (process.argv.includes("--check")) {
			if (readFileSync(file, "utf8") !== text) throw new Error(`${file} is out of date. Run bun run api:generate.`)
		} else {
			writeFileSync(file, text)
		}
	}
}
