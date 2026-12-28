package synqra.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import synqra.backend.entity.Shipment;

import java.util.List;

// This repository handles database operations for the shipments table.
// It uses Spring Data JPA derived queries to fetch shipment records.
public interface ShipmentRepository extends JpaRepository<Shipment, Long> {

    boolean existsByOrder_Id(Long orderId);

    long countByStatus(String status);

    // Finds all shipments linked to orders of a specific supplier.
    // Spring Data JPA navigates Shipment -> Order -> Supplier -> id.
    List<Shipment> findByOrder_Supplier_Id(Long supplierId);
}