// Loads a page in the system WebKit, the engine Safari ships with, and prints what happened as JSON:
// the page's errors and unhandled rejections, and what an optional script returns.
//
//   swiftc -O scripts/safari/probe.swift -o probe
//   ./probe <url> [--width 1440] [--height 900] [--dark] [--script inspect.js] [--screenshot out.png]
//
// The script is a function, run in the page once it has loaded; it may be async, and what it returns
// must convert to JSON. Exits 1 when the page fails to load, 2 when it times out.
import AppKit
import WebKit

func option(_ name: String) -> String? {
	let args = CommandLine.arguments
	guard let i = args.firstIndex(of: name), i + 1 < args.count else { return nil }
	return args[i + 1]
}

func fail(_ message: String, _ code: Int32) -> Never {
	FileHandle.standardError.write((message + "\n").data(using: .utf8)!)
	exit(code)
}

guard CommandLine.arguments.count > 1, let url = URL(string: CommandLine.arguments[1]) else { fail("usage: probe <url> [--width n] [--height n] [--dark] [--script file] [--screenshot file]", 64) }
let width = Double(option("--width") ?? "1440") ?? 1440
let height = Double(option("--height") ?? "900") ?? 900
let dark = CommandLine.arguments.contains("--dark")
let shot = option("--screenshot")
let timeout = Double(option("--timeout") ?? "45") ?? 45
let script = try option("--script").map { try String(contentsOfFile: $0, encoding: .utf8) } ?? "() => null"

// Installed before the page's own scripts, so nothing they throw is missed.
let capture = """
window.__probe = [];
const push = (s) => { try { window.__probe.push(String(s).slice(0, 800)) } catch {} };
addEventListener('error', (e) => {
  if (e instanceof ErrorEvent) push('error: ' + e.message + ' @ ' + e.filename + ':' + e.lineno + ':' + e.colno + (e.error && e.error.stack ? ' | ' + e.error.stack.split('\\n').slice(0, 4).join(' | ') : ''));
  else if (e.target && e.target.tagName === 'SCRIPT') push('error: failed to load ' + e.target.src);
}, true);
addEventListener('unhandledrejection', (e) => push('rejection: ' + ((e.reason && (e.reason.stack || e.reason.message)) || e.reason)));
addEventListener('vite:preloadError', (e) => push('preload error: ' + ((e.payload && e.payload.message) || e.payload)));
"""

// Safari's own version, so the page sees the user agent Safari would send.
let safari = Bundle(path: "/Applications/Safari.app")?.infoDictionary?["CFBundleShortVersionString"] as? String

final class Probe: NSObject, WKNavigationDelegate {
	let view: WKWebView
	init(frame: NSRect) {
		let config = WKWebViewConfiguration()
		config.userContentController.addUserScript(WKUserScript(source: capture, injectionTime: .atDocumentStart, forMainFrameOnly: true))
		config.websiteDataStore = .nonPersistent()
		if let safari { config.applicationNameForUserAgent = "Version/\(safari) Safari/605.1.15" }
		view = WKWebView(frame: frame, configuration: config)
		super.init()
		view.navigationDelegate = self
	}
	func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { report() }
	func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { fail("navigation failed: \(error.localizedDescription)", 1) }
	func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { fail("load failed: \(error.localizedDescription)", 1) }
	func report() {
		let body = """
		let result = null, scriptError = null
		try { result = await (
		\(script)
		)() } catch (e) { scriptError = String((e && e.stack) || e) }
		return JSON.stringify({ safari: \(safari.map { "\"\($0)\"" } ?? "null"), userAgent: navigator.userAgent, errors: window.__probe || [], scriptError, result })
		"""
		view.callAsyncJavaScript(body, arguments: [:], in: nil, in: .page) { outcome in
			switch outcome {
			case .success(let value): print((value as? String) ?? "null")
			case .failure(let error): fail("script failed: \(error)", 1)
			}
			guard let shot else { exit(0) }
			self.view.takeSnapshot(with: nil) { image, _ in
				if let tiff = image?.tiffRepresentation, let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) {
					try? png.write(to: URL(fileURLWithPath: shot))
				}
				exit(0)
			}
		}
	}
}

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: width, height: height), styleMask: [.titled], backing: .buffered, defer: false)
window.appearance = NSAppearance(named: dark ? .darkAqua : .aqua)
let probe = Probe(frame: window.contentView!.bounds)
window.contentView!.addSubview(probe.view)
window.orderBack(nil)
probe.view.load(URLRequest(url: url))
DispatchQueue.main.asyncAfter(deadline: .now() + timeout) { fail("timed out after \(Int(timeout))s: \(url)", 2) }
app.run()
