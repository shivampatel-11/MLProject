"""
Social Media Impact on Life — ML Classification Pipeline
Target: Overall_Impact  (Beneficial / Neutral / Detrimental)
"""

import warnings
warnings.filterwarnings("ignore")

import os
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")           # non-interactive backend – safe for all envs
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.feature_selection import SelectKBest, f_classif

from sklearn.ensemble import (
    RandomForestClassifier,
    GradientBoostingClassifier,
    ExtraTreesClassifier,
)
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    ConfusionMatrixDisplay,
)

# ─────────────────────────────────────────────
# 1. LOAD DATA
# ─────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "Social_media_impact_on_life.csv")
df = pd.read_csv(DATA_PATH)

print("=" * 60)
print("SOCIAL MEDIA IMPACT — ML PIPELINE")
print("=" * 60)
print(f"\nDataset shape : {df.shape}")
print(f"\nColumn dtypes:\n{df.dtypes}")
print(f"\nMissing values:\n{df.isnull().sum()}")
print(f"\nTarget distribution:\n{df['Overall_Impact'].value_counts()}")

# ─────────────────────────────────────────────
# 2. DATA CLEANING
# ─────────────────────────────────────────────
# Drop identifier column (no predictive value)
df.drop(columns=["Student_ID"], inplace=True)

# Convert boolean-like column to int
df["Late_Night_Usage"] = df["Late_Night_Usage"].astype(str).str.strip().str.lower()
df["Late_Night_Usage"] = df["Late_Night_Usage"].map({"true": 1, "false": 0})

# Fill numeric NaN with median  (BEFORE encoding so only original num cols)
num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
for col in num_cols:
    df[col] = df[col].fillna(df[col].median())

# Fill categorical NaN with mode
cat_cols = df.select_dtypes(include=["object", "string"]).columns.tolist()
cat_cols = [c for c in cat_cols if c != "Overall_Impact"]
for col in cat_cols:
    df[col] = df[col].fillna(df[col].mode()[0])

print(f"\nMissing values after first fill:\n{df.isnull().sum().sum()} total")

# ─────────────────────────────────────────────
# 3. ENCODE ORDINAL & NOMINAL FEATURES
# ─────────────────────────────────────────────
# Ordinal encoding for known order
ordinal_maps = {
    "Sleep_Quality_Score": None,          # already numeric
    "Social_Comparison_Frequency": {
        "Never": 0, "Rarely": 1, "Sometimes": 2, "Frequently": 3, "Always": 4
    },
    "Academic_Level": {
        "High School": 0, "Undergraduate": 1, "Graduate": 2, "Postgraduate": 3
    },
}

df["Social_Comparison_Frequency"] = df["Social_Comparison_Frequency"].map(
    ordinal_maps["Social_Comparison_Frequency"]
)
df["Academic_Level"] = df["Academic_Level"].map(ordinal_maps["Academic_Level"])

# One-hot encode remaining nominal categoricals
nominal_cols = ["Gender", "Primary_Platform", "Device_Type"]
df = pd.get_dummies(df, columns=nominal_cols, drop_first=False)

# Encode target label
target_col = "Overall_Impact"
le_target = LabelEncoder()
df[target_col] = le_target.fit_transform(df[target_col])

print(f"\nTarget classes: {list(le_target.classes_)}")
# Fill any remaining NaN (e.g. from get_dummies bool columns) with 0
df = df.fillna(0)
print(f"\nMissing values after full encoding:\n{df.isnull().sum().sum()} total")

print(f"\nFinal feature set ({len(df.columns)-1} features):\n{[c for c in df.columns if c != target_col]}")

# ─────────────────────────────────────────────
# 4. FEATURE / TARGET SPLIT  +  TRAIN-TEST SPLIT
# ─────────────────────────────────────────────
X = df.drop(columns=[target_col])
y = df[target_col]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.20, random_state=42, stratify=y
)
print(f"\nTrain size: {X_train.shape}  |  Test size: {X_test.shape}")

# ─────────────────────────────────────────────
# 5. FEATURE SELECTION  — SelectKBest (ANOVA F)
# ─────────────────────────────────────────────
K_FEATURES = 15
selector = SelectKBest(f_classif, k=K_FEATURES)
selector.fit(X_train, y_train)
selected_mask = selector.get_support()
selected_features = X.columns[selected_mask].tolist()
print(f"\nTop {K_FEATURES} features selected:\n{selected_features}")

X_train_sel = selector.transform(X_train)
X_test_sel  = selector.transform(X_test)

# ─────────────────────────────────────────────
# 6. MODEL COMPARISON  (cross-validated accuracy)
# ─────────────────────────────────────────────
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train_sel)
X_test_scaled  = scaler.transform(X_test_sel)

