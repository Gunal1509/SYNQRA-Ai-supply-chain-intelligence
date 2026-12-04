
package synqra.backend.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import synqra.backend.entity.Notification;
import synqra.backend.entity.User;

import synqra.backend.repository.NotificationRepository;
import synqra.backend.repository.UserRepository;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final ActivityLogService activityLogService;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository,
            ActivityLogService activityLogService) {

        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.activityLogService = activityLogService;
    }

    // CREATE AUTOMATIC NOTIFICATION
    public Notification createNotification(
            Long userId,
            String message,
            String type) {

        Notification notification = new Notification();

        notification.setUserId(userId);
        notification.setMessage(message);
        notification.setType(type);
        notification.setRead(false);

        return notificationRepository.save(notification);
    }

    // ADMIN SEND NOTIFICATION + ACTIVITY LOG
    @Transactional
    public Notification sendAdminNotification(
            Long userId,
            String message,
            String type) {

        User admin = getCurrentAdmin();

        User recipient = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Recipient user not found"));

        Notification notification = new Notification();

        notification.setUserId(recipient.getId());
        notification.setMessage(message);
        notification.setType(type);
        notification.setRead(false);

        Notification savedNotification =
                notificationRepository.save(notification);

        activityLogService.logActivity(
                admin.getId(),
                "SEND_NOTIFICATION",
                "NOTIFICATION",
                savedNotification.getId(),
                "Admin sent a notification to "
                        + recipient.getUsername()
                        + ": " + message
        );

        return savedNotification;
    }

    // GET NOTIFICATIONS
    public List<Notification> getNotifications(Long userId) {
        return notificationRepository
                .findByUserIdOrderByCreatedAtDesc(userId);
    }

    // GET UNREAD COUNT
    public long getUnreadCount(Long userId) {
        return notificationRepository
                .countByUserIdAndIsReadFalse(userId);
    }

    // MARK NOTIFICATION AS READ
    public Notification markAsRead(
            Long notificationId,
            Long userId) {

        Notification notification = notificationRepository
                .findById(notificationId)
                .orElseThrow(() ->
                        new RuntimeException("Notification not found"));

        if (!notification.getUserId().equals(userId)) {
            throw new RuntimeException(
                    "You cannot access another user's notification");
        }

        notification.setRead(true);

        return notificationRepository.save(notification);
    }

    // GET AUTHENTICATED ADMIN
    private User getCurrentAdmin() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required");
        }

        User admin = userRepository.findByEmail(
                authentication.getName()
        ).orElseThrow(() ->
                new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Admin not found"));

        if (!"ADMIN".equalsIgnoreCase(admin.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only administrators can send admin notifications");
        }

        return admin;
    }
}
