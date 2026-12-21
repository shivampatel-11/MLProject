"""
backend.py  —  FastAPI backend for Social Media Impact ML SaaS Dashboard
Endpoints:
  GET  /api/overview          — dataset stats + model performance KPIs
  GET  /api/dataset           — full dataset rows (paginated + search)
  GET  /api/dataset/stats     — missing values, distributions, correlation
  GET  /api/model/performance — per-class metrics, confusion matrix, ROC-AUC
  GET  /api/model/importance  — feature importances + model params
  POST /api/predict           — single-row prediction with probabilities
"""

import os, warnings, json
warnings.filterwarnings("ignore")

import numpy as np
import pandas as pd
import joblib

from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, label_binarize
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, roc_auc_score, roc_curve, auc,
    classification_report,
)

# ─────────────────────────────────────────────────────────────
# App + CORS
# ─────────────────────────────────────────────────────────────
app = FastAPI(title="Social Media Impact API", version="1.0")
_cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────────────────────
# Load artifacts
# ─────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "Social_media_impact_on_life.csv")

model            = joblib.load(os.path.join(BASE_DIR, "model.joblib"))
selector         = joblib.load(os.path.join(BASE_DIR, "selector.joblib"))
le               = joblib.load(os.path.join(BASE_DIR, "label_encoder.joblib"))
feature_names    = joblib.load(os.path.join(BASE_DIR, "feature_names.joblib"))
selected_features = joblib.load(os.path.join(BASE_DIR, "selected_features.joblib"))

CLASSES = le.classes_.tolist()   # ['Beneficial', 'Negative', 'Neutral']

SCF_MAP = {"Never": 0, "Rarely": 1, "Sometimes": 2, "Frequently": 3, "Always": 4}
AL_MAP  = {"High School": 0, "Undergraduate": 1, "Graduate": 2, "Postgraduate": 3}

# ─────────────────────────────────────────────────────────────
# Load + preprocess dataset once at startup
# ─────────────────────────────────────────────────────────────
raw_df = pd.read_csv(DATA_PATH)

def preprocess(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series]:
    df = df.copy()
    df.drop(columns=["Student_ID"], inplace=True, errors="ignore")
    df["Late_Night_Usage"] = df["Late_Night_Usage"].astype(str).str.strip().str.lower()
    df["Late_Night_Usage"] = df["Late_Night_Usage"].map({"true": 1, "false": 0})
    for col in df.select_dtypes(include=[np.number]).columns:
        df[col] = df[col].fillna(df[col].median())
    for col in [c for c in df.select_dtypes(include=["object", "string"]).columns if c != "Overall_Impact"]:
        df[col] = df[col].fillna(df[col].mode()[0])
    df["Social_Comparison_Frequency"] = df["Social_Comparison_Frequency"].map(SCF_MAP)
    df["Academic_Level"] = df["Academic_Level"].map(AL_MAP)
    df = pd.get_dummies(df, columns=["Gender", "Primary_Platform", "Device_Type"], drop_first=False)
    target_col = "Overall_Impact"
    le_local = LabelEncoder()
    y = le_local.fit_transform(df[target_col])
    df.drop(columns=[target_col], inplace=True)
    df = df.fillna(0)
    return df, pd.Series(y)

X_full, y_full = preprocess(raw_df.copy())
X_train, X_test, y_train, y_test = train_test_split(
    X_full, y_full, test_size=0.20, random_state=42, stratify=y_full
)
X_train_sel = selector.transform(X_train)
X_test_sel  = selector.transform(X_test)
y_pred      = model.predict(X_test_sel)
y_proba     = model.predict_proba(X_test_sel)
y_train_pred = model.predict(X_train_sel)

