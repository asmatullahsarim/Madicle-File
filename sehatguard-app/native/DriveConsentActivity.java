package com.sehatguard.familyhealth;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Bundle;

public class DriveConsentActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null) return;
        try {
            PendingIntent consent = getIntent().getParcelableExtra("consent");
            startIntentSenderForResult(consent.getIntentSender(), 1, null, 0, 0, 0);
        } catch (Exception error) { finish(); }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        setResult(result, data);
        finish();
    }
}
