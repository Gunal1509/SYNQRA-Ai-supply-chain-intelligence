
package synqra.backend.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import synqra.backend.entity.Order;
import synqra.backend.entity.Shipment;
import synqra.backend.entity.User;
import synqra.backend.entity.OrderHistory;
import synqra.backend.entity.ShipmentHistory;

import synqra.backend.repository.OrderRepository;
import synqra.backend.repository.ShipmentRepository;
import synqra.backend.repository.OrderHistoryRepository;
import synqra.backend.repository.ShipmentHistoryRepository;
import synqra.backend.repository.UserRepository;

import java.util.List;
import java.util.Objects;

@Service
public class ShipmentService {

    private final ShipmentRepository shipmentRepository;
    private final OrderRepository orderRepository;
    private final OrderHistoryRepository orderHistoryRepository;
    private final ShipmentHistoryRepository shipmentHistoryRepository;
    private final UserRepository userRepository;
    private final ActivityLogService activityLogService;

    public ShipmentService(
            ShipmentRepository shipmentRepository,
            OrderRepository orderRepository,
            OrderHistoryRepository orderHistoryRepository,
            ShipmentHistoryRepository shipmentHistoryRepository,
            UserRepository userRepository,
            ActivityLogService activityLogService) {

        this.shipmentRepository = shipmentRepository;
        this.orderRepository = orderRepository;
        this.orderHistoryRepository = orderHistoryRepository;
        this.shipmentHistoryRepository = shipmentHistoryRepository;
        this.userRepository = userRepository;
        this.activityLogService = activityLogService;
    }

    // GET ALL SHIPMENTS
    public List<Shipment> getShipments() {
        return shipmentRepository.findAll();
    }

    // GET SHIPMENT BY ID
    public Shipment getShipmentById(Long id) {
        return shipmentRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Shipment not found"));
    }

