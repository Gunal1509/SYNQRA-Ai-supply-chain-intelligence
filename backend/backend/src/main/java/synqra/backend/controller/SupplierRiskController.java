package synqra.backend.controller;

import org.springframework.web.bind.annotation.*;
import synqra.backend.dto.SupplierRiskPredictionDto;
import synqra.backend.service.SupplierRiskPredictionService;

// This REST controller exposes the supplier risk prediction endpoint
// so React (and Postman) can request ML risk predictions through Spring Boot.
@RestController
@RequestMapping("/api/suppliers")
@CrossOrigin(origins = "http://localhost:5173")
public class SupplierRiskController {

    private final SupplierRiskPredictionService supplierRiskPredictionService;

    // Constructor dependency injection.
    public SupplierRiskController(SupplierRiskPredictionService supplierRiskPredictionService) {
        this.supplierRiskPredictionService = supplierRiskPredictionService;
    }

    // Fetches supplier performance from PostgreSQL, calls Python FastAPI,
    // and returns the supplier metrics with the predicted risk category.
    @GetMapping("/{id}/risk-prediction")
    public SupplierRiskPredictionDto getSupplierRiskPrediction(@PathVariable Long id) {
        return supplierRiskPredictionService.predictSupplierRisk(id);
    }
}
