package com.campushive.app;

import android.content.Context;

public final class ImagePickerBridge {
    private static volatile String pendingDataUrl = "";

    public static void setPendingDataUrl(String dataUrl) {
        if (dataUrl != null && !dataUrl.isEmpty()) {
            pendingDataUrl = dataUrl;
        }
    }

    public static String consumePendingDataUrl(Context ctx) {
        String current = pendingDataUrl;
        pendingDataUrl = "";
        return current != null ? current : "";
    }
}
