package com.sehatguard.familyhealth;

import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import com.google.android.gms.auth.api.identity.*;
import com.google.android.gms.common.api.Scope;
import java.net.HttpURLConnection;
import java.net.URL;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.UUID;
import org.json.JSONObject;

@CapacitorPlugin(name = "DriveSync")
public class DriveSync extends Plugin {
    private static final String SCOPE = "https://www.googleapis.com/auth/drive.appdata";
    private static final String API = "https://www.googleapis.com/drive/v3/files";
    private String token;

    @PluginMethod public void connect(PluginCall call) {
        AuthorizationRequest request = AuthorizationRequest.builder()
            .setRequestedScopes(Collections.singletonList(new Scope(SCOPE))).build();
        Identity.getAuthorizationClient(getActivity()).authorize(request)
            .addOnSuccessListener(result -> {
                if (result.hasResolution()) {
                    if (Boolean.TRUE.equals(call.getBoolean("silent"))) {
                        call.reject("Reconnect Google Drive to continue sync");
                        return;
                    }
                    Intent intent = new Intent(getContext(), DriveConsentActivity.class);
                    intent.putExtra("consent", result.getPendingIntent());
                    startActivityForResult(call, intent, "consentFinished");
                } else finishAuthorization(call, result);
            })
            .addOnFailureListener(error -> call.reject("Google Drive authorization failed"));
    }

    @ActivityCallback private void consentFinished(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK) {
            call.reject("Google Drive consent cancelled");
            return;
        }
        try {
            finishAuthorization(call, Identity.getAuthorizationClient(getActivity())
                .getAuthorizationResultFromIntent(result.getData()));
        } catch (Exception error) { call.reject("Google Drive authorization failed"); }
    }

    private void finishAuthorization(PluginCall call, AuthorizationResult result) {
        token = result.getAccessToken();
        if (token == null || token.isEmpty()) call.reject("Google Drive access unavailable");
        else call.resolve();
    }

    @PluginMethod public void disconnect(PluginCall call) {
        token = null;
        call.resolve();
    }

    @PluginMethod public void upload(PluginCall call) {
        String backup = call.getString("backup");
        if (backup == null) { call.reject("No backup to sync"); return; }
        execute(call, session -> {
            String boundary = UUID.randomUUID().toString();
            String metadata = "{\"name\":\"Life Care encrypted backup\",\"parents\":[\"appDataFolder\"]}";
            String body = "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
                metadata + "\r\n--" + boundary +
                "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + backup +
                "\r\n--" + boundary + "--\r\n";
            request(session,"https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id",
                "multipart/related; boundary=" + boundary, body);
            return new JSObject();
        });
    }

    @PluginMethod public void latest(PluginCall call) {
        execute(call, session -> {
            String response = request(session, API + "?spaces=appDataFolder&orderBy=modifiedTime%20desc&pageSize=1&fields=files(id)", null, null);
            var files = new JSONObject(response).getJSONArray("files");
            JSObject out = new JSObject();
            if (files.length() > 0) {
                String id = files.getJSONObject(0).getString("id");
                if (!id.matches("[A-Za-z0-9_-]+")) throw new IllegalArgumentException();
                out.put("backup", request(session, API + "/" + id + "?alt=media", null, null));
            }
            return out;
        });
    }

    private interface DriveOperation { JSObject run(String session) throws Exception; }

    private void execute(PluginCall call, DriveOperation operation) {
        String session = token;
        if (session == null) { call.reject("Connect Google Drive first"); return; }
        new Thread(() -> {
            try { call.resolve(operation.run(session)); }
            catch (Exception error) { call.reject("Google Drive request failed"); }
        }).start();
    }

    private String request(String session, String url, String type, String body) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        try {
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(30000);
            connection.setRequestProperty("Authorization", "Bearer " + session);
            if (body != null) {
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                connection.setRequestMethod("POST");
                connection.setDoOutput(true);
                connection.setRequestProperty("Content-Type", type);
                connection.setFixedLengthStreamingMode(bytes.length);
                try (OutputStream out = connection.getOutputStream()) { out.write(bytes); }
            }
            int status = connection.getResponseCode();
            if (status < 200 || status >= 300) throw new IllegalStateException();
            try (InputStream in = connection.getInputStream(); java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192];
                int read;
                while ((read = in.read(buffer)) != -1) {
                    if (out.size() + read > 64 * 1024 * 1024) throw new IllegalStateException();
                    out.write(buffer, 0, read);
                }
                return new String(out.toByteArray(), StandardCharsets.UTF_8);
            }
        } finally { connection.disconnect(); }
    }
}
