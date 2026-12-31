package com.learnflow.backend.admin;

import com.learnflow.backend.admin.dto.request.GrantProRequest;
import com.learnflow.backend.admin.dto.response.AdminStatsResponse;
import com.learnflow.backend.admin.dto.response.AdminUserResponse;
import com.learnflow.backend.auth.AuthService;
import com.learnflow.backend.billing.BillingService;
import com.learnflow.backend.common.web.PageResponse;
import java.time.Clock;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The owner's site (D126): numbers, accounts and Pro. Every change is logged with who made it. */
@Service
@Transactional
public class AdminService {

    private static final Logger log = LoggerFactory.getLogger(AdminService.class);

    static final int MAX_PAGE_SIZE = 100;

    private final AdminReportRepository reports;
    private final AuthService authService;
    private final BillingService billingService;
    private final Clock clock;

    public AdminService(
            AdminReportRepository reports,
            AuthService authService,
            BillingService billingService,
            Clock clock) {
        this.reports = reports;
        this.authService = authService;
        this.billingService = billingService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public AdminStatsResponse stats() {
        Instant now = Instant.now(clock);
        return new AdminStatsResponse(
                reports.totals(now),
                reports.days(now),
                reports.learners(now),
                reports.months(now),
                reports.languages(),
                reports.retention(now),
                reports.payments());
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminUserResponse> users(
            String query, AdminUserFilter filter, int page, int size) {
        Instant now = Instant.now(clock);
        PageRequest request = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, MAX_PAGE_SIZE));
        String text = query.strip();
        return PageResponse.from(
                new PageImpl<>(
                        reports.users(
                                now, text, filter, request.getPageSize(), request.getOffset()),
                        request,
                        reports.countUsers(now, text, filter)));
    }

    public void lock(Long adminId, Long userId) {
        authService.lockAccount(userId);
        log.info("Admin {} locked user {}", adminId, userId);
    }

    public void unlock(Long adminId, Long userId) {
        authService.unlockAccount(userId);
        log.info("Admin {} unlocked user {}", adminId, userId);
    }

    public void delete(Long adminId, Long userId) {
        authService.eraseAccount(userId);
        log.info("Admin {} deleted user {}", adminId, userId);
    }

    public void grantPro(Long adminId, Long userId, GrantProRequest request) {
        authService.me(userId); // 404 for an unknown account
        billingService.grantPro(
                userId, request.months(), request.amountVnd(), request.reference().strip());
        log.info("Admin {} gave user {} Pro for {} months", adminId, userId, request.months());
    }
}
