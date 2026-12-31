package com.learnflow.backend.auth;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Reads the {@code Authorization: Bearer <jwt>} header, and if the token is valid, sets the
 * authenticated principal to the user id (a {@code Long}) so controllers can bind it with
 * {@code @AuthenticationPrincipal Long userId}. Invalid/missing tokens simply leave the security
 * context empty — {@code SecurityConfig} is what actually rejects unauthenticated requests.
 *
 * <p>The account is read on every request (one primary-key lookup), so locking or deleting it takes
 * effect at once instead of when its token expires.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain)
            throws ServletException, IOException {

        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring("Bearer ".length());
            jwtService
                    .parseUserId(token)
                    .flatMap(userRepository::findById)
                    .filter(user -> user.getLockedAt() == null)
                    .ifPresent(user -> {
                        var authentication =
                                new UsernamePasswordAuthenticationToken(
                                        user.getId(),
                                        null,
                                        user.isAdmin()
                                                ? AuthorityUtils.createAuthorityList("ROLE_ADMIN")
                                                : List.of());
                        SecurityContextHolder.getContext().setAuthentication(authentication);
                    });
        }

        filterChain.doFilter(request, response);
    }
}
