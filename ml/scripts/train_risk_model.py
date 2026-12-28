"""
train_risk_model.py

What this file does:
- Loads the cleaned supplier dataset from ml/data/supplier_performance_clean.csv.
- Separates input features (X) and target risk labels (y).
- Encodes categorical risk labels into numbers using LabelEncoder.
- Splits the dataset into training data (80%) and testing data (20%).
- Trains a RandomForestClassifier ONLY on the training set.
- Evaluates the model on the unseen test set (accuracy, precision, recall,
  F1-score, confusion matrix, and classification report).
- Saves the trained model bundle to ml/models/supplier_risk_model.joblib.
- Loads the saved model and tests predictions on sample supplier inputs.

Why this file is needed:
- A trained Random Forest model learns patterns from historical supplier
  metrics so SYNQRA can predict supplier risk automatically for new or
  updated supplier records.

Programming & ML concepts used:
- Supervised Learning & Classification (scikit-learn)
- Label Encoding (LabelEncoder)
- Train/Test Split (train_test_split)
- Random Forest Classifier (RandomForestClassifier)
- Model Evaluation Metrics (accuracy, precision, recall, F1, confusion matrix)
- Model Persistence (joblib)
"""

from pathlib import Path
import sys

import joblib
import matplotlib
matplotlib.use("Agg")  # Non-interactive backend so charts save cleanly to files.
import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
CHARTS_DIR = DATA_DIR / "charts"
MODELS_DIR = BASE_DIR / "models"

CLEAN_CSV = DATA_DIR / "supplier_performance_clean.csv"
MODEL_PATH = MODELS_DIR / "supplier_risk_model.joblib"

# Input features (X) must match the columns prepared on Day 38.
FEATURE_COLUMNS = [
    "totalOrders",
    "completedOrders",
    "delayedShipments",
    "onTimeDeliveries",
    "cancelledOrders",
    "onTimeDeliveryRate",
    "averageDeliveryDelayDays",
]

TARGET_COLUMN = "risk_label"


def load_dataset(csv_path):
    """Loads the prepared CSV dataset and checks that required columns exist."""
    if not csv_path.exists():
        print(f"Error: Prepared dataset not found at {csv_path}")
        print("Run Day 38 scripts first:")
        print("  1. python scripts/export_supplier_data.py")
        print("  2. python scripts/prepare_supplier_data.py")
        sys.exit(1)

    df = pd.read_csv(csv_path)
    if df.empty:
        print("Error: Prepared CSV is empty (0 rows). Cannot train a model.")
        sys.exit(1)

    missing_cols = [col for col in FEATURE_COLUMNS + [TARGET_COLUMN] if col not in df.columns]
    if missing_cols:
        print(f"Error: Missing required column(s) in CSV: {missing_cols}")
        sys.exit(1)

    return df


