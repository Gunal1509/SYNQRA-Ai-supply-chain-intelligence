package synqra.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import synqra.backend.entity.Order;

import java.util.List;

// This repository handles database operations for the orders table.
// Spring Data JPA automatically creates SQL queries from method names.
public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    long countByStatus(String status);

    // Finds all orders belonging to a specific supplier using the supplier's ID.
    List<Order> findBySupplier_Id(Long supplierId);
}
