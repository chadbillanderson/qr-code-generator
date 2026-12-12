package com.chadbillanderson.qr;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

/**
 * Puts an image file from the app's cache on the system clipboard as a real image
 * (a content:// URI via the app's FileProvider), so other apps can paste it.
 * The stock @capacitor/clipboard plugin only writes images as a text string on Android.
 */
@CapacitorPlugin(name = "ImageClipboard")
public class ImageClipboardPlugin extends Plugin {

    @PluginMethod
    public void copy(PluginCall call) {
        String name = call.getString("path");
        // A bare file name inside the cache directory only; no paths.
        if (name == null || name.isEmpty() || name.contains("/") || name.contains("..")) {
            call.reject("Invalid file name");
            return;
        }
        Context ctx = getContext();
        File file = new File(ctx.getCacheDir(), name);
        if (!file.isFile()) {
            call.reject("File not found");
            return;
        }
        try {
            Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", file);
            ClipData clip = ClipData.newUri(ctx.getContentResolver(), "QR code", uri);
            ClipboardManager cm = (ClipboardManager) ctx.getSystemService(Context.CLIPBOARD_SERVICE);
            cm.setPrimaryClip(clip);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not copy image", e);
        }
    }
}