def save_confusion_matrix_chart(cm, class_names, output_path):
    """Saves a visual heatmap of the confusion matrix."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    plt.figure(figsize=(6, 4))
    sns.heatmap(
        cm,
        annot=True,
        fmt="d",
        cmap="Blues",
        xticklabels=class_names,
        yticklabels=class_names,
    )
    plt.title("Random Forest Confusion Matrix (Test Set)")
    plt.xlabel("Predicted Risk Label")
    plt.ylabel("Actual Risk Label")
    plt.tight_layout()
    plt.savefig(output_path, dpi=150)
    plt.close()
    print(f"Saved confusion matrix chart: {output_path}")


def test_sample_predictions(model_path):
    """Loads the saved .joblib model and predicts risk for sample supplier inputs."""
    print("\n=== Testing Saved Model with Sample Supplier Data ===")

    saved_bundle = joblib.load(model_path)
    loaded_model = saved_bundle["model"]
    loaded_encoder = saved_bundle["label_encoder"]
    feature_cols = saved_bundle["feature_columns"]

    # Sample supplier feature rows (for demonstration only — not stored in database).
    samples = pd.DataFrame(
        [
            {
                "totalOrders": 25,
                "completedOrders": 24,
                "delayedShipments": 1,
                "onTimeDeliveries": 23,
                "cancelledOrders": 1,
                "onTimeDeliveryRate": 95.83,
                "averageDeliveryDelayDays": 0.25,
            },
            {
                "totalOrders": 15,
                "completedOrders": 12,
                "delayedShipments": 4,
                "onTimeDeliveries": 8,
                "cancelledOrders": 2,
                "onTimeDeliveryRate": 66.67,
                "averageDeliveryDelayDays": 3.0,
            },
            {
                "totalOrders": 10,
                "completedOrders": 4,
                "delayedShipments": 3,
                "onTimeDeliveries": 1,
                "cancelledOrders": 4,
                "onTimeDeliveryRate": 25.0,
                "averageDeliveryDelayDays": 7.5,
            },
        ]
    )

    sample_descriptions = [
        "Sample 1 (High on-time rate, low delay)",
        "Sample 2 (Moderate on-time rate, 3-day avg delay)",
        "Sample 3 (Low on-time rate, high delay & cancellations)",
    ]

    predicted_indices = loaded_model.predict(samples[feature_cols])
    predicted_labels = loaded_encoder.inverse_transform(predicted_indices)

    for desc, label in zip(sample_descriptions, predicted_labels):
        print(f"  {desc} -> Predicted Risk: {label}")


def main():
    print("=== SYNQRA Supplier Risk Model Training (Day 39) ===")

    # 1. Load the prepared CSV
    df = load_dataset(CLEAN_CSV)
    print(f"Loaded {len(df)} supplier row(s) from {CLEAN_CSV}")

    # Report class distribution honestly (never hide class imbalance)
    print("\n=== Class Distribution in Dataset ===")
    class_counts = df[TARGET_COLUMN].value_counts()
    print(class_counts)

    if len(df) < 5:
        print(
            f"\n[Insufficient Dataset] Only {len(df)} row(s) found. "
            "At least 5 rows are needed to perform a train/test split and evaluate a model."
        )
        sys.exit(1)

    if len(class_counts) < 2:
        print(
            "\n[Insufficient Class Variety] All rows currently share the same risk label. "
            "A classifier needs at least 2 different risk classes to learn patterns."
        )
        sys.exit(1)

    # 2. Separate features (X) and target (y)
    X = df[FEATURE_COLUMNS]
    y_raw = df[TARGET_COLUMN].astype(str)

    # 3. Encode categorical target labels into numeric values
    label_encoder = LabelEncoder()
    y = label_encoder.fit_transform(y_raw)
    print("\nEncoded target classes:")
    for index, label in enumerate(label_encoder.classes_):
        print(f"  {index} -> {label}")

    # 4. Split data into training and testing sets (80% train, 20% test)
    # Use stratified split only when every class has >= 2 samples and test set is large enough.
    min_class_count = int(pd.Series(y).value_counts().min())
    test_count = max(1, int(round(len(df) * 0.2)))
    use_stratify = min_class_count >= 2 and test_count >= len(label_encoder.classes_)

    if use_stratify:
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )
    else:
        print(
            "\n[Warning] Dataset is too small or imbalanced for stratified splitting. "
            "Using standard random train_test_split without stratification."
        )
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )

    print(f"\nTraining rows: {len(X_train)}, Testing rows: {len(X_test)}")

    # 5 & 6. Import and train RandomForestClassifier ONLY on training data
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)
    print("RandomForestClassifier training completed.")

    # 7. Generate supplier risk predictions on unseen test data
    y_pred = model.predict(X_test)

    # 8, 9, 10, 11. Evaluate accuracy, confusion matrix, classification report, precision, recall, F1
    accuracy = accuracy_score(y_test, y_pred)
    precision = precision_score(y_test, y_pred, average="weighted", zero_division=0)
    recall = recall_score(y_test, y_pred, average="weighted", zero_division=0)
    f1 = f1_score(y_test, y_pred, average="weighted", zero_division=0)

    all_label_indices = list(range(len(label_encoder.classes_)))
    cm = confusion_matrix(y_test, y_pred, labels=all_label_indices)
    report = classification_report(
        y_test,
        y_pred,
        labels=all_label_indices,
        target_names=label_encoder.classes_,
        zero_division=0,
    )

    print("\n=== Model Evaluation Results (Test Set) ===")
    print(f"Accuracy : {accuracy:.4f} ({accuracy * 100:.2f}%)")
    print(f"Precision (weighted): {precision:.4f}")
    print(f"Recall    (weighted): {recall:.4f}")
    print(f"F1-Score  (weighted): {f1:.4f}")

    print("\n=== Confusion Matrix ===")
    print(pd.DataFrame(cm, index=label_encoder.classes_, columns=label_encoder.classes_))

    print("\n=== Classification Report ===")
    print(report)

    if len(df) < 30:
        print(
            f"[Honest Evaluation Note] Your dataset has only {len(df)} total rows "
            f"({len(X_test)} test row(s)). Do NOT treat high or low accuracy on a "
            "very small test set as proof of production performance. Also remember "
            "that target labels were created using rules on the input features."
        )

    save_confusion_matrix_chart(
        cm,
        label_encoder.classes_,
        CHARTS_DIR / "confusion_matrix.png",
    )

    # 12. Save the model bundle using joblib
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    model_bundle = {
        "model": model,
        "label_encoder": label_encoder,
        "feature_columns": FEATURE_COLUMNS,
    }
    joblib.dump(model_bundle, MODEL_PATH)
    print(f"\nSaved trained model to: {MODEL_PATH}")

    # 13. Test predictions using sample supplier data
    test_sample_predictions(MODEL_PATH)


if __name__ == "__main__":
    main()
