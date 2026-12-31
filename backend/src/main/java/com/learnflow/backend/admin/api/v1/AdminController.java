package com.learnflow.backend.admin.api.v1;

import com.learnflow.backend.admin.AdminService;
import com.learnflow.backend.admin.AdminUserFilter;
import com.learnflow.backend.admin.dto.request.GrantProRequest;
import com.learnflow.backend.admin.dto.response.AdminStatsResponse;
import com.learnflow.backend.admin.dto.response.AdminUserResponse;
import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.common.web.PageResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Admins only: {@code SecurityConfig} answers 403 to everyone else. */
@RestController
@RequestMapping(ApiPaths.V1.Admin.BASE)
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping(ApiPaths.V1.Admin.STATS)
    public AdminStatsResponse stats() {
        return adminService.stats();
    }

    @GetMapping(ApiPaths.V1.Admin.USERS)
    public PageResponse<AdminUserResponse> users(
            @RequestParam(defaultValue = "") String query,
            @RequestParam(defaultValue = "ALL") AdminUserFilter filter,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.users(query, filter, page, size);
    }

    @PostMapping(ApiPaths.V1.Admin.LOCK)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void lock(@AuthenticationPrincipal Long adminId, @PathVariable Long userId) {
        adminService.lock(adminId, userId);
    }

    @PostMapping(ApiPaths.V1.Admin.UNLOCK)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unlock(@AuthenticationPrincipal Long adminId, @PathVariable Long userId) {
        adminService.unlock(adminId, userId);
    }

    @DeleteMapping(ApiPaths.V1.Admin.USER)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Long adminId, @PathVariable Long userId) {
        adminService.delete(adminId, userId);
    }

    @PostMapping(ApiPaths.V1.Admin.PRO)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void grantPro(
            @AuthenticationPrincipal Long adminId,
            @PathVariable Long userId,
            @Valid @RequestBody GrantProRequest request) {
        adminService.grantPro(adminId, userId, request);
    }
}
