// This page manages supplier CRUD operations (create, edit, search, filter, sort, paginate)
// and displays each supplier's ML-predicted risk level and detailed risk modal.

import { useEffect, useState, useCallback, useRef } from "react";

import {
  createSupplier,
  updateSupplier,
  getSuppliersPaged,
  getSupplierRiskPrediction
} from "../Services/service";

import { formatRiskLabel, getRiskBadgeClass } from "../Utils/riskUtils";

import LoadingSpinner from "../Components/LoadingSpinner";
import EmptyState from "../Components/EmptyState";
import ErrorState from "../Components/ErrorState";
import SupplierRiskModal from "../Components/SupplierRiskModal";

import "../styles/Dashboardlayout.css";
import "../styles/Suppliers.css";

const initialForm = {
  name: "",
  contact: "",
  location: "",
  reliabilityScore: "",
  status: ""
};

const Suppliers = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [editId, setEditId] = useState(null);
  const [supplierForm, setSupplierForm] = useState(initialForm);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(5);
  const [sortBy, setSortBy] = useState("id");
  const [direction, setDirection] = useState("asc");

  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  // Supplier ML risk prediction state (keyed by supplier ID)
  const [riskPredictions, setRiskPredictions] = useState({});
  const [riskLoading, setRiskLoading] = useState(false);
  const [riskError, setRiskError] = useState("");
  const [selectedRiskSupplier, setSelectedRiskSupplier] = useState(null);

  const savingRef = useRef(false);

  // LOAD PREDICTIONS FOR CURRENT SUPPLIERS
  const loadRiskPredictions = useCallback(async (supplierList) => {
    if (!supplierList || supplierList.length === 0) {
      setRiskPredictions({});
      setRiskError("");
      return;
    }

    setRiskLoading(true);
    setRiskError("");

    const results = await Promise.allSettled(
      supplierList.map((supplier) =>
        getSupplierRiskPrediction(supplier.id, { skipAlert: true })
      )
    );

    const updatedMap = {};
    let failedCount = 0;

    results.forEach((result, index) => {
      const supplier = supplierList[index];
      if (result.status === "fulfilled") {
        updatedMap[supplier.id] = result.value;
      } else {
        failedCount++;
      }
    });

    setRiskPredictions(updatedMap);

    if (failedCount > 0) {
      setRiskError(
        "Some supplier risk predictions could not be loaded. Make sure the Python FastAPI service is running on port 8000."
      );
    }

    setRiskLoading(false);
  }, []);

  // LOAD SUPPLIERS
  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getSuppliersPaged({
        page,
        size,
        search,
        status: statusFilter,
        sortBy,
        direction
      });

      const list = data.content || [];
      setSuppliers(list);
      setTotalElements(data.totalElements || 0);
      setTotalPages(data.totalPages || 0);

      loadRiskPredictions(list);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load suppliers. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [page, size, search, statusFilter, sortBy, direction, loadRiskPredictions]);

  useEffect(() => {
    let cancelled = false;

    getSuppliersPaged({
      page,
      size,
      search,
      status: statusFilter,
      sortBy,
      direction
    })
      .then((data) => {
        if (cancelled) return;
        const list = data.content || [];
        setSuppliers(list);
        setTotalElements(data.totalElements || 0);
        setTotalPages(data.totalPages || 0);
        setError("");
        setLoading(false);
        loadRiskPredictions(list);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err.response?.data?.message ||
            "Failed to load suppliers. Please try again."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, size, search, statusFilter, sortBy, direction, loadRiskPredictions]);

  // RESET FORM
  const resetForm = () => {
    setSupplierForm(initialForm);
  };

  // HANDLE FORM CHANGE
  const handleChange = (event) => {
    const { name, value } = event.target;

    setSupplierForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // PREPARE SUPPLIER DATA
  const prepareSupplierData = () => ({
    ...supplierForm,
    reliabilityScore:
      supplierForm.reliabilityScore === ""
        ? null
        : Number(supplierForm.reliabilityScore)
  });

  // ADD SUPPLIER
  const handleAdd = async (event) => {
    event.preventDefault();

    if (savingRef.current) return;

    savingRef.current = true;
    setSaving(true);
    setActionError("");

    try {
      await createSupplier(prepareSupplierData());

      resetForm();
      setEditId(null);

      if (page === 0) {
        await loadSuppliers();
      } else {
        setPage(0);
      }
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          "Unable to add supplier. Please try again."
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  // EDIT SUPPLIER
  const handleEdit = (supplier) => {
    if (saving || loading) return;

    setEditId(supplier.id);
    setActionError("");

    setSupplierForm({
      name: supplier.name || "",
      contact: supplier.contact || "",
      location: supplier.location || "",
      reliabilityScore: supplier.reliabilityScore ?? "",
      status: supplier.status || ""
    });

    document
      .querySelector(".supplier-edit-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // UPDATE SUPPLIER
  const handleUpdate = async (event) => {
    event.preventDefault();

    if (savingRef.current || editId === null) return;

    savingRef.current = true;
    setSaving(true);
    setActionError("");

    try {
      await updateSupplier(editId, prepareSupplierData());

      setEditId(null);
      resetForm();

      await loadSuppliers();
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          "Unable to update supplier. Please try again."
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  // CANCEL EDIT
  const handleCancel = () => {
    if (saving) return;

    setEditId(null);
    resetForm();
    setActionError("");
  };

  // SCROLL TO ADD FORM
  const scrollToAddForm = () => {
    document
      .querySelector(".supplier-add-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="suppliers-page">
      <div className="suppliers-header">
        <div>
          <h1>Suppliers</h1>
          <p>Manage your suppliers, performance, and ML risk predictions.</p>
        </div>

        <div className="supplier-total">
          Total Suppliers: <strong>{totalElements}</strong>
        </div>
      </div>

      {/* ACTION ERROR */}
      {actionError && (
        <div className="supplier-error" role="alert">
          {actionError}
        </div>
      )}

      {/* ADD SUPPLIER FORM */}
      {editId === null && (
        <div className="supplier-form-card supplier-add-form">
          <h2>Add Supplier</h2>

          <form onSubmit={handleAdd}>
            <div className="supplier-form-grid">
              <div className="supplier-field">
                <label htmlFor="supplier-name">Name</label>
                <input
                  id="supplier-name"
                  type="text"
                  name="name"
                  placeholder="Supplier Name"
                  value={supplierForm.name}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />
              </div>

              <div className="supplier-field">
                <label htmlFor="supplier-contact">Contact</label>
                <input
                  id="supplier-contact"
                  type="text"
                  name="contact"
                  placeholder="Contact Number"
                  value={supplierForm.contact}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />
              </div>

              <div className="supplier-field">
                <label htmlFor="supplier-location">Location</label>
                <input
                  id="supplier-location"
                  type="text"
                  name="location"
                  placeholder="Location"
                  value={supplierForm.location}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />
              </div>

              <div className="supplier-field">
                <label htmlFor="supplier-score">Reliability Score</label>
                <input
                  id="supplier-score"
                  type="number"
                  name="reliabilityScore"
                  placeholder="0 - 100"
                  value={supplierForm.reliabilityScore}
                  onChange={handleChange}
                  min="0"
                  max="100"
                  step="0.1"
                  disabled={saving}
                  required
                />
              </div>

              <div className="supplier-field">
                <label htmlFor="supplier-status">Status</label>
                <select
                  id="supplier-status"
                  name="status"
                  value={supplierForm.status}
                  onChange={handleChange}
                  disabled={saving}
                  required
                >
                  <option value="">Select Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="supplier-primary-btn"
              disabled={saving}
            >
              {saving ? "Adding..." : "+ Add Supplier"}
            </button>
          </form>
        </div>
      )}

      {/* EDIT SUPPLIER FORM */}
      {editId !== null && (
        <div className="supplier-form-card supplier-edit-form">
          <h2>Edit Supplier #{editId}</h2>

          <form onSubmit={handleUpdate}>
            <div className="supplier-form-grid">
              <div className="supplier-field">
                <label htmlFor="edit-supplier-name">Name</label>
                <input
                  id="edit-supplier-name"
                  type="text"
                  name="name"
                  value={supplierForm.name}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />
              </div>

              <div className="supplier-field">
                <label htmlFor="edit-supplier-contact">Contact</label>
                <input
                  id="edit-supplier-contact"
                  type="text"
                  name="contact"
                  value={supplierForm.contact}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />
              </div>

              <div className="supplier-field">
                <label htmlFor="edit-supplier-location">Location</label>
                <input
                  id="edit-supplier-location"
                  type="text"
                  name="location"
                  value={supplierForm.location}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />
              </div>

              <div className="supplier-field">
                <label htmlFor="edit-supplier-score">Reliability Score</label>
                <input
                  id="edit-supplier-score"
                  type="number"
                  name="reliabilityScore"
                  value={supplierForm.reliabilityScore}
                  onChange={handleChange}
                  min="0"
                  max="100"
                  step="0.1"
                  disabled={saving}
                  required
                />
              </div>

              <div className="supplier-field">
                <label htmlFor="edit-supplier-status">Status</label>
                <select
                  id="edit-supplier-status"
                  name="status"
                  value={supplierForm.status}
                  onChange={handleChange}
                  disabled={saving}
                  required
                >
                  <option value="">Select Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="supplier-form-actions">
              <button
                type="submit"
                className="supplier-primary-btn"
                disabled={saving}
              >
                {saving ? "Updating..." : "Update Supplier"}
              </button>

              <button
                type="button"
                className="supplier-cancel-btn"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SEARCH AND FILTER TOOLBAR */}
      <div className="supplier-toolbar">
        <input
          type="text"
          placeholder="Search name or location..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(0);
          }}
          disabled={loading}
        />

        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(0);
          }}
          disabled={loading}
        >
          <option value="ALL">All statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <label>
          Rows:
          <select
            value={size}
            onChange={(event) => {
              setSize(Number(event.target.value));
              setPage(0);
            }}
            disabled={loading}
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
            onChange={(event) => {
              setSortBy(event.target.value);
              setPage(0);
            }}
            disabled={loading}
          >
            <option value="id">ID</option>
            <option value="name">Name</option>
            <option value="location">Location</option>
            <option value="status">Status</option>
            <option value="reliabilityScore">Reliability Score</option>
          </select>
        </label>

        <button
          type="button"
          disabled={loading}
          onClick={() =>
            setDirection((current) => (current === "asc" ? "desc" : "asc"))
          }
        >
          {direction === "asc" ? "Ascending ↑" : "Descending ↓"}
        </button>
      </div>

      {/* RISK PREDICTION WARNING BANNER */}
      {riskError && (
        <div className="supplier-warning-banner" role="alert">
          <span>{riskError}</span>
          <button
            type="button"
            onClick={() => loadRiskPredictions(suppliers)}
            disabled={riskLoading}
          >
            {riskLoading ? "Retrying..." : "Retry Predictions"}
          </button>
        </div>
      )}

      {/* SUPPLIER RESULTS TABLE */}
      {error ? (
        <ErrorState message={error} onRetry={loadSuppliers} />
      ) : loading ? (
        <LoadingSpinner message="Loading suppliers..." />
      ) : suppliers.length === 0 ? (
        <EmptyState
          message="No suppliers found."
          actionLabel={editId === null ? "Add your first supplier" : undefined}
          onAction={editId === null ? scrollToAddForm : undefined}
        />
      ) : (
        <div className="table-container">
          <table className="tables">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Contact</th>
                <th>Location</th>
                <th>Reliability Score</th>
                <th>Status</th>
                <th>Risk Level</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {suppliers.map((supplier) => {
                const prediction = riskPredictions[supplier.id];
                const predictedRisk = prediction?.predictedRisk;

                return (
                  <tr key={supplier.id}>
                    <td>#{supplier.id}</td>
                    <td>
                      <strong>{supplier.name}</strong>
                    </td>
                    <td>{supplier.contact}</td>
                    <td>{supplier.location}</td>
                    <td>
                      {prediction
                        ? `${prediction.reliabilityScore} / 100`
                        : supplier.reliabilityScore}
                    </td>
                    <td>
                      <span
                        className={`supplier-status ${
                          supplier.status?.toLowerCase() === "active"
                            ? "status-active"
                            : "status-inactive"
                        }`}
                      >
                        {supplier.status}
                      </span>
                    </td>
                    <td>
                      {riskLoading && !prediction ? (
                        <span className="risk-loading-text">Predicting...</span>
                      ) : (
                        <span className={getRiskBadgeClass(predictedRisk)}>
                          {formatRiskLabel(predictedRisk)}
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="supplier-table-actions">
                        <button
                          type="button"
                          className="supplier-table-edit-btn"
                          disabled={saving || loading}
                          onClick={() => handleEdit(supplier)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="supplier-risk-btn"
                          disabled={saving || loading}
                          onClick={() => setSelectedRiskSupplier(supplier)}
                        >
                          Risk Details
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* PAGINATION */}
      <div className="supplier-pagination">
        <button
          type="button"
          disabled={loading || page === 0}
          onClick={() => setPage((current) => current - 1)}
        >
          Previous
        </button>

        <span>
          Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
        </span>

        <button
          type="button"
          disabled={loading || totalPages === 0 || page >= totalPages - 1}
          onClick={() => setPage((current) => current + 1)}
        >
          Next
        </button>
      </div>

      {/* SUPPLIER RISK DETAILS MODAL */}
      {selectedRiskSupplier && (
        <SupplierRiskModal
          key={selectedRiskSupplier.id}
          isOpen
          supplier={selectedRiskSupplier}
          onClose={() => setSelectedRiskSupplier(null)}
        />
      )}
    </div>
  );
};

export default Suppliers;
