# SYNQRA — Machine Learning Module (`ml/`)

This directory contains the Python Machine Learning pipeline for **SYNQRA — AI-Powered Supply Chain Management System**.

## Folder Structure

```text
ml/
├── data/
│   ├── supplier_performance_raw.csv      # Exported from Spring Boot API (Day 38)
│   ├── supplier_performance_clean.csv    # Cleaned ML dataset (Day 38)
│   └── charts/                           # Exploratory & evaluation charts
├── models/
│   └── supplier_risk_model.joblib        # Saved Random Forest model (Day 39)
├── app/
│   └── main.py                           # FastAPI prediction service (Day 40)
├── scripts/
│   ├── export_supplier_data.py           # Exports real PostgreSQL metrics via API
│   ├── prepare_supplier_data.py          # Cleans CSV, assigns labels, creates charts
│   └── train_risk_model.py               # Trains & evaluates Random Forest (Day 39)
├── requirements.txt
└── README.md
```

## Setup (Install Required Libraries)

From inside the `ml/` folder:

```powershell
pip install -r requirements.txt
```

Libraries installed:
- `pandas` — tabular data loading and cleaning
- `numpy` — numerical array operations
- `scikit-learn` — machine learning algorithms and evaluation (used starting Day 39)
- `matplotlib` & `seaborn` — data visualization

## Day 38 Usage — Data Preparation

1. Start the Spring Boot backend (`backend/backend`).
2. Export supplier performance records from PostgreSQL via the backend API:
   ```powershell
   python scripts/export_supplier_data.py
   ```
3. Clean the CSV, explore statistics, generate charts, and save the ML-ready CSV:
   ```powershell
   python scripts/prepare_supplier_data.py
   ```

## Day 39 Usage — Train Supplier Risk Model

After generating `ml/data/supplier_performance_clean.csv` on Day 38:

```powershell
python scripts/train_risk_model.py
```

This trains the `RandomForestClassifier`, prints accuracy, precision, recall, F1-score, confusion matrix, and classification report on the test set, saves the model to `ml/models/supplier_risk_model.joblib`, and tests sample predictions.

## Input Features (`X`) and Target Label (`y`)

### Input Features (`X`)
- `totalOrders`
- `completedOrders`
- `delayedShipments`
- `onTimeDeliveries`
- `cancelledOrders`
- `onTimeDeliveryRate`
- `averageDeliveryDelayDays`

### Target Label (`y` = `risk_label`)
Assigned using **rule-based labeling**:
- **`HIGH_RISK`**: `onTimeDeliveryRate < 60%`, OR `averageDeliveryDelayDays > 5.0`, OR `cancellationRate > 30%`
- **`MEDIUM_RISK`**: `onTimeDeliveryRate < 85%`, OR `averageDeliveryDelayDays > 2.0`, OR `cancellationRate > 15%`, OR no measurable deliveries yet (unless cancellations > 30%)
- **`LOW_RISK`**: `onTimeDeliveryRate >= 85%` AND `averageDeliveryDelayDays <= 2.0` AND `cancellationRate <= 15%`

> **Important Note on Rule-Based Labeling:**  
> Because `risk_label` is derived from the same delivery and cancellation features using predefined rules (rather than independent historical risk audits), this dataset is for learning and demonstrating the ML workflow. On a small supplier count, model metrics on Day 39 should be interpreted honestly without overclaiming real-world accuracy.
