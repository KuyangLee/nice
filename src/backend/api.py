import os
import io
from typing import Optional, Dict
import pandas as pd
import requests
import torch
from functools import lru_cache
from fastapi import FastAPI, Query, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import warnings
warnings.filterwarnings("ignore", category=UserWarning)
from collections import Counter
import re
from typing import List, Dict
from datetime import datetime
import hashlib
import json
import time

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

# ---- Performance Monitoring Middleware ----
@app.middleware("http")
async def add_process_time_header(request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(round(process_time, 3))
    return response

# -----------------------------------------
# CACHING & OPTIMIZATION
# -----------------------------------------

# In-memory cache for processed results
processing_cache: Dict[str, dict] = {}
sentiment_cache: Dict[str, str] = {}

possible_cols = ["review", "text", "comment", "feedback", "message", "Comment Text", "reviewText"]

# ✅ Optimized CSV loading with column selection
@lru_cache(maxsize=100)
def cached_read_csv_optimized(url: str, columns_str: str = None) -> Optional[pd.DataFrame]:
    try:
        resp = requests.get(url, timeout=30, stream=True)
        resp.raise_for_status()
        
        columns = tuple(columns_str.split(",")) if columns_str else None
        
        if columns:
            return pd.read_csv(
                io.StringIO(resp.content.decode("utf-8")),
                usecols=list(columns),
                dtype=str
            )
        else:
            return pd.read_csv(
                io.StringIO(resp.content.decode("utf-8")),
                dtype=str
            )
    except Exception as e:
        print(f"CSV load error: {e}")
        return None

# ✅ Legacy cache function (for backward compatibility)
@lru_cache(maxsize=50)
def cached_read_csv(url: str) -> Optional[pd.DataFrame]:
    return cached_read_csv_optimized(url, None)

# ✅ Cached sentiment prediction
def get_text_hash(text: str) -> str:
    return hashlib.md5(text.encode('utf-8')).hexdigest()

def batch_predict_cached(texts: List[str]) -> List[str]:
    """Batch predict with caching"""
    results = []
    uncached = []
    uncached_indices = []
    
    for i, text in enumerate(texts):
        text_hash = get_text_hash(text)
        if text_hash in sentiment_cache:
            results.append(sentiment_cache[text_hash])
        else:
            uncached.append(text)
            uncached_indices.append(i)
            results.append(None)
    
    # Batch process uncached only
    if uncached:
        predictions = batch_predict_responsive(uncached)
        for idx, pred in zip(uncached_indices, predictions):
            results[idx] = pred
            # Cache the result
            text_hash = get_text_hash(uncached[uncached_indices.index(idx)])
            sentiment_cache[text_hash] = pred
    
    return results

# ✅ Responsive batch prediction with smaller batches
def batch_predict_responsive(texts: List[str], batch_size: int = 32) -> List[str]:
    """Process in smaller batches for faster initial results"""
    if len(texts) == 0:
        return []
    
    all_predictions = []
    label_map = {0: "negative", 1: "neutral", 2: "positive"}
    
    for i in range(0, len(texts), batch_size):
        batch = texts[i:i+batch_size]
        inputs = tokenizer(
            batch,
            return_tensors="pt",
            truncation=True,
            padding=True,
            max_length=128
        )
        inputs = {k: v.to(device) for k, v in inputs.items()}
        with torch.no_grad():
            outputs = model(**inputs)
            preds = torch.argmax(outputs.logits, dim=1).tolist()
        
        all_predictions.extend([label_map[p] for p in preds])
    
    return all_predictions

# ✅ Original batch predict (kept for compatibility)
def batch_predict(texts):
    return batch_predict_responsive(texts)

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
# BACKGROUND PROCESSING
# -----------------------------------------

def process_sentiment_background(name: str, file_url: str):
    """Background task to process all sentiments"""
    try:
        df = cached_read_csv(file_url)
        if df is None:
            return
        
        review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
        if not review_col:
            return
        
        reviews = df[review_col].dropna().astype(str).tolist()
        sentiments = batch_predict_cached(reviews)
        
        pos = sentiments.count("positive")
        neu = sentiments.count("neutral")
        neg = sentiments.count("negative")
        
        processing_cache[name] = {
            "counts": {"Positive": pos, "Neutral": neu, "Negative": neg},
            "total_reviews": len(sentiments),
            "timestamp": datetime.now(),
            "sentiments": sentiments
        }
        print(f"✅ Background processing complete for {name}")
    except Exception as e:
        print(f"❌ Background processing error for {name}: {e}")

# -----------------------------------------
# KEYWORD EXTRACTION
# -----------------------------------------

class KeywordExtractor:
    def __init__(self):
        self.stop_words = {
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
            'of', 'with', 'is', 'was', 'are', 'were', 'been', 'be', 'have', 'has',
            'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may',
            'might', 'must', 'can', 'this', 'that', 'these', 'those', 'i', 'you',
            'he', 'she', 'it', 'we', 'they', 'my', 'your', 'his', 'her', 'its',
            'our', 'their', 'me', 'him', 'them', 'us', 'am', 'from', 'by', 'as',
            'so', 'if', 'when', 'where', 'who', 'what', 'which', 'how', 'why',
            'all', 'each', 'every', 'some', 'any', 'no', 'not', 'only', 'own',
            'same', 'such', 'than', 'too', 'very', 'just', 'now', 'then', 'there',
            'here', 'out', 'up', 'down', 'over', 'under', 'again', 'once', 'more', 
            'because', 'such'
        }
        
        self.neutral_words = {
            'product', 'item', 'thing', 'would', 'really', 'get', 'got', 'one',
            'use', 'used', 'using', 'also', 'like', 'make', 'made', 'well',
            'way', 'time', 'first', 'much', 'even', 'back', 'came', 'said',
            'say', 'go', 'going', 'went', 'see', 'could', 'take', 'give',
            'ipad', 'pen', 'pencil', 'apple', 'box', 'package', 'order',
            'purchased', 'bought', 'received', 'delivery', 'seller', 'store',
            'shop', 'brand', 'price', 'amazon', 'lazada', 'shopee', 'days', 'day'
        }
        
        self.positive_words = {
            'excellent', 'amazing', 'perfect', 'great', 'good', 'best', 'love',
            'awesome', 'fantastic', 'wonderful', 'brilliant', 'outstanding',
            'superb', 'impressed', 'happy', 'satisfied', 'recommend', 'worth',
            'quality', 'fast', 'quick', 'easy', 'smooth', 'comfortable',
            'beautiful', 'nice', 'pretty', 'sleek', 'sturdy', 'durable',
            'works', 'working', 'reliable', 'solid', 'value'
        }
        
        self.negative_words = {
            'bad', 'terrible', 'horrible', 'worst', 'poor', 'disappointing',
            'disappointed', 'awful', 'useless', 'waste', 'broken', 'defective',
            'problem', 'issue', 'issues', 'problems', 'wrong', 'fake', 'cheap',
            'slow', 'delayed', 'late', 'never', 'difficult', 'hard',
            'uncomfortable', 'returned', 'refund', 'stopped', 'damage', 'damaged'
        }
    
    def clean_text(self, text: str) -> str:
        if not text or pd.isna(text):
            return ""
        text = str(text).lower()
        text = re.sub(r'[^\w\s]', ' ', text)
        text = re.sub(r'\d+', '', text)
        return text
    
    def extract_keywords(self, texts: List[str], sentiment: str = 'positive', top_n: int = 10) -> List[Dict]:
        all_words = []
        all_bigrams = []
        
        target_words = self.positive_words if sentiment == 'positive' else self.negative_words
        
        for text in texts:
            cleaned = self.clean_text(text)
            words = cleaned.split()
            
            filtered_words = [
                w for w in words
                if w in target_words
                and w not in self.stop_words
                and w not in self.neutral_words
                and len(w) > 2
            ]
            all_words.extend(filtered_words)
            
            for i in range(len(words) - 1):
                w1, w2 = words[i], words[i + 1]
                if ((w1 in target_words or w2 in target_words) and
                    w1 not in self.neutral_words and w2 not in self.neutral_words and
                    w1 not in self.stop_words and w2 not in self.stop_words):
                    bigram = f"{w1} {w2}"
                    all_bigrams.append(bigram)
        
        word_counts = Counter(all_words)
        bigram_counts = Counter(all_bigrams)
        
        combined = {}
        for word, count in word_counts.most_common(top_n):
            combined[word] = count
        
        for bigram, count in bigram_counts.most_common(5):
            combined[bigram] = int(count * 1.5)
        
        sorted_keywords = sorted(combined.items(), key=lambda x: x[1], reverse=True)[:top_n]
        
        return [{"text": word, "count": count} for word, count in sorted_keywords]

keyword_extractor = KeywordExtractor()

# -----------------------------------------
# OPTIMIZED ROUTES
# -----------------------------------------

@app.get("/")
def root():
    return {
        "message": "Optimized Sentiment API running",
        "version": "2.0",
        "features": ["caching", "streaming", "background_processing", "pagination"]
    }

# ✅ Fast sentiment with caching and background processing
@app.get("/predict_sentiment")
async def predict_sentiment(
    name: str = Query(..., description="Product name"),
    background_tasks: BackgroundTasks = None,
    use_cache: bool = Query(True, description="Use cached results")
):
    """
    Fast sentiment prediction with intelligent caching.
    Returns quick sample or cached full results.
    """
    # Check cache first (if enabled)
    if use_cache and name in processing_cache:
        cached = processing_cache[name]
        # Return if less than 10 minutes old
        if (datetime.now() - cached["timestamp"]).seconds < 600:
            return {
                "product": name,
                "counts": cached["counts"],
                "percentages": {
                    "Positive": f"{(cached['counts']['Positive']/cached['total_reviews'])*100:.1f}%",
                    "Neutral": f"{(cached['counts']['Neutral']/cached['total_reviews'])*100:.1f}%",
                    "Negative": f"{(cached['counts']['Negative']/cached['total_reviews'])*100:.1f}%"
                },
                "total_reviews": cached["total_reviews"],
                "cached": True
            }
    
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
    total_reviews = len(reviews)
    
    # For small datasets, process immediately
    if total_reviews <= 100:
        sentiments = batch_predict_cached(reviews)
    else:
        # For large datasets, process sample and trigger background job
        sample_size = min(100, total_reviews)
        sample = reviews[:sample_size]
        sentiments = batch_predict_cached(sample)
        
        # Trigger full processing in background
        if background_tasks:
            file_url = None
            if firestore_client:
                try:
                    docs = firestore_client.collection("products").where("name", "==", name).limit(1).stream()
                    for d in docs:
                        data = d.to_dict()
                        file_url = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")
                except:
                    pass
            
            if file_url:
                background_tasks.add_task(process_sentiment_background, name, file_url)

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
        "total_reviews": len(sentiments),
        "is_sample": total_reviews > 100 and len(sentiments) < total_reviews
    }

