package com.teamhub.auth;

import com.teamhub.user.UserDto;

public record AuthResponse(
    String accessToken,
    String refreshToken,
    String tokenType,
    UserDto user
) {
}
