package com.teamhub.role;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RoleRepository extends JpaRepository<RoleEntity, UUID> {
    Optional<RoleEntity> findByNameIgnoreCase(String name);
    Optional<RoleEntity> findByIsDefaultTrue();
    boolean existsByNameIgnoreCase(String name);
    List<RoleEntity> findAllByOrderByNameAsc();
}
