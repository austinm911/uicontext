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
