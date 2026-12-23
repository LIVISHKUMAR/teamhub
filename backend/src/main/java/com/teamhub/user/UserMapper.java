package com.teamhub.user;

import com.teamhub.role.Permission;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.stream.Collectors;

@Component
public class UserMapper {

    public UserDto toDto(User user) {
        if (user == null) {
            return null;
        }
        Set<String> perms = user.getRole() != null && user.getRole().getPermissions() != null
            ? user.getRole().getPermissions().stream().map(Permission::getName).collect(Collectors.toSet())
            : Set.of();

        return new UserDto(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            user.getRoleName(),
            perms,
            user.isActive(),
            user.getCreatedAt(),
            user.getUpdatedAt()
        );
    }
}
