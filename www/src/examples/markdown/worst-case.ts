import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Prose } from "../../../../src/Prose.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longTitle, longUrl } from "../_shared/worst-case.ts"

// A heading as long as a sentence, a bare link and an email with nowhere to break, Arabic and
// Chinese, a table too wide for a phone, a list nested four deep and a code line wider than the page.

const styles = stylex.create({ frame: { inlineSize: "min(40rem, 100%)", paddingBlock: space.lg } })

const text = `# ${longTitle}

Write to ${longEmail} or open ${longUrl}. In settings, ${germanLabel}.

يجب أن يظهر اسم الشركة كاملاً في الفاتورة، حتى مع رقم التسجيل بين قوسين.

> 发票上的公司名称必须完整显示，即使括号里有注册号。🧾

| Customer | Legal entity | Invoices | Outstanding |
| :------- | :----------- | -------: | ----------: |
| Northwind Industries Holdings | Northwind Industries Holdings (Registration No. HRB 123456 B) | 1,284 | $1,284,903,117.42 |
| J | 王秀英 | 0 | $0.00 |

- Level 1
  - Level 2
    - Level 3
      - x

\`\`\`ts
const token = "aHR0cHM6Ly9leGFtcGxlLmNvbS9pbnZvaWNlcy85ZjhlN2Q2YzViNGEzZjJlMWQwYzliOGE3ZjZlNWQ0YzNiMmExZjBlOWQ4YzdiNmE1ZjRlM2Qy"
\`\`\``

export const MarkdownWorstCase = <M>(h: Html.H<M>) => h.div.attrs(sx(styles.frame)).children(Prose(h, text))

export const example = { title: "Worst case" }
