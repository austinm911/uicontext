import { type CanvasChange, create, descendantsOf, indexScene, patch, remove, reparent, type Shape } from "../../../canvas/Scene.ts"

// Components and instances: an instance copies its main component's layers, keeping the text people
// typed into it. Swapping a variant copies the new main's layers in; reset copies the current main
// again; detach turns the instance into a plain frame.

/** The component set a main component belongs to, and every variant in it. */
export const variantsOf = (all: ReadonlyArray<Shape>, mainId: string) => {
	const main = all.find((s) => s.id === mainId)
	if (main === undefined || main.parent === undefined || main.parent === null) return null
	const set = all.find((s) => s.id === main.parent && s.componentSet === true)
	if (set === undefined) return null
	const members = all.filter((s) => s.parent === set.id && s.kind === "component")
	const props = new Map<string, Array<string>>()
	for (const m of members) for (const [k, v] of Object.entries(m.variant ?? {})) {
		const list = props.get(k) ?? []
		if (!list.includes(v)) list.push(v)
		props.set(k, list)
	}
	return { set, main, members, props: [...props.entries()] as ReadonlyArray<readonly [string, ReadonlyArray<string>]> }
}

/** The member whose variant matches `main`'s with one property changed. */
export const variantWith = (all: ReadonlyArray<Shape>, mainId: string, prop: string, value: string) => {
	const v = variantsOf(all, mainId)
	if (v === null) return undefined
	const want = { ...(v.main.variant ?? {}), [prop]: value }
	return v.members.find((m) => Object.entries(want).every(([k, x]) => m.variant?.[k] === x))
}

/** Replaces an instance's layers with a copy of `main`'s, keeping text overrides by layer name. */
export const reinstance = (scene: ReadonlyArray<Shape>, all: ReadonlyArray<Shape>, instanceId: string, mainId: string): ReadonlyArray<CanvasChange> => {
	const index = indexScene(scene)
	const instance = index.byId.get(instanceId)
	const main = all.find((s) => s.id === mainId)
	if (instance === undefined || main === undefined) return []
	const old = index.children.get(instanceId) ?? []
	const texts = new Map(old.filter((k) => k.text !== undefined).map((k) => [k.name, k.text!]))
	const kids = all.filter((s) => s.parent === mainId)
	const fixedWidth = instance.sizingW === "fill" || (instance.w !== main.w && instance.kind === "instance")
	const w = fixedWidth ? instance.w : main.w
	const copies = kids.map((k) => ({
		...k,
		id: `${instanceId}:${k.id.slice(mainId.length + 1)}`,
		parent: instanceId,
		x: instance.x + (k.x - main.x),
		y: instance.y + (k.y - main.y),
		...(k.sizingW === "fill" && { w: w - (k.x - main.x) * 2 }),
		...(texts.has(k.name) && { text: texts.get(k.name)! }),
	}))
	return [
		remove(old.map((k) => k.id)),
		patch([{ id: instanceId, patch: {
			component: mainId, w, h: main.h, radius: main.radius ?? 0, fills: main.fills ?? [], strokes: main.strokes ?? [],
			strokeWidth: main.strokeWidth ?? 1, effects: main.effects ?? [], ...(main.layout !== undefined && { layout: main.layout }),
		} }]),
		create(copies),
	]
}

export const detach = (scene: ReadonlyArray<Shape>, instanceId: string): ReadonlyArray<CanvasChange> => {
	const index = indexScene(scene)
	const instance = index.byId.get(instanceId)
	if (instance === undefined || instance.kind !== "instance") return []
	const parent = instance.parent ?? null
	const siblings = (index.children.get(parent) ?? []).map((s) => s.id)
	const next = siblings[siblings.indexOf(instanceId) + 1] ?? null
	// a kind can't be patched: the frame replaces the instance, with the same id, layers and place
	return [
		remove([instanceId]),
		create([{ ...instance, kind: "frame", component: undefined }, ...descendantsOf(index, instanceId)]),
		reparent([instanceId], parent, next),
	]
}

/**
 * A new instance of `mainId` at (x, y): the main's layers copied under `id`, with text overrides by
 * layer name and an optional width that stretches the layers set to fill.
 */
export const instanceShapes = (
	all: ReadonlyArray<Shape>, mainId: string, id: string, x: number, y: number, parent: string | null,
	overrides: Readonly<Record<string, string>> = {}, w?: number,
): ReadonlyArray<Shape> => {
	const main = all.find((s) => s.id === mainId)
	if (main === undefined) return []
	const set = all.find((s) => s.id === main.parent && s.componentSet === true)
	const kids = all.filter((s) => s.parent === mainId)
	const width = w ?? main.w
	const { variant: _variant, componentSet: _set, ...look } = main
	return [
		{ ...look, id, kind: "instance", name: set?.name ?? main.name, component: mainId, parent, x, y, w: width },
		...kids.map((k) => ({
			...k, id: `${id}:${k.id.slice(mainId.length + 1)}`, parent: id, x: x + (k.x - main.x), y: y + (k.y - main.y),
			...(k.sizingW === "fill" && { w: width - (k.x - main.x) * 2 }),
			...(overrides[k.name] !== undefined && { text: overrides[k.name] }),
		})),
	]
}

/**
 * Makes a frame or group a main component, in place: same id, layers and position. Anything else
 * is wrapped in a new component first, named after it.
 */
export const toComponent = (scene: ReadonlyArray<Shape>, id: string, newId: string): { readonly changes: ReadonlyArray<CanvasChange>; readonly id: string } => {
	const index = indexScene(scene)
	const s = index.byId.get(id)
	if (s === undefined || s.kind === "component" || s.kind === "instance" || s.componentSet === true) return { changes: [], id }
	const parent = s.parent ?? null
	const siblings = (index.children.get(parent) ?? []).map((x) => x.id)
	const next = siblings[siblings.indexOf(id) + 1] ?? null
	if (s.kind === "frame" || s.kind === "group") {
		return {
			id,
			changes: [
				remove([id]),
				create([{ ...s, kind: "component", ...(s.kind === "group" && { fills: [] }) }, ...descendantsOf(index, id)]),
				reparent([id], parent, next),
			],
		}
	}
	return {
		id: newId,
		changes: [
			create([{ id: newId, kind: "component", name: s.name, parent, x: s.x, y: s.y, w: s.w, h: s.h, fills: [] }]),
			reparent([newId], parent, next),
			reparent([id], newId, null),
		],
	}
}
