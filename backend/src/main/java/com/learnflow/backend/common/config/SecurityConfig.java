package com.learnflow.backend.common.config;

import com.learnflow.backend.auth.JwtAuthenticationFilter;
import com.learnflow.backend.auth.LoginRateLimitFilter;
import com.learnflow.backend.common.web.ApiPaths;
import jakarta.servlet.DispatcherType;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * Stateless JWT auth: register, login, refresh, logout, health and the licence page are public; the
 * admin API needs an admin's Bearer access token, everything else any valid one.
 */
@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter,
            ObjectProvider<LoginRateLimitFilter> loginRateLimitFilter)
            throws Exception {
        http.csrf(csrf -> csrf.disable())
                .sessionManagement(
                        session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth ->
                        // An SSE reply finishes on an async dispatch of a request that was
                        // already authorized; re-checking it there fails (no JWT is re-read) and
                        // cuts the stream off after the reply was sent.
                        auth.dispatcherTypeMatchers(DispatcherType.ASYNC)
                                .permitAll()
                                .requestMatchers(
                                        ApiPaths.V1.Auth.BASE + ApiPaths.V1.Auth.REGISTER,
                                        ApiPaths.V1.Auth.BASE + ApiPaths.V1.Auth.LOGIN,
                                        // Authenticated by the refresh cookie, not a Bearer token.
                                        ApiPaths.V1.Auth.BASE + ApiPaths.V1.Auth.REFRESH,
                                        ApiPaths.V1.Auth.BASE + ApiPaths.V1.Auth.LOGOUT,
                                        ApiPaths.V1.Auth.BASE
                                                + ApiPaths.V1.Auth.PASSWORD_RESET_REQUEST,
                                        ApiPaths.V1.Auth.BASE
                                                + ApiPaths.V1.Auth.PASSWORD_RESET_VERIFY,
                                        ApiPaths.V1.Auth.BASE
                                                + ApiPaths.V1.Auth.PASSWORD_RESET_CONFIRM,
                                        ApiPaths.V1.Health.BASE)
                                .permitAll()
                                .requestMatchers(ApiPaths.V1.Admin.BASE + "/**")
                                .hasRole("ADMIN")
                                .anyRequest()
                                .authenticated())
                .exceptionHandling(ex ->
                        ex.authenticationEntryPoint(
                                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                                // The default forwards to /error, which answers 401.
                                .accessDeniedHandler((request, response, denied) ->
                                        response.setStatus(HttpStatus.FORBIDDEN.value())))
                .addFilterBefore(
                        jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        loginRateLimitFilter.ifAvailable(
                filter -> http.addFilterBefore(filter, UsernamePasswordAuthenticationFilter.class));
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
