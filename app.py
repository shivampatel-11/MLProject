"""
app.py  —  Social Media Impact Predictor
Streamlit web application for the trained Gradient Boosting model.
"""

import os
import warnings
warnings.filterwarnings("ignore")

import numpy as np
import pandas as pd
import joblib
import streamlit as st
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches

# ─────────────────────────────────────────────────────────────
# PAGE CONFIG
# ─────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="Social Media Impact Predictor",
    page_icon="📱",
    layout="wide",
    initial_sidebar_state="expanded",
)

# ─────────────────────────────────────────────────────────────
# CUSTOM CSS
# ─────────────────────────────────────────────────────────────
st.markdown("""
<style>
    /* Main background */
    .stApp { background-color: #f7f8fa; }

    /* Sidebar */
    [data-testid="stSidebar"] {
        background: linear-gradient(160deg, #1e293b 0%, #0f172a 100%);
    }
    [data-testid="stSidebar"] * { color: #e2e8f0 !important; }
    [data-testid="stSidebar"] .stSelectbox label,
    [data-testid="stSidebar"] .stSlider label,
    [data-testid="stSidebar"] .stNumberInput label,
    [data-testid="stSidebar"] .stRadio label { color: #94a3b8 !important; font-size: 0.82rem; }

    /* Cards */
    .metric-card {
        background: white;
        border-radius: 12px;
        padding: 1.2rem 1.5rem;
        box-shadow: 0 1px 4px rgba(0,0,0,0.08);
        border-left: 4px solid #3b82f6;
        margin-bottom: 1rem;
    }
    .metric-card.green  { border-left-color: #22c55e; }
    .metric-card.red    { border-left-color: #ef4444; }
    .metric-card.amber  { border-left-color: #f59e0b; }

    .result-banner {
        border-radius: 14px;
        padding: 1.8rem 2rem;
        text-align: center;
        margin: 1rem 0 1.5rem 0;
        font-size: 1.1rem;
    }
    .result-banner.beneficial { background:#dcfce7; border:2px solid #22c55e; color:#166534; }
    .result-banner.negative   { background:#fee2e2; border:2px solid #ef4444; color:#991b1b; }
    .result-banner.neutral    { background:#fef9c3; border:2px solid #eab308; color:#713f12; }

    .section-header {
        font-size: 1.0rem;
        font-weight: 700;
        color: #1e293b;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        margin: 1.4rem 0 0.6rem 0;
        padding-bottom: 4px;
        border-bottom: 2px solid #e2e8f0;
    }

    /* Hide default streamlit footer */
    footer { visibility: hidden; }
    #MainMenu { visibility: hidden; }
</style>
""", unsafe_allow_html=True)

# ─────────────────────────────────────────────────────────────
# LOAD ARTIFACTS  (cached)
# ─────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

@st.cache_resource(show_spinner="Loading model…")
def load_artifacts():
    model            = joblib.load(os.path.join(BASE_DIR, "model.joblib"))
    selector         = joblib.load(os.path.join(BASE_DIR, "selector.joblib"))
    le               = joblib.load(os.path.join(BASE_DIR, "label_encoder.joblib"))
    feature_names    = joblib.load(os.path.join(BASE_DIR, "feature_names.joblib"))
    selected_features = joblib.load(os.path.join(BASE_DIR, "selected_features.joblib"))
    return model, selector, le, feature_names, selected_features

model, selector, le, feature_names, selected_features = load_artifacts()

# ─────────────────────────────────────────────────────────────
# CONSTANTS
# ─────────────────────────────────────────────────────────────
PLATFORMS   = ["Instagram", "TikTok", "YouTube", "Snapchat", "LinkedIn", "Reddit", "X (Twitter)"]
DEVICES     = ["Smartphone", "Laptop/PC", "Tablet"]
GENDERS     = ["Female", "Male", "Non-Binary", "Prefer not to say"]
SCF_OPTIONS = ["Never", "Rarely", "Sometimes", "Frequently", "Always"]
AL_OPTIONS  = ["High School", "Undergraduate", "Graduate", "Postgraduate"]

SCF_MAP = {"Never": 0, "Rarely": 1, "Sometimes": 2, "Frequently": 3, "Always": 4}
AL_MAP  = {"High School": 0, "Undergraduate": 1, "Graduate": 2, "Postgraduate": 3}

CLASS_META = {
    "Beneficial": {"emoji": "✅", "css": "beneficial", "desc": "Social media is having a **positive effect** on this student's academic and personal life."},
    "Neutral":    {"emoji": "⚖️", "css": "neutral",    "desc": "Social media has a **balanced, mixed effect** — neither clearly helpful nor harmful."},
    "Negative":   {"emoji": "⚠️", "css": "negative",   "desc": "Social media is having a **negative impact** on this student's well-being and academics."},
}

