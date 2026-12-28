"""
main.py (FastAPI ML Prediction Service)

What this file does:
- Starts a lightweight FastAPI web server for supplier risk prediction.
- Loads the trained Random Forest model saved on Day 39 using joblib.
- Exposes POST /predict to accept supplier performance metrics as JSON
  and return the predicted risk category (LOW_RISK, MEDIUM_RISK, HIGH_RISK).
- Validates inputs and handles missing-model or prediction errors cleanly.

Why this file is needed:
- Spring Boot runs on Java and cannot directly execute Python scikit-learn
  .joblib files. FastAPI wraps our trained Python model as a REST API so
  Spring Boot can send HTTP POST requests and receive JSON predictions.

Programming & API concepts used:
- FastAPI web framework
- Pydantic data validation (BaseModel, Field)
- HTTP POST & GET endpoints
- JSON request/response bodies
- Model loading with joblib
"""

from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
import joblib
import pandas as pd
from pydantic import BaseModel, Field


BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "models" / "supplier_risk_model.joblib"

app = FastAPI(
    title="SYNQRA Supplier Risk ML API",
    description="Predicts supplier risk (LOW_RISK, MEDIUM_RISK, HIGH_RISK) using a trained Random Forest model.",
    version="1.0.0",
)

# Global container for the loaded model bundle.
model_bundle = None


class SupplierMetricsRequest(BaseModel):
    """Defines and validates the JSON input expected by POST /predict."""

    totalOrders: int = Field(..., ge=0, description="Total number of orders for the supplier")
    completedOrders: int = Field(..., ge=0, description="Number of delivered orders")
    delayedShipments: int = Field(..., ge=0, description="Number of shipments delivered late")
    onTimeDeliveries: int = Field(..., ge=0, description="Number of shipments delivered on time")
    cancelledOrders: int = Field(..., ge=0, description="Number of cancelled orders")
    onTimeDeliveryRate: float = Field(..., ge=0.0, le=100.0, description="On-time delivery rate percentage (0-100)")
    averageDeliveryDelayDays: float = Field(..., ge=0.0, description="Average delay in days (>= 0)")


class RiskPredictionResponse(BaseModel):
    """Defines the JSON output returned by POST /predict."""

    predictedRisk: str
    confidence: Optional[float] = None


def load_model_bundle():
    """Loads the saved joblib bundle if it exists."""
    global model_bundle
    if MODEL_PATH.exists():
        model_bundle = joblib.load(MODEL_PATH)
        print(f"Loaded ML model successfully from: {MODEL_PATH}")
    else:
        model_bundle = None
        print(f"Warning: Model file not found at {MODEL_PATH}. Run train_risk_model.py first.")


@app.on_event("startup")
def on_startup():
    """Runs once when FastAPI starts to load the saved Random Forest model."""
    load_model_bundle()


@app.get("/health")
def health_check():
    """Simple GET endpoint to check whether the FastAPI service and model are ready."""
    return {
        "status": "UP",
        "modelLoaded": model_bundle is not None,
        "modelPath": str(MODEL_PATH),
    }


@app.post("/predict", response_model=RiskPredictionResponse)
def predict_supplier_risk(metrics: SupplierMetricsRequest):
    """Accepts supplier performance metrics as JSON and returns the predicted risk category."""
    if model_bundle is None:
        # Try loading again in case the model was trained after server startup.
        load_model_bundle()

    if model_bundle is None:
        raise HTTPException(
            status_code=503,
            detail="ML model is not available. Train the model first using scripts/train_risk_model.py.",
        )

    try:
        model = model_bundle["model"]
        label_encoder = model_bundle["label_encoder"]
        feature_columns = model_bundle["feature_columns"]

        # Convert validated JSON input into a single-row DataFrame matching training columns.
        input_data = pd.DataFrame([metrics.model_dump()])[feature_columns]

        predicted_index = model.predict(input_data)
        predicted_label = str(label_encoder.inverse_transform(predicted_index)[0])

        confidence = None
        if hasattr(model, "predict_proba"):
            probabilities = model.predict_proba(input_data)[0]
            confidence = round(float(max(probabilities)), 4)

        return RiskPredictionResponse(
            predictedRisk=predicted_label,
            confidence=confidence,
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(exc)}",
        )
