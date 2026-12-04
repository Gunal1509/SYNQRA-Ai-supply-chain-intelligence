package synqra.backend.service;

import synqra.backend.dto.ActivityLogResponse;
import synqra.backend.entity.ActivityLog;
import synqra.backend.entity.User;
import synqra.backend.repository.ActivityLogRepository;
import synqra.backend.repository.UserRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;
    private final UserRepository userRepository;

    public ActivityLogService(
            ActivityLogRepository activityLogRepository,
            UserRepository userRepository) {
        this.activityLogRepository = activityLogRepository;
        this.userRepository = userRepository;
    }

    public ActivityLog logActivity(
            Long userId,
            String action,
            String entityType,
            Long entityId,
            String description) {

        ActivityLog log = new ActivityLog();
        log.setUserId(userId);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setDescription(description);

        return activityLogRepository.save(log);
    }

    public Page<ActivityLogResponse> getActivityLogs(
            Long userId,
            String action,
            LocalDate startDate,
            LocalDate endDate,
            int page,
            int size) {

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "timestamp")
        );

        Specification<ActivityLog> specification =
                (root, query, cb) -> cb.conjunction();

        if (userId != null) {
            specification = specification.and(
                    (root, query, cb) ->
                            cb.equal(root.get("userId"), userId)
            );
        }

        if (action != null && !action.isBlank()) {
            specification = specification.and(
                    (root, query, cb) ->
                            cb.equal(root.get("action"), action)
            );
        }

        if (startDate != null) {
            LocalDateTime start = startDate.atStartOfDay();

            specification = specification.and(
                    (root, query, cb) ->
                            cb.greaterThanOrEqualTo(
                                    root.get("timestamp"), start)
            );
        }

        if (endDate != null) {
            LocalDateTime end = endDate.plusDays(1).atStartOfDay();

            specification = specification.and(
                    (root, query, cb) ->
                            cb.lessThan(root.get("timestamp"), end)
            );
        }

        return activityLogRepository
                .findAll(specification, pageable)
                .map(this::convertToResponse);
    }

    public Page<ActivityLogResponse> getActivityLogsByUser(
            Long userId, int page, int size) {

        return getActivityLogs(
                userId, null, null, null, page, size
        );
    }

    private ActivityLogResponse convertToResponse(ActivityLog log) {

        String username = "Unknown";

        if (log.getUserId() != null) {
            username = userRepository.findById(log.getUserId())
                    .map(User::getUsername)
                    .orElse("Unknown");
        }

        return new ActivityLogResponse(
                log.getId(),
                log.getUserId(),
                username,
                log.getAction(),
                log.getEntityType(),
                log.getEntityId(),
                log.getDescription(),
                log.getTimestamp()
        );
    }
}