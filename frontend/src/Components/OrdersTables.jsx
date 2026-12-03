
import React, {
    useState,
    useEffect,
    useRef,
    useCallback
} from "react";

import "../styles/Dashboardlayout.css";
import "../styles/Orders.css";
import HistoryModal from "./HistoryModal";

import {
    updates,
    submit,
    remove,
    getSuppliers,
    getOrdersPaged,
    getOrderHistory
} from "../Services/service";

import LoadingSpinner from "./LoadingSpinner";
import EmptyState from "./EmptyState";
import ErrorState from "./ErrorState";
import ConfirmModal from "./ConfirmModal";

const OrdersTable = () => {
    const [orders, setOrders] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [historyOpen, setHistoryOpen] = useState(false);
const [historyRecords, setHistoryRecords] = useState([]);
const [historyLoading, setHistoryLoading] = useState(false);
const [historyError, setHistoryError] = useState("");
const [historyOrderId, setHistoryOrderId] = useState(null);

    const [orderform, setOrder] = useState({
        id: "",
        order: "",
        supplierId: "",
        status: ""
    });

    const update = useRef({
        id: "",
        order: "",
        supplierId: "",
        supplier: "",
        status: ""
    });

    const addFormRef = useRef(null);
    const requestIdRef = useRef(0);
    const actionRef = useRef(false);
    const successTimerRef = useRef(null);

    const [editId, setEditId] = useState(null);
    const [editSupplierId, setEditSupplierId] = useState("");
    const [editOrderName, setEditOrderName] = useState("");
    const [isup, setup] = useState(false);

    // Validation errors
    const [addErrors, setAddErrors] = useState({});
    const [editErrors, setEditErrors] = useState({});

    // Confirmation modal
    const [selectedOrder, setSelectedOrder] = useState(null);

    // Pagination and filtering
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [page, setPage] = useState(0);
    const [size, setSize] = useState(5);
    const [sortBy, setSortBy] = useState("id");
    const [direction, setDirection] = useState("asc");

    const [totalElements, setTotalElements] = useState(0);
    const [totalPages, setTotalPages] = useState(0);

    // Loading and error states
    const [loading, setLoading] = useState(true);
    const [suppliersLoading, setSuppliersLoading] = useState(false);
    const [savingAction, setSavingAction] = useState(null);
    const [deletingId, setDeletingId] = useState(null);

    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [supplierError, setSupplierError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    const isBusy = savingAction !== null || deletingId !== null;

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
        };
    }, []);

    // LOAD SUPPLIERS
    const loadSuppliers = async () => {
        setSuppliersLoading(true);
        setSupplierError("");

        try {
            const data = await getSuppliers();
            setSuppliers(data || []);
        } catch (err) {
            console.error("Error loading suppliers:", err);
            setSupplierError("Failed to load suppliers.");
        } finally {
            setSuppliersLoading(false);
        }
    };

    useEffect(() => {
        loadSuppliers();
    }, []);

    // LOAD PAGINATED ORDERS
    const loadOrders = useCallback(async () => {
        const requestId = ++requestIdRef.current;

        setLoading(true);
        setError("");

        try {
            const data = await getOrdersPaged({
                page,
                size,
                search,
                status: statusFilter,
                sortBy,
                direction
            });

            if (requestId !== requestIdRef.current) return;

            setOrders(data.content || []);
            setTotalElements(data.totalElements || 0);
            setTotalPages(data.totalPages || 0);

        } catch (err) {
            if (requestId !== requestIdRef.current) return;

            console.error("Error loading orders:", err);

            setError(
                err.response?.data?.message ||
                "Failed to load orders. Please try again."
            );

        } finally {
            if (requestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, [
        page,
        size,
        search,
        statusFilter,
        sortBy,
        direction
    ]);

    useEffect(() => {
        loadOrders();

        return () => {
            requestIdRef.current++;
        };
    }, [loadOrders, refreshKey]);

    // RESET ORDER FORM
    const resetOrderForm = () => {
        setOrder({
            id: "",
            order: "",
            supplierId: "",
            status: ""
        });

        setAddErrors({});
    };

    // VALIDATE ADD FORM
    const validateAddForm = () => {
        const errors = {};

        if (!orderform.order.trim()) {
            errors.order = "Order name is required.";
        }

        if (!orderform.supplierId) {
            errors.supplierId = "Please select a supplier.";
        }

        setAddErrors(errors);

        return Object.keys(errors).length === 0;
    };

    // VALIDATE EDIT FORM
    const validateEditForm = () => {
        const errors = {};

        if (!editOrderName.trim()) {
            errors.order = "Order name is required.";
        }

        if (!editSupplierId) {
            errors.supplierId = "Please select a supplier.";
        }

        setEditErrors(errors);

        return Object.keys(errors).length === 0;
    };

    // ADD ORDER
    const handlesubmit = async (event) => {
        event.preventDefault();

        if (actionRef.current) return;

        setActionError("");
        setSuccessMessage("");

        if (!validateAddForm()) return;

        actionRef.current = true;
        setSavingAction("add");

        try {
            const newOrder = {
                ...orderform,
                order: orderform.order.trim(),
                supplierId: Number(orderform.supplierId),
                status: "INCOMPLETE"
            };

            const result = await submit(newOrder);

            if (!result) {
                setActionError("Failed to add order. Please try again.");
                return;
            }

            resetOrderForm();
            showSuccess("Order created successfully!");

            if (page !== 0) {
                setPage(0);
            } else {
                setRefreshKey((prev) => prev + 1);
            }

        } catch (err) {
            console.error("Error adding order:", err);
            setActionError(
                err.response?.data?.message || "Failed to add order."
            );
        } finally {
            actionRef.current = false;
            setSavingAction(null);
        }
    };

    // OPEN DELETE CONFIRMATION
    const handleDelete = (order) => {
        if (actionRef.current || isBusy || loading) return;

        setActionError("");
        setSuccessMessage("");
        setSelectedOrder(order);
    };

    // CONFIRM DELETE ORDER
    const confirmDelete = async () => {
        if (!selectedOrder || actionRef.current) return;

        actionRef.current = true;

        const orderId = selectedOrder.id;

        setActionError("");
        setDeletingId(orderId);

        try {
            const result = await remove(orderId);

            if (result === true) {
                setSelectedOrder(null);
                showSuccess("Order deleted successfully!");
                setRefreshKey((prev) => prev + 1);
            } else {
                setActionError(
                    "Unable to delete order. It may be linked to a shipment."
                );
                setSelectedOrder(null);
            }

        } catch (err) {
            console.error("Error deleting order:", err);

            setActionError(
                err.response?.data?.message || "Unable to delete order."
            );

            setSelectedOrder(null);

        } finally {
            actionRef.current = false;
            setDeletingId(null);
        }
    };

    // OPEN EDIT FORM
    const handleedit = (item) => {
        if (isBusy || loading) return;

        update.current = {
            id: item.id,
            order: item.order || "",
            supplierId: item.supplier?.id || "",
            supplier: item.supplier || "",
            status: item.status || ""
        };

        setEditOrderName(item.order || "");
        setEditSupplierId(String(item.supplier?.id || ""));
        setEditId(item.id);

        setEditErrors({});
        setActionError("");
        setSuccessMessage("");
        setup(false);
    };

    // UPDATE ORDER
    const handleupdate = async (event) => {
        event.preventDefault();

        if (actionRef.current) return;

        setActionError("");
        setSuccessMessage("");

        if (!validateEditForm()) return;

        actionRef.current = true;
        setSavingAction("update");

        try {
            const updatedOrder = {
                ...update.current,
                order: editOrderName.trim(),
                supplierId: Number(editSupplierId)
            };

            const result = await updates(updatedOrder);

            if (result === null || result === false) {
                setActionError("Failed to update order.");
                return;
            }

            setEditId(null);
            setEditSupplierId("");
            setEditOrderName("");
            setEditErrors({});

            setup(true);
            showSuccess("Order updated successfully!");

            setRefreshKey((prev) => prev + 1);

        } catch (err) {
            console.error("Error updating order:", err);

            setActionError(
                err.response?.data?.message || "Failed to update order."
            );
        } finally {
            actionRef.current = false;
            setSavingAction(null);
        }
    };

    // CANCEL EDIT
    const handleCancel = () => {
        if (isBusy) return;

        setEditId(null);
        setEditSupplierId("");
        setEditOrderName("");
        setEditErrors({});
        setActionError("");
    };
    const handleViewHistory = async (order) => {
    setHistoryOrderId(order.id);
    setHistoryRecords([]);
    setHistoryError("");
    setHistoryLoading(true);
    setHistoryOpen(true);

    try {
        const data = await getOrderHistory(order.id);

        setHistoryRecords(
            Array.isArray(data) ? data : []
        );
    } catch (err) {
        console.error("Failed to load order history:", err);

        setHistoryError(
            err.response?.data?.message ||
            "Unable to load order history. Please try again."
        );
    } finally {
        setHistoryLoading(false);
    }
};

    // DISPLAY STATUS
    const displayStatus = (status) => {
        switch ((status || "").toUpperCase()) {
            case "DELIVERED":
                return "Delivered";
            case "IN_TRANSIT":
                return "In Transit";
            case "DELAYED":
                return "Delayed";
            case "CANCELLED":
                return "Cancelled";
            case "INCOMPLETE":
                return "Incomplete";
            case "COMPLETE":
                return "Complete";
            default:
                return status || "Pending";
        }
    };

    // STATUS CSS CLASS
    const getStatusClass = (status) => {
        return `order-status status-${(status || "pending")
            .toLowerCase()
            .replace(/_/g, "-")}`;
    };

    const activeSuppliers = suppliers.filter(
        (supplier) => supplier.status === "Active"
    );

    return (
        <div className="orders-page">

            <div className="orders-header">
                <h1>Orders</h1>
                <p>Total orders: <strong>{totalElements}</strong></p>
            </div>

            {/* SUCCESS MESSAGE */}
            {successMessage && (
                <p className="order-success-message" role="status">
                    {successMessage}
                </p>
            )}

            {/* SEARCH, FILTER AND SORT */}
            <div className="input-search orders-toolbar">

                <input
                    type="text"
                    placeholder="Search order name or ID"
                    value={search}
                    disabled={loading}
                    onChange={(event) => {
                        setSearch(event.target.value);
                        setPage(0);
                    }}
                />

                <select
                    value={statusFilter}
                    disabled={loading}
                    onChange={(event) => {
                        setStatusFilter(event.target.value);
                        setPage(0);
                    }}
                >
                    <option value="ALL">All statuses</option>
                    <option value="INCOMPLETE">Incomplete</option>
                    <option value="COMPLETE">Complete</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="IN_TRANSIT">In Transit</option>
                    <option value="DELAYED">Delayed</option>
                    <option value="CANCELLED">Cancelled</option>
                </select>

                <label>
                    Rows:
                    <select
                        value={size}
                        disabled={loading}
                        onChange={(event) => {
                            setSize(Number(event.target.value));
                            setPage(0);
                        }}
                    >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                    </select>
                </label>

                <label>
                    Sort by:
                    <select
                        value={sortBy}
                        disabled={loading}
                        onChange={(event) => {
                            setSortBy(event.target.value);
                            setPage(0);
                        }}
                    >
                        <option value="id">Order ID</option>
                        <option value="order">Order Name</option>
                        <option value="status">Status</option>
                    </select>
                </label>

                <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                        setDirection((current) =>
                            current === "asc" ? "desc" : "asc"
                        )
                    }
                >
                    {direction === "asc"
                        ? "Ascending ↑"
                        : "Descending ↓"}
                </button>

            </div>

            {/* ACTION ERROR */}
            {actionError && (
                <p className="supplier-error" role="alert">
                    {actionError}
                </p>
            )}

            {/* SUPPLIER ERROR */}
            {supplierError && (
                <div className="supplier-error" role="alert">
                    <p>{supplierError}</p>
                    <button
                        type="button"
                        onClick={loadSuppliers}
                        disabled={suppliersLoading}
                    >
                        {suppliersLoading ? "Loading..." : "Retry suppliers"}
                    </button>
                </div>
            )}

            {/* ORDERS CONTENT */}
            {error ? (
                <ErrorState
                    message={error}
                    onRetry={loadOrders}
                />
            ) : loading ? (
                <LoadingSpinner message="Loading orders..." />
            ) : orders.length === 0 ? (
                <EmptyState
                    message="No orders found. Create your first order!"
                    actionLabel="Add your first order"
                    onAction={() =>
                        addFormRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "start"
                        })
                    }
                />
            ) : (

                /* RESPONSIVE TABLE */
                <div className="table-container orders-table-container">
                    <table className="tables orders-table">

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Order</th>
                                <th>Supplier ID</th>
                                <th>Supplier Name</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {orders.map((item) => (
                                <React.Fragment key={item.id}>

                                    <tr>
                                        <td>{item.id}</td>
                                        <td>{item.order}</td>

                                        <td>
                                            {item.supplier?.id || "No Supplier"}
                                        </td>

                                        <td>
                                            {item.supplier?.name || "No Supplier"}
                                        </td>

                                        <td>
                                            <span className={getStatusClass(item.status)}>
                                                {displayStatus(item.status)}
                                            </span>
                                        </td>

                                        <td className="order-actions">
                                            <button
    type="button"
    className="order-history-btn"
    disabled={isBusy || loading}
    onClick={() => handleViewHistory(item)}
    title="View order history"
>
    View History
</button>

                                            <button
                                                type="button"
                                                className="order-edit-btn"
                                                disabled={isBusy || loading}
                                                onClick={() => handleedit(item)}
                                                title="Edit order"
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="order-delete-btn"
                                                disabled={isBusy || loading}
                                                onClick={() => handleDelete(item)}
                                                title="Delete order"
                                            >
                                                Delete
                                            </button>

                                        </td>
                                    </tr>

                                    {/* INLINE EDIT FORM */}
                                    {editId === item.id && (
                                        <tr className="order-edit-row">
                                            <td colSpan="6">

                                                <form
                                                    className="orders-edit-form"
                                                    onSubmit={handleupdate}
                                                    noValidate
                                                >

                                                    <div className="order-form-field">
                                                        <input
                                                            name="order"
                                                            type="text"
                                                            value={editOrderName}
                                                            onChange={(event) => {
                                                                setEditOrderName(event.target.value);
                                                                setEditErrors((previous) => ({
                                                                    ...previous,
                                                                    order: ""
                                                                }));
                                                            }}
                                                            placeholder="Order name"
                                                            disabled={savingAction !== null}
                                                            aria-invalid={!!editErrors.order}
                                                        />

                                                        {editErrors.order && (
                                                            <small className="field-error" role="alert">
                                                                {editErrors.order}
                                                            </small>
                                                        )}
                                                    </div>

                                                    <div className="order-form-field">
                                                        <select
                                                            value={editSupplierId}
                                                            onChange={(event) => {
                                                                setEditSupplierId(event.target.value);
                                                                setEditErrors((previous) => ({
                                                                    ...previous,
                                                                    supplierId: ""
                                                                }));
                                                            }}
                                                            disabled={
                                                                savingAction !== null ||
                                                                suppliersLoading
                                                            }
                                                            aria-invalid={!!editErrors.supplierId}
                                                        >
                                                            <option value="">
                                                                Select Supplier
                                                            </option>

                                                            {suppliers
                                                                .filter(
                                                                    (supplier) =>
                                                                        supplier.status === "Active" ||
                                                                        String(supplier.id) === editSupplierId
                                                                )
                                                                .map((supplier) => (
                                                                    <option
                                                                        key={supplier.id}
                                                                        value={supplier.id}
                                                                    >
                                                                        {supplier.name}
                                                                    </option>
                                                                ))}
                                                        </select>

                                                        {editErrors.supplierId && (
                                                            <small className="field-error" role="alert">
                                                                {editErrors.supplierId}
                                                            </small>
                                                        )}
                                                    </div>

                                                    <button
                                                        type="submit"
                                                        disabled={isBusy}
                                                    >
                                                        {savingAction === "update"
                                                            ? "Updating..."
                                                            : "Update"}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="order-cancel-btn"
                                                        onClick={handleCancel}
                                                        disabled={isBusy}
                                                    >
                                                        Cancel
                                                    </button>

                                                </form>

                                            </td>
                                        </tr>
                                    )}

                                </React.Fragment>
                            ))}
                        </tbody>

                    </table>
                </div>
            )}

            {/* PAGINATION */}
            <div className="orders-pagination">

                <button
                    type="button"
                    disabled={loading || page === 0}
                    onClick={() =>
                        setPage((current) => Math.max(0, current - 1))
                    }
                >
                    Previous
                </button>

                <span>
                    Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
                </span>

                <button
                    type="button"
                    disabled={
                        loading ||
                        totalPages === 0 ||
                        page >= totalPages - 1
                    }
                    onClick={() => setPage((current) => current + 1)}
                >
                    Next
                </button>

            </div>

            {/* ADD ORDER FORM */}
            <div className="form-container orders-add-container" ref={addFormRef}>

                <h2>Add Order</h2>

                <form
                    className="orders-add-form"
                    onSubmit={handlesubmit}
                    noValidate
                >

                    <div className="order-form-field">
                        <label htmlFor="new-order-name">
                            Order Name *
                        </label>

                        <input
                            id="new-order-name"
                            name="order"
                            type="text"
                            placeholder="Order name"
                            value={orderform.order}
                            onChange={(event) => {
                                setOrder({
                                    ...orderform,
                                    order: event.target.value
                                });

                                setAddErrors((previous) => ({
                                    ...previous,
                                    order: ""
                                }));
                            }}
                            disabled={savingAction !== null || suppliersLoading}
                            aria-invalid={!!addErrors.order}
                        />

                        {addErrors.order && (
                            <small className="field-error" role="alert">
                                {addErrors.order}
                            </small>
                        )}
                    </div>

                    <div className="order-form-field">
                        <label htmlFor="new-order-supplier">
                            Supplier *
                        </label>

                        <select
                            id="new-order-supplier"
                            name="supplierId"
                            value={orderform.supplierId}
                            onChange={(event) => {
                                setOrder({
                                    ...orderform,
                                    supplierId: event.target.value
                                });

                                setAddErrors((previous) => ({
                                    ...previous,
                                    supplierId: ""
                                }));
                            }}
                            disabled={savingAction !== null || suppliersLoading}
                            aria-invalid={!!addErrors.supplierId}
                        >
                            <option value="">
                                {suppliersLoading
                                    ? "Loading suppliers..."
                                    : "Select Supplier"}
                            </option>

                            {activeSuppliers.map((supplier) => (
                                <option
                                    key={supplier.id}
                                    value={supplier.id}
                                >
                                    {supplier.name}
                                </option>
                            ))}
                        </select>

                        {addErrors.supplierId && (
                            <small className="field-error" role="alert">
                                {addErrors.supplierId}
                            </small>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={
                            savingAction !== null ||
                            suppliersLoading ||
                            activeSuppliers.length === 0
                        }
                    >
                        {savingAction === "add" ? "Adding..." : "Add Order"}
                    </button>

                    {!suppliersLoading &&
                        suppliers.length === 0 &&
                        !supplierError && (
                            <p>
                                Please add a supplier before creating an order.
                            </p>
                        )}

                </form>
            </div>

            {/* DELETE CONFIRMATION MODAL */}
            <ConfirmModal
                isOpen={selectedOrder !== null}
                title="Delete Order?"
                message={
                    selectedOrder
                        ? `Are you sure you want to delete order #${selectedOrder.id}? This action cannot be undone.`
                        : ""
                }
                confirmText="Delete Order"
                cancelText="Cancel"
                onCancel={() => {
                    if (deletingId === null) {
                        setSelectedOrder(null);
                    }
                }}
                onConfirm={confirmDelete}
                loading={deletingId !== null}
            />
            <HistoryModal
    isOpen={historyOpen}
    title={`Order #${historyOrderId} History`}
    history={historyRecords}
    loading={historyLoading}
    error={historyError}
    onClose={() => {
        if (!historyLoading) {
            setHistoryOpen(false);
            setHistoryOrderId(null);
            setHistoryRecords([]);
            setHistoryError("");
        }
    }}
/>

        </div>
    );
};

export default OrdersTable;
