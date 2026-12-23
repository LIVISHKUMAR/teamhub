package com.teamhub.role;

import com.teamhub.common.BadRequestException;
import com.teamhub.common.ConflictException;
import com.teamhub.common.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class RoleService {

    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;

    public RoleService(RoleRepository roleRepository, PermissionRepository permissionRepository) {
        this.roleRepository = roleRepository;
        this.permissionRepository = permissionRepository;
    }

    @Transactional(readOnly = true)
    public List<PermissionDto> getAllPermissions() {
        return permissionRepository.findAllByOrderByNameAsc()
            .stream()
            .map(p -> new PermissionDto(p.getId(), p.getName(), p.getDescription()))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<RoleDto> getAllRoles() {
        return roleRepository.findAllByOrderByNameAsc()
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    public RoleDto createRole(CreateRoleRequest request) {
        String normalizedName = request.name().trim().toUpperCase().replaceAll("\\s+", "_");
        if (roleRepository.existsByNameIgnoreCase(normalizedName)) {
            throw new ConflictException("Role already exists: " + normalizedName);
        }

        RoleEntity role = new RoleEntity();
        role.setName(normalizedName);
        role.setDescription(request.description() != null ? request.description().trim() : null);
        role.setSystemRole(false);
        role.setPermissions(resolvePermissions(request.permissions()));

        if (request.isDefault()) {
            clearDefaultFlags();
            role.setDefault(true);
        }

        return toDto(roleRepository.save(role));
    }

    @Transactional
    public RoleDto updateRole(UUID id, UpdateRoleRequest request) {
        RoleEntity role = roleRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Role not found with id: " + id));

        if (request.description() != null) {
            role.setDescription(request.description().trim());
        }
        if (request.permissions() != null) {
            role.setPermissions(resolvePermissions(request.permissions()));
        }
        if (Boolean.TRUE.equals(request.isDefault())) {
            clearDefaultFlags();
            role.setDefault(true);
        } else if (Boolean.FALSE.equals(request.isDefault()) && role.isDefault()) {
            throw new BadRequestException("Another role must be set as default before unsetting the current default role");
        }

        return toDto(roleRepository.save(role));
    }

    @Transactional
    public void deleteRole(UUID id) {
        RoleEntity role = roleRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Role not found with id: " + id));
        if (role.isSystemRole()) {
            throw new BadRequestException("System roles cannot be deleted");
        }
        if (role.isDefault()) {
            throw new BadRequestException("Cannot delete the active default registration role");
        }
        roleRepository.delete(role);
    }

    private void clearDefaultFlags() {
        roleRepository.findByIsDefaultTrue().ifPresent(existing -> {
            existing.setDefault(false);
            roleRepository.save(existing);
        });
    }

    private Set<Permission> resolvePermissions(Set<String> names) {
        if (names == null || names.isEmpty()) {
            return new HashSet<>();
        }
        Set<Permission> result = new HashSet<>();
        for (String name : names) {
            Permission perm = permissionRepository.findByNameIgnoreCase(name.trim())
                .orElseThrow(() -> new BadRequestException("Unknown permission: " + name));
            result.add(perm);
        }
        return result;
    }

    private RoleDto toDto(RoleEntity role) {
        Set<String> permNames = role.getPermissions().stream()
            .map(Permission::getName)
            .collect(Collectors.toSet());
        return new RoleDto(
            role.getId(),
            role.getName(),
            role.getDescription(),
            role.isDefault(),
            role.isSystemRole(),
            permNames
        );
    }
}
