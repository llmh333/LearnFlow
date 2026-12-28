package com.learnflow.backend.push;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.learnflow.backend.common.error.BadRequestException;
import com.learnflow.backend.push.WebPushClient.Outcome;
import com.learnflow.backend.push.domain.PushSubscription;
import com.learnflow.backend.push.dto.request.SubscribePushRequest;
import java.net.URI;
import java.net.http.HttpRequest;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.ObjectMapper;

class PushServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-28T13:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final String ENDPOINT = "https://fcm.googleapis.com/fcm/send/abc";
    // The key pairs of the RFC 8291 example, not real ones.
    private static final String P256DH =
            "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String AUTH = "BTBZMqHH6r4Tts7J_aSIgg";
    private static final String SERVER_PUBLIC =
            "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
    private static final String SERVER_PRIVATE = "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw";

    private final PushSubscriptionRepository repository = mock(PushSubscriptionRepository.class);
    private final WebPushClient client = mock(WebPushClient.class);
    private final PushService service =
            new PushService(repository, client, new ObjectMapper(), CLOCK);

    private static PushSubscription browser(Long userId, String endpoint) {
        return new PushSubscription(userId, endpoint, P256DH, AUTH, NOW);
    }

    @ParameterizedTest
    @ValueSource(
            strings = {
                "https://fcm.googleapis.com/fcm/send/abc",
                "https://updates.push.services.mozilla.com/wpush/v2/abc",
                "https://web.push.apple.com/abc",
                "https://sg2p.notify.windows.com/w/?token=abc"
            })
    void acceptsTheKnownPushServices(String endpoint) {
        assertThat(PushService.isPushService(endpoint)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(
            strings = {
                "http://fcm.googleapis.com/x",
                "https://localhost/x",
                "https://169.254.169.254/latest/meta-data",
                "https://fcm.googleapis.com.evil.example/x",
                "https://fcm.googleapis.com:8080/x",
                "https://user@fcm.googleapis.com/x",
                "https://evilpush.apple.com/x",
                "not a url"
            })
    void refusesAnyOtherAddress(String endpoint) {
        assertThat(PushService.isPushService(endpoint)).isFalse();
        assertThatThrownBy(() ->
                        service.subscribe(1L, new SubscribePushRequest(endpoint, P256DH, AUTH)))
                .isInstanceOfSatisfying(
                        BadRequestException.class,
                        e -> assertThat(e.getErrors()).containsKey("endpoint"));
        verify(repository, never()).save(any());
    }

    @Test
    void refusesKeysThatCannotEncrypt() {
        assertThatThrownBy(() ->
                        service.subscribe(1L, new SubscribePushRequest(ENDPOINT, "AAAA", AUTH)))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() ->
                        service.subscribe(1L, new SubscribePushRequest(ENDPOINT, P256DH, "AAAA")))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void aBrowserThatChangesAccountMovesToTheNewOne() {
        PushSubscription known = browser(1L, ENDPOINT);
        when(repository.findByEndpoint(ENDPOINT)).thenReturn(Optional.of(known));

        service.subscribe(2L, new SubscribePushRequest(ENDPOINT, P256DH, AUTH));

        assertThat(known.getUserId()).isEqualTo(2L);
        verify(repository, never()).save(any());
    }

    @Test
    void theOldestBrowserMakesRoomForASixth() {
        List<PushSubscription> five =
                IntStream.range(0, 5).mapToObj(i -> browser(1L, ENDPOINT + i)).toList();
        when(repository.findByUserIdOrderByCreatedAtAsc(1L)).thenReturn(five);

        service.subscribe(1L, new SubscribePushRequest(ENDPOINT, P256DH, AUTH));

        verify(repository).deleteAll(five.subList(0, 1));
        verify(repository).save(any());
    }

    @Test
    void sendForgetsBrowsersThatUnsubscribed() {
        PushSubscription gone = browser(1L, ENDPOINT + 1);
        PushSubscription alive = browser(1L, ENDPOINT + 2);
        when(repository.findByUserIdOrderByCreatedAtAsc(1L)).thenReturn(List.of(gone, alive));
        when(client.send(eq(gone), any())).thenReturn(Outcome.GONE);
        when(client.send(eq(alive), any())).thenReturn(Outcome.SENT);

        assertThat(service.send(1L, new PushMessage("t", "b", "/today"))).isTrue();

        verify(repository).delete(gone);
        verify(repository, never()).delete(alive);
    }

    @Test
    void withoutKeysPushIsOff() {
        WebPushClient off = new WebPushClient("", "", "", CLOCK);

        assertThat(off.publicKey()).isNull();
        assertThat(off.send(browser(1L, ENDPOINT), new byte[0])).isEqualTo(Outcome.FAILED);
        assertThat(service.subscribedUserIds()).isEmpty();
    }

    @Test
    void theRequestIsSignedForThePushService() {
        WebPushClient on =
                new WebPushClient(
                        SERVER_PUBLIC, SERVER_PRIVATE, "https://learnflow.example", CLOCK);

        HttpRequest request =
                on.request(
                        URI.create(ENDPOINT),
                        browser(1L, ENDPOINT),
                        "{}".getBytes(StandardCharsets.UTF_8));

        assertThat(request.headers().firstValue("Content-Encoding")).contains("aes128gcm");
        assertThat(request.headers().firstValue("TTL")).contains("14400");
        String authorization = request.headers().firstValue("Authorization").orElseThrow();
        assertThat(authorization).startsWith("vapid t=").endsWith(", k=" + SERVER_PUBLIC);
        String claims =
                new String(
                        Base64.getUrlDecoder().decode(authorization.split("\\.")[1]),
                        StandardCharsets.UTF_8);
        assertThat(claims)
                .contains("\"aud\":\"https://fcm.googleapis.com\"")
                .contains("\"sub\":\"https://learnflow.example\"")
                .contains("\"exp\":" + NOW.plusSeconds(12 * 3600).getEpochSecond());
    }
}
