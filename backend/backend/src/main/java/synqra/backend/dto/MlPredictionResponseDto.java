package synqra.backend.dto;

// This DTO receives the JSON response returned by the Python FastAPI /predict endpoint.
public class MlPredictionResponseDto {

    private String predictedRisk;
    private Double confidence;

    public MlPredictionResponseDto() {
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
