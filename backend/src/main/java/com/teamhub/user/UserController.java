package com.teamhub.user;

import com.teamhub.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@Tag(name = "Users", description = "User management and assignment lookup endpoints")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    @Operation(summary = "Create a new user with selected role (requires USER_MANAGE)")
    public ResponseEntity<UserDto> createUser(@Valid @RequestBody CreateUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createUser(request));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    @Operation(summary = "List all users (requires USER_MANAGE)")
    public List<UserDto> getAllUsers() {
        return userService.getAllUsers();
    }

    @GetMapping("/assignable")
    @Operation(summary = "List active users available for task assignment")
    public List<UserDto> getAssignableUsers() {
        return userService.getAssignableUsers();
    }

    @GetMapping("/team")
    @Operation(summary = "List team members with real task workload metrics")
    public List<TeamMemberDto> getTeamMembers() {
        return userService.getTeamMembersWithWorkload();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get user details by ID")
    public UserDto getUserById(@PathVariable UUID id, @CurrentUser User currentUser) {
        return userService.getUserById(id, currentUser);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    @Operation(summary = "Update user role, name, or active status (requires USER_MANAGE)")
    public UserDto updateUser(@PathVariable UUID id, @Valid @RequestBody UpdateUserRequest request) {
        return userService.updateUser(id, request);
    }
}
