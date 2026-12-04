
package synqra.backend.controller;

import synqra.backend.entity.Order;
import synqra.backend.entity.OrderHistory;
import synqra.backend.service.OrderService;
import synqra.backend.dto.PageResponse;

import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

import java.util.List;

@RestController
@RequestMapping("/api/gunal")
@CrossOrigin(origins = "http://localhost:5173")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public List<Order> getOrders() {
        return orderService.getOrders();
    }

    @GetMapping("/page")
    public PageResponse<Order> getOrdersPaged(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "ALL") String status,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String direction) {

        Page<Order> result = orderService.getOrdersPaged(
                page, size, search, status, sortBy, direction
        );

        return PageResponse.from(result);
    }

    // CREATE ORDER
    @PostMapping
    public Order createOrders(
            @RequestBody Order order,
            @RequestParam Long supplierId,
            Authentication authentication) {

        return orderService.addOrders(
                order,
                supplierId,
                authentication.getName()
        );
    }

    // GET ORDER HISTORY
    @GetMapping("/{id}/history")
    public List<OrderHistory> getOrderHistory(
            @PathVariable Long id,
            Authentication authentication) {

        return orderService.getOrderHistory(
                id,
                authentication.getName()
        );
    }

    // DELETE ORDER
    @DeleteMapping("/{id}")
    public void deleteOrder(
            @PathVariable Long id,
            Authentication authentication) {

        orderService.deleteOrders(
                id,
                authentication.getName()
        );
    }

    // UPDATE ORDER
    @PutMapping("/{id}")
    public Order updateOrder(
            @PathVariable Long id,
            @RequestBody Order order,
            @RequestParam Long supplierId,
            Authentication authentication) {

        return orderService.updateOrders(
                order,
                id,
                supplierId,
                authentication.getName()
        );
    }
}
