
package synqra.backend.controller;

import synqra.backend.entity.Notification;
import synqra.backend.entity.User;
import synqra.backend.repository.UserRepository;
import synqra.backend.service.NotificationService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "http://localhost:5173")
public class NotificationController {

    private final NotificationService notificationService;
    private final UserRepository userRepository;

    public NotificationController(
            NotificationService notificationService,
            UserRepository userRepository) {

        this.notificationService = notificationService;
        this.userRepository = userRepository;
    }

    // GET LOGGED-IN USER NOTIFICATIONS
    @GetMapping("/user/{userId}")
    public List<Notification> getNotifications(
            @PathVariable Long userId,
            Authentication authentication) {

        User user = getLoggedInUser(authentication);

        if (!user.getId().equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot access another user's notifications");
        }

        return notificationService.getNotifications(userId);
    }

    // GET UNREAD COUNT
    @GetMapping("/unread-count")
    public Map<String, Long> getUnreadCount(
            Authentication authentication) {

        User user = getLoggedInUser(authentication);

        long count =
                notificationService.getUnreadCount(user.getId());

        return Map.of("unreadCount", count);
    }

    // MARK NOTIFICATION AS READ
    @PutMapping("/{id}/read")
    public Notification markAsRead(
            @PathVariable Long id,
            Authentication authentication) {

        User user = getLoggedInUser(authentication);

        return notificationService.markAsRead(
                id,
                user.getId());
    }

    // ADMIN SEND NOTIFICATION
    @PostMapping("/admin/send")
    public ResponseEntity<Notification> sendAdminNotification(
            @RequestBody Map<String, Object> request,
            Authentication authentication) {

        User admin = getLoggedInUser(authentication);

        if (!"ADMIN".equalsIgnoreCase(admin.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only administrators can send notifications");
        }

        Object userIdValue = request.get("userId");
        Object messageValue = request.get("message");
        Object typeValue = request.get("type");

        if (userIdValue == null
                || messageValue == null
                || typeValue == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "userId, message and type are required");
        }

        Long userId;

        try {
            userId = Long.valueOf(userIdValue.toString());
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid userId");
        }

        String message = messageValue.toString().trim();
        String type = typeValue.toString().trim();

        if (message.isEmpty() || type.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Message and type cannot be empty");
        }

        Notification notification =
                notificationService.sendAdminNotification(
                        userId,
                        message,
                        type
                );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(notification);
    }

    // GET LOGGED-IN USER
    private User getLoggedInUser(Authentication authentication) {

        if (authentication == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please log in");
        }

        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"));
    }
}
