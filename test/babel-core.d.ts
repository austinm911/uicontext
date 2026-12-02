// The part of @babel/core the theme editor's test calls, to compile an exported theme with StyleX.
declare module "@babel/core" {
	export const transformSync: (code: string, options: Record<string, unknown>) => { readonly code?: string | null } | null
}
