package com.campushive.app;

import android.content.Context;
import android.content.Intent;

public final class ShareHelper {
    public static void shareText(Context ctx, String text) {
        if (ctx == null || text == null || text.isEmpty()) {
            return;
        }
        Intent sendIntent = new Intent(Intent.ACTION_SEND);
        sendIntent.setType("text/plain");
        sendIntent.putExtra(Intent.EXTRA_TEXT, text);
        Intent chooser = Intent.createChooser(sendIntent, "Share resource");
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(chooser);
    }
}
