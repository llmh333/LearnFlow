package com.learnflow.backend.push.engine;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.interfaces.ECPublicKey;
import java.util.Base64;
import org.junit.jupiter.api.Test;

class WebPushEncryptionTest {

    private static final String BROWSER_KEY =
            "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String OUR_KEY =
            "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";

    private static byte[] decode(String text) {
        return Base64.getUrlDecoder().decode(text);
    }

    /** The worked example of RFC 8291 section 5: same inputs, byte-identical message. */
    @Test
    void encryptsTheExampleOfTheRfc() {
        KeyPair ours =
                new KeyPair(
                        EcKeys.publicKey(decode(OUR_KEY)),
                        EcKeys.privateKey(decode("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw")));

        byte[] message =
                WebPushEncryption.encrypt(
                        "When I grow up, I want to be a watermelon"
                                .getBytes(StandardCharsets.US_ASCII),
                        EcKeys.publicKey(decode(BROWSER_KEY)),
                        decode("BTBZMqHH6r4Tts7J_aSIgg"),
                        ours,
                        decode("DGv6ra1nlYgDCS1FRnbzlw"));

        assertThat(Base64.getUrlEncoder().withoutPadding().encodeToString(message))
                .isEqualTo(
                        "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27ml"
                            + "mlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPT"
                            + "pK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
    }

    @Test
    void keysSurviveARoundTrip() {
        for (int i = 0; i < 200; i++) { // enough to meet coordinates with leading zeros
            byte[] point = EcKeys.encode((ECPublicKey) EcKeys.generate().getPublic());
            assertThat(EcKeys.encode(EcKeys.publicKey(point))).isEqualTo(point);
        }
    }

    @Test
    void refusesAPointOffTheCurve() {
        byte[] point = decode(BROWSER_KEY);
        point[64] ^= 1;

        assertThatThrownBy(() -> EcKeys.publicKey(point))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> EcKeys.publicKey(new byte[10]))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
