
import Kpicards from "../Components/Kpicards";
import LoadingSpinner from "../Components/LoadingSpinner";
import ErrorState from "../Components/ErrorState";
import { useCallback, useEffect, useState } from "react";
import axiosInstance from "../Services/AxiosInstance";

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

  const getDashboardStats = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axiosInstance.get("/dashboard");

      console.log("Dashboard data:", response.data);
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

  useEffect(() => {
    getDashboardStats();
  }, [getDashboardStats]);

  return (
    <>
      <h1 style={{ color: "red" }}>Dashboard</h1>

      {loading ? (
        <LoadingSpinner message="Loading dashboard..." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={getDashboardStats}
        />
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
    </>
  );
}

export default Dashboard;