# ─────────────────────────────────────────────────────────────
# /api/overview
# ─────────────────────────────────────────────────────────────
@app.get("/api/overview")
def overview():
    target_dist = raw_df["Overall_Impact"].value_counts().to_dict()
    missing_total = int(raw_df.isnull().sum().sum())

    test_acc  = float(accuracy_score(y_test, y_pred))
    train_acc = float(accuracy_score(y_train, y_train_pred))
    w_f1      = float(f1_score(y_test, y_pred, average="weighted"))
    w_prec    = float(precision_score(y_test, y_pred, average="weighted"))
    w_rec     = float(recall_score(y_test, y_pred, average="weighted"))

    y_bin = label_binarize(y_test, classes=range(len(CLASSES)))
    macro_auc = float(roc_auc_score(y_bin, y_proba, average="macro", multi_class="ovr"))

    # platform distribution
    platform_dist = raw_df["Primary_Platform"].value_counts().to_dict()
    # age distribution (binned)
    age_bins = pd.cut(raw_df["Age"], bins=[12,15,18,21,25,36], labels=["13-15","16-18","19-21","22-25","26+"])
    age_dist = age_bins.value_counts().sort_index().to_dict()
    age_dist = {str(k): int(v) for k, v in age_dist.items()}

    return {
        "dataset": {
            "total_rows": int(raw_df.shape[0]),
            "total_features": int(raw_df.shape[1] - 1),
            "missing_values": missing_total,
            "target_distribution": {k: int(v) for k, v in target_dist.items()},
            "platform_distribution": {k: int(v) for k, v in platform_dist.items()},
            "age_distribution": age_dist,
        },
        "model": {
            "algorithm": "Gradient Boosting Classifier",
            "test_accuracy": round(test_acc, 4),
            "train_accuracy": round(train_acc, 4),
            "overfitting_gap": round(train_acc - test_acc, 4),
            "weighted_f1": round(w_f1, 4),
            "weighted_precision": round(w_prec, 4),
            "weighted_recall": round(w_rec, 4),
            "macro_roc_auc": round(macro_auc, 4),
            "train_samples": int(X_train.shape[0]),
            "test_samples": int(X_test.shape[0]),
            "n_features_selected": len(selected_features),
        },
    }

# ─────────────────────────────────────────────────────────────
# /api/dataset  — paginated + search
# ─────────────────────────────────────────────────────────────
@app.get("/api/dataset")
def dataset(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    search: str = Query(""),
):
    df = raw_df.copy()
    if search:
        mask = df.apply(lambda row: row.astype(str).str.contains(search, case=False, regex=False).any(), axis=1)
        df = df[mask]
    total = len(df)
    start = (page - 1) * page_size
    end   = start + page_size
    page_df = df.iloc[start:end].copy()
    # Replace NaN with None for JSON serialisation
    page_df = page_df.where(pd.notnull(page_df), None)
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "columns": list(raw_df.columns),
        "rows": page_df.to_dict(orient="records"),
    }

# ─────────────────────────────────────────────────────────────
# /api/dataset/stats
# ─────────────────────────────────────────────────────────────
@app.get("/api/dataset/stats")
def dataset_stats():
    num_cols = raw_df.select_dtypes(include=[np.number]).columns.tolist()

    # Missing values per column
    missing = {col: int(raw_df[col].isnull().sum()) for col in raw_df.columns}

    # Distributions for key numeric cols (histogram bins)
    distributions = {}
    for col in ["Age", "Daily_Usage_Hours", "Sleep_Duration_Hours",
                "Perceived_Stress_Score", "Mental_Health_Index", "Academic_Performance_GPA"]:
        if col in raw_df.columns:
            vals = raw_df[col].dropna()
            counts, edges = np.histogram(vals, bins=15)
            distributions[col] = {
                "bins": [round(float(e), 2) for e in edges[:-1]],
                "counts": [int(c) for c in counts],
                "mean": round(float(vals.mean()), 3),
                "std": round(float(vals.std()), 3),
                "min": round(float(vals.min()), 3),
                "max": round(float(vals.max()), 3),
            }

    # Correlation matrix (numeric cols only)
    corr_cols = ["Age", "Daily_Usage_Hours", "Weekend_Extra_Hours",
                 "Sleep_Duration_Hours", "Sleep_Quality_Score",
                 "Perceived_Stress_Score", "Mental_Health_Index",
                 "Academic_Performance_GPA"]
    corr_cols = [c for c in corr_cols if c in raw_df.columns]
    corr_matrix = raw_df[corr_cols].corr().round(3)
    correlation = {
        "columns": corr_cols,
        "matrix": corr_matrix.values.tolist(),
    }

    # Categorical distributions
    categoricals = {}
    for col in ["Gender", "Academic_Level", "Primary_Platform", "Device_Type",
                "Late_Night_Usage", "Social_Comparison_Frequency"]:
        if col in raw_df.columns:
            categoricals[col] = raw_df[col].astype(str).value_counts().to_dict()

    return {
        "missing_per_column": missing,
        "distributions": distributions,
        "correlation": correlation,
        "categoricals": categoricals,
    }