# ─────────────────────────────────────────────────────────────
# HELPER — build feature vector
# ─────────────────────────────────────────────────────────────
def build_feature_vector(inputs: dict) -> pd.DataFrame:
    """Convert raw form inputs into a 1-row DataFrame matching training feature_names."""
    row = {col: 0 for col in feature_names}

    # Numeric / ordinal
    row["Age"]                        = inputs["age"]
    row["Academic_Level"]             = AL_MAP[inputs["academic_level"]]
    row["Daily_Usage_Hours"]          = inputs["daily_usage"]
    row["Weekend_Extra_Hours"]        = inputs["weekend_extra"]
    row["Sleep_Duration_Hours"]       = inputs["sleep_duration"]
    row["Sleep_Quality_Score"]        = inputs["sleep_quality"]
    row["Late_Night_Usage"]           = int(inputs["late_night"])
    row["Social_Comparison_Frequency"] = SCF_MAP[inputs["scf"]]
    row["Perceived_Stress_Score"]     = inputs["stress_score"]
    row["Mental_Health_Index"]        = inputs["mental_health"]
    row["Academic_Performance_GPA"]   = inputs["gpa"]

    # One-hot: Gender
    g_col = f"Gender_{inputs['gender']}"
    if g_col in row:
        row[g_col] = 1

    # One-hot: Primary Platform
    p_col = f"Primary_Platform_{inputs['platform']}"
    if p_col in row:
        row[p_col] = 1

    # One-hot: Device Type
    d_col = f"Device_Type_{inputs['device']}"
    if d_col in row:
        row[d_col] = 1

    return pd.DataFrame([row], columns=feature_names)

# ─────────────────────────────────────────────────────────────
# PREDICT
# ─────────────────────────────────────────────────────────────
def predict(inputs: dict):
    df_input   = build_feature_vector(inputs)
    X_sel      = selector.transform(df_input)
    pred_idx   = model.predict(X_sel)[0]
    proba      = model.predict_proba(X_sel)[0]
    pred_label = le.inverse_transform([pred_idx])[0]
    proba_dict = {le.inverse_transform([i])[0]: float(p) for i, p in enumerate(proba)}
    return pred_label, proba_dict

# ─────────────────────────────────────────────────────────────
# PROBABILITY BAR CHART
# ─────────────────────────────────────────────────────────────
def proba_chart(proba_dict):
    labels = list(proba_dict.keys())
    values = [proba_dict[l] * 100 for l in labels]
    colors = {"Beneficial": "#22c55e", "Neutral": "#eab308", "Negative": "#ef4444"}
    bar_colors = [colors.get(l, "#3b82f6") for l in labels]

    fig, ax = plt.subplots(figsize=(5, 2.2))
    bars = ax.barh(labels, values, color=bar_colors, height=0.5, edgecolor="none")
    ax.set_xlim(0, 110)
    ax.set_xlabel("Probability (%)", fontsize=9, color="#475569")
    ax.tick_params(labelsize=9)
    for bar, val in zip(bars, values):
        ax.text(val + 1, bar.get_y() + bar.get_height() / 2,
                f"{val:.1f}%", va="center", fontsize=9, color="#1e293b")
    ax.set_facecolor("#f7f8fa")
    fig.patch.set_facecolor("#f7f8fa")
    for spine in ["top", "right", "bottom"]:
        ax.spines[spine].set_visible(False)
    ax.spines["left"].set_color("#e2e8f0")
    plt.tight_layout(pad=0.5)
    return fig

# ─────────────────────────────────────────────────────────────
# FEATURE CONTRIBUTION CHART (top 5 selected features shown)
# ─────────────────────────────────────────────────────────────
def contribution_chart(inputs):
    # Show the user's values for key numeric features vs dataset medians
    medians = {
        "Daily Usage (hrs)": (inputs["daily_usage"], 5.5),
        "Sleep Duration (hrs)": (inputs["sleep_duration"], 7.0),
        "Stress Score": (inputs["stress_score"], 17.0),
        "Mental Health Index": (inputs["mental_health"], 80.0),
        "GPA": (inputs["gpa"], 3.1),
    }
    labels   = list(medians.keys())
    user_v   = [medians[k][0] for k in labels]
    median_v = [medians[k][1] for k in labels]

    x = np.arange(len(labels))
    fig, ax = plt.subplots(figsize=(5, 2.8))
    ax.bar(x - 0.18, user_v,   width=0.32, color="#3b82f6", label="Your values",    alpha=0.9)
    ax.bar(x + 0.18, median_v, width=0.32, color="#cbd5e1", label="Dataset median", alpha=0.9)
    ax.set_xticks(x)
    ax.set_xticklabels(labels, fontsize=7.5, rotation=15, ha="right")
    ax.set_ylabel("Value", fontsize=9, color="#475569")
    ax.legend(fontsize=7.5, loc="upper right")
    ax.set_facecolor("#f7f8fa")
    fig.patch.set_facecolor("#f7f8fa")
    for spine in ["top", "right"]:
        ax.spines[spine].set_visible(False)
    ax.spines["left"].set_color("#e2e8f0")
    ax.spines["bottom"].set_color("#e2e8f0")
    plt.tight_layout(pad=0.5)
    return fig

