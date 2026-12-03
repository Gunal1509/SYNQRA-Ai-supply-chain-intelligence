
import React from "react";
import "../styles/HistoryModal.css";

function HistoryModal({
    isOpen,
    title,
    history = [],
    loading = false,
    error = "",
    onClose
}) {
    if (!isOpen) return null;

    const formatDate = (date) => {
        if (!date) return "Date unavailable";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Invalid date";
        }

        return parsedDate.toLocaleString();
    };

    return (
        <div
            className="history-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                className="history-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="history-modal-title"
            >
                <div className="history-modal-header">
                    <div>
                        <h2 id="history-modal-title">{title}</h2>
                        <p>Track all recorded status changes.</p>
                    </div>

                    <button
                        type="button"
                        className="history-close-btn"
                        onClick={onClose}
                        aria-label="Close history"
                    >
                        ×
                    </button>
                </div>

                <div className="history-modal-body">
                    {loading ? (
                        <p className="history-state">
                            Loading history...
                        </p>
                    ) : error ? (
                        <p className="history-error" role="alert">
                            {error}
                        </p>
                    ) : history.length === 0 ? (
                        <p className="history-state">
                            No history records found.
                        </p>
                    ) : (
                        <div className="history-timeline">
                            {history.map((item) => (
                                <div
                                    className="history-item"
                                    key={item.id}
                                >
                                    <div className="history-marker" />

                                    <div className="history-item-content">
                                        <p className="history-date">
                                            {formatDate(item.updatedAt)}
                                        </p>

                                        <h3>
                                            {item.previousStatus
                                                ? item.previousStatus.replace(
                                                    /_/g,
                                                    " "
                                                )
                                                : "Created"}
                                            {" → "}
                                            {item.newStatus?.replace(
                                                /_/g,
                                                " "
                                            ) || "Unknown"}
                                        </h3>

                                        <p className="history-remarks">
                                            {item.remarks ||
                                                "No remarks provided."}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="history-modal-footer">
                    <button
                        type="button"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

export default HistoryModal;
