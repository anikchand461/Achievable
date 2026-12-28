package com.campushive.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

/**
 * Floating sheet-style in-app WebView browser so web pages open in a frame
 * over CampusHive while the app remains visible in the background.
 */
public class InAppBrowserActivity extends Activity {
    private static final String EXTRA_URL = "extra_url";

    private WebView webView;
    private ProgressBar progressBar;
    private TextView titleView;
    private TextView urlView;

    public static void open(Context ctx, String url) {
        Intent intent = new Intent(ctx, InAppBrowserActivity.class);
        intent.putExtra(EXTRA_URL, url);
        if (!(ctx instanceof Activity)) {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        }
        ctx.startActivity(intent);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        String initialUrl = getIntent().getStringExtra(EXTRA_URL);
        if (initialUrl == null || initialUrl.trim().isEmpty()) {
            finish();
            return;
        }

        // Translucent backdrop so the CampusHive app stays visible behind the frame
        FrameLayout backdrop = new FrameLayout(this);
        backdrop.setBackgroundColor(Color.argb(128, 2, 6, 23));
        backdrop.setFitsSystemWindows(true);
        backdrop.setOnClickListener(v -> finish());

        // Floating rounded frame
        LinearLayout sheet = new LinearLayout(this);
        sheet.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable sheetBg = new GradientDrawable();
        sheetBg.setColor(Color.parseColor("#0F172A"));
        float r = dp(20);
        sheetBg.setCornerRadii(new float[]{r, r, r, r, 0, 0, 0, 0});
        sheetBg.setStroke(dp(1), Color.parseColor("#334155"));
        sheet.setBackground(sheetBg);
        sheet.setClipToOutline(true);
        sheet.setClickable(true); // prevent backdrop tap-through inside frame

        FrameLayout.LayoutParams sheetParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT);
        sheetParams.setMargins(dp(8), dp(44), dp(8), 0);

        // Top grab handle
        View handle = new View(this);
        GradientDrawable handleBg = new GradientDrawable();
        handleBg.setColor(Color.parseColor("#475569"));
        handleBg.setCornerRadius(dp(3));
        handle.setBackground(handleBg);
        LinearLayout.LayoutParams handleParams = new LinearLayout.LayoutParams(dp(40), dp(4));
        handleParams.gravity = Gravity.CENTER_HORIZONTAL;
        handleParams.setMargins(0, dp(8), 0, dp(2));
        sheet.addView(handle, handleParams);

        // Top toolbar
        LinearLayout toolbar = new LinearLayout(this);
        toolbar.setOrientation(LinearLayout.HORIZONTAL);
        toolbar.setGravity(Gravity.CENTER_VERTICAL);
        toolbar.setBackgroundColor(Color.parseColor("#111827"));
        toolbar.setPadding(dp(12), dp(8), dp(12), dp(8));

        TextView closeBtn = makeIconButton("✕", v -> finish());
        toolbar.addView(closeBtn);

        LinearLayout titleCol = new LinearLayout(this);
        titleCol.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(
                0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        titleParams.setMargins(dp(8), 0, dp(8), 0);

        titleView = new TextView(this);
        titleView.setText("Loading...");
        titleView.setTextColor(Color.parseColor("#F8FAFC"));
        titleView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        titleView.setSingleLine(true);
        titleView.setEllipsize(TextUtils.TruncateAt.END);
        titleCol.addView(titleView);

        urlView = new TextView(this);
        urlView.setText(extractHost(initialUrl));
        urlView.setTextColor(Color.parseColor("#94A3B8"));
        urlView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        urlView.setSingleLine(true);
        urlView.setEllipsize(TextUtils.TruncateAt.END);
        titleCol.addView(urlView);

        toolbar.addView(titleCol, titleParams);

        TextView extBtn = makeIconButton("↗", v -> {
            String cur = webView != null && webView.getUrl() != null ? webView.getUrl() : initialUrl;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(cur)));
            } catch (Exception ignored) {
            }
        });
        toolbar.addView(extBtn);

        sheet.addView(toolbar, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        // Thin loading progress bar
        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        progressBar.setProgress(10);
        sheet.addView(progressBar, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(3)));

        // WebView
        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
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
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) {
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                view.evaluateJavascript(
                        "(function(){"
                                + "var m=document.querySelector('meta[name=\"viewport\"]');"
                                + "var c='width=device-width, initial-scale=1.0, minimum-scale=0.5, maximum-scale=5.0, user-scalable=yes';"
                                + "if(m){m.setAttribute('content',c);}else if(document.head){"
                                + "m=document.createElement('meta');m.name='viewport';m.content=c;document.head.appendChild(m);}"
                                + "})();",
                        null
                );
                if (url != null) {
                    urlView.setText(extractHost(url));
                }
                String t = view.getTitle();
                if (t != null && !t.trim().isEmpty()) {
                    titleView.setText(t);
                }
            }
        });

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

            @Override
            public void onReceivedTitle(WebView view, String title) {
                if (title != null && !title.trim().isEmpty()) {
                    titleView.setText(title);
                }
            }
        });

        sheet.addView(webView, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        backdrop.addView(sheet, sheetParams);
        setContentView(backdrop);
        webView.loadUrl(initialUrl);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }

    private TextView makeIconButton(String label, View.OnClickListener onClick) {
        TextView tv = new TextView(this);
        tv.setText(label);
        tv.setTextColor(Color.parseColor("#E2E8F0"));
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        tv.setGravity(Gravity.CENTER);
        tv.setMinimumWidth(dp(38));
        tv.setMinimumHeight(dp(38));
        tv.setOnClickListener(onClick);
        return tv;
    }

    private int dp(int value) {
        return Math.round(TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, value, getResources().getDisplayMetrics()));
    }

    private static String extractHost(String rawUrl) {
        try {
            String host = Uri.parse(rawUrl).getHost();
            if (host != null && !host.isEmpty()) {
                return host;
            }
        } catch (Exception ignored) {
        }
        return rawUrl;
    }
}
