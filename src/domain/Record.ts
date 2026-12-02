import { Schema } from "effect"
import { Glyph } from "../Glyph.ts"

// Records and fields: the structured data every record view shares. A field is a typed attribute
// ("Status", a select); a record is one item with a value per field. List, Table, Board, Calendar,
// Gallery, Timeline and Detail all take these, so an app maps its own data onto them once.
//
// The record views and Property.ts also know these by their older names: Item (Record), Property
// (Field), Value (FieldValue), PropertyKind (FieldKind) and PropertyOption (FieldOption).

export const PropertyKind = Schema.Literals([
	"text",
	"number",
	"date",
	"select",
	"multiSelect",
	"person",
	"checkbox",
	"url",
])
export type PropertyKind = typeof PropertyKind.Type

/** A choice's color, as a database shows its pills. Semantic, so every theme and scheme has one. */
export const OptionTone = Schema.Literals(["gray", "red", "orange", "yellow", "green", "blue", "indigo", "purple"])
export type OptionTone = typeof OptionTone.Type

/** One choice of a select, multi-select or person field, in the order the app wants them shown. */
export const PropertyOption = Schema.Struct({
	value: Schema.String,
	label: Schema.String,
	glyph: Schema.optional(Glyph),
	/** shows the choice as a colored pill (a database's select) instead of a glyph and a label */
	tone: Schema.optional(OptionTone),
})
export type PropertyOption = typeof PropertyOption.Type

export const Property = Schema.Struct({
	/** the key into each item's `values`: "status" */
	key: Schema.String,
	label: Schema.String,
	kind: PropertyKind,
	/** for select, multiSelect and person: every choice, in order (a status workflow's order) */
	options: Schema.optional(Schema.Array(PropertyOption)),
	/** why nobody can edit it here ("Computed from Estimate"); absent means editable */
	readOnly: Schema.optional(Schema.String),
	/** what an empty value reads as: "No assignee" */
	empty: Schema.optional(Schema.String),
	/**
	 * how an empty value looks in a cell, a row or a card: nothing ("blank"), a faint ring where an
	 * avatar or status would be ("ring"), "–" ("dash"), or the `empty` words ("label"). Quiet by
	 * default: a ring for a person, nothing otherwise. A property panel always shows the words.
	 */
	emptyAs: Schema.optional(Schema.Literals(["blank", "ring", "dash", "label"])),
})
export type Property = typeof Property.Type

/**
 * A field's value. text, url: a string; number: a number; date: an ISO date or date-time string;
 * select, person: an option's value; multiSelect: option values; checkbox: a boolean.
 */
export const Value = Schema.Union([
	Schema.Null,
	Schema.String,
	Schema.Number,
	Schema.Boolean,
	Schema.Array(Schema.String),
])
export type Value = typeof Value.Type

/** Who or what set a value, when it wasn't the person typing: "Autofill", "Field agent, run by Ana". */
export const Provenance = Schema.Struct({ label: Schema.String, agent: Schema.Boolean })
export type Provenance = typeof Provenance.Type

/** What a cell says beyond its value. */
export const CellState = Schema.Struct({
	setBy: Schema.optional(Provenance),
	/** generating: an agent is filling it; outdated: its inputs changed; error: filling it failed */
	status: Schema.optional(Schema.Literals(["generating", "outdated", "error"])),
	/** a short reason for the status: "Inputs changed", "No credits left" */
	note: Schema.optional(Schema.String),
	/** why this person can't edit this cell: "Only Ana can edit" */
	locked: Schema.optional(Schema.String),
	/**
	 * a button in the cell: "Run agent" on a cell an agent never filled, "Retry" after an error, or a
	 * button field's press. Clicking it emits `RequestedCellAction` with this id.
	 */
	action: Schema.optional(Schema.Struct({ id: Schema.String, label: Schema.String })),
	/** someone else just changed it: "Ana", "the Weekly triage rule". The cell flashes once. */
	changed: Schema.optional(Schema.String),
})
export type CellState = typeof CellState.Type

/** One record: a row in a list or table, a card on a board, a bar on a timeline. */
export const Item = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	/** a real link to the item's page */
	href: Schema.optional(Schema.String),
	/** a short identifier shown before the title: "ENG-12" */
	prefix: Schema.optional(Schema.String),
	values: Schema.Record(Schema.String, Value),
	cells: Schema.optional(Schema.Record(Schema.String, CellState)),
	/** a muted line after the title: "Waiting for review", "Changed by the rule Weekly triage" */
	note: Schema.optional(Schema.String),
	/** something is working on it (a spinner mark): "Suggestions processing" */
	busy: Schema.optional(Schema.String),
	/** draws attention: rows that need the person */
	attention: Schema.optional(Schema.Boolean),
	/** why the whole item is read-only here: "This is a duplicate" */
	locked: Schema.optional(Schema.String),
	/** nesting under the item above it, for child items: 0 at the top */
	depth: Schema.optional(Schema.Number),
})
export type Item = typeof Item.Type

/** How a view is ordered: by a field's key, or "title". */
export const Sort = Schema.Struct({ key: Schema.String, direction: Schema.Literals(["asc", "desc"]) })
export type Sort = typeof Sort.Type

// The domain's names for the same schemas (each name is both the schema and its type).
export { Item as Record, Property as Field, Value as FieldValue, PropertyKind as FieldKind, PropertyOption as FieldOption }
