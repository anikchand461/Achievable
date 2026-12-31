package com.campushive.app;

import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewParent;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Manages a single embedded WebView positioned inside the Gio window bounds
 * between the top bar and bottom navigation dock, preserving state across tab switches.
 */
public final class InAppWebViewManager {
    private static final Handler MAIN = new Handler(Looper.getMainLooper());

    private static FrameLayout container;
    private static WebView webView;
    private static ProgressBar progressBar;
    private static String currentRawUrl = "";
    private static int lastL = -1, lastT = -1, lastR = -1, lastB = -1;
    private static boolean pendingClearHistory = false;

    // Thread-safe snapshots read from Go's render goroutine
    private static volatile boolean canGoBackState = false;
    private static volatile String headerState = "";

    private InAppWebViewManager() {}

    public static void show(final View gioView, final String url,
                            final int leftPx, final int topPx,
                            final int rightPx, final int bottomPx) {
        if (gioView == null) return;
        Runnable task = () -> {
            ViewGroup parent = findRoot(gioView);
            if (parent == null) return;
            ensureCreated(gioView.getContext(), parent);

            if (leftPx != lastL || topPx != lastT || rightPx != lastR || bottomPx != lastB) {
                lastL = leftPx;
                lastT = topPx;
                lastR = rightPx;
                lastB = bottomPx;
                int w = Math.max(1, rightPx - leftPx);
                int h = Math.max(1, bottomPx - topPx);
                FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(w, h);
                lp.leftMargin = Math.max(0, leftPx);
                lp.topMargin = Math.max(0, topPx);
                container.setLayoutParams(lp);
            }

            if (container.getVisibility() != View.VISIBLE) {
                container.setVisibility(View.VISIBLE);
                container.bringToFront();
            }

            if (url != null && !url.isEmpty() && !url.equals(currentRawUrl)) {
                currentRawUrl = url;
                pendingClearHistory = true;
                canGoBackState = false;
                headerState = extractHost(url);
                String target = normalizeUrl(url);
                progressBar.setProgress(15);
                progressBar.setVisibility(View.VISIBLE);
                webView.stopLoading();
                webView.loadUrl(target);
            }
        };
        if (Looper.myLooper() == Looper.getMainLooper()) {
            task.run();
        } else {
            MAIN.post(task);
        }
    }

    public static void hide(final View gioView) {
        Runnable task = () -> {
            if (container != null && container.getVisibility() != View.GONE) {
                container.setVisibility(View.GONE);
            }
        };
        if (Looper.myLooper() == Looper.getMainLooper()) {
            task.run();
        } else {
            MAIN.post(task);
        }
    }

    public static boolean goBack(final View gioView) {
        if (!canGoBackState) {
            return false;
        }
        MAIN.post(() -> {
            if (webView != null && webView.canGoBack()) {
                webView.goBack();
            } else {
                canGoBackState = false;
            }
        });
        return true;
    }

    public static String getHeader(final View gioView) {
        return headerState != null ? headerState : "";
    }

    private static void syncNavSnapshot(String url) {
        if (webView != null) {
            canGoBackState = !pendingClearHistory && webView.canGoBack();
        }
        if (url != null && !url.isEmpty() && !url.startsWith("https://docs.google.com/gview")) {
            headerState = extractHost(url);
        }
    }

    private static String extractHost(String rawUrl) {
        try {
            String host = Uri.parse(rawUrl).getHost();
            if (host != null && !host.isEmpty()) {
                return host;
            }
        } catch (Exception ignored) {
        }
        return rawUrl != null ? rawUrl : "";
    }

    private static String normalizeUrl(String url) {
        String lower = url.toLowerCase();
        if (lower.startsWith("http://127.0.0.1")
                || lower.startsWith("http://localhost")
                || lower.contains("/viewer?")
                || lower.contains("mozilla.github.io/pdf.js")
                || lower.startsWith("https://docs.google.com/gview")) {
            return url;
        }
        if (lower.endsWith(".pdf") || lower.contains(".pdf?")) {
            try {
                return "https://docs.google.com/gview?embedded=true&url="
                        + URLEncoder.encode(url, StandardCharsets.UTF_8.name());
            } catch (Exception ignored) {
            }
        }
        return url;
    }

    private static ViewGroup findRoot(View gioView) {
        ViewParent p = gioView.getParent();
        if (p instanceof ViewGroup) {
            return (ViewGroup) p;
        }
        return null;
    }

