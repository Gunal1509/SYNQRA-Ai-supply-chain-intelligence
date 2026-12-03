
import React from "react";
import "../styles/EmptyState.css";

const ErrorState = ({
    message = "Unable to load data.",
    onRetry
}) => {
    return (
        <div className="empty-state">
            <div className="empty-state-icon">⚠️</div>

            <h3>{message}</h3>

            {onRetry && (
                <button onClick={onRetry}>
                    Retry
                </button>
            )}
        </div>
    );
};

export default ErrorState;