# ✅ Streaming endpoint for real-time processing
@app.get("/predict_sentiment_stream")
async def predict_sentiment_stream(name: str = Query(...)):
    """
    Stream sentiment predictions for large datasets.
    Returns chunks of results as they're processed.
    """
    async def generate():
        df = load_product_file(name)
        if df is None:
            yield json.dumps({"error": "File not found", "product": name}) + "\n"
            return
        
        review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
        if not review_col:
            yield json.dumps({"error": "No review column", "product": name}) + "\n"
            return
        
        reviews = df[review_col].dropna().astype(str).tolist()
        total = len(reviews)
        
        # Send initial metadata
        yield json.dumps({
            "type": "metadata",
            "product": name,
            "total_reviews": total
        }) + "\n"
        
        # Process in chunks
        chunk_size = 50
        running_pos = running_neu = running_neg = 0
        
        for i in range(0, len(reviews), chunk_size):
            chunk = reviews[i:i+chunk_size]
            sentiments = batch_predict_cached(chunk)
            
            pos = sentiments.count("positive")
            neu = sentiments.count("neutral")
            neg = sentiments.count("negative")
            
            running_pos += pos
            running_neu += neu
            running_neg += neg
            processed = min(i + chunk_size, total)
            
            yield json.dumps({
                "type": "chunk",
                "offset": i,
                "chunk_size": len(sentiments),
                "chunk_counts": {"positive": pos, "neutral": neu, "negative": neg},
                "running_counts": {"Positive": running_pos, "Neutral": running_neu, "Negative": running_neg},
                "progress": round((processed / total) * 100, 1)
            }) + "\n"
        
        # Send final summary
        yield json.dumps({
            "type": "complete",
            "product": name,
            "counts": {"Positive": running_pos, "Neutral": running_neu, "Negative": running_neg},
            "total_reviews": total
        }) + "\n"
    
    return StreamingResponse(generate(), media_type="text/event-stream")