    private static void ensureCreated(Context ctx, ViewGroup parent) {
        if (container != null) {
            if (container.getParent() != parent) {
                ViewParent old = container.getParent();
                if (old instanceof ViewGroup) {
                    ((ViewGroup) old).removeView(container);
                }
                parent.addView(container);
            }
            return;
        }

        container = new FrameLayout(ctx);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.WHITE);
        float radius = TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, 18, ctx.getResources().getDisplayMetrics());
        bg.setCornerRadius(radius);
        container.setBackground(bg);
        container.setClipToOutline(true);

        webView = new WebView(ctx);
        webView.setBackgroundColor(Color.WHITE);
        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(webView, true);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme();
                if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
                    String s = uri.toString();
                    if (s.toLowerCase().endsWith(".pdf")) {
                        view.loadUrl(normalizeUrl(s));
                        return true;
                    }
                    return false;
                }
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, uri);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(i);
                } catch (Exception ignored) {
                }
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                syncNavSnapshot(url);
            }

            @Override
            public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
                syncNavSnapshot(url);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progressBar.setVisibility(View.GONE);
                if (pendingClearHistory) {
                    view.clearHistory();
                    pendingClearHistory = false;
                }
                enablePinchZoom(view);
                syncNavSnapshot(url);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request != null && request.isForMainFrame()) {
                    progressBar.setVisibility(View.GONE);
                }
            }
        });

        webView.setDownloadListener((dlUrl, userAgent, contentDisposition, mimeType, contentLength) -> {
            if (dlUrl != null && (dlUrl.toLowerCase().contains(".pdf") || "application/pdf".equalsIgnoreCase(mimeType))) {
                webView.loadUrl(normalizeUrl(dlUrl));
                return;
            }
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(dlUrl));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
            } catch (Exception ignored) {
            }
        });

        progressBar = new ProgressBar(ctx, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        int barH = Math.round(TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, 3, ctx.getResources().getDisplayMetrics()));

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (newProgress >= 100) {
                    progressBar.setVisibility(View.GONE);
                } else {
                    if (progressBar.getVisibility() != View.VISIBLE) {
                        progressBar.setVisibility(View.VISIBLE);
                    }
                    progressBar.setProgress(newProgress);
                }
            }
        });

        LinearLayout controls = new LinearLayout(ctx);
        controls.setOrientation(LinearLayout.HORIZONTAL);
        GradientDrawable pillBg = new GradientDrawable();
        pillBg.setColor(Color.argb(210, 15, 23, 42));
        pillBg.setCornerRadius(dp(ctx, 14));
        controls.setBackground(pillBg);
        controls.setPadding(dp(ctx, 6), dp(ctx, 3), dp(ctx, 6), dp(ctx, 3));

        TextView zoomOutBtn = makePillBtn(ctx, "−", v -> {
            if (webView != null) {
                webView.zoomOut();
            }
        });
        TextView zoomInBtn = makePillBtn(ctx, "+", v -> {
            if (webView != null) {
                webView.zoomIn();
            }
        });
        TextView reloadBtn = makePillBtn(ctx, "↻", v -> {
            if (webView != null) {
                progressBar.setVisibility(View.VISIBLE);
                webView.reload();
            }
        });
        TextView extBtn = makePillBtn(ctx, "↗", v -> {
            String u = webView != null && webView.getUrl() != null ? webView.getUrl() : currentRawUrl;
            if (currentRawUrl != null && !currentRawUrl.isEmpty() && u.startsWith("https://docs.google.com/gview")) {
                u = currentRawUrl;
            }
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(u));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
            } catch (Exception ignored) {
            }
        });
        controls.addView(zoomOutBtn);
        controls.addView(zoomInBtn);
        controls.addView(reloadBtn);
        controls.addView(extBtn);

        FrameLayout.LayoutParams ctrlLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.TOP | Gravity.END);
        ctrlLp.setMargins(0, dp(ctx, 8), dp(ctx, 8), 0);

        container.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        container.addView(progressBar, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, barH));
        container.addView(controls, ctrlLp);

        parent.addView(container);
    }

    private static void enablePinchZoom(WebView view) {
        if (view == null) return;
        view.evaluateJavascript(
                "(function(){"
                        + "var m=document.querySelector('meta[name=\"viewport\"]');"
                        + "var c='width=device-width, initial-scale=1.0, minimum-scale=0.5, maximum-scale=5.0, user-scalable=yes';"
                        + "if(m){m.setAttribute('content',c);}else if(document.head){"
                        + "m=document.createElement('meta');m.name='viewport';m.content=c;document.head.appendChild(m);}"
                        + "if(document.documentElement){document.documentElement.style.touchAction='manipulation';}"
                        + "})();",
                null
        );
    }

    private static TextView makePillBtn(Context ctx, String text, View.OnClickListener onClick) {
        TextView tv = new TextView(ctx);
        tv.setText(text);
        tv.setTextColor(Color.WHITE);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        tv.setGravity(Gravity.CENTER);
        tv.setPadding(dp(ctx, 8), dp(ctx, 2), dp(ctx, 8), dp(ctx, 2));
        tv.setOnClickListener(onClick);
        return tv;
    }

    private static int dp(Context ctx, int value) {
        return Math.round(TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, value, ctx.getResources().getDisplayMetrics()));
    }
}
