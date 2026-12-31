package game.nightbeacon.harbor;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import java.io.IOException;
import java.util.regex.Pattern;

public final class Beacon extends Activity {
    private WebView web;
    private static final String ORIGIN = "https://app.nightbeacon.local/";
    private static final Pattern FILE = Pattern.compile("[a-zA-Z0-9._-]+");

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(7,19,43));
        web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View view, WindowInsets inset) {
            view.setPadding(0, inset.getSystemWindowInsetTop(), 0, inset.getSystemWindowInsetBottom());
                return inset;
            }
        });
        setContentView(web);
        WebSettings config = web.getSettings();
        config.setJavaScriptEnabled(true);
        config.setDomStorageEnabled(true);
        config.setAllowFileAccess(false);
        config.setAllowContentAccess(false);
        config.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return !req.getUrl().toString().startsWith(ORIGIN);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String address = req.getUrl().toString();
                if (!address.startsWith(ORIGIN)) return null;
                String name = req.getUrl().getLastPathSegment();
                if (name == null || !FILE.matcher(name).matches()) return null;
                String type = name.endsWith(".css") ? "text/css" : name.endsWith(".js") ?
                        "application/javascript" : name.endsWith(".png") ? "image/png" :
                        name.endsWith(".wav") ? "audio/wav" : "text/html";
                try {
                    return new WebResourceResponse(type, "UTF-8", getAssets().open(name));
                } catch (IOException ex) {
                    return new WebResourceResponse(type, "UTF-8", null);
                }
            }
        });
        web.loadUrl(ORIGIN + "index.html");
    }

    @Override protected void onPause() {
        web.evaluateJavascript("window.beaconPause?.()", null);
        web.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        web.onResume();
        web.evaluateJavascript("window.beaconResume?.()", null);
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.beaconBack?.()",null);
    }
    @Override protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
