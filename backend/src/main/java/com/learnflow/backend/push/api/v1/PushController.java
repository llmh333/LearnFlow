package com.learnflow.backend.push.api.v1;

import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.push.PushService;
import com.learnflow.backend.push.dto.request.SubscribePushRequest;
import com.learnflow.backend.push.dto.request.UnsubscribePushRequest;
import com.learnflow.backend.push.dto.response.PushConfigResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Push.BASE)
public class PushController {

    private final PushService pushService;

    public PushController(PushService pushService) {
        this.pushService = pushService;
    }

    @GetMapping
    public PushConfigResponse config() {
        return pushService.config();
    }

    @PostMapping(ApiPaths.V1.Push.SUBSCRIBE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void subscribe(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody SubscribePushRequest request) {
        pushService.subscribe(userId, request);
    }

    /** A POST, not DELETE with a query: the endpoint is a secret and must stay out of URLs. */
    @PostMapping(ApiPaths.V1.Push.UNSUBSCRIBE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unsubscribe(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody UnsubscribePushRequest request) {
        pushService.unsubscribe(userId, request.endpoint());
    }
}