# ✅ Paginated detailed reviews
@app.get("/detailed_reviews_paginated")
def detailed_reviews_paginated(
    name: str = Query(..., description="Product name"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    sentiment: str = Query(None, description="Filter by sentiment"),
    aspect: str = Query(None, description="Filter by aspect")
):
    """
    Get paginated detailed reviews for faster loading.
    Supports filtering by sentiment and aspect.
    """
    df = load_product_file(name)
    if df is None:
        return {
            "product": name,
            "reviews": [],
            "total": 0,
            "page": page,
            "per_page": per_page,
            "total_pages": 0
        }
    
    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    rating_col = next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None)
    date_col = next((c for c in df.columns if 'date' in c.lower() or 'time' in c.lower()), None)
    
    if not review_col:
        return {"product": name, "reviews": [], "total": 0, "page": page}
    
    # Get all reviews first to calculate total
    df_clean = df.dropna(subset=[review_col])
    total_count = len(df_clean)
    total_pages = (total_count + per_page - 1) // per_page
    
    # Calculate offset and get slice
    offset = (page - 1) * per_page
    df_page = df_clean.iloc[offset:offset+per_page]
    
    reviews = df_page[review_col].astype(str).tolist()
    ratings = df_page[rating_col].astype(str).tolist() if rating_col else [None] * len(reviews)
    dates = df_page[date_col].astype(str).tolist() if date_col else [None] * len(reviews)
    
    # Predict sentiments for this page only
    sentiments = batch_predict_cached(reviews)
    
    # Aspect keywords
    aspect_keywords = {
        'battery': ['battery', 'charge', 'charging', 'power'],
        'sound': ['sound', 'audio', 'music', 'bass', 'volume'],
        'shipping': ['shipping', 'delivery', 'arrived', 'package'],
        'quality': ['quality', 'build', 'material', 'durability'],
        'comfort': ['comfort', 'comfortable', 'fit', 'wear'],
        'price': ['price', 'value', 'worth', 'expensive'],
        'design': ['design', 'look', 'style', 'appearance']
    }
    
    # Build review objects
    detailed_reviews = []
    for i, (review_text, rating_val, date_val, sentiment_val) in enumerate(zip(reviews, ratings, dates, sentiments)):
        review_lower = review_text.lower()
        aspects = []
        for aspect_name, keywords in aspect_keywords.items():
            if any(kw in review_lower for kw in keywords):
                aspects.append(aspect_name.capitalize())
        
        try:
            rating_int = int(float(rating_val)) if rating_val else 3
        except:
            rating_int = 3
        
        formatted_date = date_val if date_val and date_val != 'None' else '2023-01-01'
        
        review_obj = {
            "id": offset + i,
            "user": "Anonymous User",
            "date": formatted_date,
            "rating": rating_int,
            "sentiment": sentiment_val,
            "text": review_text,
            "aspects": aspects
        }
        
        # Apply filters
        if sentiment and sentiment != 'all':
            if sentiment_val != sentiment:
                continue
        
        if aspect and aspect != 'all':
            if aspect.capitalize() not in aspects:
                continue
        
        detailed_reviews.append(review_obj)
    
    return {
        "product": name,
        "reviews": detailed_reviews,
        "page": page,
        "per_page": per_page,
        "total": total_count,
        "total_pages": total_pages,
        "filters": {
            "sentiment": sentiment or "all",
            "aspect": aspect or "all"
        }
    }

