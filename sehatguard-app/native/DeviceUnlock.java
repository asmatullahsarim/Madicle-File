package com.sehatguard.familyhealth;

import android.app.KeyguardManager;
import android.content.SharedPreferences;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "DeviceUnlock")
public class DeviceUnlock extends Plugin {
    private static final String ALIAS = "sehatguard.device.unlock.v1";
    private boolean busy;

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences("device_unlock", 0);
    }

    private KeyStore keys() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        return store;
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject result = new JSObject();
        KeyguardManager guard = getContext().getSystemService(KeyguardManager.class);
        result.put("available", Build.VERSION.SDK_INT >= 30 && guard != null && guard.isDeviceSecure());
        result.put("enabled", prefs().contains("encrypted") && prefs().contains("iv"));
        call.resolve(result);
    }

    @PluginMethod
    public void disable(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (busy) { call.reject("Authentication already in progress"); return; }
            try {
                keys().deleteEntry(ALIAS);
                if (!prefs().edit().clear().commit()) throw new IllegalStateException();
                call.resolve();
            } catch (Exception e) { call.reject("Could not disable device unlock"); }
        });
    }

    @PluginMethod
    public void enable(PluginCall call) { authenticate(call, true); }

    @PluginMethod
    public void unlock(PluginCall call) { authenticate(call, false); }

    private void authenticate(PluginCall call, boolean setup) {
        if (Build.VERSION.SDK_INT < 30) { call.reject("Android 11 or later required"); return; }
        getActivity().runOnUiThread(() -> {
            if (busy) { call.reject("Authentication already in progress"); return; }
            busy = true;
            try {
                KeyStore store = keys();
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                String secret = setup ? call.getString("secret") : null;
                if (setup) {
                    if (secret == null || secret.isEmpty()) throw new IllegalArgumentException();
                    if (prefs().contains("encrypted")) throw new IllegalStateException();
                    KeyGenerator generator = KeyGenerator.getInstance("AES", "AndroidKeyStore");
                    generator.init(new KeyGenParameterSpec.Builder(ALIAS,
                        KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                        .setUserAuthenticationRequired(true)
                        .setUserAuthenticationParameters(0,
                            KeyProperties.AUTH_BIOMETRIC_STRONG | KeyProperties.AUTH_DEVICE_CREDENTIAL)
                        .build());
                    cipher.init(Cipher.ENCRYPT_MODE, generator.generateKey());
                } else {
                    SecretKey key = (SecretKey) store.getKey(ALIAS, null);
                    cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128,
                        Base64.decode(prefs().getString("iv", ""), Base64.NO_WRAP)));
                }

                BiometricPrompt prompt = new BiometricPrompt.Builder(getActivity())
                    .setTitle(setup ? "Enable SehatGuard device unlock" : "Unlock SehatGuard")
                    .setAllowedAuthenticators(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG
                        | android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                    .build();
                prompt.authenticate(new BiometricPrompt.CryptoObject(cipher), new CancellationSignal(),
                    getActivity().getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationError(int code, CharSequence message) {
                            busy = false;
                            call.reject("Device authentication was not completed");
                        }

                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            busy = false;
                            try {
                                Cipher authenticated = result.getCryptoObject().getCipher();
                                if (setup) {
                                    byte[] encrypted = authenticated.doFinal(secret.getBytes(StandardCharsets.UTF_8));
                                    if (!prefs().edit()
                                        .putString("encrypted", Base64.encodeToString(encrypted, Base64.NO_WRAP))
                                        .putString("iv", Base64.encodeToString(authenticated.getIV(), Base64.NO_WRAP))
                                        .commit()) throw new IllegalStateException();
                                    call.resolve();
                                } else {
                                    byte[] encrypted = Base64.decode(prefs().getString("encrypted", ""), Base64.NO_WRAP);
                                    JSObject response = new JSObject();
                                    response.put("secret", new String(authenticated.doFinal(encrypted), StandardCharsets.UTF_8));
                                    call.resolve(response);
                                }
                            } catch (Exception e) { call.reject("Use the vault passphrase to recover access"); }
                        }
                    });
            } catch (Exception e) {
                busy = false;
                call.reject("Device unlock unavailable. Use the vault passphrase.");
            }
        });
    }
}
