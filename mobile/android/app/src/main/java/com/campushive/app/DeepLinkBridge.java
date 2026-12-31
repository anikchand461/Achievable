package com.campushive.app;

import android.content.Context;

public final class DeepLinkBridge {
    private static volatile String pendingUri = "";

    public static void setPendingUri(String uri) {
        if (uri != null && !uri.isEmpty()) {
            pendingUri = uri;
        }
    }

    public static String consumePendingUri(Context ctx) {
        String current = pendingUri;
        pendingUri = "";
        return current != null ? current : "";
    }
}
