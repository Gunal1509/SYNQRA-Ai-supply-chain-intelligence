
import React, {
    useEffect,
    useState,
    useCallback,
    useRef
} from "react";

import {
    getShipments,
    loadorder,
    createShipment,
    updateShipment,
    deleteShipment,
    getShipmentHistory
} from "../Services/service";

import LoadingSpinner from "../Components/LoadingSpinner";
import EmptyState from "../Components/EmptyState";
import ErrorState from "../Components/ErrorState";
import ConfirmModal from "../Components/ConfirmModal";
import HistoryModal from "../Components/HistoryModal";

import "../styles/Dashboardlayout.css";
import "../styles/Shipments.css";

const initialForm = {
    trackingNumber: "",
    carrier: "",
    status: "",
    expectedDelivery: "",
    orderId: ""
};

function Shipments() {
    const [shipments, setShipments] = useState([]);
    const [orders, setOrders] = useState([]);
    const [form, setForm] = useState(initialForm);

    const [editId, setEditId] = useState(null);

    // Validation
    const [validationErrors, setValidationErrors] = useState({});

    // Delete confirmation
    const [selectedShipment, setSelectedShipment] = useState(null);

    // History modal
    const [historyOpen, setHistoryOpen] = useState(false);
    const [historyRecords, setHistoryRecords] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState("");
    const [historyShipmentId, setHistoryShipmentId] = useState(null);

    // Loading and error states
    const [loading, setLoading] = useState(true);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const [error, setError] = useState("");
    const [ordersError, setOrdersError] = useState("");
    const [actionError, setActionError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const formRef = useRef(null);
    const actionRef = useRef(false);
    const successTimerRef = useRef(null);
    const historyRequestRef = useRef(0);

    const isBusy = saving || deletingId !== null;

    // SUCCESS MESSAGE
    const showSuccess = (message) => {
        setSuccessMessage(message);

        if (successTimerRef.current) {
            clearTimeout(successTimerRef.current);
        }

        successTimerRef.current = setTimeout(() => {
            setSuccessMessage("");
        }, 3000);
    };

    useEffect(() => {
        return () => {
            if (successTimerRef.current) {
                clearTimeout(successTimerRef.current);
            }

            historyRequestRef.current++;
        };
    }, []);

    // LOAD SHIPMENTS
    const loadShipments = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const data = await getShipments();
            setShipments(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Error loading shipments:", err);

            setError(
                err.response?.data?.message ||
                "Failed to load shipments. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    // LOAD ORDERS
    const loadOrders = useCallback(async () => {
        setOrdersLoading(true);
        setOrdersError("");

        try {
            const data = await loadorder();
            setOrders(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Error loading orders:", err);

            setOrdersError(
                err.response?.data?.message ||
                "Failed to load orders."
            );
        } finally {
            setOrdersLoading(false);
        }
    }, []);

    // INITIAL LOAD
    useEffect(() => {
        loadShipments();
        loadOrders();
    }, [loadShipments, loadOrders]);

    // HANDLE FORM CHANGE
    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));

        setValidationErrors((previous) => ({
            ...previous,
            [name]: ""
        }));

        setActionError("");
    };

    // RESET FORM
    const resetForm = () => {
        setForm(initialForm);
        setValidationErrors({});
    };

    // VALIDATE FORM
    const validateForm = () => {
        const errors = {};

        if (!form.trackingNumber.trim()) {
            errors.trackingNumber = "Tracking number is required.";
        }

        if (!form.carrier.trim()) {
            errors.carrier = "Carrier is required.";
        }

        if (!form.orderId) {
            errors.orderId = "Please select an order.";
        }

        if (!form.status) {
            errors.status = "Please select a shipment status.";
        }

        if (!form.expectedDelivery) {
            errors.expectedDelivery = "Expected delivery date is required.";
        }

        setValidationErrors(errors);

        return Object.keys(errors).length === 0;
    };

    // PREPARE SHIPMENT DATA
    const prepareShipment = () => ({
        trackingNumber: form.trackingNumber.trim(),
        carrier: form.carrier.trim(),
        status: form.status,
        expectedDelivery: form.expectedDelivery,
        order: {
            id: Number(form.orderId)
        }
    });

    // CREATE SHIPMENT
    const handleSubmit = async (event) => {
        event.preventDefault();

        if (actionRef.current) return;

        setActionError("");
        setSuccessMessage("");

        if (!validateForm()) return;

        actionRef.current = true;
        setSaving(true);

        try {
            await createShipment(prepareShipment());

            resetForm();
            setEditId(null);

            showSuccess("Shipment created successfully!");

            await loadShipments();
            await loadOrders();
        } catch (err) {
            console.error("Error creating shipment:", err);

            setActionError(
                err.response?.data?.message ||
                "Failed to create shipment."
            );
        } finally {
            actionRef.current = false;
            setSaving(false);
        }
    };

    // EDIT SHIPMENT
    const handleEdit = (shipment) => {
        if (isBusy || loading) return;

        setEditId(shipment.id);

        setForm({
            trackingNumber: shipment.trackingNumber || "",
            carrier: shipment.carrier || "",
            status: shipment.status || "",
            expectedDelivery: shipment.expectedDelivery || "",
            orderId: shipment.order?.id
                ? String(shipment.order.id)
                : ""
        });

        setValidationErrors({});
        setActionError("");
        setSuccessMessage("");

        formRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    };

    // UPDATE SHIPMENT
    const handleUpdate = async (event) => {
        event.preventDefault();

        if (actionRef.current || editId === null) return;

        setActionError("");
        setSuccessMessage("");

        if (!validateForm()) return;

        actionRef.current = true;
        setSaving(true);

        try {
            await updateShipment(editId, prepareShipment());

            setEditId(null);
            resetForm();

            showSuccess("Shipment updated successfully!");

            await loadShipments();
            await loadOrders();
        } catch (err) {
            console.error("Error updating shipment:", err);

            setActionError(
                err.response?.data?.message ||
                "Failed to update shipment."
            );
        } finally {
            actionRef.current = false;
            setSaving(false);
        }
    };

    // OPEN DELETE CONFIRMATION
    const handleDelete = (shipment) => {
        if (actionRef.current || isBusy || loading) return;

        setActionError("");
        setSuccessMessage("");
        setSelectedShipment(shipment);
    };

    // CONFIRM DELETE SHIPMENT
    const confirmDelete = async () => {
        if (!selectedShipment || actionRef.current) return;

        actionRef.current = true;

        const shipmentId = selectedShipment.id;

        setActionError("");
        setDeletingId(shipmentId);

        try {
            await deleteShipment(shipmentId);

            setSelectedShipment(null);

            showSuccess("Shipment deleted successfully!");

            await loadShipments();
            await loadOrders();
        } catch (err) {
            console.error("Error deleting shipment:", err);

            setActionError(
                err.response?.data?.message ||
                "Failed to delete shipment."
            );

            setSelectedShipment(null);
        } finally {
            actionRef.current = false;
            setDeletingId(null);
        }
    };

    // VIEW SHIPMENT HISTORY
    const handleViewHistory = async (shipment) => {
        const requestId = ++historyRequestRef.current;

        setHistoryShipmentId(shipment.id);
        setHistoryRecords([]);
        setHistoryError("");
        setHistoryLoading(true);
        setHistoryOpen(true);

        try {
            const data = await getShipmentHistory(shipment.id);

            if (requestId !== historyRequestRef.current) return;

            const records = Array.isArray(data) ? data : [];

            // Ensure newest records appear first.
            records.sort(
                (a, b) =>
                    new Date(b.updatedAt).getTime() -
                    new Date(a.updatedAt).getTime()
            );

            setHistoryRecords(records);
        } catch (err) {
            if (requestId !== historyRequestRef.current) return;

            console.error("Failed to load shipment history:", err);

            setHistoryError(
                err.response?.data?.message ||
                "Unable to load shipment history. Please try again."
            );
        } finally {
            if (requestId === historyRequestRef.current) {
                setHistoryLoading(false);
            }
        }
    };

    // CLOSE HISTORY MODAL
    const closeHistory = () => {
        if (historyLoading) return;

        historyRequestRef.current++;

        setHistoryOpen(false);
        setHistoryShipmentId(null);
        setHistoryRecords([]);
        setHistoryError("");
    };

    // CANCEL EDIT
    const handleCancel = () => {
        if (isBusy) return;

        setEditId(null);
        resetForm();
        setActionError("");
    };

    // DISPLAY STATUS
    const getStatusText = (status) => {
        switch (status?.toUpperCase()) {
            case "PENDING":
                return "Pending";
            case "IN_TRANSIT":
                return "In Transit";
            case "OUT_FOR_DELIVERY":
                return "Out for Delivery";
            case "DELIVERED":
                return "Delivered";
            case "DELAYED":
                return "Delayed";
            case "CANCELLED":
                return "Cancelled";
            default:
                return status || "Pending";
        }
    };

    // STATUS CSS CLASS
    const getStatusClass = (status) => {
        return `shipment-status status-${(status || "pending")
            .toLowerCase()
            .replace(/_/g, "-")}`;
    };

    // SCROLL TO FORM
    const scrollToForm = () => {
        formRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    };

    const activeOrders = orders.filter(
        (order) => order.status !== "CANCELLED"
    );

    return (
        <div className="shipments-page">

            {/* PAGE HEADER */}
            <div className="shipments-header">
                <div>
                    <h1>Shipment Management</h1>
                    <p>Track and manage your shipments.</p>
                </div>

                <div className="shipment-total">
                    Total Shipments: <strong>{shipments.length}</strong>
                </div>
            </div>

            {/* SUCCESS MESSAGE */}
            {successMessage && (
                <div className="shipment-success" role="status">
                    {successMessage}
                </div>
            )}

            {/* ACTION ERROR */}
            {actionError && (
                <div className="shipment-error" role="alert">
                    {actionError}
                </div>
            )}

            {/* SHIPMENT FORM */}
            <div
                className="shipment-form-card"
                ref={formRef}
            >
                <h2>
                    {editId === null
                        ? "Add New Shipment"
                        : `Edit Shipment #${editId}`}
                </h2>

                <form
                    className="shipment-form"
                    onSubmit={
                        editId === null
                            ? handleSubmit
                            : handleUpdate
                    }
                    noValidate
                >
                    <div className="shipment-form-grid">

                        {/* TRACKING NUMBER */}
                        <div className="shipment-field">
                            <label htmlFor="trackingNumber">
                                Tracking Number *
                            </label>

                            <input
                                id="trackingNumber"
                                type="text"
                                name="trackingNumber"
                                placeholder="Enter tracking number"
                                value={form.trackingNumber}
                                onChange={handleChange}
                                disabled={isBusy}
                                aria-invalid={!!validationErrors.trackingNumber}
                            />

                            {validationErrors.trackingNumber && (
                                <small className="field-error" role="alert">
                                    {validationErrors.trackingNumber}
                                </small>
                            )}
                        </div>

                        {/* CARRIER */}
                        <div className="shipment-field">
                            <label htmlFor="carrier">
                                Carrier *
                            </label>

                            <input
                                id="carrier"
                                type="text"
                                name="carrier"
                                placeholder="Enter carrier"
                                value={form.carrier}
                                onChange={handleChange}
                                disabled={isBusy}
                                aria-invalid={!!validationErrors.carrier}
                            />

                            {validationErrors.carrier && (
                                <small className="field-error" role="alert">
                                    {validationErrors.carrier}
                                </small>
                            )}
                        </div>

                        {/* STATUS */}
                        <div className="shipment-field">
                            <label htmlFor="shipmentStatus">
                                Status *
                            </label>

                            <select
                                id="shipmentStatus"
                                name="status"
                                value={form.status}
                                onChange={handleChange}
                                disabled={isBusy}
                                aria-invalid={!!validationErrors.status}
                            >
                                <option value="">Select Status</option>
                                <option value="PENDING">Pending</option>
                                <option value="IN_TRANSIT">In Transit</option>
                                <option value="OUT_FOR_DELIVERY">
                                    Out for Delivery
                                </option>
                                <option value="DELIVERED">Delivered</option>
                                <option value="DELAYED">Delayed</option>
                                <option value="CANCELLED">Cancelled</option>
                            </select>

                            {validationErrors.status && (
                                <small className="field-error" role="alert">
                                    {validationErrors.status}
                                </small>
                            )}
                        </div>

                        {/* EXPECTED DELIVERY */}
                        <div className="shipment-field">
                            <label htmlFor="expectedDelivery">
                                Expected Delivery *
                            </label>

                            <input
                                id="expectedDelivery"
                                type="date"
                                name="expectedDelivery"
                                value={form.expectedDelivery}
                                onChange={handleChange}
                                disabled={isBusy}
                                aria-invalid={!!validationErrors.expectedDelivery}
                            />

                            {validationErrors.expectedDelivery && (
                                <small className="field-error" role="alert">
                                    {validationErrors.expectedDelivery}
                                </small>
                            )}
                        </div>

                        {/* ORDER */}
                        <div className="shipment-field shipment-order-field">
                            <label htmlFor="shipmentOrder">
                                Select Order *
                            </label>

                            <select
                                id="shipmentOrder"
                                name="orderId"
                                value={form.orderId}
                                onChange={handleChange}
                                disabled={isBusy || ordersLoading}
                                aria-invalid={!!validationErrors.orderId}
                            >
                                <option value="">
                                    {ordersLoading
                                        ? "Loading orders..."
                                        : "Select Order"}
                                </option>

                                {activeOrders.map((order) => (
                                    <option
                                        key={order.id}
                                        value={order.id}
                                    >
                                        {order.id} - {order.order}
                                    </option>
                                ))}
                            </select>

                            {validationErrors.orderId && (
                                <small className="field-error" role="alert">
                                    {validationErrors.orderId}
                                </small>
                            )}
                        </div>
                    </div>

                    {/* ORDER ERROR */}
                    {ordersError && (
                        <div className="shipment-error" role="alert">
                            <p>{ordersError}</p>

                            <button
                                type="button"
                                onClick={loadOrders}
                                disabled={ordersLoading}
                            >
                                {ordersLoading
                                    ? "Loading..."
                                    : "Retry orders"}
                            </button>
                        </div>
                    )}

                    {/* FORM ACTIONS */}
                    <div className="shipment-form-actions">
                        <button
                            type="submit"
                            className="shipment-primary-btn"
                            disabled={
                                isBusy ||
                                ordersLoading ||
                                activeOrders.length === 0
                            }
                        >
                            {saving
                                ? editId === null
                                    ? "Adding..."
                                    : "Updating..."
                                : editId === null
                                    ? "+ Add Shipment"
                                    : "Update Shipment"}
                        </button>

                        {editId !== null && (
                            <button
                                type="button"
                                className="shipment-cancel-btn"
                                onClick={handleCancel}
                                disabled={isBusy}
                            >
                                Cancel
                            </button>
                        )}
                    </div>

                    {!ordersLoading &&
                        activeOrders.length === 0 &&
                        !ordersError && (
                            <p className="shipment-helper-text">
                                Add an available order before creating a shipment.
                            </p>
                        )}
                </form>
            </div>

            {/* SHIPMENT TABLE HEADER */}
            <div className="shipments-list-header">
                <h2>Shipments</h2>
                <span>{shipments.length} records</span>
            </div>

            {/* SHIPMENT CONTENT */}
            {error ? (
                <ErrorState
                    message={error}
                    onRetry={loadShipments}
                />
            ) : loading ? (
                <LoadingSpinner message="Loading shipments..." />
            ) : shipments.length === 0 ? (
                <EmptyState
                    message="No shipments found."
                    actionLabel="Add your first shipment"
                    onAction={scrollToForm}
                />
            ) : (
                <div className="table-container shipment-table-container">
                    <table className="tables shipment-table">
                        <thead>
                            <tr>
                                <th>Tracking Number</th>
                                <th>Order ID</th>
                                <th>Order Name</th>
                                <th>Carrier</th>
                                <th>Status</th>
                                <th>Expected Delivery</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {shipments.map((shipment) => (
                                <tr key={shipment.id}>
                                    <td>
                                        <strong>
                                            {shipment.trackingNumber}
                                        </strong>
                                    </td>

                                    <td>
                                        {shipment.order?.id || "-"}
                                    </td>

                                    <td>
                                        {shipment.order?.order || "-"}
                                    </td>

                                    <td>{shipment.carrier}</td>

                                    <td>
                                        <span
                                            className={getStatusClass(
                                                shipment.status
                                            )}
                                        >
                                            {getStatusText(shipment.status)}
                                        </span>
                                    </td>

                                    <td>
                                        {shipment.expectedDelivery || "-"}
                                    </td>

                                    <td className="shipment-actions">
                                        <button
                                            type="button"
                                            className="shipment-edit-btn"
                                            disabled={isBusy || loading}
                                            onClick={() => handleEdit(shipment)}
                                            title="Edit shipment"
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className="shipment-history-btn"
                                            disabled={isBusy || loading}
                                            onClick={() =>
                                                handleViewHistory(shipment)
                                            }
                                            title="View shipment history"
                                        >
                                            View History
                                        </button>

                                        <button
                                            type="button"
                                            className="shipment-delete-btn"
                                            disabled={isBusy || loading}
                                            onClick={() => handleDelete(shipment)}
                                            title="Delete shipment"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* DELETE CONFIRMATION MODAL */}
            <ConfirmModal
                isOpen={selectedShipment !== null}
                title="Delete Shipment?"
                message={
                    selectedShipment
                        ? `Are you sure you want to delete shipment ${selectedShipment.trackingNumber}? This action cannot be undone.`
                        : ""
                }
                confirmText="Delete Shipment"
                cancelText="Cancel"
                onCancel={() => {
                    if (deletingId === null) {
                        setSelectedShipment(null);
                    }
                }}
                onConfirm={confirmDelete}
                loading={deletingId !== null}
            />

            {/* SHIPMENT HISTORY MODAL */}
            <HistoryModal
                isOpen={historyOpen}
                title={`Shipment #${historyShipmentId} History`}
                history={historyRecords}
                loading={historyLoading}
                error={historyError}
                onClose={closeHistory}
            />
        </div>
    );
}

export default Shipments;
