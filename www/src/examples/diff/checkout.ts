// A change to a checkout service: a pricing fix, idempotent charges and a metrics call.

export const checkoutBefore = `import { charge } from "./payments"
import { log } from "./log"

export async function checkout(cart: Cart) {
  const total = cart.items.reduce((sum, item) => sum + item.price, 0)
  if (total === 0) return null
  const receipt = await charge(cart.customer, total)
  log("charged", total)
  return receipt
}

export function refund(receipt: Receipt) {
  return charge(receipt.customer, -receipt.total)
}

export function summary(cart: Cart) {
  const count = cart.items.length
  const total = cart.items.reduce((sum, item) => sum + item.price, 0)
  return \`\${count} items, \${total}\`
}

export function empty(cart: Cart) {
  return cart.items.length === 0
}

export function currency(cart: Cart) {
  return cart.currency ?? "USD"
}

export function lines(cart: Cart) {
  return cart.items.map((item) => item.name)
}

export function first(cart: Cart) {
  return cart.items[0]
}

export function last(cart: Cart) {
  return cart.items.at(-1)
}

function audit(event: string, value: number) {
  console.log(event, value)
}
`

export const checkoutAfter = `import { charge } from "./payments"
import { log } from "./log"
import { metrics } from "./metrics"

export async function checkout(cart: Cart) {
  const total = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  if (total <= 0) return null
  const receipt = await charge(cart.customer, total, { idempotencyKey: cart.id })
  log("charged", total)
  return receipt
}

export function refund(receipt: Receipt) {
  return charge(receipt.customer, -receipt.total)
}

export function summary(cart: Cart) {
  const count = cart.items.length
  const total = cart.items.reduce((sum, item) => sum + item.price, 0)
  return \`\${count} items, \${total}\`
}

export function empty(cart: Cart) {
  return cart.items.length === 0
}

export function currency(cart: Cart) {
  return cart.currency ?? "USD"
}

export function lines(cart: Cart) {
  return cart.items.map((item) => item.name)
}

export function first(cart: Cart) {
  return cart.items[0]
}

export function last(cart: Cart) {
  return cart.items.at(-1)
}

function audit(event: string, value: number) {
  metrics.increment(event, value)
}
`

export const testBefore = `import { checkout } from "./checkout"

test("charges the sum of the prices", async () => {
  const receipt = await checkout(cart([10, 20]))
  expect(receipt.total).toBe(30)
})
`

export const testAfter = `import { checkout } from "./checkout"

test("charges each price times its quantity", async () => {
  const receipt = await checkout(cart([{ price: 10, quantity: 2 }, { price: 20, quantity: 1 }]))
  expect(receipt.total).toBe(40)
})

test("charges a cart once, however often it's sent", async () => {
  const first = await checkout(cart([10]))
  const again = await checkout(cart([10]))
  expect(again.id).toBe(first.id)
})
`

export const metricsAfter = `export const metrics = {
  increment(event: string, value: number) {
    queue.push({ event, value, at: Date.now() })
  },
}
`
