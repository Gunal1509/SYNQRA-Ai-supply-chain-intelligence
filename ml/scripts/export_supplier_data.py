"""
export_supplier_data.py

What this file does:
- Connects to the running SYNQRA Spring Boot backend.
- Logs in using JWT authentication to get an access token.
- Calls GET /api/suppliers/performance to fetch genuine supplier metrics
  calculated from PostgreSQL records.
- Saves the raw dataset into ml/data/supplier_performance_raw.csv.

Why this file is needed:
- Machine Learning scripts in Python work best with tabular files like CSV.
- Fetching from the Spring Boot API ensures we use the exact business logic
  already implemented in SupplierPerformanceService.

Programming concepts used:
- Standard library HTTP requests (urllib.request)
- JSON parsing (json)
- CSV writing (csv.DictWriter)
- Environment variables & safe credential input (os, getpass)
"""

import csv
import getpass
import json
import os
from pathlib import Path
import urllib.error
import urllib.request


# Base URL of the local SYNQRA Spring Boot backend.
BACKEND_URL = os.getenv("SYNQRA_BACKEND_URL", "http://localhost:8080")

# Output path for the exported raw CSV dataset.
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
OUTPUT_CSV = DATA_DIR / "supplier_performance_raw.csv"

# Column order for the exported CSV file.
CSV_COLUMNS = [
    "supplierId",
    "supplierName",
    "supplierStatus",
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


def get_credentials():
    """Reads SYNQRA login credentials from environment variables or user input."""
    email = os.getenv("SYNQRA_EMAIL")
    password = os.getenv("SYNQRA_PASSWORD")

    if not email:
        email = input("Enter your SYNQRA login email: ").strip()
    if not password:
        password = getpass.getpass("Enter your SYNQRA login password: ")

    return email, password


def login_and_get_token(email, password):
    """Sends a POST request to /auth/login and returns the JWT token."""
    login_url = f"{BACKEND_URL}/auth/login"
    payload = json.dumps({"email": email, "password": password}).encode("utf-8")

    request = urllib.request.Request(
        login_url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    with urllib.request.urlopen(request, timeout=15) as response:
        body = json.loads(response.read().decode("utf-8"))

    token = body.get("token")
    if not token:
        raise ValueError("Login succeeded, but no JWT token was found in the response.")

    return token


def fetch_supplier_performance(token):
    """Calls GET /api/suppliers/performance with the JWT Bearer token."""
    api_url = f"{BACKEND_URL}/api/suppliers/performance"
    request = urllib.request.Request(
        api_url,
        headers={"Authorization": f"Bearer {token}"},
        method="GET",
    )

    with urllib.request.urlopen(request, timeout=15) as response:
        data = json.loads(response.read().decode("utf-8"))

    if not isinstance(data, list):
        raise ValueError("Expected a JSON list from /api/suppliers/performance.")

    return data


def save_to_csv(records, output_path):
    """Writes supplier performance dictionaries into a CSV file."""
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with open(output_path, mode="w", newline="", encoding="utf-8") as csv_file:
        writer = csv.DictWriter(csv_file, fieldnames=CSV_COLUMNS)
        writer.writeheader()
        for row in records:
            clean_row = {col: row.get(col) for col in CSV_COLUMNS}
            writer.writerow(clean_row)


def main():
    print("=== SYNQRA Supplier Performance CSV Exporter ===")
    print(f"Backend URL: {BACKEND_URL}")

    email, password = get_credentials()

    try:
        token = login_and_get_token(email, password)
        print("Authentication successful.")

        records = fetch_supplier_performance(token)
        print(f"Fetched {len(records)} supplier record(s) from Spring Boot.")

        if len(records) == 0:
            print("Warning: No supplier records found in PostgreSQL. CSV will contain only headers.")
        elif len(records) < 20:
            print(
                f"Note: Only {len(records)} supplier record(s) exist right now. "
                "This dataset is small, so ML accuracy on Day 39 may be limited."
            )

        save_to_csv(records, OUTPUT_CSV)
        print(f"Saved raw dataset to: {OUTPUT_CSV}")

    except urllib.error.HTTPError as err:
        print(f"HTTP Error {err.code}: {err.reason}")
        print("Check that your email/password are correct and Spring Boot is running.")
    except urllib.error.URLError as err:
        print(f"Connection Error: {err.reason}")
        print("Make sure the SYNQRA Spring Boot backend is running on port 8080.")
    except Exception as err:
        print(f"Unexpected error: {err}")


if __name__ == "__main__":
    main()
