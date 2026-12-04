
package synqra.backend.service;

import synqra.backend.entity.Order;
import synqra.backend.entity.Supplier;
import synqra.backend.entity.User;
import synqra.backend.entity.OrderHistory;

import synqra.backend.repository.OrderRepository;
import synqra.backend.repository.ShipmentRepository;
import synqra.backend.repository.SupplierRepository;
import synqra.backend.repository.UserRepository;
import synqra.backend.repository.OrderHistoryRepository;

import synqra.backend.exception.ResourceNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.data.domain.Page;

import java.util.Set;
import java.util.List;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final SupplierRepository supplierRepository;
    private final ShipmentRepository shipmentRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final OrderHistoryRepository orderHistoryRepository;
    private final ActivityLogService activityLogService;

    public OrderService(
            OrderRepository orderRepository,
            SupplierRepository supplierRepository,
            ShipmentRepository shipmentRepository,
            UserRepository userRepository,
            NotificationService notificationService,
            OrderHistoryRepository orderHistoryRepository,
            ActivityLogService activityLogService) {

        this.orderRepository = orderRepository;
        this.supplierRepository = supplierRepository;
        this.shipmentRepository = shipmentRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.orderHistoryRepository = orderHistoryRepository;
        this.activityLogService = activityLogService;
    }

    // GET ALL ORDERS
    public List<Order> getOrders() {
        return orderRepository.findAll();
    }

    // PAGINATED ORDERS
    public Page<Order> getOrdersPaged(
            int page,
            int size,
            String search,
            String status,
            String sortBy,
            String direction) {

        page = Math.max(page, 0);

        if (!List.of(5, 10, 20).contains(size)) {
            size = 10;
        }

        Set<String> allowedSortFields =
                Set.of("id", "order", "status");

        if (sortBy == null || !allowedSortFields.contains(sortBy)) {
            sortBy = "id";
        }

        Sort.Direction sortDirection =
                "desc".equalsIgnoreCase(direction)
                        ? Sort.Direction.DESC
                        : Sort.Direction.ASC;

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(sortDirection, sortBy)
        );

        Specification<Order> specification = (root, query, cb) -> {

            var predicate = cb.conjunction();

            if (search != null && !search.trim().isEmpty()) {

                String keyword =
                        "%" + search.trim().toLowerCase() + "%";

                var searchPredicate = cb.like(
                        cb.lower(root.get("order").as(String.class)),
                        keyword
                );

                try {
                    Long orderId = Long.parseLong(search.trim());

                    searchPredicate = cb.or(
                            searchPredicate,
                            cb.equal(root.get("id"), orderId)
                    );

                } catch (NumberFormatException ignored) {
                }

                predicate = cb.and(predicate, searchPredicate);
            }

            if (status != null
                    && !status.isBlank()
                    && !"ALL".equalsIgnoreCase(status)) {

                predicate = cb.and(
                        predicate,
                        cb.equal(
                                cb.lower(root.get("status")),
                                status.trim().toLowerCase()
                        )
                );
            }

            return predicate;
        };

        return orderRepository.findAll(specification, pageable);
    }

    // GET ORDER HISTORY
    public List<OrderHistory> getOrderHistory(
            Long orderId,
            String userEmail) {

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Order not found"
                        ));

        if (order.getUser() == null
                || !order.getUser().getEmail().equals(userEmail)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to view this order history"
            );
        }

        return orderHistoryRepository
                .findByOrderIdAndUserIdOrderByUpdatedAtDesc(
                        orderId,
                        order.getUser().getId()
                );
    }

    // CREATE ORDER + NOTIFICATION + ACTIVITY LOG
    @Transactional
    public Order addOrders(
            Order order,
            Long supplierId,
            String userEmail) {

        Supplier supplier = supplierRepository.findById(supplierId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Supplier not found"
                        ));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"
                        ));

        if (!user.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Your account is inactive"
            );
        }

        order.setSupplier(supplier);
        order.setUser(user);
        order.setStatus("INCOMPLETE");

        Order savedOrder = orderRepository.save(order);

        notificationService.createNotification(
                user.getId(),
                "Your order " + savedOrder.getOrder()
                        + " has been created successfully.",
                "ORDER_CREATED"
        );

        activityLogService.logActivity(
                user.getId(),
                "CREATE",
                "ORDER",
                savedOrder.getId(),
                "Order created: " + savedOrder.getOrder()
        );

        return savedOrder;
    }

    // DELETE ORDER + ACTIVITY LOG
    @Transactional
    public void deleteOrders(
            Long id,
            String userEmail) {

        Order order = orderRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Order not found"));

        if (shipmentRepository.existsByOrder_Id(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete order because it is currently in shipment"
            );
        }

        User actor = userRepository.findByEmail(userEmail)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"
                        ));

        String orderName = order.getOrder();

        orderRepository.delete(order);

        activityLogService.logActivity(
                actor.getId(),
                "DELETE",
                "ORDER",
                id,
                "Order deleted: " + orderName
        );
    }

    // UPDATE ORDER + ACTIVITY LOG
    @Transactional
    public Order updateOrders(
            Order order,
            Long id,
            Long supplierId,
            String userEmail) {

        Order existord = orderRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Order not found"));

        Supplier supplier = supplierRepository.findById(supplierId)
                .orElseThrow(() ->
                        new RuntimeException("Supplier not found"));

        User actor = userRepository.findByEmail(userEmail)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"
                        ));

        existord.setOrder(order.getOrder());
        existord.setSupplier(supplier);

        Order updatedOrder = orderRepository.save(existord);

        activityLogService.logActivity(
                actor.getId(),
                "UPDATE",
                "ORDER",
                updatedOrder.getId(),
                "Order updated: " + updatedOrder.getOrder()
        );

        return updatedOrder;
    }
}
