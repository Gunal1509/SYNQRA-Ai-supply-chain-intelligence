package synqra.backend.dto;

// This DTO represents the JSON body that Spring Boot sends
// to the Python FastAPI POST /predict endpoint.
// Field names match the Pydantic model in ml/app/main.py.
public class MlPredictionRequestDto {

    private long totalOrders;
    private long completedOrders;
    private long delayedShipments;
    private long onTimeDeliveries;
    private long cancelledOrders;
    private double onTimeDeliveryRate;
    private double averageDeliveryDelayDays;

    public MlPredictionRequestDto() {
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
}
