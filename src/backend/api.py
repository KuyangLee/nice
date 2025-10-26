from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch
import pandas as pd
import os

app = FastAPI()


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


MODEL_DIR = os.path.join(os.path.dirname(__file__), "karllonganisa")
tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model.to(device)
model.eval()


@app.get("/")
def root():
    return {"message": "Sentiment API running with karllonganisa model"}


def load_product_file(name: str):
    """
    Load product data from CSV or JSON.
    Returns a pandas DataFrame or None if file not found.
    """
    base_dir = os.path.join(os.path.dirname(__file__), "csvs")
    safe_name = name.strip().replace(" ", "_")

    for ext in [".csv", ".json"]:
        file_path = os.path.join(base_dir, f"{safe_name}{ext}")
        if os.path.exists(file_path):
            try:
                if ext == ".csv":
                    return pd.read_csv(file_path)
                else:
                    return pd.read_json(file_path)
            except Exception as e:
                print(f"Error reading {file_path}: {e}")
                return None
    return None


def predict_label(text: str):
    """
    Predict sentiment label for a single text string.
    """
    inputs = tokenizer(text, return_tensors="pt", truncation=True, padding=True, max_length=128)
    inputs = {k: v.to(device) for k, v in inputs.items()}
    with torch.no_grad():
        outputs = model(**inputs)
        pred = torch.argmax(outputs.logits, dim=1).item()
    label_map = {0: "negative", 1: "neutral", 2: "positive"}
    return label_map[pred]



possible_cols = ["review", "text", "comment", "feedback", "message", "Comment Text", "reviewText"]

@app.get("/predict_sentiment")
def predict_sentiment(name: str = Query(..., description="Product name")):
    """
    Analyze all reviews in a product CSV or JSON and return sentiment distribution.
    Always returns counts for Positive, Neutral, Negative.
    """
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

    
    df["sentiment"] = df[review_col].astype(str).apply(predict_label)

    counts = df["sentiment"].value_counts().to_dict()
    total = sum(counts.values()) or 1
    percentages = {k.capitalize(): f"{(v / total) * 100:.1f}%" for k, v in counts.items()}

    return {
        "product": name,
        "counts": {
            "Positive": counts.get("positive", 0),
            "Neutral": counts.get("neutral", 0),
            "Negative": counts.get("negative", 0),
        },
        "percentages": percentages,
        "total_reviews": sum(counts.values())
    }


@app.get("/sentiment_trend")
def sentiment_trend(name: str = Query(..., description="Product name")):
    """
    Generate sentiment trend over weekdays for a product.
    Supports CSV or JSON files.
    Always returns a list of objects, even if file missing or empty.
    """
    df = load_product_file(name)
    if df is None:
        return []  

   
    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    if not review_col:
        return []

    
    date_col = next((c for c in df.columns if "date" in c.lower()), None)
    if not date_col:
        return []

    
    df["sentiment"] = df[review_col].astype(str).apply(predict_label)

    
    df[date_col] = pd.to_datetime(df[date_col], errors="coerce")
    df["weekday"] = df[date_col].dt.day_name()

    
    trend = (
        df.groupby(["weekday", "sentiment"])
        .size()
        .unstack(fill_value=0)
        .reindex(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"])
        .fillna(0)
        .reset_index()
    )

    trend = trend.rename(columns={"weekday": "day"})

    
    for col in ["positive", "neutral", "negative"]:
        if col not in trend.columns:
            trend[col] = 0

   
    return trend.to_dict(orient="records")
