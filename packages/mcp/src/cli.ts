#!/usr/bin/env node
// `npx uicontext-mcp`: the server over stdio, answering from the index shipped beside it.
import { readFileSync } from "node:fs"
import { serveStdio } from "@modelcontextprotocol/server/stdio"
import { createServer } from "./server.ts"
import type { McpIndex } from "./types.ts"

const index = JSON.parse(readFileSync(new URL("./index.json", import.meta.url), "utf8")) as McpIndex

serveStdio(() => createServer(index), { onerror: (error) => console.error(error) })
