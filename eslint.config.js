import babelParser from "@babel/eslint-parser"
import stylex from "@stylexjs/eslint-plugin"

// Lints StyleX usage only: shorthands StyleX can't split safely, styles nothing uses, and what a
// `.stylex.ts` file may export. Formatting and general code rules are left to review.
//
// `valid-styles` stays off: it lags the compiler on newer CSS this kit relies on (`@starting-style`,
// `:popover-open`, `transitionBehavior`, `positionTryFallbacks`, vendor meter parts) and on
// computed keys nested in conditions, so it reports many false positives.
// Interface motion starts fast and settles: an ease-in start makes a response feel late.
const EASE_IN = {
	selector: "Property[key.name=/^(transition|transitionTimingFunction|animation|animationTimingFunction)$/] Literal[value=/(^|[^-])ease-in($|[^-])/]",
	message: "Use an ease-out curve (or ease-in-out for movement on screen); ease-in makes the interface feel slow to respond.",
}

// Motion rules: the values live in `motion` tokens (tokens/source.ts), so curves, timing and the
// reduced-motion fallbacks stay one decision.
const MOTION = [{
	// `all` also animates properties nobody meant to move, off the GPU
	selector: "Property[key.name=/^transition(Property)?$/] Literal[value=/(^|[\\s,])all([\\s,]|$)/]",
	message: "Name the properties that move, such as \"opacity, transform\"; `all` animates whatever else changes too.",
}, {
	// nothing in the world appears from nothing; a near-zero start reads as popping out of a hole
	selector: "CallExpression[callee.object.name='stylex'] Literal[value=/(^|[^\\w-])scale\\(\\s*0(\\.[0-8]\\d*)?\\s*[,)]/]",
	message: "Grow from motion.pop (0.96) with a fade, not from scale(0) or anything below 0.9.",
}, {
	// built-in curves are too weak to feel deliberate; linear and steps() stay for constant motion
	selector: "Property[key.name=/^(transition|animation)TimingFunction$/] Literal[value=/^(ease|ease-out|ease-in-out)$|cubic-bezier/]",
	message: "Use a motion token: motion.easeOut to enter or leave, motion.easeInOut to move on screen, motion.ease for color.",
}, {
	// one-shot UI timing comes from tokens, which keep it under 300ms; loops (spinners, shimmer) state seconds
	selector: ":matches(Property[key.name=/^transitionDuration$/] Literal[value=/[1-9]\\d*(ms|s)\\b|\\.\\d+s\\b/], Property[key.name=/^animationDuration$/] Literal[value=/^[1-9]\\d*ms$/])",
	message: "Use a motion duration token (motion.fast, base, enter, exit, slow, move, drawer); only looping animations state their own seconds.",
}, {
	// layout properties re-run layout and paint every frame; transform and opacity stay on the GPU
	selector: "Property[key.name='transitionProperty'] Literal[value=/(^|[\\s,])(width|height|(min|max)-(width|height)|(inline|block)-size|top|right|bottom|left|inset(-[a-z-]+)?|(margin|padding)(-[a-z-]+)?|grid-template-[a-z]+)([\\s,]|$)/]",
	message: "Animate transform or opacity instead of a layout property; a measured-height disclosure may disable this on its line and say why.",
}, {
	// a literal press scale ignores reduced motion; the token drops to 1 there
	selector: "Property[key.name='transform'] Property[key.value=/^:active/] > Literal[value=/^scale\\(/]",
	message: "Press with `scale(${motion.press})`, so reduced motion keeps the press still.",
}]

export default [
	{ ignores: ["node_modules/**", "www/dist/**", "public/**", "registry/**", "verification/**", ".claude/**"] },
	{
		files: ["src/**/*.ts", "www/src/**/*.ts"],
		languageOptions: {
			// a syntax-only parser: these rules don't need types
			parser: babelParser,
			parserOptions: { requireConfigFile: false, babelOptions: { babelrc: false, configFile: false, parserOpts: { plugins: ["typescript"] } } },
		},
		plugins: { "@stylexjs": stylex },
		rules: {
			"@stylexjs/valid-shorthands": "error",
			"@stylexjs/no-unused": "error",
			"@stylexjs/enforce-extension": "error",
			// StyleX types grid placement as strings; `gridColumn: 2` compiles, then fails the typecheck
			"no-restricted-syntax": ["error", {
				selector: "Property[key.name=/^grid(Column|Row|Area)(Start|End)?$/] > :matches(Literal[raw=/^\\d/], UnaryExpression[operator='-'])",
				message: "Write grid placement as a string, such as \"2\" or \"-1\".",
			}, EASE_IN, ...MOTION],
		},
	},
	{
		// Components must lay out the same in right-to-left languages, so styles name sides by reading
		// direction. Where a physical side is meant (a chart's x axis, canvas coordinates), disable the
		// rule on that line and say why.
		files: ["src/**/*.ts"],
		rules: {
			"no-restricted-syntax": ["error", {
				selector: "Property[key.name=/^grid(Column|Row|Area)(Start|End)?$/] > :matches(Literal[raw=/^\\d/], UnaryExpression[operator='-'])",
				message: "Write grid placement as a string, such as \"2\" or \"-1\".",
			}, {
				selector: "CallExpression[callee.object.name='stylex'][callee.property.name=/^(create|positionTry)$/] Property:not(CallExpression > ObjectExpression > Property)[key.name=/^(left|right|(margin|padding|scrollMargin|scrollPadding)(Left|Right)|border(Left|Right)(Width|Style|Color)?|border(Top|Bottom)(Left|Right)Radius)$/]",
				message: "Name the side by reading direction so the style holds in right-to-left text: insetInlineStart/End, marginInlineStart/End, paddingInlineStart/End, borderInlineStart/End*, borderStartStartRadius and kin.",
			}, {
				selector: "CallExpression[callee.object.name='stylex'][callee.property.name='create'] Property[key.name=/^(textAlign|float|clear)$/] :matches(Literal[value=/^(left|right)$/])",
				message: "Use \"start\" or \"end\" (\"inline-start\"/\"inline-end\" for float), so the style holds in right-to-left text.",
			}, EASE_IN, ...MOTION],
		},
	},
	{
		// The generated themes file also exports the color-scheme styles beside its themes; consumers
		// import both from it.
		files: ["src/themes.stylex.ts"],
		rules: { "@stylexjs/enforce-extension": "off" },
	},
]
