
import React from "react";
import "../styles/EmptyState.css";

const EmptyState = ({
    message = "No records found.",
    actionLabel,
    onAction
}) => {
    return (
        <div className="empty-state">
            <div className="empty-state-icon">📭</div>

            <h3>{message}</h3>

            {actionLabel && onAction && (
                <button onClick={onAction}>
                    {actionLabel}
                </button>
            )}
        </div>
    );
};

export default EmptyState;
