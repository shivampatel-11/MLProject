"""
evaluate_model.py
=================
Deep evaluation of the Gradient Boosting classifier:
  - Accuracy / Precision / Recall / F1 (train vs test)
  - Overfitting diagnosis (gap analysis + learning curve)
  - Per-class ROC-AUC (one-vs-rest)
  - Confusion matrix (normalised + raw)
  - Regularisation tuning if overfit detected
  - Improved model re-evaluation
"""

import warnings
warnings.filterwarnings("ignore")

import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.gridspec as gridspec

from sklearn.model_selection import (
    train_test_split, StratifiedKFold,
    learning_curve, cross_val_score,
)
from sklearn.preprocessing import LabelEncoder, StandardScaler, label_binarize
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, classification_report,
    confusion_matrix, ConfusionMatrixDisplay,
    roc_auc_score, roc_curve, auc,
)

OUT = r"c:\Users\Shivam\OneDrive\Desktop\MLproject"

# ─────────────────────────────────────────────
# STEP 1 — Reproduce preprocessing (same as ml_pipeline.py)
# ─────────────────────────────────────────────
DATA_PATH = r"c:\Users\Shivam\Downloads\Social_media_impact_on_life.csv"
df = pd.read_csv(DATA_PATH)

df.drop(columns=["Student_ID"], inplace=True)
df["Late_Night_Usage"] = df["Late_Night_Usage"].astype(str).str.strip().str.lower()
df["Late_Night_Usage"] = df["Late_Night_Usage"].map({"true": 1, "false": 0})

for col in df.select_dtypes(include=[np.number]).columns:
    df[col].fillna(df[col].median(), inplace=True)
for col in [c for c in df.select_dtypes(include="object").columns if c != "Overall_Impact"]:
    df[col].fillna(df[col].mode()[0], inplace=True)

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
classes = le.classes_          # ['Beneficial', 'Negative', 'Neutral']
n_classes = len(classes)

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.20, random_state=42, stratify=y
)

selector = SelectKBest(f_classif, k=15)
selector.fit(X_train, y_train)
X_train_sel = selector.transform(X_train)
X_test_sel  = selector.transform(X_test)
selected_features = X.columns[selector.get_support()].tolist()

# ─────────────────────────────────────────────
# STEP 2 — Train base Gradient Boosting model
# ─────────────────────────────────────────────
BASE_PARAMS = dict(n_estimators=200, random_state=42)
base_model = GradientBoostingClassifier(**BASE_PARAMS)
base_model.fit(X_train_sel, y_train)

y_train_pred = base_model.predict(X_train_sel)
y_test_pred  = base_model.predict(X_test_sel)

def metrics_dict(y_true, y_pred, label):
    return {
        "Split":     label,
        "Accuracy":  accuracy_score(y_true, y_pred),
        "Precision": precision_score(y_true, y_pred, average="weighted", zero_division=0),
        "Recall":    recall_score(y_true, y_pred, average="weighted", zero_division=0),
        "F1":        f1_score(y_true, y_pred, average="weighted", zero_division=0),
    }

train_metrics = metrics_dict(y_train, y_train_pred, "Train")
test_metrics  = metrics_dict(y_test,  y_test_pred,  "Test")
metrics_df    = pd.DataFrame([train_metrics, test_metrics]).set_index("Split")

print("=" * 65)
print("STEP 2 — BASE MODEL METRICS (Gradient Boosting, 200 estimators)")
print("=" * 65)
print(metrics_df.to_string())

acc_gap = train_metrics["Accuracy"] - test_metrics["Accuracy"]
f1_gap  = train_metrics["F1"]       - test_metrics["F1"]
print(f"\nOverfitting Gap  |  Accuracy: {acc_gap:+.4f}  |  F1: {f1_gap:+.4f}")
overfit_flag = acc_gap > 0.03 or f1_gap > 0.03
print(f"Overfitting detected: {overfit_flag}")

print("\nClassification Report — Base Model (Test Set):")
print(classification_report(y_test, y_test_pred, target_names=classes))