# ─────────────────────────────────────────────────────────────
# SIDEBAR — INPUT FORM
# ─────────────────────────────────────────────────────────────
with st.sidebar:
    st.markdown("## 📱 Student Profile")
    st.markdown("---")

    st.markdown('<div class="section-header" style="color:#94a3b8">Demographics</div>', unsafe_allow_html=True)
    age            = st.slider("Age", 13, 35, 19)
    gender         = st.selectbox("Gender", GENDERS)
    academic_level = st.selectbox("Academic Level", AL_OPTIONS, index=1)

    st.markdown('<div class="section-header" style="color:#94a3b8">Social Media Usage</div>', unsafe_allow_html=True)
    platform       = st.selectbox("Primary Platform", PLATFORMS)
    daily_usage    = st.slider("Daily Usage Hours", 0.0, 15.0, 4.0, step=0.5)
    weekend_extra  = st.slider("Weekend Extra Hours", 0.0, 8.0, 1.5, step=0.5)
    device         = st.selectbox("Device Type", DEVICES)
    late_night     = st.radio("Late Night Usage", ["Yes", "No"], horizontal=True) == "Yes"
    scf            = st.selectbox("Social Comparison Frequency", SCF_OPTIONS, index=2)

    st.markdown('<div class="section-header" style="color:#94a3b8">Health & Academics</div>', unsafe_allow_html=True)
    sleep_duration = st.slider("Sleep Duration (hrs)", 3.0, 10.0, 7.0, step=0.5)
    sleep_quality  = st.slider("Sleep Quality Score (1–5)", 1, 5, 3)
    stress_score   = st.slider("Perceived Stress Score (0–40)", 0.0, 40.0, 17.0, step=0.5)
    mental_health  = st.slider("Mental Health Index (0–100)", 0, 100, 75)
    gpa            = st.slider("GPA (0.0 – 4.0)", 0.0, 4.0, 3.0, step=0.01)

    st.markdown("---")
    predict_btn = st.button("🔮 Predict Impact", use_container_width=True, type="primary")

# ─────────────────────────────────────────────────────────────
# MAIN AREA
# ─────────────────────────────────────────────────────────────
# Header
st.markdown("""
<div style="background:linear-gradient(135deg,#1e293b,#0f172a);
            border-radius:14px;padding:2rem 2.5rem;margin-bottom:1.5rem;">
  <h1 style="color:white;margin:0;font-size:1.9rem;">📱 Social Media Impact Predictor</h1>
  <p style="color:#94a3b8;margin:0.4rem 0 0 0;font-size:1.0rem;">
    Predict how social media affects a student's academic and personal well-being
    using a Gradient Boosting model trained on 4,500 student records.
  </p>
</div>
""", unsafe_allow_html=True)

# Model info row
c1, c2, c3, c4 = st.columns(4)
c1.markdown('<div class="metric-card green"><b style="font-size:1.3rem">98.0%</b><br><span style="color:#57606a;font-size:0.82rem">Test Accuracy</span></div>', unsafe_allow_html=True)
c2.markdown('<div class="metric-card green"><b style="font-size:1.3rem">0.998</b><br><span style="color:#57606a;font-size:0.82rem">Macro ROC-AUC</span></div>', unsafe_allow_html=True)
c3.markdown('<div class="metric-card"><b style="font-size:1.3rem">4,500</b><br><span style="color:#57606a;font-size:0.82rem">Training Samples</span></div>', unsafe_allow_html=True)
c4.markdown('<div class="metric-card"><b style="font-size:1.3rem">3 Classes</b><br><span style="color:#57606a;font-size:0.82rem">Beneficial · Neutral · Negative</span></div>', unsafe_allow_html=True)

# ── RESULTS SECTION ───────────────────────────────────────────
st.markdown("---")