candidates = {
    "Logistic Regression":    LogisticRegression(max_iter=1000, random_state=42),
    "K-Nearest Neighbors":    KNeighborsClassifier(n_neighbors=7),
    "Support Vector Machine": SVC(kernel="rbf", C=1.0, random_state=42),
    "Random Forest":          RandomForestClassifier(n_estimators=200, random_state=42, n_jobs=-1),
    "Extra Trees":            ExtraTreesClassifier(n_estimators=200, random_state=42, n_jobs=-1),
    "Gradient Boosting":      GradientBoostingClassifier(n_estimators=200, random_state=42),
}

cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
cv_results = {}

print("\n" + "=" * 60)
print("5-FOLD CROSS-VALIDATION RESULTS")
print("=" * 60)
for name, model in candidates.items():
    # Tree-based models don't need scaling
    if "Forest" in name or "Trees" in name or "Boosting" in name:
        scores = cross_val_score(model, X_train_sel, y_train, cv=cv, scoring="accuracy", n_jobs=-1)
    else:
        scores = cross_val_score(model, X_train_scaled, y_train, cv=cv, scoring="accuracy", n_jobs=-1)
    cv_results[name] = scores
    print(f"  {name:<26}  mean={scores.mean():.4f}  std={scores.std():.4f}")

# ─────────────────────────────────────────────
# 7. SELECT BEST MODEL & TRAIN FINAL MODEL
# ─────────────────────────────────────────────
best_name = max(cv_results, key=lambda n: cv_results[n].mean())
print(f"\n>>> Best model: {best_name}  (CV accuracy = {cv_results[best_name].mean():.4f})")

best_model = candidates[best_name]
use_scaling = best_name not in ("Random Forest", "Extra Trees", "Gradient Boosting")

if use_scaling:
    best_model.fit(X_train_scaled, y_train)
    y_pred = best_model.predict(X_test_scaled)
else:
    best_model.fit(X_train_sel, y_train)
    y_pred = best_model.predict(X_test_sel)

# ─────────────────────────────────────────────
# 8. EVALUATION
# ─────────────────────────────────────────────
test_acc = accuracy_score(y_test, y_pred)
print("\n" + "=" * 60)
print("TEST SET EVALUATION")
print("=" * 60)
print(f"Test Accuracy : {test_acc:.4f} ({test_acc*100:.2f}%)")
print(f"\nClassification Report:\n")
print(classification_report(y_test, y_pred, target_names=le_target.classes_))

# ─────────────────────────────────────────────
# 9. PLOTS
# ─────────────────────────────────────────────
fig, axes = plt.subplots(1, 2, figsize=(14, 5))
fig.suptitle("Social Media Impact — ML Results", fontsize=14, fontweight="bold")

# 9a. CV accuracy comparison bar chart
names  = list(cv_results.keys())
means  = [cv_results[n].mean() for n in names]
stds   = [cv_results[n].std()  for n in names]
colors = ["#3b82d4" if n != best_name else "#7c5cd8" for n in names]

axes[0].barh(names, means, xerr=stds, color=colors, edgecolor="white", height=0.6)
axes[0].set_xlabel("CV Accuracy")
axes[0].set_title("5-Fold CV Model Comparison")
axes[0].set_xlim(0.5, 1.02)
for i, (m, s) in enumerate(zip(means, stds)):
    axes[0].text(m + s + 0.002, i, f"{m:.3f}", va="center", fontsize=8)

# 9b. Confusion matrix
cm = confusion_matrix(y_test, y_pred)
disp = ConfusionMatrixDisplay(confusion_matrix=cm, display_labels=le_target.classes_)
disp.plot(ax=axes[1], colorbar=False, cmap="Blues")
axes[1].set_title(f"Confusion Matrix — {best_name}")

plt.tight_layout()
plot_path = os.path.join(BASE_DIR, "ml_results.png")
plt.savefig(plot_path, dpi=150, bbox_inches="tight")
print(f"\nPlot saved -> {plot_path}")

# 9c. Feature importance (if available)
if hasattr(best_model, "feature_importances_"):
    importances = pd.Series(best_model.feature_importances_, index=selected_features)
    importances = importances.sort_values(ascending=True)

    fig2, ax2 = plt.subplots(figsize=(8, 6))
    importances.plot(kind="barh", ax=ax2, color="#3b82d4")
    ax2.set_title(f"Feature Importances — {best_name}", fontweight="bold")
    ax2.set_xlabel("Importance")
    plt.tight_layout()
    fi_path = os.path.join(BASE_DIR, "feature_importance.png")
    plt.savefig(fi_path, dpi=150, bbox_inches="tight")
    print(f"Feature importance plot saved -> {fi_path}")

print("\nPipeline complete.")
