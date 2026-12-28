"""
prepare_supplier_data.py

What this file does:
- Loads raw supplier performance data from ml/data/supplier_performance_raw.csv.
- Removes duplicate rows and handles missing values safely.
- Explores basic statistics (shape, missing values, summary stats).
- Assigns rule-based risk target labels (LOW_RISK, MEDIUM_RISK, HIGH_RISK).
- Creates basic charts using Matplotlib and Seaborn.
- Saves the clean dataset to ml/data/supplier_performance_clean.csv.

Why this file is needed:
- Real-world data often contains duplicates, missing values, or formatting
  issues. Machine Learning models require clean numeric input features (X)
  and clearly defined target labels (y).
- NOTE: No ML model is trained in this script (Day 38 is data preparation only).

Programming concepts used:
- DataFrames (pandas)
- Numeric array operations (numpy)
- Exploratory Data Analysis (EDA)
- Rule-based target labeling
- Data visualization (matplotlib, seaborn)
"""

from pathlib import Path
import sys

import matplotlib
matplotlib.use("Agg")  # Use non-interactive backend so charts save cleanly to files.
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
CHARTS_DIR = DATA_DIR / "charts"

RAW_CSV = DATA_DIR / "supplier_performance_raw.csv"
CLEAN_CSV = DATA_DIR / "supplier_performance_clean.csv"

# Input features (X) selected for Machine Learning.
# Notice we do NOT include reliabilityScore inside X because reliabilityScore
# is a composite formula derived from these same delivery/cancellation metrics.
FEATURE_COLUMNS = [
    "totalOrders",
    "completedOrders",
    "delayedShipments",
    "onTimeDeliveries",
    "cancelledOrders",
    "onTimeDeliveryRate",
    "averageDeliveryDelayDays",
]

NUMERIC_COLUMNS = [
    "storedReliabilityScore",
    "totalOrders",
    "completedOrders",
    "delayedShipments",
    "onTimeDeliveries",
    "missingDeliveryDateShipments",
    "cancelledOrders",
    "onTimeDeliveryRate",
    "averageDeliveryDelayDays",
    "reliabilityScore",
]


def assign_risk_label(row):
    """
    Assigns a rule-based risk label (y) for each supplier.

    IMPORTANT LIMITATION:
    These labels are generated using transparent business rules based on the
    supplier's historical delivery/cancellation metrics, NOT independent ground
    truth risk audits. We document this clearly so we do not overstate model
    performance when training on Day 39.

    Rules:
    1. If a supplier has 0 orders or 0 measurable deliveries:
       - If cancellation rate > 30% -> HIGH_RISK
       - Otherwise -> MEDIUM_RISK (insufficient delivery history)
    2. If measurable deliveries > 0:
       - HIGH_RISK: onTimeDeliveryRate < 60% OR averageDeliveryDelayDays > 5.0
                    OR cancellationRate > 30%
       - MEDIUM_RISK: onTimeDeliveryRate < 85% OR averageDeliveryDelayDays > 2.0
                      OR cancellationRate > 15%
       - LOW_RISK: onTimeDeliveryRate >= 85% AND averageDeliveryDelayDays <= 2.0
                   AND cancellationRate <= 15%
    """
    total_orders = row["totalOrders"]
    cancelled_orders = row["cancelledOrders"]
    measurable_deliveries = row["onTimeDeliveries"] + row["delayedShipments"]
    on_time_rate = row["onTimeDeliveryRate"]
    avg_delay = row["averageDeliveryDelayDays"]

    cancellation_rate = (
        (cancelled_orders / total_orders) * 100.0 if total_orders > 0 else 0.0
    )

    if total_orders == 0 or measurable_deliveries == 0:
        if cancellation_rate > 30.0:
            return "HIGH_RISK"
        return "MEDIUM_RISK"

    if on_time_rate < 60.0 or avg_delay > 5.0 or cancellation_rate > 30.0:
        return "HIGH_RISK"

    if on_time_rate < 85.0 or avg_delay > 2.0 or cancellation_rate > 15.0:
        return "MEDIUM_RISK"

    return "LOW_RISK"


def clean_dataset(df):
    """Removes duplicates and handles missing values in the DataFrame."""
    initial_rows = len(df)

    # 1. Remove exact duplicate rows and duplicate supplier IDs.
    df = df.drop_duplicates()
    if "supplierId" in df.columns:
        df = df.drop_duplicates(subset=["supplierId"], keep="first")

    removed_duplicates = initial_rows - len(df)
    print(f"Duplicates removed: {removed_duplicates}")

    # 2. Fill missing text columns cleanly.
    if "supplierName" in df.columns:
        df["supplierName"] = df["supplierName"].fillna("Unknown Supplier").astype(str).str.strip()
    if "supplierStatus" in df.columns:
        df["supplierStatus"] = df["supplierStatus"].fillna("Unknown").astype(str).str.strip()

    # 3. Convert numeric columns safely and replace missing values with 0.0.
    for col in NUMERIC_COLUMNS:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0.0)

    # Ensure counts are stored as non-negative values.
    count_cols = [
        "totalOrders",
        "completedOrders",
        "delayedShipments",
        "onTimeDeliveries",
        "missingDeliveryDateShipments",
        "cancelledOrders",
    ]
    for col in count_cols:
        if col in df.columns:
            df[col] = np.maximum(df[col], 0).astype(int)

    return df.reset_index(drop=True)