    // CREATE SHIPMENT
    @Transactional
    public Shipment createShipment(
            Shipment shipment,
            String userEmail) {

        User actor = getActor(userEmail);

        if (shipment.getOrder() == null
                || shipment.getOrder().getId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Order ID is required");
        }

        Long orderId = shipment.getOrder().getId();

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Order not found"));

        if (order.getUser() == null) {
            throw new IllegalStateException(
                    "Cannot create shipment history for an order without an owner");
        }

        // Prevent a user from attaching a shipment to another user's order.
        if (!order.getUser().getId().equals(actor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to create a shipment for this order");
        }

        shipment.setOrder(order);

        String previousOrderStatus = order.getStatus();
        String newStatus = shipment.getStatus();

        // Update order status and record history if changed.
        if (!Objects.equals(previousOrderStatus, newStatus)) {

            order.setStatus(newStatus);
            orderRepository.save(order);

            saveOrderHistory(
                    order,
                    previousOrderStatus,
                    newStatus,
                    "Order status updated when shipment was created."
            );

            activityLogService.logActivity(
                    actor.getId(),
                    "STATUS_CHANGE",
                    "ORDER",
                    order.getId(),
                    "Order status changed from "
                            + previousOrderStatus + " to " + newStatus
                            + " through shipment creation."
            );
        }

        Shipment savedShipment =
                shipmentRepository.save(shipment);

        // Initial shipment history.
        saveShipmentHistory(
                savedShipment,
                null,
                savedShipment.getStatus(),
                "Shipment created."
        );

        // Activity log.
        activityLogService.logActivity(
                actor.getId(),
                "CREATE",
                "SHIPMENT",
                savedShipment.getId(),
                "Shipment created. Tracking number: "
                        + savedShipment.getTrackingNumber()
        );

        return savedShipment;
    }

    // GET SHIPMENT HISTORY
    public List<ShipmentHistory> getShipmentHistory(
            Long shipmentId,
            String userEmail) {

        Shipment shipment = shipmentRepository.findById(shipmentId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Shipment not found"));

        Order order = shipment.getOrder();

        if (order == null
                || order.getUser() == null
                || !order.getUser().getEmail().equals(userEmail)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to view this shipment history");
        }

        return shipmentHistoryRepository
                .findByShipmentIdAndUserIdOrderByUpdatedAtDesc(
                        shipmentId,
                        order.getUser().getId());
    }

    // UPDATE SHIPMENT
    @Transactional
    public Shipment updateShipment(
            Long id,
            Shipment shipment,
            String userEmail) {

        User actor = getActor(userEmail);

        Shipment existingShipment =
                shipmentRepository.findById(id)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Shipment not found"));

        if (shipment.getOrder() == null
                || shipment.getOrder().getId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Order ID is required");
        }

        Long orderId = shipment.getOrder().getId();

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Order not found"));

        if (order.getUser() == null) {
            throw new IllegalStateException(
                    "Cannot create history for an order without an owner");
        }

        // Restrict shipment updates to the authenticated owner.
        if (!order.getUser().getId().equals(actor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to update this shipment");
        }

        // Prevent moving a shipment to a different order.
        if (!Objects.equals(
                existingShipment.getOrder().getId(),
                order.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Changing the order assigned to a shipment is not allowed");
        }

        String previousShipmentStatus =
                existingShipment.getStatus();

        String newShipmentStatus =
                shipment.getStatus();

        String previousOrderStatus =
                order.getStatus();

        existingShipment.setTrackingNumber(
                shipment.getTrackingNumber());

        existingShipment.setCarrier(
                shipment.getCarrier());

        existingShipment.setStatus(newShipmentStatus);

        existingShipment.setExpectedDelivery(
                shipment.getExpectedDelivery());

        // Keep the existing order relationship.
        existingShipment.setOrder(order);

        boolean shipmentStatusChanged =
                !Objects.equals(
                        previousShipmentStatus,
                        newShipmentStatus);

        // Record shipment status history.
        if (shipmentStatusChanged) {

            saveShipmentHistory(
                    existingShipment,
                    previousShipmentStatus,
                    newShipmentStatus,
                    "Shipment status updated."
            );
        }

        boolean orderStatusChanged =
                !Objects.equals(
                        previousOrderStatus,
                        newShipmentStatus);

        // Synchronize order status.
        if (orderStatusChanged) {

            order.setStatus(newShipmentStatus);
            orderRepository.save(order);

            saveOrderHistory(
                    order,
                    previousOrderStatus,
                    newShipmentStatus,
                    "Order status updated through shipment."
            );
        }

        Shipment savedShipment =
                shipmentRepository.save(existingShipment);

        // General shipment update activity.
        activityLogService.logActivity(
                actor.getId(),
                "UPDATE",
                "SHIPMENT",
                savedShipment.getId(),
                "Shipment updated. Tracking number: "
                        + savedShipment.getTrackingNumber()
        );

        // Shipment status change activity.
        if (shipmentStatusChanged) {

            activityLogService.logActivity(
                    actor.getId(),
                    "STATUS_CHANGE",
                    "SHIPMENT",
                    savedShipment.getId(),
                    "Shipment status changed from "
                            + previousShipmentStatus
                            + " to "
                            + newShipmentStatus
            );
        }

        // Associated order status change activity.
        if (orderStatusChanged) {

            activityLogService.logActivity(
                    actor.getId(),
                    "STATUS_CHANGE",
                    "ORDER",
                    order.getId(),
                    "Order status changed from "
                            + previousOrderStatus
                            + " to "
                            + newShipmentStatus
                            + " through shipment update."
            );
        }

        return savedShipment;
    }

    // DELETE SHIPMENT
    @Transactional
    public void deleteShipment(
            Long id,
            String userEmail) {

        User actor = getActor(userEmail);

        Shipment existingShipment =
                shipmentRepository.findById(id)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Shipment not found"));

        Order order = existingShipment.getOrder();

        if (order == null
                || order.getUser() == null
                || !order.getUser().getId().equals(actor.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to delete this shipment");
        }

        String trackingNumber =
                existingShipment.getTrackingNumber();

        shipmentRepository.delete(existingShipment);

        activityLogService.logActivity(
                actor.getId(),
                "DELETE",
                "SHIPMENT",
                id,
                "Shipment deleted. Tracking number: "
                        + trackingNumber
        );
    }

    // GET AUTHENTICATED USER
    private User getActor(String userEmail) {

        return userRepository.findByEmail(userEmail)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"));
    }

    // SAVE ORDER HISTORY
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

    // SAVE SHIPMENT HISTORY
    private void saveShipmentHistory(
            Shipment shipment,
            String previousStatus,
            String newStatus,
            String remarks) {

        ShipmentHistory history = new ShipmentHistory();

        history.setShipmentId(shipment.getId());
        history.setUserId(
                shipment.getOrder().getUser().getId());

        history.setPreviousStatus(previousStatus);
        history.setNewStatus(newStatus);
        history.setRemarks(remarks);

        shipmentHistoryRepository.save(history);
    }
}
