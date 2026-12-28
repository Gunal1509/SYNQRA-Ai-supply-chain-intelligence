// This Dashboard page loads overall KPI stats and displays a
// Supplier Risk Prediction summary section powered by the ML model.

import { useCallback, useEffect, useState } from "react";
import Kpicards from "../Components/Kpicards";
import LoadingSpinner from "../Components/LoadingSpinner";
import EmptyState from "../Components/EmptyState";
import ErrorState from "../Components/ErrorState";
import SupplierRiskModal from "../Components/SupplierRiskModal";
import axiosInstance from "../Services/AxiosInstance";
import { getSuppliers, getSupplierRiskPrediction } from "../Services/service";
import { formatRiskLabel, getRiskBadgeClass } from "../Utils/riskUtils";

function Dashboard() {
  const [stats, setStats] = useState({
    totalOrders: 0,
    activeShipments: 0,
    suppliers: 0,
    pendingOrders: 0,
    incompleteOrders: 0,
    deliveredOrders: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Supplier risk prediction section state
  const [riskItems, setRiskItems] = useState([]);
  const [riskLoading, setRiskLoading] = useState(true);
  const [riskError, setRiskError] = useState("");
  const [selectedRiskSupplier, setSelectedRiskSupplier] = useState(null);

  const getDashboardStats = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axiosInstance.get("/dashboard");
      setStats(response.data);
    } catch (err) {
      console.error("Error loading dashboard:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load dashboard data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch all suppliers and their ML risk predictions from Spring Boot.
  const loadSupplierRiskSummary = useCallback(async () => {
    setRiskLoading(true);
    setRiskError("");

    try {
      const suppliersList = await getSuppliers();

      if (!Array.isArray(suppliersList) || suppliersList.length === 0) {
        setRiskItems([]);
        return;
      }

      const predictionResults = await Promise.allSettled(
        suppliersList.map((supplier) =>
          getSupplierRiskPrediction(supplier.id, { skipAlert: true })
        )
      );

      let failedCount = 0;
      const merged = suppliersList.map((supplier, index) => {
        const result = predictionResults[index];
        if (result.status === "fulfilled") {
          return {
            supplier,
            prediction: result.value
          };
        }
        failedCount++;
        return {
          supplier,
          prediction: null
        };
      });

      setRiskItems(merged);

      if (failedCount === suppliersList.length) {
        setRiskError(
          "Unable to load supplier risk predictions. Make sure FastAPI is running on port 8000."
        );
      }
    } catch (err) {
      setRiskError(
        err.response?.data?.message ||
          "Failed to fetch supplier risk predictions."
      );
    } finally {
      setRiskLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    axiosInstance
      .get("/dashboard")
      .then((response) => {
        if (!cancelled) {
          setStats(response.data);
          setError("");
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("Error loading dashboard:", err);
          setError(
            err.response?.data?.message ||
              "Unable to load dashboard data. Please try again."
          );
          setLoading(false);
        }
      });

    getSuppliers()
      .then(async (suppliersList) => {
        if (cancelled) return;

        if (!Array.isArray(suppliersList) || suppliersList.length === 0) {
          setRiskItems([]);
          setRiskLoading(false);
          return;
        }

        const predictionResults = await Promise.allSettled(
          suppliersList.map((supplier) =>
            getSupplierRiskPrediction(supplier.id, { skipAlert: true })
          )
        );

        if (cancelled) return;

        let failedCount = 0;
        const merged = suppliersList.map((supplier, index) => {
          const result = predictionResults[index];
          if (result.status === "fulfilled") {
            return { supplier, prediction: result.value };
          }
          failedCount++;
          return { supplier, prediction: null };
        });

        setRiskItems(merged);
        if (failedCount === suppliersList.length) {
          setRiskError(
            "Unable to load supplier risk predictions. Make sure FastAPI is running on port 8000."
          );
        }
        setRiskLoading(false);
      })
      .catch((err) => {
        if (!cancelled) {
          setRiskError(
            err.response?.data?.message ||
              "Failed to fetch supplier risk predictions."
          );
          setRiskLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <h1 style={{ color: "red" }}>Dashboard</h1>

      {loading ? (
        <LoadingSpinner message="Loading dashboard..." />
      ) : error ? (
        <ErrorState message={error} onRetry={getDashboardStats} />
      ) : (
        <div className="kpi-container">
          <Kpicards
            totalOrders={stats.totalOrders}
            activeShipments={stats.activeShipments}
            suppliers={stats.suppliers}
            pendingOrders={stats.pendingOrders}
            incompleteOrders={stats.incompleteOrders}
            deliveredOrders={stats.deliveredOrders}
          />
        </div>
      )}

      {/* SUPPLIER RISK PREDICTION SECTION */}
      <section className="dashboard-risk-section">
        <div className="dashboard-risk-header">
          <div>
            <h2>Supplier Risk Predictions</h2>
            <p>
              ML-predicted supplier risk levels and reliability scores from
              historical order &amp; shipment performance.
            </p>
          </div>

          <button
            type="button"
            className="dashboard-risk-refresh"
            onClick={loadSupplierRiskSummary}
            disabled={riskLoading}
          >
            {riskLoading ? "Refreshing..." : "Refresh Predictions"}
          </button>
        </div>

        {riskLoading ? (
          <LoadingSpinner message="Loading supplier risk predictions..." />
        ) : riskError ? (
          <ErrorState message={riskError} onRetry={loadSupplierRiskSummary} />
        ) : riskItems.length === 0 ? (
          <EmptyState message="No suppliers available for risk prediction." />
        ) : (
          <div className="table-container">
            <table className="tables">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Status</th>
                  <th>Reliability Score</th>
                  <th>On-Time Rate</th>
                  <th>Predicted Risk Level</th>
                  <th>Details</th>
                </tr>
              </thead>

              <tbody>
                {riskItems.map(({ supplier, prediction }) => (
                  <tr key={supplier.id}>
                    <td>
                      <strong>{supplier.name}</strong>
                    </td>
                    <td>{supplier.status}</td>
                    <td>
                      {prediction
                        ? `${prediction.reliabilityScore} / 100`
                        : `${supplier.reliabilityScore ?? 0} / 100`}
                    </td>
                    <td>
                      {prediction ? `${prediction.onTimeDeliveryRate}%` : "-"}
                    </td>
                    <td>
                      <span
                        className={getRiskBadgeClass(prediction?.predictedRisk)}
                      >
                        {formatRiskLabel(prediction?.predictedRisk)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="dashboard-risk-details-btn"
                        onClick={() => setSelectedRiskSupplier(supplier)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedRiskSupplier && (
        <SupplierRiskModal
          key={selectedRiskSupplier.id}
          isOpen
          supplier={selectedRiskSupplier}
          onClose={() => setSelectedRiskSupplier(null)}
        />
      )}
    </>
  );
}

export default Dashboard;