def explore_dataset(df):
    """Prints basic dataset statistics and checks dataset size honestly."""
    print("\n=== Dataset Overview ===")
    print(f"Total suppliers (rows): {len(df)}")
    print(f"Total columns: {len(df.columns)}")

    print("\n=== Missing Values Per Column ===")
    print(df.isnull().sum())

    print("\n=== Summary Statistics (Input Features X) ===")
    print(df[FEATURE_COLUMNS].describe().round(2))

    print("\n=== Target Label Distribution (y = risk_label) ===")
    print(df["risk_label"].value_counts())

    if len(df) < 30:
        print(
            f"\n[Honest Data Warning] Only {len(df)} supplier row(s) are available. "
            "A dataset this small is useful for learning the ML pipeline, "
            "but it is too small to expect reliable generalization from a Random Forest model."
        )


def create_visualizations(df):
    """Generates basic exploratory charts and saves them as PNG images."""
    CHARTS_DIR.mkdir(parents=True, exist_ok=True)
    sns.set_theme(style="whitegrid")

    # 1. Risk Label Distribution Bar Chart
    plt.figure(figsize=(6, 4))
    order = ["LOW_RISK", "MEDIUM_RISK", "HIGH_RISK"]
    counts = df["risk_label"].value_counts().reindex(order, fill_value=0)
    sns.barplot(x=counts.index, y=counts.values, hue=counts.index, palette="viridis", legend=False)
    plt.title("Supplier Risk Label Distribution (Rule-Based)")
    plt.xlabel("Risk Category")
    plt.ylabel("Number of Suppliers")
    plt.tight_layout()
    risk_chart_path = CHARTS_DIR / "risk_label_distribution.png"
    plt.savefig(risk_chart_path, dpi=150)
    plt.close()
    print(f"Saved chart: {risk_chart_path}")

    # 2. On-Time Delivery Rate Distribution
    plt.figure(figsize=(6, 4))
    sns.histplot(df["onTimeDeliveryRate"], bins=10, kde=len(df) >= 3, color="#2563eb")
    plt.title("Distribution of Supplier On-Time Delivery Rate (%)")
    plt.xlabel("On-Time Delivery Rate (%)")
    plt.ylabel("Number of Suppliers")
    plt.tight_layout()
    rate_chart_path = CHARTS_DIR / "ontime_delivery_rate_distribution.png"
    plt.savefig(rate_chart_path, dpi=150)
    plt.close()
    print(f"Saved chart: {rate_chart_path}")

    # 3. Feature Correlation Heatmap (only if we have at least 2 rows)
    if len(df) >= 2:
        plt.figure(figsize=(8, 6))
        corr_matrix = df[FEATURE_COLUMNS].corr()
        sns.heatmap(corr_matrix, annot=True, fmt=".2f", cmap="coolwarm", center=0)
        plt.title("Correlation Heatmap of Supplier Performance Features (X)")
        plt.tight_layout()
        heatmap_path = CHARTS_DIR / "feature_correlation_heatmap.png"
        plt.savefig(heatmap_path, dpi=150)
        plt.close()
        print(f"Saved chart: {heatmap_path}")
    else:
        print("Skipping correlation heatmap because at least 2 rows are needed.")


def main():
    print("=== SYNQRA Supplier Data Preparation (Day 38) ===")

    if not RAW_CSV.exists():
        print(f"Error: Raw CSV not found at {RAW_CSV}")
        print("Run export_supplier_data.py first to export data from SYNQRA.")
        sys.exit(1)

    df_raw = pd.read_csv(RAW_CSV)
    if df_raw.empty:
        print("Error: Raw CSV is empty (0 rows). Add supplier data in SYNQRA and re-export.")
        sys.exit(1)

    print(f"Loaded {len(df_raw)} row(s) from {RAW_CSV}")

    # Clean data
    df_clean = clean_dataset(df_raw)

    # Create target label y using documented rules
    df_clean["risk_label"] = df_clean.apply(assign_risk_label, axis=1)

    # Explore dataset statistics
    explore_dataset(df_clean)

    # Identify X and y clearly
    X = df_clean[FEATURE_COLUMNS]
    y = df_clean["risk_label"]
    print(f"\nPrepared X shape: {X.shape}, y shape: {y.shape}")

    # Create visualizations
    create_visualizations(df_clean)

    # Save clean dataset ready for Day 39 Random Forest training
    output_columns = ["supplierId", "supplierName"] + FEATURE_COLUMNS + [
        "missingDeliveryDateShipments",
        "reliabilityScore",
        "risk_label",
    ]
    df_clean[output_columns].to_csv(CLEAN_CSV, index=False)
    print(f"\nClean ML dataset saved to: {CLEAN_CSV}")
    print("Day 38 complete! (No model trained yet — training happens on Day 39.)")


if __name__ == "__main__":
    main()