# ✅ Keep all original endpoints for backward compatibility
@app.get("/extract_keywords")
def extract_keywords(
    name: str = Query(...),
    sentiment: str = Query("positive"),
    top_n: int = Query(7)
):
    df = load_product_file(name)
    if df is None:
        return {"product": name, "sentiment": sentiment, "keywords": []}
    
    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    if not review_col:
        return {"product": name, "sentiment": sentiment, "keywords": []}
    
    reviews = df[review_col].dropna().astype(str).tolist()
    sentiments = batch_predict_cached(reviews)
    
    if sentiment == 'positive':
        filtered_reviews = [reviews[i] for i, s in enumerate(sentiments) if s == 'positive']
    elif sentiment == 'negative':
        filtered_reviews = [reviews[i] for i, s in enumerate(sentiments) if s == 'negative']
    else:
        filtered_reviews = reviews
    
    keywords = keyword_extractor.extract_keywords(filtered_reviews, sentiment, top_n)
    
    return {
        "product": name,
        "sentiment": sentiment,
        "keywords": keywords,
        "total_reviews_analyzed": len(filtered_reviews)
    }

@app.get("/sentiment_by_star_rating")
def sentiment_by_star_rating(name: str = Query(...)):
    df = load_product_file(name)
    if df is None:
        return {"product": name, "star_ratings": [], "error": "Product file not found"}
    
    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    rating_col = next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None)
    
    if not review_col or not rating_col:
        return {"product": name, "star_ratings": [], "error": "Review or rating column not found"}
    
    df_clean = df[[review_col, rating_col]].dropna()
    reviews = df_clean[review_col].astype(str).tolist()
    ratings = df_clean[rating_col].tolist()
    
    sentiments = batch_predict_cached(reviews)
    
    star_data = {1: [], 2: [], 3: [], 4: [], 5: []}
    
    for rating, sentiment in zip(ratings, sentiments):
        try:
            star = int(float(rating))
            if 1 <= star <= 5:
                star_data[star].append(sentiment)
        except:
            continue
    
    result = []
    for star in [1, 2, 3, 4, 5]:
        sentiments_list = star_data[star]
        positive = sentiments_list.count("positive")
        neutral = sentiments_list.count("neutral")
        negative = sentiments_list.count("negative")
        total = len(sentiments_list)
        
        result.append({
            "star": star,
            "positive": positive,
            "neutral": neutral,
            "negative": negative,
            "total": total
        })
    
    return {
        "product": name,
        "star_ratings": result,
        "total_reviews": sum(r["total"] for r in result)
    }

