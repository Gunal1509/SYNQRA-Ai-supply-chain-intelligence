
package synqra.backend.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

import synqra.backend.entity.Shipment;
import synqra.backend.entity.ShipmentHistory;
import synqra.backend.service.ShipmentService;

import java.util.List;

@RestController
@RequestMapping("/api/shipments")
@CrossOrigin(origins = "http://localhost:5173")
public class ShipmentController {

    private final ShipmentService shipmentService;

    public ShipmentController(ShipmentService shipmentService) {
        this.shipmentService = shipmentService;
    }

    @GetMapping
    public List<Shipment> getShipments() {
        return shipmentService.getShipments();
    }

    @GetMapping("/{id}")
    public Shipment getShipmentById(@PathVariable Long id) {
        return shipmentService.getShipmentById(id);
    }

    // GET SHIPMENT HISTORY
    @GetMapping("/{id}/history")
    public List<ShipmentHistory> getShipmentHistory(
            @PathVariable Long id,
            Authentication authentication) {

        return shipmentService.getShipmentHistory(
                id,
                authentication.getName()
        );
    }

    // CREATE SHIPMENT
    @PostMapping
    public Shipment createShipment(
            @RequestBody Shipment shipment,
            Authentication authentication) {

        return shipmentService.createShipment(
                shipment,
                authentication.getName()
        );
    }

    // UPDATE SHIPMENT
    @PutMapping("/{id}")
    public Shipment updateShipment(
            @PathVariable Long id,
            @RequestBody Shipment shipment,
            Authentication authentication) {

        return shipmentService.updateShipment(
                id,
                shipment,
                authentication.getName()
        );
    }

    // DELETE SHIPMENT
    @DeleteMapping("/{id}")
    public void deleteShipment(
            @PathVariable Long id,
            Authentication authentication) {

        shipmentService.deleteShipment(
                id,
                authentication.getName()
        );
    }
}
