// src/entry.ts: the WebMCP polyfill first (development only), then the base stylesheet.
// tsconfig.json extends the installed settings: { "extends": "./tsconfig.uicontext.json", "include": ["src"] }
import "../../../../registry/app-setup/webmcp.ts"
import "../../../../registry/app-setup/base.css"
