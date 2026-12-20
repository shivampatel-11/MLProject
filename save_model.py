"""
save_model.py
=============
Reproduces the full preprocessing + tuned Gradient Boosting training,
then saves all artifacts needed by the Streamlit app:
  - model.joblib          : trained GradientBoostingClassifier
  - selector.joblib       : fitted SelectKBest selector
  - label_encoder.joblib  : fitted LabelEncoder for the target
  - feature_names.joblib  : ordered list of feature columns after OHE
  - selected_features.joblib : the 15 selected feature names
"""

import warnings
warnings.filterwarnings("ignore")

import pandas as pd
import numpy as np
import joblib
import os

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.ensemble import GradientBoostingClassifier

OUT = r"c:\Users\Shivam\OneDrive\Desktop\MLproject"
DATA_PATH = r"c:\Users\Shivam\Downloads\Social_media_impact_on_life.csv"

# ── 1. Load ───────────────────────────────────────────────────────────────
df = pd.read_csv(DATA_PATH)
print(f"Loaded {df.shape[0]} rows")

# ── 2. Clean ──────────────────────────────────────────────────────────────
df.drop(columns=["Student_ID"], inplace=True)
df["Late_Night_Usage"] = df["Late_Night_Usage"].astype(str).str.strip().str.lower()
df["Late_Night_Usage"] = df["Late_Night_Usage"].map({"true": 1, "false": 0})

for col in df.select_dtypes(include=[np.number]).columns:
    df[col].fillna(df[col].median(), inplace=True)
for col in [c for c in df.select_dtypes(include="object").columns if c != "Overall_Impact"]:
    df[col].fillna(df[col].mode()[0], inplace=True)

# ── 3. Encode ─────────────────────────────────────────────────────────────
df["Social_Comparison_Frequency"] = df["Social_Comparison_Frequency"].map(
    {"Never": 0, "Rarely": 1, "Sometimes": 2, "Frequently": 3, "Always": 4}
)
df["Academic_Level"] = df["Academic_Level"].map(
    {"High School": 0, "Undergraduate": 1, "Graduate": 2, "Postgraduate": 3}
)
df = pd.get_dummies(df, columns=["Gender", "Primary_Platform", "Device_Type"], drop_first=False)

target_col = "Overall_Impact"
le = LabelEncoder()
df[target_col] = le.fit_transform(df[target_col])
df.fillna(0, inplace=True)

X = df.drop(columns=[target_col])
y = df[target_col]
feature_names = X.columns.tolist()
print(f"Features after encoding: {len(feature_names)}")

# ── 4. Split ──────────────────────────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.20, random_state=42, stratify=y
)

# ── 5. Feature selection ──────────────────────────────────────────────────
selector = SelectKBest(f_classif, k=15)
selector.fit(X_train, y_train)
X_train_sel = selector.transform(X_train)
selected_features = X.columns[selector.get_support()].tolist()
print(f"Selected features: {selected_features}")

# ── 6. Train tuned model ──────────────────────────────────────────────────
model = GradientBoostingClassifier(
    n_estimators=150,
    max_depth=4,
    min_samples_leaf=10,
    subsample=0.85,
    learning_rate=0.08,
    random_state=42,
)
model.fit(X_train_sel, y_train)
print(f"Model trained. Classes: {le.classes_}")

# ── 7. Quick accuracy check ───────────────────────────────────────────────
X_test_sel = selector.transform(X_test)
from sklearn.metrics import accuracy_score
acc = accuracy_score(y_test, model.predict(X_test_sel))
print(f"Test accuracy: {acc:.4f}")

# ── 8. Save artifacts ─────────────────────────────────────────────────────
joblib.dump(model,             os.path.join(OUT, "model.joblib"))
joblib.dump(selector,          os.path.join(OUT, "selector.joblib"))
joblib.dump(le,                os.path.join(OUT, "label_encoder.joblib"))
joblib.dump(feature_names,     os.path.join(OUT, "feature_names.joblib"))
joblib.dump(selected_features, os.path.join(OUT, "selected_features.joblib"))

print("\nArtifacts saved:")
for f in ["model.joblib", "selector.joblib", "label_encoder.joblib",
          "feature_names.joblib", "selected_features.joblib"]:
    path = os.path.join(OUT, f)
    size = os.path.getsize(path)
    print(f"  {f:<30} {size/1024:.1f} KB")

print("\nDone.")
