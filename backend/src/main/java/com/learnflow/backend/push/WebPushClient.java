package com.learnflow.backend.push;

import com.learnflow.backend.push.domain.PushSubscription;
import com.learnflow.backend.push.engine.EcKeys;
import com.learnflow.backend.push.engine.WebPushEncryption;
import io.jsonwebtoken.Jwts;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.SecureRandom;
import java.security.interfaces.ECPrivateKey;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Sends one encrypted message to a browser's push service, signed with the server's VAPID key (RFC
 * 8292). Without keys push is off. Written on the JDK: the common Java library brings BouncyCastle
 * and a second HTTP client for the same 100 lines (D105).
 */
@Component
public class WebPushClient {

    /** What the push service said: {@code GONE} means the browser unsubscribed for good. */
    public enum Outcome {
        SENT,
        GONE,
        FAILED
    }

    private static final Logger log = LoggerFactory.getLogger(WebPushClient.class);

    private static final Duration TIMEOUT = Duration.ofSeconds(10);

    /** RFC 8292 allows 24 h at most. */
    private static final Duration TOKEN_TTL = Duration.ofHours(12);

    /** A reminder the phone could not show within this time is no longer worth showing. */
    private static final Duration MESSAGE_TTL = Duration.ofHours(4);

    private final String publicKey;
    private final ECPrivateKey privateKey;
    private final String subject;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();
    private final HttpClient http =
            HttpClient.newBuilder()
                    .connectTimeout(TIMEOUT)
                    .followRedirects(HttpClient.Redirect.NEVER)
                    .build();

    public WebPushClient(
            @Value("${app.push.public-key:}") String publicKey,
            @Value("${app.push.private-key:}") String privateKey,
            @Value("${app.push.subject:}") String subject,
            Clock clock) {
        boolean configured = !publicKey.isBlank() && !privateKey.isBlank() && !subject.isBlank();
        if (configured) {
            // Fail at start-up, not at the first reminder, if a key was pasted wrong.
            EcKeys.publicKey(Base64.getUrlDecoder().decode(publicKey.strip()));
        }
        this.publicKey = configured ? publicKey.strip() : null;
        this.privateKey =
                configured
                        ? EcKeys.privateKey(Base64.getUrlDecoder().decode(privateKey.strip()))
                        : null;
        this.subject = subject;
        this.clock = clock;
    }

    /** The key browsers subscribe with, or null when push is off. */
    public String publicKey() {
        return publicKey;
    }

    public Outcome send(PushSubscription to, byte[] payload) {
        if (publicKey == null) {
            return Outcome.FAILED;
        }
        URI endpoint = URI.create(to.getEndpoint());
        try {
            HttpResponse<Void> response =
                    http.send(
                            request(endpoint, to, payload), HttpResponse.BodyHandlers.discarding());
            int status = response.statusCode();
            if (status == 404 || status == 410) {
                return Outcome.GONE;
            }
            if (status / 100 != 2) {
                log.warn("Push service {} answered {}", endpoint.getHost(), status);
                return Outcome.FAILED;
            }
            return Outcome.SENT;
        } catch (IOException e) {
            log.warn("Push service {} unreachable: {}", endpoint.getHost(), e.toString());
            return Outcome.FAILED;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Outcome.FAILED;
        }
    }

    HttpRequest request(URI endpoint, PushSubscription to, byte[] payload) {
        byte[] salt = new byte[WebPushEncryption.SALT_BYTES];
        random.nextBytes(salt);
        byte[] body =
                WebPushEncryption.encrypt(
                        payload,
                        EcKeys.publicKey(Base64.getUrlDecoder().decode(to.getP256dh())),
                        Base64.getUrlDecoder().decode(to.getAuth()),
                        EcKeys.generate(),
                        salt);
        return HttpRequest.newBuilder(endpoint)
                .timeout(TIMEOUT)
                .header("TTL", String.valueOf(MESSAGE_TTL.toSeconds()))
                .header("Content-Encoding", "aes128gcm")
                .header("Content-Type", "application/octet-stream")
                .header("Authorization", "vapid t=" + token(endpoint) + ", k=" + publicKey)
                .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                .build();
    }

    private String token(URI endpoint) {
        return Jwts.builder()
                // A plain string: the default "aud" array is refused by some push services.
                .audience()
                .single(endpoint.getScheme() + "://" + endpoint.getAuthority())
                .expiration(Date.from(Instant.now(clock).plus(TOKEN_TTL)))
                .subject(subject)
                .signWith(privateKey, Jwts.SIG.ES256)
                .compact();
    }
}
