package synqra.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import synqra.backend.entity.ShipmentHistory;

import java.util.List;

public interface ShipmentHistoryRepository
        extends JpaRepository<ShipmentHistory, Long> {

    List<ShipmentHistory>
    findByShipmentIdAndUserIdOrderByUpdatedAtDesc(
            Long shipmentId,
            Long userId
    );
}