import stylex from "@stylexjs/unplugin"
import { defineConfig } from "vite"

// The registry's docs site: every component, in every theme, light and dark.
export default defineConfig({ plugins: [stylex.vite({ devMode: "full", useCSSLayers: true })] })
