package com.sehatguard.familyhealth;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private final BroadcastReceiver screenLock = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) {
                getBridge().getWebView().evaluateJavascript(
                    "window.dispatchEvent(new Event('sehatguard-screen-off'))", null);
            } else if (Intent.ACTION_USER_PRESENT.equals(intent.getAction())) {
                getBridge().getWebView().evaluateJavascript(
                    "window.dispatchEvent(new Event('sehatguard-device-unlocked'))", null);
            }
        }
    };

    @Override
    public void onCreate(Bundle state) {
        registerPlugin(DeviceUnlock.class);
        registerPlugin(CloudBackup.class);
        registerPlugin(DriveSync.class);
        super.onCreate(state);
        IntentFilter filter = new IntentFilter(Intent.ACTION_SCREEN_OFF);
        filter.addAction(Intent.ACTION_USER_PRESENT);
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            registerReceiver(screenLock, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(screenLock, filter);
        }
    }

    private boolean backPending;

    @Override
    public void onBackPressed() {
        if (backPending) return;
        backPending = true;
        getBridge().getWebView().evaluateJavascript("window.lifeCareBack?.() === true", handled -> {
            if ("true".equals(handled) || isFinishing()) {
                backPending = false;
                return;
            }
            new android.app.AlertDialog.Builder(this)
                .setTitle("Exit Life Care?")
                .setNegativeButton("No", null)
                .setPositiveButton("Yes", (dialog, which) -> finish())
                .setOnDismissListener(dialog -> backPending = false)
                .show();
        });
    }

    @Override
    public void onDestroy() {
        unregisterReceiver(screenLock);
        super.onDestroy();
    }
}
