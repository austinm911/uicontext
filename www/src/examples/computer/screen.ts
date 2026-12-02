// A drawn web page standing in for the live stream: a supplier's portal with an invoice list, or
// its sign-in form.
export const screen = (signIn: boolean) =>
	`data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800">
<rect width="1280" height="800" fill="#f6f7f9"/>
<rect width="1280" height="64" fill="#ffffff"/><rect x="40" y="22" width="140" height="20" rx="4" fill="#0f766e"/>
<rect x="1100" y="18" width="140" height="28" rx="6" fill="#0f766e"/>
${
	signIn
		? `<rect x="440" y="160" width="400" height="400" rx="12" fill="#ffffff" stroke="#e3e5ea"/>
<rect x="490" y="210" width="200" height="22" rx="4" fill="#1b1c20"/>
<rect x="490" y="270" width="300" height="44" rx="6" fill="#ffffff" stroke="#c9cdd4"/>
<rect x="490" y="340" width="300" height="44" rx="6" fill="#ffffff" stroke="#c9cdd4"/>
<rect x="490" y="420" width="300" height="48" rx="6" fill="#0f766e"/>`
		: `<rect x="40" y="110" width="520" height="32" rx="6" fill="#1b1c20"/>
${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="40" y="${180 + i * 70}" width="1200" height="56" rx="8" fill="#ffffff" stroke="#e3e5ea"/><rect x="64" y="${200 + i * 70}" width="220" height="14" rx="3" fill="#9aa0aa"/><rect x="1060" y="${198 + i * 70}" width="150" height="18" rx="4" fill="${i === 2 ? "#e5484d" : "#c9cdd4"}"/>`).join("")}`
}
</svg>`)}`
