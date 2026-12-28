package com.learnflow.backend.push.engine;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.interfaces.ECPublicKey;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Encrypts one push message for one browser (RFC 8291, content encoding {@code aes128gcm} of RFC
 * 8188), so the push service in between cannot read it. Pure: the caller supplies the one-time key
 * pair and salt.
 */
public final class WebPushEncryption {

    public static final int SALT_BYTES = 16;
    public static final int AUTH_BYTES = 16;

    private static final int RECORD_SIZE = 4096;

    /** Push services must accept 4096 bytes in all; ours stay far below. */
    static final int MAX_PLAINTEXT = 3000;

    private WebPushEncryption() {}

    public static byte[] encrypt(
            byte[] plaintext,
            ECPublicKey browserKey,
            byte[] authSecret,
            KeyPair oneTime,
            byte[] salt) {
        if (plaintext.length > MAX_PLAINTEXT) {
            throw new IllegalArgumentException("Push message too long: " + plaintext.length);
        }
        try {
            KeyAgreement agreement = KeyAgreement.getInstance("ECDH");
            agreement.init(oneTime.getPrivate());
            agreement.doPhase(browserKey, true);
            byte[] shared = agreement.generateSecret();

            byte[] ourKey = EcKeys.encode((ECPublicKey) oneTime.getPublic());
            byte[] keyInfo = concat(ascii("WebPush: info\0"), EcKeys.encode(browserKey), ourKey);
            byte[] input = hkdf(authSecret, shared, keyInfo, 32);
            byte[] key = hkdf(salt, input, ascii("Content-Encoding: aes128gcm\0"), 16);
            byte[] nonce = hkdf(salt, input, ascii("Content-Encoding: nonce\0"), 12);

            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(
                    Cipher.ENCRYPT_MODE,
                    new SecretKeySpec(key, "AES"),
                    new GCMParameterSpec(128, nonce));
            // 0x02 marks the last (here: only) record.
            byte[] encrypted = cipher.doFinal(concat(plaintext, new byte[] {2}));

            return ByteBuffer.allocate(SALT_BYTES + 4 + 1 + ourKey.length + encrypted.length)
                    .put(salt)
                    .putInt(RECORD_SIZE)
                    .put((byte) ourKey.length)
                    .put(ourKey)
                    .put(encrypted)
                    .array();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Cannot encrypt a push message", e);
        }
    }

    /** HKDF-SHA256 (RFC 5869) for outputs of at most one hash block. */
    private static byte[] hkdf(byte[] salt, byte[] input, byte[] info, int length)
            throws GeneralSecurityException {
        byte[] pseudoRandomKey = hmac(salt, input);
        return Arrays.copyOf(hmac(pseudoRandomKey, concat(info, new byte[] {1})), length);
    }

    private static byte[] hmac(byte[] key, byte[] data) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        return mac.doFinal(data);
    }

    private static byte[] ascii(String text) {
        return text.getBytes(StandardCharsets.US_ASCII);
    }

    private static byte[] concat(byte[]... parts) {
        ByteBuffer buffer = ByteBuffer.allocate(Arrays.stream(parts).mapToInt(p -> p.length).sum());
        for (byte[] part : parts) {
            buffer.put(part);
        }
        return buffer.array();
    }
}