# ─────────────────────────────────────────────
# STEP 3 — Learning Curve
# ─────────────────────────────────────────────
print("\nComputing learning curve (this may take ~30s)...")
cv_lc = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
train_sizes, train_scores, val_scores = learning_curve(
    GradientBoostingClassifier(**BASE_PARAMS),
    X_train_sel, y_train,
    cv=cv_lc,
    train_sizes=np.linspace(0.1, 1.0, 10),
    scoring="accuracy",
    n_jobs=-1,
)
train_mean = train_scores.mean(axis=1)
train_std  = train_scores.std(axis=1)
val_mean   = val_scores.mean(axis=1)
val_std    = val_scores.std(axis=1)

# ─────────────────────────────────────────────
# STEP 4 — ROC-AUC (One-vs-Rest)
# ─────────────────────────────────────────────
y_score = base_model.predict_proba(X_test_sel)
y_test_bin = label_binarize(y_test, classes=range(n_classes))

roc_auc_scores = {}
fpr_all, tpr_all = {}, {}
for i, cls in enumerate(classes):
    fpr, tpr, _ = roc_curve(y_test_bin[:, i], y_score[:, i])
    roc_auc_scores[cls] = auc(fpr, tpr)
    fpr_all[cls] = fpr
    tpr_all[cls] = tpr

macro_auc = roc_auc_score(y_test_bin, y_score, average="macro", multi_class="ovr")
print(f"\nROC-AUC (One-vs-Rest):")
for cls in classes:
    print(f"  {cls:<12}: {roc_auc_scores[cls]:.4f}")
print(f"  Macro avg  : {macro_auc:.4f}")

# ─────────────────────────────────────────────
# STEP 5 — Regularisation tuning (if overfit)
#           Always run to show improvement comparison
# ─────────────────────────────────────────────
# Tune: reduce n_estimators, increase min_samples_leaf & subsample (shrinkage)
TUNED_PARAMS = dict(
    n_estimators=150,
    max_depth=4,
    min_samples_leaf=10,
    subsample=0.85,
    learning_rate=0.08,
    random_state=42,
)
tuned_model = GradientBoostingClassifier(**TUNED_PARAMS)
tuned_model.fit(X_train_sel, y_train)

y_train_pred_t = tuned_model.predict(X_train_sel)
y_test_pred_t  = tuned_model.predict(X_test_sel)

train_metrics_t = metrics_dict(y_train, y_train_pred_t, "Train (tuned)")
test_metrics_t  = metrics_dict(y_test,  y_test_pred_t,  "Test (tuned)")

acc_gap_t = train_metrics_t["Accuracy"] - test_metrics_t["Accuracy"]
f1_gap_t  = train_metrics_t["F1"]       - test_metrics_t["F1"]

print("\n" + "=" * 65)
print("STEP 5 — REGULARISED MODEL METRICS")
print("=" * 65)
comparison_df = pd.DataFrame([
    train_metrics, test_metrics, train_metrics_t, test_metrics_t
]).set_index("Split")
print(comparison_df.to_string())
print(f"\nRegularised Gap  |  Accuracy: {acc_gap_t:+.4f}  |  F1: {f1_gap_t:+.4f}")
print("\nClassification Report — Tuned Model (Test Set):")
print(classification_report(y_test, y_test_pred_t, target_names=classes))

# Pick the better test-F1 model
if test_metrics_t["F1"] >= test_metrics["F1"]:
    final_model  = tuned_model
    final_pred   = y_test_pred_t
    final_label  = "Gradient Boosting (Tuned)"
    final_gap    = acc_gap_t
else:
    final_model  = base_model
    final_pred   = y_test_pred
    final_label  = "Gradient Boosting (Base)"
    final_gap    = acc_gap

print(f"\n>>> Final model selected: {final_label}")

# ─────────────────────────────────────────────
# STEP 6 — PLOTS  (3-row figure)
# ─────────────────────────────────────────────
fig = plt.figure(figsize=(18, 15))
fig.suptitle("Model Evaluation Report — Social Media Impact",
             fontsize=15, fontweight="bold", y=0.98)

gs = gridspec.GridSpec(3, 3, figure=fig, hspace=0.45, wspace=0.35)