if predict_btn:
    inputs = dict(
        age=age, gender=gender, academic_level=academic_level,
        platform=platform, daily_usage=daily_usage, weekend_extra=weekend_extra,
        device=device, late_night=late_night, scf=scf,
        sleep_duration=sleep_duration, sleep_quality=sleep_quality,
        stress_score=stress_score, mental_health=mental_health, gpa=gpa,
    )

    with st.spinner("Running prediction…"):
        pred_label, proba_dict = predict(inputs)

    meta = CLASS_META[pred_label]
    css  = meta["css"]
    emoji = meta["emoji"]
    desc  = meta["desc"]
    conf  = proba_dict[pred_label] * 100

    # Result banner
    st.markdown(f"""
    <div class="result-banner {css}">
      <div style="font-size:2.5rem;margin-bottom:0.3rem">{emoji}</div>
      <div style="font-size:1.6rem;font-weight:800;margin-bottom:0.4rem">
        {pred_label} Impact
      </div>
      <div style="font-size:1.0rem;opacity:0.85">{desc}</div>
      <div style="margin-top:0.7rem;font-size:0.9rem;font-weight:600">
        Model confidence: {conf:.1f}%
      </div>
    </div>
    """, unsafe_allow_html=True)

    # Charts row
    left, right = st.columns(2)

    with left:
        st.markdown("#### 📊 Class Probabilities")
        fig_p = proba_chart(proba_dict)
        st.pyplot(fig_p, use_container_width=False)
        plt.close(fig_p)

    with right:
        st.markdown("#### 📈 Your Values vs Dataset Medians")
        fig_c = contribution_chart(inputs)
        st.pyplot(fig_c, use_container_width=False)
        plt.close(fig_c)

    # Input summary table
    with st.expander("📋 View full input summary", expanded=False):
        summary = {
            "Age": age,
            "Gender": gender,
            "Academic Level": academic_level,
            "Primary Platform": platform,
            "Daily Usage (hrs)": daily_usage,
            "Weekend Extra (hrs)": weekend_extra,
            "Device": device,
            "Late Night Usage": "Yes" if late_night else "No",
            "Social Comparison": scf,
            "Sleep Duration (hrs)": sleep_duration,
            "Sleep Quality (1-5)": sleep_quality,
            "Perceived Stress (0-40)": stress_score,
            "Mental Health Index": mental_health,
            "GPA": gpa,
        }
        df_summary = pd.DataFrame(summary.items(), columns=["Feature", "Value"])
        st.dataframe(df_summary, use_container_width=True, hide_index=True)

else:
    # Placeholder / instructions
    st.markdown("""
    <div style="background:white;border-radius:12px;padding:3rem 2rem;
                text-align:center;box-shadow:0 1px 4px rgba(0,0,0,0.07);">
      <div style="font-size:3rem;margin-bottom:1rem">👈</div>
      <h3 style="color:#1e293b;margin:0 0 0.5rem 0">Fill in the student profile</h3>
      <p style="color:#57606a;margin:0">
        Use the sidebar on the left to enter student data,<br>
        then click <b>Predict Impact</b> to see the result.
      </p>
    </div>
    """, unsafe_allow_html=True)

# ── ABOUT SECTION ─────────────────────────────────────────────
with st.expander("ℹ️ About this model", expanded=False):
    st.markdown("""
    **Algorithm:** Gradient Boosting Classifier (Scikit-learn)

    **Hyperparameters:** `n_estimators=150`, `max_depth=4`, `learning_rate=0.08`,
    `subsample=0.85`, `min_samples_leaf=10`

    **Preprocessing:**
    - Missing values → median/mode imputation
    - Ordinal features → ordinal encoding
    - Nominal features → one-hot encoding
    - Feature selection → SelectKBest (ANOVA F-score, top 15)

    **Performance on held-out test set (20%):**

    | Metric | Beneficial | Negative | Neutral | Weighted Avg |
    |--------|-----------|---------|--------|-------------|
    | Precision | 0.99 | 0.94 | 0.93 | **0.98** |
    | Recall | 0.99 | 0.91 | 0.93 | **0.98** |
    | F1-Score | 0.99 | 0.92 | 0.93 | **0.98** |

    **Macro ROC-AUC:** 0.998 &nbsp;|&nbsp; **Test Accuracy:** 98.0%

    *Dataset: Social_media_impact_on_life.csv (4,500 student records)*
    """)

# Footer
st.markdown("""
<div style="text-align:center;color:#94a3b8;font-size:0.78rem;
            margin-top:3rem;padding-top:1rem;border-top:1px solid #e2e8f0;">
  Social Media Impact Predictor &nbsp;·&nbsp; Gradient Boosting &nbsp;·&nbsp;
  Built with Streamlit &amp; Scikit-learn
</div>
""", unsafe_allow_html=True)
