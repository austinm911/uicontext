// Sample pictures and files for the upload examples. The pictures are drawn as SVG, so they're
// sharp at any size and ship in a few hundred bytes.

const svg = (width: number, height: number, body: string) =>
	`data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`)}`

/** A portrait: someone in a green jacket against a warm wall, off-center so the crop has work to do. */
export const portrait = svg(1200, 900, `
<defs>
	<linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4c9a8"/><stop offset="1" stop-color="#d98c6a"/></linearGradient>
	<radialGradient id="light" cx="0.3" cy="0.25" r="0.7"><stop offset="0" stop-color="#fff3e6" stop-opacity="0.7"/><stop offset="1" stop-color="#fff3e6" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1200" height="900" fill="url(#wall)"/>
<rect width="1200" height="900" fill="url(#light)"/>
<rect x="80" y="120" width="220" height="300" rx="8" fill="#c97a5a" opacity="0.35"/>
<path d="M430 900c0-170 110-270 270-270s270 100 270 270z" fill="#2f5d50"/>
<path d="M640 640l60 90 60-90z" fill="#f2e6d8"/>
<rect x="655" y="520" width="90" height="130" rx="40" fill="#b9805f"/>
<ellipse cx="700" cy="430" rx="128" ry="150" fill="#c98b66"/>
<path d="M572 410c0-110 60-180 132-180 84 0 136 64 136 172-30-58-86-92-156-92-50 0-86 40-112 100z" fill="#3b2a22"/>
<ellipse cx="652" cy="440" rx="11" ry="13" fill="#2b1d17"/>
<ellipse cx="752" cy="440" rx="11" ry="13" fill="#2b1d17"/>
<path d="M664 512q38 26 76 0" stroke="#7a3f2c" stroke-width="8" fill="none" stroke-linecap="round"/>
`)

/** A wide landscape for a cover image: hills, a lake and an early sun. */
export const landscape = svg(1600, 900, `
<defs>
	<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fb8de"/><stop offset="0.6" stop-color="#f6d7b0"/><stop offset="1" stop-color="#f3b98b"/></linearGradient>
	<linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fa7c4"/><stop offset="1" stop-color="#3f6f8f"/></linearGradient>
</defs>
<rect width="1600" height="900" fill="url(#sky)"/>
<circle cx="1120" cy="430" r="90" fill="#fff1d6"/>
<path d="M0 560L220 380l180 140 220-230 260 250 200-150 240 190 180-120 100 80V900H0z" fill="#5f7f6a"/>
<path d="M0 640l260-120 240 110 300-170 280 160 260-90 260 140V900H0z" fill="#3f5f4d"/>
<rect y="700" width="1600" height="200" fill="url(#lake)"/>
<path d="M1060 720h120M1040 760h160M1080 800h80" stroke="#fff1d6" stroke-width="6" stroke-linecap="round" opacity="0.6"/>
`)

/** A workspace's mark: a bold "N" on indigo. */
export const workspaceLogo = svg(512, 512, `
<rect width="512" height="512" rx="0" fill="#4f46e5"/>
<path d="M150 380V132h52l108 160V132h52v248h-52L202 220v160z" fill="#fff"/>
`)

/** A café receipt, photographed. */
export const receiptImage = svg(600, 900, `
<rect width="600" height="900" fill="#cfc6b8"/>
<path d="M120 60h360v760l-30-20-30 20-30-20-30 20-30-20-30 20-30-20-30 20-30-20-30 20-30-20-30 20z" fill="#fbfaf6"/>
<rect x="170" y="120" width="260" height="22" rx="4" fill="#2b2b2b"/>
<g fill="#9a9a9a"><rect x="160" y="190" width="200" height="12" rx="3"/><rect x="380" y="190" width="60" height="12" rx="3"/>
<rect x="160" y="230" width="170" height="12" rx="3"/><rect x="380" y="230" width="60" height="12" rx="3"/>
<rect x="160" y="270" width="220" height="12" rx="3"/><rect x="380" y="270" width="60" height="12" rx="3"/></g>
<rect x="160" y="340" width="280" height="3" fill="#2b2b2b"/>
<rect x="160" y="370" width="90" height="16" rx="3" fill="#2b2b2b"/><rect x="360" y="370" width="80" height="16" rx="3" fill="#2b2b2b"/>
`)

/** A file of `size` bytes, with nothing in it worth reading: a stand-in for a real upload. */
export const sampleFile = (name: string, size: number, type: string) => new File([new Uint8Array(size)], name, { type })

/** A picture from a data URL, as a `File`, for a sample that starts with one already chosen. */
export const fileFromDataUrl = (url: string, name: string) => {
	const [head = "", body = ""] = url.split(",")
	const type = /data:([^;,]+)/u.exec(head)?.[1] ?? "application/octet-stream"
	return new File([decodeURIComponent(body)], name, { type })
}

/** A screenshot of an error dialog. */
export const errorScreenshot = svg(1280, 800, `
<rect width="1280" height="800" fill="#eef0f3"/>
<rect width="1280" height="56" fill="#ffffff"/><rect x="24" y="20" width="120" height="16" rx="4" fill="#c9ced6"/>
<rect x="24" y="88" width="300" height="680" rx="10" fill="#ffffff"/>
<rect x="352" y="88" width="904" height="680" rx="10" fill="#ffffff"/>
<rect x="390" y="250" width="500" height="250" rx="14" fill="#ffffff" stroke="#e1e4e8" stroke-width="2"/>
<circle cx="440" cy="300" r="18" fill="#e5484d"/><rect x="474" y="290" width="260" height="20" rx="5" fill="#2b2f36"/>
<rect x="430" y="346" width="420" height="12" rx="4" fill="#a3aab5"/><rect x="430" y="372" width="360" height="12" rx="4" fill="#a3aab5"/>
<rect x="730" y="436" width="120" height="36" rx="8" fill="#2b2f36"/>
`)
