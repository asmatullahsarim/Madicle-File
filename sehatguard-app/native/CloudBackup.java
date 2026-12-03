package com.sehatguard.familyhealth;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "CloudBackup")
public class CloudBackup extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        String backup = call.getString("backup");
        if (backup == null || backup.isEmpty()) {
            call.reject("No encrypted backup available");
            return;
        }
        Intent picker = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json")
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "Life-Care.sgbackup"));
        startActivityForResult(call, picker, "destinationPicked");
    }

    @ActivityCallback
    private void destinationPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        Uri destination = data == null ? null : data.getData();
        if (result.getResultCode() != Activity.RESULT_OK || destination == null) {
            JSObject response = new JSObject();
            response.put("saved", false);
            call.resolve(response);
            return;
        }
        if (!"content".equals(destination.getScheme())) {
            call.reject("Unsupported backup destination");
            return;
        }
        new Thread(() -> {
            try {
                try (OutputStream out = getContext().getContentResolver().openOutputStream(destination, "wt")) {
                    if (out == null) throw new IllegalStateException("Cannot open destination");
                    out.write(call.getString("backup").getBytes(StandardCharsets.UTF_8));
                }
                JSObject response = new JSObject();
                response.put("saved", true);
                call.resolve(response);
            } catch (Exception e) {
                call.reject("Could not write the encrypted backup");
            }
        }).start();
    }
}
