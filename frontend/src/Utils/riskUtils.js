// This helper file converts backend risk codes (e.g. "LOW_RISK")
// into clean display labels ("LOW RISK") and CSS badge classes
// so Suppliers, Dashboard, and SupplierRiskModal stay consistent.

export const formatRiskLabel = (risk) => {
  switch (risk) {
    case "LOW_RISK":
      return "LOW RISK";
    case "MEDIUM_RISK":
      return "MEDIUM RISK";
    case "HIGH_RISK":
      return "HIGH RISK";
    default:
      return "UNAVAILABLE";
  }
};

export const getRiskBadgeClass = (risk) => {
  switch (risk) {
    case "LOW_RISK":
      return "risk-badge risk-low";
    case "MEDIUM_RISK":
      return "risk-badge risk-medium";
    case "HIGH_RISK":
      return "risk-badge risk-high";
    default:
      return "risk-badge risk-unknown";
  }
};