# ── Plot 1: Metric comparison bar (Base vs Tuned, Train vs Test) ──────────
ax1 = fig.add_subplot(gs[0, :2])
metric_names = ["Accuracy", "Precision", "Recall", "F1"]
x = np.arange(len(metric_names))
w = 0.2
bars = [
    (train_metrics,   "#3b82d4", "Train (Base)"),
    (test_metrics,    "#7c5cd8", "Test (Base)"),
    (train_metrics_t, "#22c55e", "Train (Tuned)"),
    (test_metrics_t,  "#f59e0b", "Test (Tuned)"),
]
for i, (d, c, lbl) in enumerate(bars):
    vals = [d[m] for m in metric_names]
    ax1.bar(x + i * w, vals, width=w, color=c, label=lbl, alpha=0.9)
ax1.set_xticks(x + 1.5 * w)
ax1.set_xticklabels(metric_names)
ax1.set_ylim(0.80, 1.02)
ax1.set_ylabel("Score")
ax1.set_title("Train vs Test Metrics — Base vs Tuned Model")
ax1.legend(fontsize=8, loc="lower right")
ax1.axhline(1.0, color="gray", linestyle="--", linewidth=0.6)
for spine in ["top", "right"]:
    ax1.spines[spine].set_visible(False)

# ── Plot 2: Overfitting gap summary ───────────────────────────────────────
ax2 = fig.add_subplot(gs[0, 2])
gap_labels   = ["Base\nAccuracy", "Base\nF1", "Tuned\nAccuracy", "Tuned\nF1"]
gap_values   = [acc_gap, f1_gap, acc_gap_t, f1_gap_t]
gap_colors   = ["#ef4444" if g > 0.03 else "#22c55e" for g in gap_values]
bars_g = ax2.bar(gap_labels, gap_values, color=gap_colors, width=0.5, alpha=0.9)
ax2.axhline(0.03, color="#ef4444", linestyle="--", linewidth=1, label="Overfit threshold (0.03)")
ax2.axhline(0.0,  color="black",   linestyle="-",  linewidth=0.5)
ax2.set_ylabel("Train − Test Gap")
ax2.set_title("Overfitting Gap Analysis")
ax2.legend(fontsize=7)
for bar, val in zip(bars_g, gap_values):
    ax2.text(bar.get_x() + bar.get_width() / 2, val + 0.001, f"{val:.4f}",
             ha="center", va="bottom", fontsize=8)
for spine in ["top", "right"]:
    ax2.spines[spine].set_visible(False)

# ── Plot 3: Learning Curve ─────────────────────────────────────────────────
ax3 = fig.add_subplot(gs[1, :2])
ax3.plot(train_sizes, train_mean, "o-", color="#3b82d4", label="Training accuracy")
ax3.fill_between(train_sizes, train_mean - train_std, train_mean + train_std,
                 alpha=0.15, color="#3b82d4")
ax3.plot(train_sizes, val_mean, "s-", color="#7c5cd8", label="CV validation accuracy")
ax3.fill_between(train_sizes, val_mean - val_std, val_mean + val_std,
                 alpha=0.15, color="#7c5cd8")
ax3.set_xlabel("Training samples")
ax3.set_ylabel("Accuracy")
ax3.set_title("Learning Curve — Gradient Boosting (Base)")
ax3.legend(fontsize=9)
ax3.set_ylim(0.80, 1.02)
for spine in ["top", "right"]:
    ax3.spines[spine].set_visible(False)

# ── Plot 4: ROC Curves ────────────────────────────────────────────────────
ax4 = fig.add_subplot(gs[1, 2])
roc_colors = ["#3b82d4", "#ef4444", "#22c55e"]
for cls, col in zip(classes, roc_colors):
    ax4.plot(fpr_all[cls], tpr_all[cls], color=col, linewidth=1.8,
             label=f"{cls} (AUC={roc_auc_scores[cls]:.3f})")
ax4.plot([0, 1], [0, 1], "k--", linewidth=0.8, label="Random")
ax4.set_xlabel("False Positive Rate")
ax4.set_ylabel("True Positive Rate")
ax4.set_title("ROC Curves (One-vs-Rest)")
ax4.legend(fontsize=7)
for spine in ["top", "right"]:
    ax4.spines[spine].set_visible(False)

