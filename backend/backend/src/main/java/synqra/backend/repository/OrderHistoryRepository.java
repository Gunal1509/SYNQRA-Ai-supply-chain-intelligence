package synqra.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import synqra.backend.entity.OrderHistory;

import java.util.List;

public interface OrderHistoryRepository
        extends JpaRepository<OrderHistory, Long> {

    List<OrderHistory>
    findByOrderIdAndUserIdOrderByUpdatedAtDesc(
            Long orderId,
            Long userId
    );
}