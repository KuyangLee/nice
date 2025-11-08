import os
import io
from typing import Optional
import pandas as pd
import requests
import torch
from functools import lru_cache
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import warnings
warnings.filterwarnings("ignore", category=UserWarning)

# ---- Firestore Setup ----
try:
    from google.cloud import firestore
    from google.oauth2 import service_account
    FIRESTORE_AVAILABLE = True
except Exception:
    FIRESTORE_AVAILABLE = False

# ---- Directories ----
BASE_DIR = os.path.dirname(__file__)
MODEL_DIR = os.path.join(BASE_DIR, "karllonganisa")

# ---- Load Model ----
tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model.to(device)
model.eval()

# ---- Initialize Firestore ----
firestore_client = None
if FIRESTORE_AVAILABLE:
    try:
        key_path = os.path.join(BASE_DIR, "serviceAccountKey.json")
        creds = service_account.Credentials.from_service_account_file(key_path)
        firestore_client = firestore.Client(credentials=creds, project=creds.project_id)
        print("Firestore client initialized")
    except:
        firestore_client = None
        print("Firestore initialization failed")

# ---- FastAPI ----
app = FastAPI(title="Optimized Sentiment API (karllonganisa)")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------------------
# UTILITIES
# -----------------------------------------

possible_cols = ["review", "text", "comment", "feedback", "message", "Comment Text", "reviewText"]

# ✅ Batch Sentiment Prediction (fast)
def batch_predict(texts):
    if len(texts) == 0:
        return []
    inputs = tokenizer(
        texts,
        return_tensors="pt",
        truncation=True,
        padding=True,
        max_length=128
    )
    inputs = {k: v.to(device) for k, v in inputs.items()}
    with torch.no_grad():
        outputs = model(**inputs)
        preds = torch.argmax(outputs.logits, dim=1).tolist()
    label_map = {0: "negative", 1: "neutral", 2: "positive"}
    return [label_map[p] for p in preds]

# ✅ Cache CSV reads to avoid repeated downloads
@lru_cache(maxsize=50)
def cached_read_csv(url: str) -> Optional[pd.DataFrame]:
    try:
        resp = requests.get(url, timeout=30)
        resp.raise_for_status()
        return pd.read_csv(io.StringIO(resp.content.decode("utf-8")))
    except Exception:
        return None

def load_product_file(name: str) -> Optional[pd.DataFrame]:
    if firestore_client:
        try:
            docs = (
                firestore_client
                .collection("products")
                .where("name", "==", name)
                .limit(1)
                .select(["name", "fileURL", "fileUrl", "file_url"])
                .stream()
            )
            for d in docs:
                data = d.to_dict()
                file_url = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")
                if file_url:
                    return cached_read_csv(file_url)
        except:
            pass
    return None

# -----------------------------------------
# ROUTES
# -----------------------------------------

@app.get("/")
def root():
    return {"message": "Optimized Sentiment API running"}



# ✅ Faster sentiment prediction1
@app.get("/predict_sentiment")
def predict_sentiment(name: str = Query(..., description="Product name")):
    df = load_product_file(name)
    if df is None:
        return {
            "product": name,
            "counts": {"Positive": 0, "Neutral": 0, "Negative": 0},
            "percentages": {"Positive": "0%", "Neutral": "0%", "Negative": "0%"},
            "total_reviews": 0
        }

    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    if not review_col:
        return {
            "product": name,
            "counts": {"Positive": 0, "Neutral": 0, "Negative": 0},
            "percentages": {"Positive": "0%", "Neutral": "0%", "Negative": "0%"},
            "total_reviews": 0
        }

    reviews = df[review_col].dropna().astype(str).tolist()
    sentiments = batch_predict(reviews)

    pos = sentiments.count("positive")
    neu = sentiments.count("neutral")
    neg = sentiments.count("negative")
    total = max(1, len(sentiments))

    return {
        "product": name,
        "counts": {"Positive": pos, "Neutral": neu, "Negative": neg},
        "percentages": {
            "Positive": f"{(pos/total)*100:.1f}%",
            "Neutral": f"{(neu/total)*100:.1f}%",
            "Negative": f"{(neg/total)*100:.1f}%"
        },
        "total_reviews": len(sentiments)
    }




# ✅ Faster Trend graph
@app.get("/sentiment_trend")
def sentiment_trend(name: str = Query(...)):
    df = load_product_file(name)
    if df is None:
        return []

    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    date_col = next((c for c in df.columns if "date" in c.lower()), None)
    if not review_col or not date_col:
        return []

    df = df[[review_col, date_col]].dropna()
    df[review_col] = df[review_col].astype(str)
    df[date_col] = pd.to_datetime(df[date_col], errors="coerce")
    df = df.dropna(subset=[date_col])

    df["sentiment"] = batch_predict(df[review_col].tolist())
    df["weekday"] = df[date_col].dt.day_name()

    trend = (
        df.groupby(["weekday", "sentiment"])
        .size()
        .unstack(fill_value=0)
        .reindex(["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"])
        .fillna(0)
        .reset_index()
        .rename(columns={"weekday": "day"})
    )

    for col in ["positive", "neutral", "negative"]:
        if col not in trend.columns:
            trend[col] = 0

    return trend.to_dict(orient="records")

