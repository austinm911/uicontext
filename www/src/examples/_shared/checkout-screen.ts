// a drawn checkout screen, so the demos need no image files
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" font-family="system-ui, sans-serif">
<rect width="800" height="500" fill="#f8fafc"/>
<rect width="800" height="56" fill="#ffffff"/><rect y="56" width="800" height="1" fill="#e2e8f0"/>
<rect x="32" y="18" width="88" height="20" rx="4" fill="#0f172a"/>
<text x="680" y="34" font-size="14" fill="#475569">Cart (2)</text>
<text x="40" y="104" font-size="24" font-weight="600" fill="#0f172a">Checkout</text>
<rect x="40" y="128" width="440" height="300" rx="10" fill="#ffffff" stroke="#e2e8f0"/>
<text x="64" y="164" font-size="14" font-weight="600" fill="#0f172a">Payment</text>
<text x="64" y="196" font-size="12" fill="#64748b">Card number</text>
<rect x="64" y="204" width="392" height="40" rx="6" fill="#fff" stroke="#cbd5e1"/>
<text x="76" y="229" font-size="14" fill="#94a3b8">1234 1234 1234 1234</text>
<text x="64" y="272" font-size="12" fill="#64748b">Expiry</text>
<rect x="64" y="280" width="186" height="40" rx="6" fill="#fff" stroke="#cbd5e1"/>
<text x="270" y="272" font-size="12" fill="#64748b">CVC</text>
<rect x="270" y="280" width="186" height="40" rx="6" fill="#fff" stroke="#cbd5e1"/>
<rect x="64" y="352" width="392" height="44" rx="8" fill="#94a3b8"/>
<text x="216" y="380" font-size="15" font-weight="600" fill="#ffffff">Pay $124.00</text>
<rect x="512" y="128" width="248" height="220" rx="10" fill="#ffffff" stroke="#e2e8f0"/>
<text x="536" y="164" font-size="14" font-weight="600" fill="#0f172a">Order</text>
<text x="536" y="196" font-size="13" fill="#334155">Canvas tote</text><text x="700" y="196" font-size="13" fill="#334155">$68.00</text>
<text x="536" y="224" font-size="13" fill="#334155">Mug × 2</text><text x="700" y="224" font-size="13" fill="#334155">$48.00</text>
<text x="536" y="252" font-size="13" fill="#334155">Shipping</text><text x="700" y="252" font-size="13" fill="#334155">$8.00</text>
<rect x="536" y="268" width="200" height="1" fill="#e2e8f0"/>
<text x="536" y="300" font-size="14" font-weight="600" fill="#0f172a">Total</text><text x="692" y="300" font-size="14" font-weight="600" fill="#0f172a">$124.00</text>
<text x="40" y="468" font-size="11" fill="#cbd5e1">By paying you agree to the terms of sale.</text>
</svg>`

export const checkoutScreen = `data:image/svg+xml,${encodeURIComponent(svg)}`
