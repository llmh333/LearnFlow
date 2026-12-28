package com.learnflow.backend.auth.dto.request;

import jakarta.validation.constraints.NotBlank;

/** The password again: a borrowed, unlocked phone must not be enough to erase an account. */
public record DeleteAccountRequest(@NotBlank String password) {}