# ✅ Overall sentiment – optimized
@app.get("/overall_sentiment")
def overall_sentiment():
    if not firestore_client:
        return {"counts": {"Positive":0,"Neutral":0,"Negative":0}, "total_reviews": 0}

    total_positive = total_neutral = total_negative = 0

    try:
        products = (
            firestore_client
            .collection("products")
            .select(["fileURL", "fileUrl", "file_url"])
            .stream()
        )

        for doc in products:
            data = doc.to_dict()
            file_url = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")
            if not file_url:
                continue

            df = cached_read_csv(file_url)
            if df is None:
                continue

            review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
            if not review_col:
                continue

            revs = df[review_col].dropna().astype(str).tolist()
            sentiments = batch_predict(revs)

            total_positive += sentiments.count("positive")
            total_neutral += sentiments.count("neutral")
            total_negative += sentiments.count("negative")

        total = total_positive + total_neutral + total_negative

        return {
            "counts": {
                "Positive": total_positive,
                "Neutral": total_neutral,
                "Negative": total_negative,
            },
            "total_reviews": total
        }

    except Exception as e:
        print("Error:", e)
        return {"counts": {"Positive":0,"Neutral":0,"Negative":0}, "total_reviews": 0}

# User Dashboard and history Analysis
from datetime import datetime

@app.get("/products_summary_users")
def products_summary_users():
    try:
        if not firestore_client:
            return {
                "summary": {
                    "Positive": 0,
                    "Neutral": 0,
                    "Negative": 0,
                    "total_reviews": 0
                },
                "products": []
            }

        total_positive = 0
        total_neutral = 0
        total_negative = 0

        products_stream = firestore_client.collection("UsersProduct").stream()
        results = []

        for doc in products_stream:
            data = doc.to_dict()

            file_url = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")
            product_name = data.get("productName", "Unknown")
            platform = data.get("platform", "Unknown")
            created_at = data.get("createdAt")

            # ✅ Normalize createdAt to ISO string
            if created_at:
                try:
                    if hasattr(created_at, "timestamp"):
                        created_at = datetime.utcfromtimestamp(created_at.timestamp()).isoformat()
                    elif isinstance(created_at, int) and len(str(created_at)) == 10:
                        created_at = datetime.utcfromtimestamp(created_at).isoformat()
                    elif isinstance(created_at, int) and len(str(created_at)) == 13:
                        created_at = datetime.utcfromtimestamp(created_at / 1000).isoformat()
                    else:
                        created_at = str(datetime.fromisoformat(str(created_at))).strip()
                except:
                    created_at = None

            total_reviews = 0
            sentiment_label = "pending"
            sentiment_value = None

            if file_url:
                df = cached_read_csv(file_url)

                if df is not None:
                    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)

                    if review_col:
                        reviews = df[review_col].dropna().astype(str).tolist()
                        total_reviews = len(reviews)

                        sentiments = batch_predict(reviews)

                        pos = sentiments.count("positive")
                        neu = sentiments.count("neutral")
                        neg = sentiments.count("negative")

                        # ✅ Accumulate totals
                        total_positive += pos
                        total_neutral += neu
                        total_negative += neg

                        # ✅ Compute sentiment label/value
                        if total_reviews > 0:
                            if pos >= neu and pos >= neg:
                                sentiment_label = "positive"
                            elif neu >= pos and neu >= neg:
                                sentiment_label = "neutral"
                            else:
                                sentiment_label = "negative"

                            sentiment_value = round((pos*1 + neu*0 + neg*(-1)) / total_reviews, 2)

            results.append({
                "id": doc.id,
                "name": product_name,
                "platform": platform,
                "createdAt": created_at,  # ✅ now always ISO or None
                "total_reviews": total_reviews,
                "sentiment_label": sentiment_label,
                "sentiment_value": sentiment_value,
            })

        total = total_positive + total_neutral + total_negative

        return {
            "summary": {
                "Positive": total_positive,
                "Neutral": total_neutral,
                "Negative": total_negative,
                "total_reviews": total
            },
            "products": results
        }

    except Exception as e:
        print("Error:", e)
        return {
            "summary": {
                "Positive": 0,
                "Neutral": 0,
                "Negative": 0,
                "total_reviews": 0
            },
            "products": []
        }
