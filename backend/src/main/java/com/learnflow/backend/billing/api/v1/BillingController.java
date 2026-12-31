package com.learnflow.backend.billing.api.v1;

import com.learnflow.backend.billing.BillingService;
import com.learnflow.backend.billing.dto.response.PlanResponse;
import com.learnflow.backend.common.web.ApiPaths;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Billing.BASE)
public class BillingController {

    private final BillingService billingService;

    public BillingController(BillingService billingService) {
        this.billingService = billingService;
    }

    @GetMapping(ApiPaths.V1.Billing.PLAN)
    public PlanResponse plan(@AuthenticationPrincipal Long userId) {
        return billingService.plan(userId);
    }
}
