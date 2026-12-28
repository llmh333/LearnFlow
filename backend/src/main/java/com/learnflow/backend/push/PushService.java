package com.learnflow.backend.push;

import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.push.domain.PushSubscription;
import com.learnflow.backend.push.dto.request.SubscribePushRequest;
import com.learnflow.backend.push.dto.response.PushConfigResponse;
import com.learnflow.backend.push.engine.EcKeys;
import com.learnflow.backend.push.engine.WebPushEncryption;
import java.net.URI;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

/** Browsers that show study reminders, and sending a message to all of a learner's browsers. */
@Service
public class PushService {

    /** A phone, a tablet and a few computers; the oldest makes room for the next one. */
    static final int MAX_BROWSERS = 5;

    /**
     * The push services of Chrome/Edge/Samsung, Firefox, Safari and old Edge. The endpoint comes
     * from the client and the server posts to it, so any other host is refused.
     */
    private static final List<String> PUSH_HOSTS =
            List.of(
                    "fcm.googleapis.com",
                    ".push.services.mozilla.com",
                    ".push.apple.com",
                    ".notify.windows.com");

    private final PushSubscriptionRepository repository;
    private final WebPushClient client;
    private final ObjectMapper json;
    private final Clock clock;

    public PushService(
            PushSubscriptionRepository repository,
            WebPushClient client,
            ObjectMapper json,
            Clock clock) {
        this.repository = repository;
        this.client = client;
        this.json = json;
        this.clock = clock;
    }

    public PushConfigResponse config() {
        return new PushConfigResponse(client.publicKey());
    }

    @Transactional
    public void subscribe(Long userId, SubscribePushRequest request) {
        validate(request);
        Instant now = Instant.now(clock);
        PushSubscription known = repository.findByEndpoint(request.endpoint()).orElse(null);
        if (known != null) {
            known.assign(userId, request.p256dh(), request.auth(), now);
            return;
        }
        List<PushSubscription> mine = repository.findByUserIdOrderByCreatedAtAsc(userId);
        if (mine.size() >= MAX_BROWSERS) {
            repository.deleteAll(mine.subList(0, mine.size() - MAX_BROWSERS + 1));
        }
        repository.save(
                new PushSubscription(
                        userId, request.endpoint(), request.p256dh(), request.auth(), now));
    }

    @Transactional
    public void unsubscribe(Long userId, String endpoint) {
        repository.deleteByUserIdAndEndpoint(userId, endpoint);
    }

    /** Learners with at least one browser; empty while push is off. */
    @Transactional(readOnly = true)
    public Set<Long> subscribedUserIds() {
        return client.publicKey() == null ? Set.of() : repository.findSubscribedUserIds();
    }

    /**
     * Sends to every browser of the learner and forgets the ones that unsubscribed; true if at
     * least one push service accepted it. Not transactional: it waits on the network.
     */
    public boolean send(Long userId, PushMessage message) {
        byte[] payload = json.writeValueAsBytes(message);
        boolean sent = false;
        for (PushSubscription browser : repository.findByUserIdOrderByCreatedAtAsc(userId)) {
            switch (client.send(browser, payload)) {
                case SENT -> sent = true;
                case GONE -> repository.delete(browser);
                case FAILED -> {}
            }
        }
        return sent;
    }

    private static void validate(SubscribePushRequest request) {
        if (!isPushService(request.endpoint())) {
            throw new BadRequestException("endpoint", "must be a known browser push service");
        }
        try {
            EcKeys.publicKey(Base64.getUrlDecoder().decode(request.p256dh()));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("p256dh", "must be a P-256 public key");
        }
        try {
            if (Base64.getUrlDecoder().decode(request.auth()).length
                    != WebPushEncryption.AUTH_BYTES) {
                throw new IllegalArgumentException();
            }
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("auth", "must be 16 bytes");
        }
    }

    static boolean isPushService(String endpoint) {
        URI uri;
        try {
            uri = URI.create(endpoint);
        } catch (IllegalArgumentException e) {
            return false;
        }
        String host = uri.getHost();
        return "https".equals(uri.getScheme())
                && host != null
                && uri.getPort() == -1
                && uri.getUserInfo() == null
                && PUSH_HOSTS.stream()
                        .anyMatch(h -> h.startsWith(".") ? host.endsWith(h) : host.equals(h));
    }
}
