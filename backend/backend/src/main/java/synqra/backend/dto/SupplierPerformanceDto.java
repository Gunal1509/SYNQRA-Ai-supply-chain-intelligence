package synqra.backend.dto;

// This DTO (Data Transfer Object) holds the calculated historical
// performance metrics for a single supplier.
// We use a DTO instead of modifying the Supplier entity so the database
// table structure stays clean and unchanged.
public class SupplierPerformanceDto {

    private Long supplierId;
    private String supplierName;
    private String supplierStatus;
    private Double storedReliabilityScore;

    private long totalOrders;
    private long completedOrders;
    private long delayedShipments;
    private long onTimeDeliveries;
    private long missingDeliveryDateShipments;
    private long cancelledOrders;

    private double onTimeDeliveryRate;
    private double averageDeliveryDelayDays;
    private double reliabilityScore;

    // Default constructor needed by Jackson to serialize/deserialize JSON.
    public SupplierPerformanceDto() {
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

    public Double getStoredReliabilityScore() {
        return storedReliabilityScore;
    }

    public void setStoredReliabilityScore(Double storedReliabilityScore) {
        this.storedReliabilityScore = storedReliabilityScore;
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
}
