package com.teamhub.user;

import com.teamhub.common.ConflictException;
import com.teamhub.common.ForbiddenException;
import com.teamhub.common.ResourceNotFoundException;
import com.teamhub.role.RoleEntity;
import com.teamhub.role.RoleRepository;
import com.teamhub.task.Task;
import com.teamhub.task.TaskRepository;
import com.teamhub.task.TaskStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserMapper userMapper;
    private final TaskRepository taskRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            UserMapper userMapper,
            TaskRepository taskRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.userMapper = userMapper;
        this.taskRepository = taskRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserDto createUser(CreateUserRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists");
        }

        RoleEntity role = (request.role() != null && !request.role().isBlank())
            ? roleRepository.findByNameIgnoreCase(request.role().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + request.role()))
            : roleRepository.findByIsDefaultTrue()
                .or(() -> roleRepository.findByNameIgnoreCase("USER"))
                .orElseThrow(() -> new ResourceNotFoundException("Default role not configured"));

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(role);
        user.setActive(true);

        return userMapper.toDto(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public List<TeamMemberDto> getTeamMembersWithWorkload() {
        List<Task> allTasks = taskRepository.findAll();
        return userRepository.findAllByOrderByCreatedAtDesc()
            .stream()
            .map(u -> {
                long assigned = allTasks.stream()
                    .filter(t -> t.getAssignedTo() != null && t.getAssignedTo().getId().equals(u.getId()))
                    .count();
                long completed = allTasks.stream()
                    .filter(t -> t.getAssignedTo() != null && t.getAssignedTo().getId().equals(u.getId())
                        && t.getStatus() == TaskStatus.COMPLETED)
                    .count();
                long openOrInProgress = assigned - completed;
                int workload = assigned == 0 ? 0 : (int) Math.min(100, Math.round((openOrInProgress * 100.0) / Math.max(assigned, 5)));
                return new TeamMemberDto(
                    u.getId(),
                    u.getFullName(),
                    u.getEmail(),
                    u.getRoleName(),
                    u.isActive(),
                    assigned,
                    completed,
                    workload,
                    u.getCreatedAt()
                );
            })
            .toList();
    }

    @Transactional(readOnly = true)
    public List<UserDto> getAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc()
            .stream()
            .map(userMapper::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<UserDto> getAssignableUsers() {
        return userRepository.findByActiveTrueOrderByFullNameAsc()
            .stream()
            .map(userMapper::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public UserDto getUserById(UUID id, User currentUser) {
        if (!currentUser.hasPermission("USER_MANAGE") && !currentUser.getId().equals(id)) {
            throw new ForbiddenException("You are not authorized to view this user profile");
        }
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        return userMapper.toDto(user);
    }

    @Transactional
    public UserDto updateUser(UUID id, UpdateUserRequest request) {
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        if (request.role() != null && !request.role().isBlank()) {
            RoleEntity role = roleRepository.findByNameIgnoreCase(request.role().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + request.role()));
            user.setRole(role);
        }
        if (request.active() != null) {
            user.setActive(request.active());
        }

        User saved = userRepository.save(user);
        return userMapper.toDto(saved);
    }
}
