import UIKit
import WebKit

// Use a fixed allowlist because the page runs from a local file URL.
private final class ScoreReader: NSObject, WKScriptMessageHandlerWithReply {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true,
              let name = message.body as? String, ["battle", "boss"].contains(name),
              let url = Bundle.main.url(forResource: name, withExtension: "wav", subdirectory: "web")
        else { replyHandler(nil, "Unknown music file"); return }
        DispatchQueue.global(qos: .userInitiated).async {
            let data = try? Data(contentsOf: url).base64EncodedString()
            DispatchQueue.main.async {
                replyHandler(data, data == nil ? "Music read failed" : nil)
            }
        }
    }
}

@main
final class Beacon: UIResponder, UIApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    var window: UIWindow?
    private var browser: WKWebView!

    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let configuration = WKWebViewConfiguration()
        configuration.userContentController.add(self, name: "buzz")
        configuration.userContentController.addScriptMessageHandler(ScoreReader(), contentWorld: .page, name: "beaconScore")
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.scrollView.isScrollEnabled = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.isOpaque = false
        view.navigationDelegate = self
        view.allowsBackForwardNavigationGestures = false
        browser = view
        let root = UIViewController()
        root.view.backgroundColor = UIColor(red: 7/255, green: 19/255, blue: 43/255, alpha: 1)
        root.overrideUserInterfaceStyle = .dark
        root.view.addSubview(view)
        view.translatesAutoresizingMaskIntoConstraints = false
        let safe = root.view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            view.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            view.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            view.topAnchor.constraint(equalTo: safe.topAnchor),
            view.bottomAnchor.constraint(equalTo: safe.bottomAnchor)
        ])
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = root
        window?.makeKeyAndVisible()
        openGame()
        return true
    }

    func openGame() {
        guard let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "web") else { return }
        browser.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        if let level = message.body as? Int, level > 0 {
            UIImpactFeedbackGenerator(style: .medium).impactOccurred(intensity: min(1, CGFloat(level) / 70))
        }
    }

    func applicationWillResignActive(_ application: UIApplication) {
        browser.evaluateJavaScript("window.beaconPause?.()")
    }
    func applicationDidBecomeActive(_ application: UIApplication) {
        browser.evaluateJavaScript("window.beaconResume?.()")
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        openGame()
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
    }
}
