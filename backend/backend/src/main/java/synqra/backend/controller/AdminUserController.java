
package synqra.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import synqra.backend.entity.User;
import synqra.backend.repository.UserRepository;
import synqra.backend.service.ActivityLogService;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final UserRepository userRepository;
    private final ActivityLogService activityLogService;

    public AdminUserController(
            UserRepository userRepository,
            ActivityLogService activityLogService) {

        this.userRepository = userRepository;
        this.activityLogService = activityLogService;
    }

    // GET ALL USERS + ACTIVITY LOG
    @GetMapping
    public ResponseEntity<List<User>> getAllUsers(
            Authentication authentication) {

        User admin = getAdmin(authentication.getName());

        List<User> users = userRepository.findAll();

        activityLogService.logActivity(
                admin.getId(),
                "VIEW",
                "USER",
                null,
                "Admin viewed the user list."
        );

        return ResponseEntity.ok(users);
    }

    // ACTIVATE / DEACTIVATE USER + ACTIVITY LOG
    @PutMapping("/{id}/status")
    @Transactional
    public ResponseEntity<?> updateUserStatus(
            @PathVariable Long id,
            @RequestParam boolean active,
            Authentication authentication) {

        User admin = getAdmin(authentication.getName());

        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"));

        boolean previousStatus = user.isActive();

        user.setActive(active);

        userRepository.save(user);

        String action = active ? "ACTIVATE" : "DEACTIVATE";

        String description = active
                ? "Admin activated user: " + user.getUsername()
                : "Admin deactivated user: " + user.getUsername();

        activityLogService.logActivity(
                admin.getId(),
                action,
                "USER",
                user.getId(),
                description
        );

        return ResponseEntity.ok(
                active
                        ? "User activated successfully"
                        : "User deactivated successfully"
        );
    }

    // DELETE USER + ACTIVITY LOG
    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> deleteUser(
            @PathVariable Long id,
            Authentication authentication) {

        User admin = getAdmin(authentication.getName());

        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"));

        String username = user.getUsername();
        Long deletedUserId = user.getId();

        userRepository.delete(user);

        activityLogService.logActivity(
                admin.getId(),
                "DELETE",
                "USER",
                deletedUserId,
                "Admin deleted user: " + username
        );

        return ResponseEntity.ok(
                "User deleted successfully"
        );
    }

    // GET AUTHENTICATED ADMIN
    private User getAdmin(String email) {

        User admin = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Admin not found"));

        if (!"ADMIN".equalsIgnoreCase(admin.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only administrators can perform this action");
        }

        return admin;
    }
}