# ── Plot 5: Raw Confusion Matrix — Base ───────────────────────────────────
ax5 = fig.add_subplot(gs[2, 0])
cm_base = confusion_matrix(y_test, y_test_pred)
ConfusionMatrixDisplay(cm_base, display_labels=classes).plot(
    ax=ax5, colorbar=False, cmap="Blues")
ax5.set_title("Confusion Matrix\nBase Model (Raw)")

# ── Plot 6: Normalised Confusion Matrix — Base ────────────────────────────
ax6 = fig.add_subplot(gs[2, 1])
cm_norm = confusion_matrix(y_test, final_pred, normalize="true")
im = ax6.imshow(cm_norm, interpolation="nearest", cmap="Blues", vmin=0, vmax=1)
ax6.set_xticks(range(n_classes)); ax6.set_xticklabels(classes, rotation=15, ha="right")
ax6.set_yticks(range(n_classes)); ax6.set_yticklabels(classes)
ax6.set_xlabel("Predicted"); ax6.set_ylabel("True")
ax6.set_title(f"Confusion Matrix\n{final_label} (Normalised)")
for i in range(n_classes):
    for j in range(n_classes):
        ax6.text(j, i, f"{cm_norm[i, j]:.2f}",
                 ha="center", va="center",
                 color="white" if cm_norm[i, j] > 0.5 else "black", fontsize=10)
fig.colorbar(im, ax=ax6, fraction=0.046, pad=0.04)

# ── Plot 7: Per-class F1 comparison ──────────────────────────────────────
ax7 = fig.add_subplot(gs[2, 2])
from sklearn.metrics import f1_score as f1_per
f1_base  = f1_score(y_test, y_test_pred,  average=None, labels=range(n_classes), zero_division=0)
f1_tuned = f1_score(y_test, y_test_pred_t, average=None, labels=range(n_classes), zero_division=0)
x7 = np.arange(n_classes)
ax7.bar(x7 - 0.2, f1_base,  width=0.35, color="#3b82d4", label="Base",  alpha=0.9)
ax7.bar(x7 + 0.2, f1_tuned, width=0.35, color="#f59e0b", label="Tuned", alpha=0.9)
ax7.set_xticks(x7); ax7.set_xticklabels(classes)
ax7.set_ylim(0, 1.05); ax7.set_ylabel("F1 Score")
ax7.set_title("Per-Class F1: Base vs Tuned")
ax7.legend(fontsize=8)
for spine in ["top", "right"]:
    ax7.spines[spine].set_visible(False)

plt.savefig(f"{OUT}\\evaluation_report.png", dpi=150, bbox_inches="tight")
print(f"\nEvaluation report saved -> {OUT}\\evaluation_report.png")

# ─────────────────────────────────────────────
# STEP 7 — Final Summary Table
# ─────────────────────────────────────────────
print("\n" + "=" * 65)
print("FINAL SUMMARY")
print("=" * 65)
summary = pd.DataFrame({
    "Model":     ["Base GB", "Base GB", "Tuned GB", "Tuned GB"],
    "Split":     ["Train",   "Test",    "Train",    "Test"],
    "Accuracy":  [train_metrics["Accuracy"],  test_metrics["Accuracy"],
                  train_metrics_t["Accuracy"], test_metrics_t["Accuracy"]],
    "F1 (wtd)":  [train_metrics["F1"],  test_metrics["F1"],
                  train_metrics_t["F1"], test_metrics_t["F1"]],
})
print(summary.to_string(index=False))
print(f"\nMacro ROC-AUC (Base, test): {macro_auc:.4f}")
print(f"\nOverfitting gap (Base  ): Accuracy {acc_gap:+.4f}  |  F1 {f1_gap:+.4f}")
print(f"Overfitting gap (Tuned ): Accuracy {acc_gap_t:+.4f}  |  F1 {f1_gap_t:+.4f}")
print(f"\nFinal model selected     : {final_label}")
print(f"Final test accuracy      : {accuracy_score(y_test, final_pred):.4f}")
print(f"Final test weighted F1   : {f1_score(y_test, final_pred, average='weighted'):.4f}")
print("\nEvaluation complete.")
