package synqra.backend.dto;

// This DTO is returned by Spring Boot's GET /api/suppliers/{id}/risk-prediction endpoint.
// It combines the supplier's calculated historical metrics with the ML predicted risk.
public class SupplierRiskPredictionDto {

    private Long supplierId;
    private String supplierName;
    private String supplierStatus;

    private long totalOrders;
    private long completedOrders;
    private long delayedShipments;
    private long onTimeDeliveries;
    private long missingDeliveryDateShipments;
    private long cancelledOrders;

    private double onTimeDeliveryRate;
    private double averageDeliveryDelayDays;
    private double reliabilityScore;

    private String predictedRisk;
    private Double confidence;

    public SupplierRiskPredictionDto() {
    }

    public Long getSupplierId() {
        return supplierId;
    }

    public void setSupplierId(Long supplierId) {
        this.supplierId = supplierId;
    }

    public String getSupplierName() {
        return supplierName;
    }

    public void setSupplierName(String supplierName) {
        this.supplierName = supplierName;
    }

    public String getSupplierStatus() {
        return supplierStatus;
    }

    public void setSupplierStatus(String supplierStatus) {
        this.supplierStatus = supplierStatus;
    }

    public long getTotalOrders() {
        return totalOrders;
    }

    public void setTotalOrders(long totalOrders) {
        this.totalOrders = totalOrders;
    }

    public long getCompletedOrders() {
        return completedOrders;
    }

    public void setCompletedOrders(long completedOrders) {
        this.completedOrders = completedOrders;
    }

    public long getDelayedShipments() {
        return delayedShipments;
    }

    public void setDelayedShipments(long delayedShipments) {
        this.delayedShipments = delayedShipments;
    }

    public long getOnTimeDeliveries() {
        return onTimeDeliveries;
    }

    public void setOnTimeDeliveries(long onTimeDeliveries) {
        this.onTimeDeliveries = onTimeDeliveries;
    }

    public long getMissingDeliveryDateShipments() {
        return missingDeliveryDateShipments;
    }

    public void setMissingDeliveryDateShipments(long missingDeliveryDateShipments) {
        this.missingDeliveryDateShipments = missingDeliveryDateShipments;
    }

    public long getCancelledOrders() {
        return cancelledOrders;
    }

    public void setCancelledOrders(long cancelledOrders) {
        this.cancelledOrders = cancelledOrders;
    }

    public double getOnTimeDeliveryRate() {
        return onTimeDeliveryRate;
    }

    public void setOnTimeDeliveryRate(double onTimeDeliveryRate) {
        this.onTimeDeliveryRate = onTimeDeliveryRate;
    }

    public double getAverageDeliveryDelayDays() {
        return averageDeliveryDelayDays;
    }

    public void setAverageDeliveryDelayDays(double averageDeliveryDelayDays) {
        this.averageDeliveryDelayDays = averageDeliveryDelayDays;
    }

    public double getReliabilityScore() {
        return reliabilityScore;
    }

    public void setReliabilityScore(double reliabilityScore) {
        this.reliabilityScore = reliabilityScore;
    }

    public String getPredictedRisk() {
        return predictedRisk;
    }

    public void setPredictedRisk(String predictedRisk) {
        this.predictedRisk = predictedRisk;
    }

    public Double getConfidence() {
        return confidence;
    }

    public void setConfidence(Double confidence) {
        this.confidence = confidence;
    }
}
