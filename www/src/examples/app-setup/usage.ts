// src/entry.ts: the WebMCP polyfill first (development only), then the base stylesheet.
// tsconfig.json extends the installed settings: { "extends": "./tsconfig.uicontext.json", "include": ["src"] }
// index.html: put `schemeScript` from Themes in a <script> at the top of <head>, so a person's light
// or dark pick shows on the first paint.
import "../../../../registry/app-setup/webmcp.ts"
import "../../../../registry/app-setup/base.css"
