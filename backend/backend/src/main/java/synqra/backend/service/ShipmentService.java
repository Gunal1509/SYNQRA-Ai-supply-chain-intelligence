package synqra.backend.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


import synqra.backend.entity.Order;
import synqra.backend.entity.Shipment;
import synqra.backend.entity.OrderHistory;
import synqra.backend.entity.ShipmentHistory;

import synqra.backend.repository.OrderRepository;
import synqra.backend.repository.ShipmentRepository;
import synqra.backend.repository.OrderHistoryRepository;
import synqra.backend.repository.ShipmentHistoryRepository;

import java.util.List;
import java.util.Objects;

@Service
public class ShipmentService {

    private final ShipmentRepository shipmentRepository;
    private final OrderRepository orderRepository;
    private final OrderHistoryRepository orderHistoryRepository;
    private final ShipmentHistoryRepository shipmentHistoryRepository;

    public ShipmentService(
            ShipmentRepository shipmentRepository,
            OrderRepository orderRepository,
            OrderHistoryRepository orderHistoryRepository,
            ShipmentHistoryRepository shipmentHistoryRepository) {

        this.shipmentRepository = shipmentRepository;
        this.orderRepository = orderRepository;
        this.orderHistoryRepository = orderHistoryRepository;
        this.shipmentHistoryRepository = shipmentHistoryRepository;
    }

    public List<Shipment> getShipments() {
        return shipmentRepository.findAll();
    }

    public Shipment getShipmentById(Long id) {
        return shipmentRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Shipment not found"));
    }

    @Transactional
    public Shipment createShipment(Shipment shipment) {

        Long orderId = shipment.getOrder().getId();

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new RuntimeException("Order not found"));

        if (order.getUser() == null) {
            throw new IllegalStateException(
                    "Cannot create shipment history for an order without an owner"
            );
        }

        shipment.setOrder(order);

        String previousOrderStatus = order.getStatus();
        String newStatus = shipment.getStatus();

        // Update order status and record its history only if changed.
        if (!Objects.equals(previousOrderStatus, newStatus)) {

            order.setStatus(newStatus);
            orderRepository.save(order);

            saveOrderHistory(
                    order,
                    previousOrderStatus,
                    newStatus,
                    "Order status updated when shipment was created."
            );
        }

        Shipment savedShipment = shipmentRepository.save(shipment);

        // Record the initial shipment status.
        saveShipmentHistory(
                savedShipment,
                null,
                savedShipment.getStatus(),
                "Shipment created."
        );

        return savedShipment;
    }
    public List<ShipmentHistory> getShipmentHistory(
        Long shipmentId,
        String userEmail) {

    Shipment shipment = shipmentRepository.findById(shipmentId)
            .orElseThrow(() ->
                    new RuntimeException("Shipment not found"));

    Order order = shipment.getOrder();

    if (order == null
            || order.getUser() == null
            || !order.getUser().getEmail().equals(userEmail)) {

        throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.FORBIDDEN,
                "You are not authorized to view this shipment history");
    }

    return shipmentHistoryRepository
            .findByShipmentIdAndUserIdOrderByUpdatedAtDesc(
                    shipmentId,
                    order.getUser().getId());
}

    @Transactional
    public Shipment updateShipment(Long id, Shipment shipment) {

        Shipment existingShipment =
                shipmentRepository.findById(id)
                        .orElseThrow(() ->
                                new RuntimeException("Shipment not found"));

        Long orderId = shipment.getOrder().getId();

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new RuntimeException("Order not found"));

        if (order.getUser() == null) {
            throw new IllegalStateException(
                    "Cannot create history for an order without an owner"
            );
        }

        String previousShipmentStatus =
                existingShipment.getStatus();

        String newShipmentStatus = shipment.getStatus();

        String previousOrderStatus = order.getStatus();

        existingShipment.setTrackingNumber(
                shipment.getTrackingNumber());

        existingShipment.setCarrier(
                shipment.getCarrier());

        existingShipment.setStatus(newShipmentStatus);

        existingShipment.setExpectedDelivery(
                shipment.getExpectedDelivery());

        existingShipment.setOrder(order);

        // Record shipment status change.
        if (!Objects.equals(
                previousShipmentStatus,
                newShipmentStatus)) {

            saveShipmentHistory(
                    existingShipment,
                    previousShipmentStatus,
                    newShipmentStatus,
                    "Shipment status updated."
            );
        }

        // Record associated order status change.
        if (!Objects.equals(
                previousOrderStatus,
                newShipmentStatus)) {

            order.setStatus(newShipmentStatus);
            orderRepository.save(order);

            saveOrderHistory(
                    order,
                    previousOrderStatus,
                    newShipmentStatus,
                    "Order status updated through shipment."
            );
        }

        return shipmentRepository.save(existingShipment);
    }

    public void deleteShipment(Long id) {

        Shipment existingShipment =
                shipmentRepository.findById(id)
                        .orElseThrow(() ->
                                new RuntimeException("Shipment not found"));

        shipmentRepository.delete(existingShipment);
    }

    private void saveOrderHistory(
            Order order,
            String previousStatus,
            String newStatus,
            String remarks) {

        OrderHistory history = new OrderHistory();

        history.setOrderId(order.getId());
        history.setUserId(order.getUser().getId());
        history.setPreviousStatus(previousStatus);
        history.setNewStatus(newStatus);
        history.setRemarks(remarks);

        orderHistoryRepository.save(history);
    }

    private void saveShipmentHistory(
            Shipment shipment,
            String previousStatus,
            String newStatus,
            String remarks) {

        ShipmentHistory history = new ShipmentHistory();

        history.setShipmentId(shipment.getId());
        history.setUserId(shipment.getOrder().getUser().getId());
        history.setPreviousStatus(previousStatus);
        history.setNewStatus(newStatus);
        history.setRemarks(remarks);

        shipmentHistoryRepository.save(history);
    }
}