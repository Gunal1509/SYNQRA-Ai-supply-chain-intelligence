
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

import java.time.LocalDate;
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

        if (!order.getUser().getId().equals(actor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to create a shipment for this order");
        }

        shipment.setOrder(order);

        // Record actual delivery date when already delivered.
        if (isDelivered(shipment.getStatus())) {
            if (shipment.getActualDeliveryDate() == null) {
                shipment.setActualDeliveryDate(LocalDate.now());
            }
        } else {
            shipment.setActualDeliveryDate(null);
        }

        String previousOrderStatus = order.getStatus();
        String newStatus = shipment.getStatus();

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

        saveShipmentHistory(
                savedShipment,
                null,
                savedShipment.getStatus(),
                "Shipment created."
        );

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

        if (!order.getUser().getId().equals(actor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to update this shipment");
        }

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

        // Update shipment fields.
        existingShipment.setTrackingNumber(
                shipment.getTrackingNumber());

        existingShipment.setCarrier(
                shipment.getCarrier());

        existingShipment.setStatus(newShipmentStatus);

        existingShipment.setExpectedDelivery(
                shipment.getExpectedDelivery());

        existingShipment.setOrder(order);

        // Maintain actual delivery date consistently.
        if (isDelivered(newShipmentStatus)) {

            if (shipment.getActualDeliveryDate() != null) {
                // Accept a supplied historical delivery date.
                existingShipment.setActualDeliveryDate(
                        shipment.getActualDeliveryDate());

            } else if (!isDelivered(previousShipmentStatus)) {
                // Newly delivered shipment.
                existingShipment.setActualDeliveryDate(
                        LocalDate.now());
            }

            // If already delivered and no new date was supplied,
            // preserve its existing actual delivery date.

        } else {
            existingShipment.setActualDeliveryDate(null);
        }

        boolean shipmentStatusChanged =
                !Objects.equals(
                        previousShipmentStatus,
                        newShipmentStatus);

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

        activityLogService.logActivity(
                actor.getId(),
                "UPDATE",
                "SHIPMENT",
                savedShipment.getId(),
                "Shipment updated. Tracking number: "
                        + savedShipment.getTrackingNumber()
        );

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

    // CHECK DELIVERED STATUS
    private boolean isDelivered(String status) {
        return status != null
                && "DELIVERED".equalsIgnoreCase(status.trim());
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
