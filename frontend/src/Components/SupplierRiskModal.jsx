// This modal component displays detailed supplier risk prediction data
// returned by Spring Boot (GET /api/suppliers/{id}/risk-prediction).
// It is reused by both the Suppliers page and the Dashboard page.

import { useEffect, useState, useCallback } from "react";
import { getSupplierRiskPrediction } from "../Services/service";
import { formatRiskLabel, getRiskBadgeClass } from "../Utils/riskUtils";
import LoadingSpinner from "./LoadingSpinner";
import ErrorState from "./ErrorState";
import "../styles/SupplierRiskModal.css";

function SupplierRiskModal({ isOpen, supplier, onClose }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Retry handler triggered when the user clicks "Retry" inside ErrorState.
  const loadRiskDetails = useCallback(async () => {
    if (!supplier?.id) return;

    setLoading(true);
    setError("");

    try {
      const data = await getSupplierRiskPrediction(supplier.id, {
        skipAlert: true
      });
      setDetails(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load supplier risk details. Make sure FastAPI is running."
      );
    } finally {
      setLoading(false);
    }
  }, [supplier]);

  // Fetch risk details asynchronously when the modal opens for a supplier.
  useEffect(() => {
    if (!isOpen || !supplier?.id) return;

    let cancelled = false;

    getSupplierRiskPrediction(supplier.id, { skipAlert: true })
      .then((data) => {
        if (!cancelled) {
          setDetails(data);
          setError("");
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Unable to load supplier risk details. Make sure FastAPI is running."
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, supplier]);

  if (!isOpen || !supplier) {
    return null;
  }

  return (
    <div
      className="risk-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="risk-modal-title"
    >
      <div className="risk-modal">
        <div className="risk-modal-header">
          <div>
            <h2 id="risk-modal-title">
              Supplier Risk Details: {supplier.name || `#${supplier.id}`}
            </h2>
            <p>Historical performance metrics and ML risk prediction</p>
          </div>

          <button
            type="button"
            className="risk-modal-close"
            onClick={onClose}
            aria-label="Close risk details"
          >
            &times;
          </button>
        </div>

        <div className="risk-modal-body">
          {loading ? (
            <LoadingSpinner message="Analyzing supplier risk..." />
          ) : error ? (
            <ErrorState message={error} onRetry={loadRiskDetails} />
          ) : details ? (
            <div className="risk-details-content">
              <div className="risk-summary-banner">
                <div>
                  <span className="risk-summary-label">Predicted Risk Level</span>
                  <div className="risk-summary-badge-wrap">
                    <span className={getRiskBadgeClass(details.predictedRisk)}>
                      {formatRiskLabel(details.predictedRisk)}
                    </span>
                    {details.confidence !== null &&
                      details.confidence !== undefined && (
                        <span className="risk-confidence-text">
                          Confidence: {(details.confidence * 100).toFixed(1)}%
                        </span>
                      )}
                  </div>
                </div>

                <div className="risk-reliability-box">
                  <span className="risk-summary-label">Reliability Score</span>
                  <strong>{details.reliabilityScore} / 100</strong>
                </div>
              </div>

              <div className="risk-metrics-grid">
                <div className="risk-metric-card">
                  <span>Total Orders</span>
                  <strong>{details.totalOrders}</strong>
                </div>

                <div className="risk-metric-card">
                  <span>Completed Orders</span>
                  <strong>{details.completedOrders}</strong>
                </div>

                <div className="risk-metric-card">
                  <span>On-Time Deliveries</span>
                  <strong>{details.onTimeDeliveries}</strong>
                </div>

                <div className="risk-metric-card">
                  <span>Delayed Shipments</span>
                  <strong>{details.delayedShipments}</strong>
                </div>

                <div className="risk-metric-card">
                  <span>Cancelled Orders</span>
                  <strong>{details.cancelledOrders}</strong>
                </div>

                <div className="risk-metric-card">
                  <span>On-Time Rate</span>
                  <strong>{details.onTimeDeliveryRate}%</strong>
                </div>

                <div className="risk-metric-card">
                  <span>Avg Delay (Days)</span>
                  <strong>{details.averageDeliveryDelayDays}</strong>
                </div>

                <div className="risk-metric-card">
                  <span>Missing Delivery Dates</span>
                  <strong>{details.missingDeliveryDateShipments}</strong>
                </div>
              </div>
            </div>
          ) : (
            <p className="risk-empty-text">No risk details available.</p>
          )}
        </div>

        <div className="risk-modal-footer">
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default SupplierRiskModal;
