package synqra.backend.service;

import org.springframework.stereotype.Service;
import synqra.backend.dto.SupplierPerformanceDto;
import synqra.backend.entity.Order;
import synqra.backend.entity.Shipment;
import synqra.backend.entity.Supplier;
import synqra.backend.exception.ResourceNotFoundException;
import synqra.backend.repository.OrderRepository;
import synqra.backend.repository.ShipmentRepository;
import synqra.backend.repository.SupplierRepository;

import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

// This service collects historical order and shipment records from PostgreSQL
// to calculate performance metrics independently for each supplier.
// These metrics will later be exported as a dataset for Machine Learning.
@Service
public class SupplierPerformanceService {

    private final SupplierRepository supplierRepository;
    private final OrderRepository orderRepository;
    private final ShipmentRepository shipmentRepository;

    // Constructor dependency injection: Spring automatically provides the repositories.
    public SupplierPerformanceService(
            SupplierRepository supplierRepository,
            OrderRepository orderRepository,
            ShipmentRepository shipmentRepository) {
        this.supplierRepository = supplierRepository;
        this.orderRepository = orderRepository;
        this.shipmentRepository = shipmentRepository;
    }

    // Calculates historical performance metrics for every supplier in the database.
    public List<SupplierPerformanceDto> getAllSupplierPerformances() {
        List<Supplier> suppliers = supplierRepository.findAll();
        List<SupplierPerformanceDto> results = new ArrayList<>();

        for (Supplier supplier : suppliers) {
            results.add(calculateMetricsForSupplier(supplier));
        }

        return results;
    }

    // Calculates historical performance metrics for one specific supplier by ID.
    public SupplierPerformanceDto getSupplierPerformanceById(Long supplierId) {
        Supplier supplier = supplierRepository.findById(supplierId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Supplier not found with id: " + supplierId));

        return calculateMetricsForSupplier(supplier);
    }

    // Core calculation method using simple loops and date comparisons.
    private SupplierPerformanceDto calculateMetricsForSupplier(Supplier supplier) {
        List<Order> orders = orderRepository.findBySupplier_Id(supplier.getId());
        List<Shipment> shipments = shipmentRepository.findByOrder_Supplier_Id(supplier.getId());

        long totalOrders = orders.size();
        long completedOrders = 0;
        long cancelledOrders = 0;

        // Count completed ("DELIVERED") and cancelled ("CANCELLED") orders safely.
        for (Order order : orders) {
            String status = order.getStatus();
            if (status != null) {
                if ("DELIVERED".equalsIgnoreCase(status.trim())) {
                    completedOrders++;
                } else if ("CANCELLED".equalsIgnoreCase(status.trim())) {
                    cancelledOrders++;
                }
            }
        }

        long onTimeDeliveries = 0;
        long delayedShipments = 0;
        long missingDeliveryDateShipments = 0;
        long totalDelayDays = 0;

        // Check each shipment's expected vs actual delivery date.
        // Missing dates are tracked separately and NOT counted as on-time or delayed.
        for (Shipment shipment : shipments) {
            if (shipment.getExpectedDelivery() == null || shipment.getActualDeliveryDate() == null) {
                missingDeliveryDateShipments++;
                continue;
            }

            long daysDifference = ChronoUnit.DAYS.between(
                    shipment.getExpectedDelivery(),
                    shipment.getActualDeliveryDate()
            );

            if (daysDifference > 0) {
                delayedShipments++;
                totalDelayDays += daysDifference;
            } else {
                // Delivered on or before the expected date -> 0 delay days.
                onTimeDeliveries++;
            }
        }

        long measurableDeliveries = onTimeDeliveries + delayedShipments;

        double onTimeDeliveryRate = 0.0;
        double averageDeliveryDelayDays = 0.0;

        if (measurableDeliveries > 0) {
            onTimeDeliveryRate = roundTwoDecimals(
                    ((double) onTimeDeliveries / measurableDeliveries) * 100.0
            );
            averageDeliveryDelayDays = roundTwoDecimals(
                    (double) totalDelayDays / measurableDeliveries
            );
        }

        double reliabilityScore = calculateReliabilityScore(
                totalOrders,
                cancelledOrders,
                measurableDeliveries,
                onTimeDeliveryRate
        );

        SupplierPerformanceDto dto = new SupplierPerformanceDto();
        dto.setSupplierId(supplier.getId());
        dto.setSupplierName(supplier.getName());
        dto.setSupplierStatus(supplier.getStatus());
        dto.setStoredReliabilityScore(supplier.getReliabilityScore());
        dto.setTotalOrders(totalOrders);
        dto.setCompletedOrders(completedOrders);
        dto.setDelayedShipments(delayedShipments);
        dto.setOnTimeDeliveries(onTimeDeliveries);
        dto.setMissingDeliveryDateShipments(missingDeliveryDateShipments);
        dto.setCancelledOrders(cancelledOrders);
        dto.setOnTimeDeliveryRate(onTimeDeliveryRate);
        dto.setAverageDeliveryDelayDays(averageDeliveryDelayDays);
        dto.setReliabilityScore(reliabilityScore);

        return dto;
    }

    // Calculates a simple rule-based reliability score (0 to 100):
    // 70% weight from on-time delivery rate + 30% weight from non-cancelled order rate.
    // Returns 0.0 when there are no orders or no measurable deliveries yet.
    private double calculateReliabilityScore(
            long totalOrders,
            long cancelledOrders,
            long measurableDeliveries,
            double onTimeDeliveryRate) {

        if (totalOrders == 0 || measurableDeliveries == 0) {
            return 0.0;
        }

        double nonCancelledRate = ((double) (totalOrders - cancelledOrders) / totalOrders) * 100.0;
        double score = (onTimeDeliveryRate * 0.7) + (nonCancelledRate * 0.3);

        // Keep the score safely within 0.0 to 100.0.
        if (score < 0.0) {
            score = 0.0;
        } else if (score > 100.0) {
            score = 100.0;
        }

        return roundTwoDecimals(score);
    }

    // Helper method to round floating-point numbers to 2 decimal places.
    private double roundTwoDecimals(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
