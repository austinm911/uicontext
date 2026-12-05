// Records which UiContext items this app installed, at which commit, and a hash of every file as it
// was installed, in uicontext.lock.json. Commit the lock with the files: an update then shows the new
// commit next to the source it changed, and `status` lists the installed files you have edited since.
//
//   node scripts/uicontext-lock.ts record <sha> app-setup app-bootstrap app-shell
//   node scripts/uicontext-lock.ts status
//
// Run it with Node 22.18 or later, or Bun. `--registry <path or URL>` reads another registry.json
// instead of the one on GitHub at <sha>.
import { createHash } from "node:crypto"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const LOCK = "uicontext.lock.json"
const REPOSITORY = "checkfu/uicontext"

interface RegistryFile {
	readonly path: string
	readonly target: string
}
interface RegistryItem {
	readonly name: string
	readonly files: ReadonlyArray<RegistryFile>
	/** the items it installs with it: "checkfu/uicontext/button" or "https://uicontext.com/r/button.json" */
	readonly registryDependencies?: ReadonlyArray<string>
}
interface LockItem {
	readonly ref: string
	readonly files: Readonly<Record<string, string>>
}
interface Lock {
	readonly registry: string
	readonly items: Readonly<Record<string, LockItem>>
}

const usage = `Usage:
  node scripts/uicontext-lock.ts record <sha> <item...> [--registry <path or URL>]
  node scripts/uicontext-lock.ts status`

const fail = (message: string): never => {
	console.error(message)
	process.exit(1)
}

const hash = (path: string) => `sha256-${createHash("sha256").update(readFileSync(path)).digest("base64")}`

/** `~/src/ui/…` is the app's `src/ui/…`. */
const local = (target: string) => (target.startsWith("~/") ? target.slice(2) : target)

const readLock = (cwd: string): Lock =>
	existsSync(join(cwd, LOCK)) ? (JSON.parse(readFileSync(join(cwd, LOCK), "utf8")) as Lock) : { registry: REPOSITORY, items: {} }

const sorted = <A>(record: Readonly<Record<string, A>>): Record<string, A> =>
	Object.fromEntries(Object.entries(record).toSorted(([a], [b]) => a.localeCompare(b)))

const writeLock = (cwd: string, lock: Lock) =>
	writeFileSync(join(cwd, LOCK), `${JSON.stringify({ registry: lock.registry, items: sorted(lock.items) }, null, 2)}\n`)

const loadRegistry = async (source: string): Promise<ReadonlyArray<RegistryItem>> => {
	const text = /^https?:\/\//u.test(source)
		? await fetch(source).then((response) =>
				response.ok ? response.text() : fail(`Couldn't read ${source}: ${response.status} ${response.statusText}`),
			)
		: readFileSync(source, "utf8")
	return (JSON.parse(text) as { readonly items: ReadonlyArray<RegistryItem> }).items
}

const record = async (cwd: string, ref: string, names: ReadonlyArray<string>, registry: string | undefined) => {
	if (names.length === 0) fail(usage)
	const items = await loadRegistry(registry ?? `https://raw.githubusercontent.com/${REPOSITORY}/${ref}/registry.json`)
	const lock = readLock(cwd)
	const next: Record<string, LockItem> = { ...lock.items }
	// an item installs the items it depends on, so the lock records those too
	const installed = [...names]
	for (const name of installed) {
		const item = items.find((candidate) => candidate.name === name) ?? fail(`No item named ${name} in the registry at ${ref}.`)
		for (const dependency of item.registryDependencies ?? []) {
			const needed = dependency.slice(dependency.lastIndexOf("/") + 1).replace(/\.json$/u, "")
			if (!installed.includes(needed)) installed.push(needed)
		}
		const files: Record<string, string> = {}
		for (const file of item.files) {
			const path = local(file.target)
			if (!existsSync(join(cwd, path))) fail(`${path} from ${name} isn't installed. Run the add command first.`)
			files[path] = hash(join(cwd, path))
		}
		next[name] = { ref, files: sorted(files) }
	}
	writeLock(cwd, { registry: lock.registry, items: next })
	console.log(`Recorded ${installed.join(", ")} at ${ref} in ${LOCK}.`)
}

interface Change {
	readonly item: string
	readonly path: string
	readonly change: "missing" | "edited"
}

/** Every installed file whose content differs from what was recorded, or that is gone. */
const changes = (cwd: string, lock: Lock): ReadonlyArray<Change> =>
	Object.entries(lock.items).flatMap(([name, item]) =>
		Object.entries(item.files).flatMap(([path, recorded]): ReadonlyArray<Change> =>
			!existsSync(join(cwd, path))
				? [{ item: name, path, change: "missing" }]
				: hash(join(cwd, path)) === recorded
					? []
					: [{ item: name, path, change: "edited" }],
		),
	)

const status = (cwd: string) => {
	const lock = readLock(cwd)
	const names = Object.keys(lock.items)
	if (names.length === 0) return console.log(`Nothing recorded in ${LOCK} yet.`)
	for (const name of names.toSorted()) console.log(`${name} @ ${lock.items[name]?.ref ?? ""}`)
	const found = changes(cwd, lock)
	if (found.length === 0) return console.log("Every installed file is as it was installed.")
	console.log("\nChanged since install (keep these edits when you update):")
	for (const { item, path, change } of found) console.log(`  ${change.padEnd(8)}${path}  (${item})`)
}

const [command, ...rest] = process.argv.slice(2)
const flag = rest.indexOf("--registry")
const registry = flag === -1 ? undefined : rest[flag + 1]
const args = flag === -1 ? rest : rest.filter((_, index) => index !== flag && index !== flag + 1)
const cwd = process.cwd()

if (command === "record") {
	const [ref, ...names] = args
	await record(cwd, ref ?? fail(usage), names, registry)
} else if (command === "status") {
	status(cwd)
} else {
	fail(usage)
}