@app.get("/detailed_reviews")
def detailed_reviews(
    name: str = Query(...),
    sentiment: str = Query(None),
    aspect: str = Query(None)
):
    # Redirect to paginated version for better performance
    return detailed_reviews_paginated(name=name, page=1, per_page=100, sentiment=sentiment, aspect=aspect)

@app.get("/aspect_reviews")
def aspect_reviews(
    name: str = Query(...),
    aspect: str = Query(None),
    sentiment: str = Query(None)
):
    df = load_product_file(name)
    if df is None:
        return {"product": name, "reviews": [], "total": 0, "error": "Product file not found"}
    
    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    rating_col = next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None)
    date_col = next((c for c in df.columns if 'date' in c.lower() or 'time' in c.lower()), None)
    
    if not review_col:
        return {"product": name, "reviews": [], "total": 0, "error": "Review column not found"}
    
    df_clean = df.dropna(subset=[review_col])
    reviews = df_clean[review_col].astype(str).tolist()
    ratings = df_clean[rating_col].astype(str).tolist() if rating_col else [None] * len(reviews)
    dates = df_clean[date_col].astype(str).tolist() if date_col else [None] * len(reviews)
    
    sentiments = batch_predict_cached(reviews)
    
    aspect_keywords = {
        'battery': ['battery', 'charge', 'charging', 'power', 'dies', 'last'],
        'sound': ['sound', 'audio', 'music', 'bass', 'volume', 'quality', 'clear'],
        'shipping': ['shipping', 'delivery', 'arrived', 'package', 'ship', 'sent'],
        'quality': ['quality', 'build', 'material', 'durability', 'cheap', 'premium'],
        'comfort': ['comfort', 'comfortable', 'fit', 'wear', 'ergonomic', 'tight'],
        'price': ['price', 'value', 'worth', 'expensive', 'cheap', 'cost'],
        'design': ['design', 'look', 'style', 'appearance', 'color', 'beautiful']
    }
    
    detailed_reviews_list = []
    
    for i, (review_text, rating_val, date_val, overall_sentiment) in enumerate(zip(reviews, ratings, dates, sentiments)):
        review_lower = review_text.lower()
        
        mentioned_aspects = []
        aspect_sentiments = {}
        
        for aspect_name, keywords in aspect_keywords.items():
            if any(kw in review_lower for kw in keywords):
                mentioned_aspects.append(aspect_name.capitalize())
                
                sentences = review_text.split('.')
                aspect_sentences = []
                for sentence in sentences:
                    sentence_lower = sentence.lower()
                    if any(kw in sentence_lower for kw in keywords):
                        aspect_sentences.append(sentence)
                
                if aspect_sentences:
                    aspect_context = ' '.join(aspect_sentences)
                    aspect_sentiment_pred = batch_predict_cached([aspect_context])
                    aspect_sentiments[aspect_name] = aspect_sentiment_pred[0]
                else:
                    aspect_sentiments[aspect_name] = overall_sentiment
        
        try:
            rating_int = int(float(rating_val)) if rating_val else 3
        except:
            rating_int = 3
        
        formatted_date = date_val if date_val and date_val != 'None' else '2023-01-01'
        
        review_obj = {
            "id": i,
            "user": "Anonymous User",
            "date": formatted_date,
            "rating": rating_int,
            "overall_sentiment": overall_sentiment,
            "text": review_text,
            "aspects": mentioned_aspects,
            "aspect_sentiments": aspect_sentiments
        }
        
        if aspect and aspect != 'all':
            if aspect.lower() not in [a.lower() for a in mentioned_aspects]:
                continue
            
            if sentiment and sentiment != 'all':
                aspect_sentiment = aspect_sentiments.get(aspect.lower(), 'neutral')
                if aspect_sentiment != sentiment.lower():
                    continue
        else:
            if sentiment and sentiment != 'all':
                if overall_sentiment.lower() != sentiment.lower():
                    continue
        
        detailed_reviews_list.append(review_obj)
    
    detailed_reviews_list.sort(key=lambda x: x['date'], reverse=True)
    detailed_reviews_list = detailed_reviews_list[:100]
    
    return {
        "product": name,
        "reviews": detailed_reviews_list,
        "total": len(detailed_reviews_list),
        "filters": {
            "aspect": aspect or "all",
            "sentiment": sentiment or "all"
        }
    }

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

    df["sentiment"] = batch_predict_cached(df[review_col].tolist())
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

