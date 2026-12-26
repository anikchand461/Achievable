package com.campushive.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import androidx.core.content.FileProvider;
import java.io.File;

public final class ApkInstaller {
    private ApkInstaller() {}

    public static void install(Context ctx, String apkPath) {
        File file = new File(apkPath);
        Uri uri = FileProvider.getUriForFile(
            ctx,
            ctx.getPackageName() + ".fileprovider",
            file
        );
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(intent);
    }
}
