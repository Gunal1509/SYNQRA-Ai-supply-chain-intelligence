import React, { useEffect, useState } from "react";
import { getActivityLogs } from "../Services/service";

const ActivityLogs = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [userId, setUserId] = useState("");
    const [action, setAction] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    const [page, setPage] = useState(0);
    const [pageData, setPageData] = useState({
        totalPages: 0,
        totalElements: 0,
        first: true,
        last: true
    });

    const pageSize = 10;

    const loadLogs = async () => {
        try {
            setLoading(true);
            setError("");

            const filters = {
                page,
                size: pageSize
            };

            if (userId.trim()) filters.userId = userId;
            if (action.trim()) filters.action = action;
            if (startDate) filters.startDate = startDate;
            if (endDate) filters.endDate = endDate;

            const data = await getActivityLogs(filters);

            setLogs(data.content || []);
            setPageData({
                totalPages: data.totalPages,
                totalElements: data.totalElements,
                first: data.first,
                last: data.last
            });
        } catch (err) {
            console.error("Failed to load activity logs:", err);
            setError("Unable to load activity logs.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLogs();
    }, [page]);

    const applyFilters = () => {
        setPage(0);
        // Load immediately when already on page zero.
        if (page === 0) loadLogs();
    };

    const clearFilters = () => {
        setUserId("");
        setAction("");
        setStartDate("");
        setEndDate("");
        setPage(0);

        getActivityLogs({ page: 0, size: pageSize })
            .then(data => {
                setLogs(data.content || []);
                setPageData({
                    totalPages: data.totalPages,
                    totalElements: data.totalElements,
                    first: data.first,
                    last: data.last
                });
            })
            .catch(() => setError("Unable to load activity logs."));
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return "-";

        return new Date(timestamp).toLocaleString();
    };

    return (
        <div style={styles.container}>
            <h2>Activity Logs</h2>
            <p style={styles.subtitle}>
                Monitor user and administrator activities.
            </p>

            <div style={styles.filterContainer}>
                <input
                    style={styles.input}
                    type="number"
                    placeholder="User ID"
                    value={userId}
                    onChange={e => setUserId(e.target.value)}
                />

                <input
                    style={styles.input}
                    type="text"
                    placeholder="Action (e.g. CREATE)"
                    value={action}
                    onChange={e => setAction(e.target.value)}
                />

                <input
                    style={styles.input}
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                />

                <input
                    style={styles.input}
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                />

                <button style={styles.button} onClick={applyFilters}>
                    Apply
                </button>

                <button style={styles.clearButton} onClick={clearFilters}>
                    Clear
                </button>
            </div>

            {error && <p style={styles.error}>{error}</p>}

            <div style={styles.tableWrapper}>
                <table style={styles.table}>
                    <thead>
                        <tr>
                            <th style={styles.th}>Username</th>
                            <th style={styles.th}>Action</th>
                            <th style={styles.th}>Entity</th>
                            <th style={styles.th}>Description</th>
                            <th style={styles.th}>Timestamp</th>
                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="5" style={styles.empty}>
                                    Loading activity logs...
                                </td>
                            </tr>
                        ) : logs.length === 0 ? (
                            <tr>
                                <td colSpan="5" style={styles.empty}>
                                    No activity logs found.
                                </td>
                            </tr>
                        ) : (
                            logs.map(log => (
                                <tr key={log.id}>
                                    <td style={styles.td}>
                                        {log.username || "Unknown"}
                                    </td>
                                    <td style={styles.td}>{log.action}</td>
                                    <td style={styles.td}>
                                        {log.entityType}
                                    </td>
                                    <td style={styles.td}>
                                        {log.description}
                                    </td>
                                    <td style={styles.td}>
                                        {formatDate(log.timestamp)}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div style={styles.pagination}>
                <span>
                    Total records: {pageData.totalElements}
                </span>

                <div>
                    <button
                        style={styles.pageButton}
                        disabled={pageData.first || loading}
                        onClick={() => setPage(prev => prev - 1)}
                    >
                        Previous
                    </button>

                    <span style={{ margin: "0 12px" }}>
                        Page {page + 1} of {Math.max(pageData.totalPages, 1)}
                    </span>

                    <button
                        style={styles.pageButton}
                        disabled={pageData.last || loading}
                        onClick={() => setPage(prev => prev + 1)}
                    >
                        Next
                    </button>
                </div>
            </div>
        </div>
    );
};

const styles = {
    container: {
        padding: "24px",
        width: "100%",
        boxSizing: "border-box"
    },
    subtitle: {
        color: "#777",
        marginBottom: "20px"
    },
    filterContainer: {
        display: "flex",
        flexWrap: "wrap",
        gap: "10px",
        marginBottom: "20px"
    },
    input: {
        padding: "10px",
        border: "1px solid #ccc",
        borderRadius: "6px"
    },
    button: {
        padding: "10px 18px",
        background: "#2563eb",
        color: "white",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer"
    },
    clearButton: {
        padding: "10px 18px",
        background: "#eee",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer"
    },
    tableWrapper: {
        width: "100%",
        overflowX: "auto"
    },
    table: {
        width: "100%",
        borderCollapse: "collapse",
        background: "white"
    },
    th: {
        padding: "13px",
        textAlign: "left",
        background: "#f3f4f6",
        borderBottom: "1px solid #ddd"
    },
    td: {
        padding: "13px",
        borderBottom: "1px solid #eee"
    },
    empty: {
        padding: "25px",
        textAlign: "center"
    },
    pagination: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: "20px",
        flexWrap: "wrap",
        gap: "12px"
    },
    pageButton: {
        padding: "8px 14px",
        cursor: "pointer"
    },
    error: {
        color: "red"
    }
};

export default ActivityLogs;