@app.get("/product_stats")
def product_stats(name: str = Query(...)):
    df = load_product_file(name)
    if df is None:
        return {"product": name, "total_reviews": 0, "average_rating": 0, "reviews": 0}

    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    rating_cols = ["rating", "ratings", "Rarting", "stars", "rate", "Rate"]
    rating_col = next((c for c in df.columns if c.lower() in [r.lower() for r in rating_cols]), None)

    total_reviews = 0
    if review_col:
        total_reviews = df[review_col].dropna().shape[0]

    avg_rating = 0
    if rating_col:
        ratings = pd.to_numeric(df[rating_col], errors="coerce").dropna()
        if len(ratings) > 0:
            avg_rating = ratings.mean()

    return {
        "product": name,
        "total_reviews": int(total_reviews),
        "average_rating": float(round(avg_rating, 2))
    }

@app.get("/aspect_sentiment_chart")
def aspect_sentiment_chart(name: str = Query(...)):
    df = load_product_file(name)
    if df is None:
        return {"product": name, "chartData": []}

    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    if not review_col:
        return {"product": name, "chartData": []}

    reviews = df[review_col].dropna().astype(str).tolist()

    whitelist = [
        "battery", "sound", "comfort", "shipping",
        "price", "connectivity", "performance", "quality",
        "durability", "appearance", "support"
    ]

    batch_texts = []
    batch_aspects = []
    for review in reviews:
        text = review.lower()
        for aspect in whitelist:
            if aspect in text:
                batch_texts.append(review)
                batch_aspects.append(aspect)

    if len(batch_texts) == 0:
        return {"product": name, "chartData": []}

    sentiments = batch_predict_cached(batch_texts)

    df_aspect = pd.DataFrame({
        "aspect": batch_aspects,
        "sentiment": sentiments
    })

    summary = (
        df_aspect.groupby(["aspect", "sentiment"])
        .size()
        .unstack(fill_value=0)
        .reset_index()
    )

    chartData = []
    for _, row in summary.iterrows():
        chartData.append({
            "aspect": row["aspect"].capitalize(),
            "positive": int(row.get("positive", 0)),
            "neutral": int(row.get("neutral", 0)),
            "negative": int(row.get("negative", 0))
        })

    chartData = sorted(chartData, key=lambda x: (x["positive"]+x["neutral"]+x["negative"]), reverse=True)

    return {
        "product": name,
        "total_reviews": len(reviews),
        "chartData": chartData[:6]
    }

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
            sentiments = batch_predict_cached(revs)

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

