package synqra.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import synqra.backend.dto.MlPredictionRequestDto;
import synqra.backend.dto.MlPredictionResponseDto;
import synqra.backend.dto.SupplierPerformanceDto;
import synqra.backend.dto.SupplierRiskPredictionDto;

// This service connects Spring Boot to the Python FastAPI ML prediction API.
// It fetches a supplier's performance metrics from PostgreSQL, sends them as JSON
// to FastAPI's POST /predict endpoint using RestClient, and returns the prediction.
@Service
public class SupplierRiskPredictionService {

    private final SupplierPerformanceService supplierPerformanceService;
    private final RestClient restClient;

    // Constructor dependency injection.
    // The ML API base URL is read from application.properties (defaults to http://localhost:8000).
    public SupplierRiskPredictionService(
            SupplierPerformanceService supplierPerformanceService,
            @Value("${ml.api.base-url:http://localhost:8000}") String mlApiBaseUrl) {

        this.supplierPerformanceService = supplierPerformanceService;
        this.restClient = RestClient.builder()
                .baseUrl(mlApiBaseUrl)
                .build();
    }

    // Fetches supplier metrics from PostgreSQL and requests a risk prediction from Python FastAPI.
    public SupplierRiskPredictionDto predictSupplierRisk(Long supplierId) {
        // 1. Fetch real historical supplier metrics from PostgreSQL via SupplierPerformanceService.
        SupplierPerformanceDto performance =
                supplierPerformanceService.getSupplierPerformanceById(supplierId);

        // 2. Prepare the JSON payload expected by FastAPI POST /predict.
        MlPredictionRequestDto requestPayload = new MlPredictionRequestDto();
        requestPayload.setTotalOrders(performance.getTotalOrders());
        requestPayload.setCompletedOrders(performance.getCompletedOrders());
        requestPayload.setDelayedShipments(performance.getDelayedShipments());
        requestPayload.setOnTimeDeliveries(performance.getOnTimeDeliveries());
        requestPayload.setCancelledOrders(performance.getCancelledOrders());
        requestPayload.setOnTimeDeliveryRate(performance.getOnTimeDeliveryRate());
        requestPayload.setAverageDeliveryDelayDays(performance.getAverageDeliveryDelayDays());

        // 3. Call Python FastAPI POST /predict and receive the predicted risk response.
        MlPredictionResponseDto mlResponse;
        try {
            mlResponse = restClient.post()
                    .uri("/predict")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestPayload)
                    .retrieve()
                    .body(MlPredictionResponseDto.class);
        } catch (RestClientResponseException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "ML prediction API returned an error (" + ex.getStatusCode() + "): "
                            + ex.getResponseBodyAsString()
            );
        } catch (RestClientException ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Could not connect to Python ML prediction service. "
                            + "Please verify FastAPI is running on port 8000."
            );
        }

        if (mlResponse == null || mlResponse.getPredictedRisk() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "ML prediction API returned an empty or invalid response."
            );
        }

        // 4. Combine metrics and prediction into one response DTO for React/Postman.
        SupplierRiskPredictionDto result = new SupplierRiskPredictionDto();
        result.setSupplierId(performance.getSupplierId());
        result.setSupplierName(performance.getSupplierName());
        result.setSupplierStatus(performance.getSupplierStatus());
        result.setTotalOrders(performance.getTotalOrders());
        result.setCompletedOrders(performance.getCompletedOrders());
        result.setDelayedShipments(performance.getDelayedShipments());
        result.setOnTimeDeliveries(performance.getOnTimeDeliveries());
        result.setMissingDeliveryDateShipments(performance.getMissingDeliveryDateShipments());
        result.setCancelledOrders(performance.getCancelledOrders());
        result.setOnTimeDeliveryRate(performance.getOnTimeDeliveryRate());
        result.setAverageDeliveryDelayDays(performance.getAverageDeliveryDelayDays());
        result.setReliabilityScore(performance.getReliabilityScore());
        result.setPredictedRisk(mlResponse.getPredictedRisk());
        result.setConfidence(mlResponse.getConfidence());

        return result;
    }
}
