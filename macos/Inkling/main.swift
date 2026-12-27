// Inkling as a standalone Mac app: a window with the system web view (WebKit) that starts the app's two local servers
// (the built app served by `vite preview`, and the grading/backup proxy) when it opens, and stops them when it quits.
// The servers run from a copy of the project outside ~/Documents (see scripts/install-mac-app.sh), with paths and
// ports read from Contents/Resources/launch.json. Logs go to ~/Library/Logs/Inkling/server.log.
import Cocoa
import WebKit

struct LaunchConfig: Decodable {
    let node: String
    let appDir: String
    let appPort: Int
    let proxyPort: Int
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private var window: NSWindow!
    private var webView: WKWebView!
    private var status: NSTextField!
    private var config: LaunchConfig!
    private var servers: [Process] = []
    private var logHandle: FileHandle?
    private var appURL: URL { URL(string: "http://127.0.0.1:\(config.appPort)/")! }
    private let pidFile = URL(fileURLWithPath: NSHomeDirectory()).appendingPathComponent(".inkling/app.pids")

    func applicationDidFinishLaunching(_ notification: Notification) {
        buildMenu()
        buildWindow()
        guard let url = Bundle.main.url(forResource: "launch", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let cfg = try? JSONDecoder().decode(LaunchConfig.self, from: data) else {
            return showError("The app's launch settings are missing. Run scripts/install-mac-app.sh again.")
        }
        config = cfg
        stopStaleServers()
        startServers()
        waitUntilReady(deadline: Date().addingTimeInterval(45))
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationWillTerminate(_ notification: Notification) { stopServers() }

    // MARK: Servers

    private func openLog() -> FileHandle? {
        let dir = URL(fileURLWithPath: NSHomeDirectory()).appendingPathComponent("Library/Logs/Inkling")
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let file = dir.appendingPathComponent("server.log")
        FileManager.default.createFile(atPath: file.path, contents: nil) // a fresh log each launch
        return try? FileHandle(forWritingTo: file)
    }

    private func startServers() {
        logHandle = openLog()
        var env = ProcessInfo.processInfo.environment
        env["PATH"] = "\((config.node as NSString).deletingLastPathComponent):/usr/bin:/bin:/usr/sbin:/sbin"
        env["INKLING_PROXY_PORT"] = String(config.proxyPort)
        env["INKLING_PROXY_URL"] = "http://127.0.0.1:\(config.proxyPort)"
        let proxy = ["proxy/server.ts"]
        let app = ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", String(config.appPort), "--strictPort"]
        for args in [proxy, app] {
            let p = Process()
            p.executableURL = URL(fileURLWithPath: config.node)
            p.arguments = args
            p.currentDirectoryURL = URL(fileURLWithPath: config.appDir)
            p.environment = env
            if let log = logHandle { p.standardOutput = log; p.standardError = log }
            do { try p.run(); servers.append(p) } catch {
                return showError("Couldn't start Inkling's server: \(error.localizedDescription)")
            }
        }
        let pids = servers.map { String($0.processIdentifier) }.joined(separator: "\n")
        try? pids.write(to: pidFile, atomically: true, encoding: .utf8)
    }

    private func stopServers() {
        for p in servers where p.isRunning { p.terminate() }
        let deadline = Date().addingTimeInterval(2)
        while servers.contains(where: { $0.isRunning }) && Date() < deadline { usleep(50_000) }
        for p in servers where p.isRunning { kill(p.processIdentifier, SIGKILL) }
        servers.removeAll()
        try? FileManager.default.removeItem(at: pidFile)
    }

    /// Servers left behind by a run that didn't quit cleanly (a crash or force quit) still hold the ports: stop them,
    /// but only if they are this app's own node processes.
    private func stopStaleServers() {
        guard let text = try? String(contentsOf: pidFile, encoding: .utf8) else { return }
        for line in text.split(separator: "\n") {
            guard let pid = Int32(line), kill(pid, 0) == 0 else { continue }
            let ps = Process()
            ps.executableURL = URL(fileURLWithPath: "/bin/ps")
            ps.arguments = ["-o", "command=", "-p", String(pid)]
            let pipe = Pipe()
            ps.standardOutput = pipe
            try? ps.run()
            ps.waitUntilExit()
            let command = String(data: pipe.fileHandleForReading.readDataToEndOfFile(), encoding: .utf8) ?? ""
            if command.contains(config.node) { kill(pid, SIGTERM) }
        }
        usleep(400_000)
        try? FileManager.default.removeItem(at: pidFile)
    }

    private func waitUntilReady(deadline: Date) {
        var request = URLRequest(url: appURL)
        request.timeoutInterval = 1
        URLSession.shared.dataTask(with: request) { [weak self] _, response, _ in
            DispatchQueue.main.async {
                guard let self else { return }
                if let http = response as? HTTPURLResponse, http.statusCode == 200 {
                    self.status.isHidden = true
                    self.webView.isHidden = false
                    self.webView.load(URLRequest(url: self.appURL))
                } else if self.servers.contains(where: { !$0.isRunning }) || Date() > deadline {
                    self.showError("Inkling's server didn't start. The log is in ~/Library/Logs/Inkling/server.log.")
                } else {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { self.waitUntilReady(deadline: deadline) }
                }
            }
        }.resume()
    }

    // MARK: Window

    private func buildWindow() {
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1440, height: 900),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                          backing: .buffered, defer: false)
        window.title = "Inkling"
        window.minSize = NSSize(width: 960, height: 640)
        window.center()
        window.setFrameAutosaveName("InklingMain")
        window.isReleasedWhenClosed = false

        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        cfg.preferences.setValue(true, forKey: "developerExtrasEnabled")
        webView = WKWebView(frame: .zero, configuration: cfg)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsMagnification = true
        webView.isHidden = true

        status = NSTextField(labelWithString: "Starting Inkling…")
        status.font = .systemFont(ofSize: 20, weight: .semibold)
        status.alignment = .center
        status.lineBreakMode = .byWordWrapping
        status.maximumNumberOfLines = 0

        let root = NSView()
        root.wantsLayer = true
        root.layer?.backgroundColor = NSColor(calibratedRed: 1, green: 0.847, blue: 0.29, alpha: 1).cgColor
        for v in [webView!, status!] as [NSView] {
            v.translatesAutoresizingMaskIntoConstraints = false
            root.addSubview(v)
        }
        NSLayoutConstraint.activate([
            webView.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            webView.topAnchor.constraint(equalTo: root.safeAreaLayoutGuide.topAnchor),
            webView.bottomAnchor.constraint(equalTo: root.bottomAnchor),
            status.centerXAnchor.constraint(equalTo: root.centerXAnchor),
            status.centerYAnchor.constraint(equalTo: root.centerYAnchor),
            status.widthAnchor.constraint(lessThanOrEqualToConstant: 520),
        ])
        status.textColor = .black
        window.contentView = root
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    private func showError(_ message: String) {
        status.stringValue = message
        status.isHidden = false
        webView?.isHidden = true
    }

    private func buildMenu() {
        let main = NSMenu()
        func add(_ title: String, _ items: [NSMenuItem]) {
            let item = NSMenuItem()
            let menu = NSMenu(title: title)
            items.forEach(menu.addItem)
            item.submenu = menu
            main.addItem(item)
        }
        func mi(_ title: String, _ action: Selector?, _ key: String, _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem {
            let i = NSMenuItem(title: title, action: action, keyEquivalent: key)
            i.keyEquivalentModifierMask = mods
            return i
        }
        add("Inkling", [
            mi("About Inkling", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""),
            .separator(),
            mi("Hide Inkling", #selector(NSApplication.hide(_:)), "h"),
            mi("Hide Others", #selector(NSApplication.hideOtherApplications(_:)), "h", [.command, .option]),
            mi("Show All", #selector(NSApplication.unhideAllApplications(_:)), ""),
            .separator(),
            mi("Quit Inkling", #selector(NSApplication.terminate(_:)), "q"),
        ])
        add("Edit", [
            mi("Undo", Selector(("undo:")), "z"),
            mi("Redo", Selector(("redo:")), "z", [.command, .shift]),
            .separator(),
            mi("Cut", #selector(NSText.cut(_:)), "x"),
            mi("Copy", #selector(NSText.copy(_:)), "c"),
            mi("Paste", #selector(NSText.paste(_:)), "v"),
            mi("Select All", #selector(NSText.selectAll(_:)), "a"),
        ])
        add("View", [
            mi("Reload", #selector(reload), "r"),
            .separator(),
            mi("Actual Size", #selector(zoomReset), "0"),
            mi("Zoom In", #selector(zoomIn), "="),
            mi("Zoom Out", #selector(zoomOut), "-"),
            .separator(),
            mi("Enter Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control]),
        ])
        add("Window", [
            mi("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"),
            mi("Zoom", #selector(NSWindow.performZoom(_:)), ""),
        ])
        NSApp.mainMenu = main
    }

    @objc private func reload() { webView.reload() }
    @objc private func zoomReset() { webView.pageZoom = 1 }
    @objc private func zoomIn() { webView.pageZoom = min(webView.pageZoom + 0.1, 2) }
    @objc private func zoomOut() { webView.pageZoom = max(webView.pageZoom - 0.1, 0.5) }

    // MARK: Web view: links, downloads, file pickers, dialogs

    private func isLocal(_ url: URL?) -> Bool {
        guard let url else { return true }
        if url.scheme == "blob" || url.scheme == "data" || url.scheme == "about" { return true }
        return url.host == "127.0.0.1" || url.host == "localhost"
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if action.shouldPerformDownload { return decisionHandler(.download) }
        if !isLocal(action.request.url), action.navigationType == .linkActivated || action.targetFrame == nil {
            NSWorkspace.shared.open(action.request.url!)
            return decisionHandler(.cancel)
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(response.canShowMIMEType ? .allow : .download)
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String,
                  completionHandler: @escaping (URL?) -> Void) {
        let dir = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
        var target = dir.appendingPathComponent(suggestedFilename)
        let base = target.deletingPathExtension().lastPathComponent, ext = target.pathExtension
        var n = 1
        while FileManager.default.fileExists(atPath: target.path) {
            target = dir.appendingPathComponent("\(base) \(n)").appendingPathExtension(ext)
            n += 1
        }
        completionHandler(target)
    }

    func downloadDidFinish(_ download: WKDownload) {}

    /// `target=_blank` and `window.open`: outside links go to the default browser, the app's own pages stay here.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url {
            if isLocal(url) { webView.load(action.request) } else { NSWorkspace.shared.open(url) }
        }
        return nil
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.beginSheetModal(for: window) { completionHandler($0 == .OK ? panel.urls : nil) }
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping () -> Void) {
        let alert = NSAlert()
        alert.messageText = message
        alert.beginSheetModal(for: window) { _ in completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping (Bool) -> Void) {
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "OK")
        alert.addButton(withTitle: "Cancel")
        alert.beginSheetModal(for: window) { completionHandler($0 == .alertFirstButtonReturn) }
    }

    /// The web content process can be killed by the system (memory pressure): reload instead of showing a blank window.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
