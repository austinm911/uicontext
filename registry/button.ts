// SPDX-License-Identifier: MIT
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { StyleXStyles } from "@stylexjs/stylex"
import { color, motion, radius } from "./tokens.stylex.ts"

const styles = stylex.create({
  base: {
    boxSizing: "border-box",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "0.375rem",
    flexShrink: 0,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: "transparent",
    borderRadius: radius.control,
    fontFamily: "inherit",
    fontSize: "0.875rem",
    fontWeight: 500,
    lineHeight: 1.25,
    textDecoration: "none",
    cursor: { default: "pointer", ":disabled": "not-allowed" },
    opacity: { default: 1, ":disabled": 0.5 },
    outline: { default: null, ":focus-visible": `2px solid ${color.focus}` },
    outlineOffset: 2,
    // a press sinks it a little, so the button answers before the app does
    transform: { default: null, ":active:not(:disabled)": `scale(${motion.press})` },
    transitionProperty: "background-color, color, transform",
    transitionDuration: motion.fast,
    transitionTimingFunction: motion.easeOut,
  },
  default: {
    minBlockSize: { default: "2rem", "@media (pointer: coarse)": "2.75rem" },
    paddingBlock: "0.25rem",
    paddingInline: "0.625rem",
  },
  sm: {
    minBlockSize: { default: "1.75rem", "@media (pointer: coarse)": "2.75rem" },
    paddingBlock: "0.1875rem",
    paddingInline: "0.625rem",
    fontSize: "0.8125rem",
  },
  // a finger needs 40px, whatever the size under a pointer
  icon: { minBlockSize: { default: "2rem", "@media (pointer: coarse)": "2.75rem" }, minInlineSize: { default: "2rem", "@media (pointer: coarse)": "2.75rem" }, padding: 0 },
  "icon-sm": { minBlockSize: { default: "1.75rem", "@media (pointer: coarse)": "2.75rem" }, minInlineSize: { default: "1.75rem", "@media (pointer: coarse)": "2.75rem" }, padding: 0 },
  "icon-xs": { minBlockSize: { default: "1.5rem", "@media (pointer: coarse)": "2.75rem" }, minInlineSize: { default: "1.5rem", "@media (pointer: coarse)": "2.75rem" }, padding: 0 },
})

const variants = stylex.create({
  default: {
    backgroundColor: { default: color.primary, ":hover:not(:disabled)": { default: null, "@media (hover: hover) and (pointer: fine)": color.primaryHover } },
    color: color.onPrimary,
  },
  outline: {
    backgroundColor: { default: color.surface, ":hover:not(:disabled)": { default: null, "@media (hover: hover) and (pointer: fine)": color.surfaceHover } },
    borderColor: color.border,
    color: color.foreground,
  },
  ghost: {
    backgroundColor: { default: "transparent", ":hover:not(:disabled)": { default: null, "@media (hover: hover) and (pointer: fine)": color.surfaceHover } },
    color: color.foreground,
  },
  destructive: {
    backgroundColor: { default: color.dangerSurface, ":hover:not(:disabled)": { default: null, "@media (hover: hover) and (pointer: fine)": color.dangerHover } },
    color: color.danger,
  },
})

export interface ButtonOptions {
  /** How much the button stands out: `default` for the main action, `outline` and `ghost` for quieter ones, `destructive` for one that deletes; `default` by default. */
  readonly variant?: keyof typeof variants
  /** Height and padding. The `icon` sizes are square, for a button that holds only an icon; `default` by default. */
  readonly size?: Exclude<keyof typeof styles, "base">
  /** StyleX styles applied after the button's own. */
  readonly style?: StyleXStyles
}

const buttonAttrs = ({ variant = "default", size = "default", style }: ButtonOptions) =>
  stylex.attrs(styles.base, styles[size], variants[variant], style)

/** Add an accessible name when the button only contains an icon. */
export const Button = <M>(
  h: Pick<Html.H<M>, "button">,
  {
    type = "button",
    ...options
  }: ButtonOptions & {
    /** What pressing it does in a form: `submit` sends the form, `reset` clears it; `button` by default, which does nothing on its own. */
    readonly type?: "button" | "submit" | "reset"
  } = {},
) => h.button.attrs({ type, ...buttonAttrs(options) })

/** A native link with the same appearance as Button. */
export const ButtonLink = <M>(h: Pick<Html.H<M>, "a">, href: string, options: ButtonOptions = {}) =>
  h.a.attrs({ href, ...buttonAttrs(options) })