# ─────────────────────────────────────────────────────────────
# /api/model/performance
# ─────────────────────────────────────────────────────────────
@app.get("/api/model/performance")
def model_performance():
    # Per-class metrics
    report = classification_report(y_test, y_pred, target_names=CLASSES, output_dict=True)

    # Confusion matrix
    cm = confusion_matrix(y_test, y_pred).tolist()

    # ROC curves (OvR)
    y_bin = label_binarize(y_test, classes=range(len(CLASSES)))
    roc_data = {}
    for i, cls in enumerate(CLASSES):
        fpr, tpr, _ = roc_curve(y_bin[:, i], y_proba[:, i])
        roc_data[cls] = {
            "fpr": [round(float(v), 4) for v in fpr],
            "tpr": [round(float(v), 4) for v in tpr],
            "auc": round(float(auc(fpr, tpr)), 4),
        }

    # Train vs test gap
    train_metrics = {
        "accuracy":  round(float(accuracy_score(y_train, y_train_pred)), 4),
        "f1":        round(float(f1_score(y_train, y_train_pred, average="weighted")), 4),
        "precision": round(float(precision_score(y_train, y_train_pred, average="weighted")), 4),
        "recall":    round(float(recall_score(y_train, y_train_pred, average="weighted")), 4),
    }
    test_metrics = {
        "accuracy":  round(float(accuracy_score(y_test, y_pred)), 4),
        "f1":        round(float(f1_score(y_test, y_pred, average="weighted")), 4),
        "precision": round(float(precision_score(y_test, y_pred, average="weighted")), 4),
        "recall":    round(float(recall_score(y_test, y_pred, average="weighted")), 4),
    }

    return {
        "classes": CLASSES,
        "per_class_report": report,
        "confusion_matrix": cm,
        "roc_curves": roc_data,
        "train_metrics": train_metrics,
        "test_metrics": test_metrics,
    }

# ─────────────────────────────────────────────────────────────
# /api/model/importance
# ─────────────────────────────────────────────────────────────
@app.get("/api/model/importance")
def model_importance():
    importances = model.feature_importances_.tolist()
    fi = sorted(
        [{"feature": f, "importance": round(float(v), 6)}
         for f, v in zip(selected_features, importances)],
        key=lambda x: x["importance"], reverse=True,
    )
    params = {
        "algorithm": "GradientBoostingClassifier",
        "n_estimators": model.n_estimators,
        "max_depth": model.max_depth,
        "learning_rate": model.learning_rate,
        "subsample": model.subsample,
        "min_samples_leaf": model.min_samples_leaf,
    }
    return {
        "feature_importances": fi,
        "model_params": params,
        "selected_features": selected_features,
        "total_features_before_selection": len(feature_names),
    }

# ─────────────────────────────────────────────────────────────
# /api/predict
# ─────────────────────────────────────────────────────────────
class PredictRequest(BaseModel):
    age: int
    gender: str
    academic_level: str
    platform: str
    daily_usage: float
    weekend_extra: float
    device: str
    late_night: bool
    scf: str
    sleep_duration: float
    sleep_quality: int
    stress_score: float
    mental_health: int
    gpa: float

@app.post("/api/predict")
def predict(req: PredictRequest):
    row = {col: 0 for col in feature_names}
    row["Age"]                         = req.age
    row["Academic_Level"]              = AL_MAP.get(req.academic_level, 1)
    row["Daily_Usage_Hours"]           = req.daily_usage
    row["Weekend_Extra_Hours"]         = req.weekend_extra
    row["Sleep_Duration_Hours"]        = req.sleep_duration
    row["Sleep_Quality_Score"]         = req.sleep_quality
    row["Late_Night_Usage"]            = int(req.late_night)
    row["Social_Comparison_Frequency"] = SCF_MAP.get(req.scf, 2)
    row["Perceived_Stress_Score"]      = req.stress_score
    row["Mental_Health_Index"]         = req.mental_health
    row["Academic_Performance_GPA"]    = req.gpa

    for key, col_prefix in [("gender", "Gender_"), ("platform", "Primary_Platform_"), ("device", "Device_Type_")]:
        col = f"{col_prefix}{getattr(req, key)}"
        if col in row:
            row[col] = 1

    df_in  = pd.DataFrame([row], columns=feature_names)
    X_sel  = selector.transform(df_in)
    idx    = int(model.predict(X_sel)[0])
    proba  = model.predict_proba(X_sel)[0]
    label  = le.inverse_transform([idx])[0]
    proba_dict = {le.inverse_transform([i])[0]: round(float(p), 4) for i, p in enumerate(proba)}

    return {
        "prediction": label,
        "confidence": round(float(proba[idx]), 4),
        "probabilities": proba_dict,
        "top_features": [
            {"feature": f["feature"], "importance": f["importance"]}
            for f in sorted(
                [{"feature": sf, "importance": float(imp)}
                 for sf, imp in zip(selected_features, model.feature_importances_)],
                key=lambda x: x["importance"], reverse=True
            )[:5]
        ],
    }

# ─────────────────────────────────────────────────────────────
# /api/health
# ─────────────────────────────────────────────────────────────
@app.get("/api/health")
def health():
    return {"status": "ok", "model": "GradientBoostingClassifier", "classes": CLASSES}