@app.get("/products_summary_users")
def products_summary_users():
    try:
        if not firestore_client:
            return {
                "summary": {"Positive": 0, "Neutral": 0, "Negative": 0, "total_reviews": 0},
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

                        sentiments = batch_predict_cached(reviews)

                        pos = sentiments.count("positive")
                        neu = sentiments.count("neutral")
                        neg = sentiments.count("negative")

                        total_positive += pos
                        total_neutral += neu
                        total_negative += neg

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
                "createdAt": created_at,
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
            "summary": {"Positive": 0, "Neutral": 0, "Negative": 0, "total_reviews": 0},
            "products": []
        }

@app.get("/filtered_reviews")
def filtered_reviews(
    name: str = Query(...),
    filter_type: str = Query("all")
):
    df = load_product_file(name)
    if df is None:
        return {"product": name, "reviews": [], "total": 0, "filter": filter_type, "error": "Product file not found"}
    
    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    rating_col = next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None)
    date_col = next((c for c in df.columns if 'date' in c.lower() or 'time' in c.lower()), None)
    
    if not review_col:
        return {"product": name, "reviews": [], "total": 0, "filter": filter_type, "error": "Review column not found"}
    
    df_clean = df.dropna(subset=[review_col])
    reviews = df_clean[review_col].astype(str).tolist()
    ratings = df_clean[rating_col].astype(str).tolist() if rating_col else [None] * len(reviews)
    dates = df_clean[date_col].astype(str).tolist() if date_col else [None] * len(reviews)
    
    sentiments = batch_predict_cached(reviews)
    
    detailed_reviews_list = []
    
    for i, (review_text, rating_val, date_val, overall_sentiment) in enumerate(zip(reviews, ratings, dates, sentiments)):
        try:
            rating_int = int(float(rating_val)) if rating_val else 3
        except:
            rating_int = 3
        
        formatted_date = date_val if date_val and date_val != 'None' else '2023-01-01'
        
        review_obj = {
            "id": i,
            "user": "Anonymous User",
            "date": formatted_date,
            "rating": rating_int,
            "overall_sentiment": overall_sentiment,
            "text": review_text
        }
        
        filter_lower = filter_type.lower()
        
        if filter_lower == 'all':
            detailed_reviews_list.append(review_obj)
        elif filter_lower == 'positive':
            if overall_sentiment.lower() == 'positive':
                detailed_reviews_list.append(review_obj)
        elif filter_lower == 'negative':
            if overall_sentiment.lower() == 'negative':
                detailed_reviews_list.append(review_obj)
        elif filter_lower == 'neutral':
            if overall_sentiment.lower() == 'neutral':
                detailed_reviews_list.append(review_obj)
        elif filter_lower == '1star':
            if rating_int == 1:
                detailed_reviews_list.append(review_obj)
    
    detailed_reviews_list.sort(key=lambda x: x['date'], reverse=True)
    
    if filter_lower == 'all':
        detailed_reviews_list = detailed_reviews_list[:10]
    else:
        detailed_reviews_list = detailed_reviews_list[:5]
    
    return {
        "product": name,
        "reviews": detailed_reviews_list,
        "total": len(detailed_reviews_list),
        "filter": filter_type
    }

# ✅ Cache management endpoints
@app.get("/cache/stats")
def cache_stats():
    """Get cache statistics"""
    return {
        "sentiment_cache_size": len(sentiment_cache),
        "processing_cache_size": len(processing_cache),
        "cached_products": list(processing_cache.keys()),
        "csv_cache_info": {
            "size": cached_read_csv.cache_info().currsize,
            "hits": cached_read_csv.cache_info().hits,
            "misses": cached_read_csv.cache_info().misses
        }
    }

@app.post("/cache/clear")
def clear_cache(cache_type: str = Query("all", description="all, sentiment, processing, csv")):
    """Clear specific or all caches"""
    cleared = []
    
    if cache_type in ["all", "sentiment"]:
        sentiment_cache.clear()
        cleared.append("sentiment")
    
    if cache_type in ["all", "processing"]:
        processing_cache.clear()
        cleared.append("processing")
    
    if cache_type in ["all", "csv"]:
        cached_read_csv.cache_clear()
        cleared.append("csv")
    
    return {
        "message": "Cache cleared successfully",
        "cleared": cleared
    }

# Health check
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "model": "karllonganisa",
        "device": str(device),
        "firestore": "connected" if firestore_client else "disconnected",
        "cache_enabled": True
    }