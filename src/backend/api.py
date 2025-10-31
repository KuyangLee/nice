import os
import io
import urllib.parse
from typing import Optional, List, Dict

import pandas as pd
import requests
import torch
from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from transformers import AutoTokenizer, AutoModelForSequenceClassification

try:
    from google.cloud import firestore
    FIRESTORE_AVAILABLE = True
except Exception:
    FIRESTORE_AVAILABLE = False

BASE_DIR = os.path.dirname(__file__)
MODEL_DIR = os.path.join(BASE_DIR, "karllonganisa")
CSVS_DIR = os.path.join(BASE_DIR, "csvs")
os.makedirs(CSVS_DIR, exist_ok=True)

tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model.to(device)
model.eval()

firestore_client = None
if FIRESTORE_AVAILABLE:
    try:
        firestore_client = firestore.Client()
    except Exception as e:
        firestore_client = None
        print("Firestore client not initialized:", e)

app = FastAPI(title="Sentiment API (karllonganisa)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def safe_name(name: str) -> str:
    return name.strip().replace(" ", "_")

def download_file_from_url(url: str, local_path: str) -> bool:
    try:
        resp = requests.get(url, timeout=30)
        resp.raise_for_status()
        with open(local_path, "wb") as f:
            f.write(resp.content)
        return True
    except Exception as e:
        print(f"Download failed for {url}: {e}")
        return False

def try_find_file_locally(name: str) -> Optional[str]:
    sn = safe_name(name)
    for ext in [".csv", ".json"]:
        candidate = os.path.join(CSVS_DIR, f"{sn}{ext}")
        if os.path.exists(candidate):
            return candidate
    return None

def load_product_file_from_path(path: str) -> Optional[pd.DataFrame]:
    try:
        if path.lower().endswith(".csv"):
            return pd.read_csv(path)
        else:
            return pd.read_json(path)
    except Exception as e:
        print(f"Error reading {path}: {e}")
        return None

def predict_label(text: str) -> str:
    inputs = tokenizer(text, return_tensors="pt", truncation=True, padding=True, max_length=128)
    inputs = {k: v.to(device) for k, v in inputs.items()}
    with torch.no_grad():
        outputs = model(**inputs)
        pred = torch.argmax(outputs.logits, dim=1).item()
    label_map = {0: "negative", 1: "neutral", 2: "positive"}
    return label_map.get(pred, "neutral")

possible_cols = ["review", "text", "comment", "feedback", "message", "Comment Text", "reviewText"]

def load_product_file(name: str, file_url: Optional[str] = None) -> Optional[pd.DataFrame]:
    local_path = try_find_file_locally(name)
    if local_path:
        df = load_product_file_from_path(local_path)
        if df is not None:
            return df

    if file_url:
        sn = safe_name(name)
        local_dest = os.path.join(CSVS_DIR, f"{sn}.csv")
        if download_file_from_url(file_url, local_dest):
            return load_product_file_from_path(local_dest)

    if firestore_client:
        try:
            coll = firestore_client.collection("products")
            docs = coll.where("name", "==", name).limit(1).stream()
            for d in docs:
                data = d.to_dict()
                file_url_fs = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")
                if file_url_fs:
                    sn = safe_name(name)
                    local_dest = os.path.join(CSVS_DIR, f"{sn}.csv")
                    if download_file_from_url(file_url_fs, local_dest):
                        return load_product_file_from_path(local_dest)
        except Exception as e:
            print("Firestore lookup failed:", e)
    return None

@app.get("/")
def root():
    return {"message": "Sentiment API running with karllonganisa model"}

@app.get("/predict_sentiment")
def predict_sentiment(name: str = Query(..., description="Product name"),
                      file_url: Optional[str] = Query(None, description="Optional direct file URL")):
    df = load_product_file(name, file_url=file_url)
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

    df_revs = df[[review_col]].dropna().astype(str)
    sentiments = [predict_label(text) for text in df_revs[review_col]]

    counts = {
        "positive": sentiments.count("positive"),
        "neutral": sentiments.count("neutral"),
        "negative": sentiments.count("negative"),
    }
    total = sum(counts.values()) or 1
    percentages = {
        "Positive": f"{(counts['positive']/total)*100:.1f}%",
        "Neutral": f"{(counts['neutral']/total)*100:.1f}%",
        "Negative": f"{(counts['negative']/total)*100:.1f}%"
    }

    return {
        "product": name,
        "counts": {"Positive": counts["positive"], "Neutral": counts["neutral"], "Negative": counts["negative"]},
        "percentages": percentages,
        "total_reviews": total
    }

@app.get("/sentiment_trend")
def sentiment_trend(name: str = Query(..., description="Product name"),
                    file_url: Optional[str] = Query(None, description="Optional direct file URL")):
    df = load_product_file(name, file_url=file_url)
    if df is None:
        return []

    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    if not review_col:
        return []

    date_col = next((c for c in df.columns if "date" in c.lower()), None)
    if not date_col:
        return []

    df = df[[review_col, date_col]].dropna()
    df[review_col] = df[review_col].astype(str)
    df["sentiment"] = df[review_col].apply(predict_label)
    df[date_col] = pd.to_datetime(df[date_col], errors="coerce")
    df = df.dropna(subset=[date_col])
    df["weekday"] = df[date_col].dt.day_name()

    trend = (
        df.groupby(["weekday", "sentiment"])
        .size()
        .unstack(fill_value=0)
        .reindex(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"])
        .fillna(0)
        .reset_index()
    ).rename(columns={"weekday": "day"})

    for col in ["positive", "neutral", "negative"]:
        if col not in trend.columns:
            trend[col] = 0

    return trend.to_dict(orient="records")
