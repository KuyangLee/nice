"""
Analysis Router - Handles sentiment analysis triggers and processing
This router processes CSV files and stores results in Firestore
"""

from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import pandas as pd
import requests
import io
from functools import lru_cache

router = APIRouter()

# Will be set by main.py
firestore_client = None
hybrid_analyzer = None
keyword_extractor = None

def set_dependencies(firestore, analyzer, extractor):
    """Called by main.py to inject dependencies"""
    global firestore_client, hybrid_analyzer, keyword_extractor
    firestore_client = firestore
    hybrid_analyzer = analyzer
    keyword_extractor = extractor

# ============================================
# REQUEST MODELS
# ============================================

class AnalysisRequest(BaseModel):
    product_id: str
    uid: str
    file_url: str
    product_name: str
    platform: str
    email: str
    first_name: str
    row_count: int

# ============================================
# HELPER FUNCTIONS
# ============================================

possible_cols = [
    "review", "Reviews", "reviews", "Review", "text", "comment", 
    "feedback", "message", "Comment Text", "reviewText", "reviews"
]

@lru_cache(maxsize=100)
def cached_read_csv(url: str) -> Optional[pd.DataFrame]:
    """Cache CSV downloads"""
    try:
        print(f"📥 Downloading CSV from: {url}")
        resp = requests.get(url, timeout=30, stream=True)
        resp.raise_for_status()
        df = pd.read_csv(io.StringIO(resp.content.decode("utf-8")), dtype=str)
        print(f"✅ Loaded {len(df)} rows")
        return df
    except Exception as e:
        print(f"❌ CSV download error: {e}")
        return None

def batch_predict_cached(texts: List[str]) -> List[str]:
    """Batch predict with hybrid analyzer"""
    if not hybrid_analyzer:
        raise Exception("Hybrid analyzer not initialized")
    
    return hybrid_analyzer.batch_predict(texts)

def extract_aspects(text: str) -> list:
    """Extract aspects from review text"""
    if not text or pd.isna(text):
        return []
    
    text_lower = str(text).lower()
    
    aspect_keywords = {
        'battery': ['battery', 'charge', 'charging', 'power'],
        'sound': ['sound', 'audio', 'music', 'bass', 'volume'],
        'shipping': ['shipping', 'delivery', 'arrived', 'package'],
        'quality': ['quality', 'build', 'material', 'durability'],
        'comfort': ['comfort', 'comfortable', 'fit', 'wear'],
        'price': ['price', 'value', 'worth', 'expensive'],
        'design': ['design', 'look', 'style', 'appearance'],
        'performance': ['performance', 'speed', 'fast', 'slow'],
        'connectivity': ['connectivity', 'connection', 'wifi', 'bluetooth']
    }
    
    found_aspects = []
    for aspect, keywords in aspect_keywords.items():
        if any(kw in text_lower for kw in keywords):
            found_aspects.append(aspect.capitalize())
    
    return found_aspects

# ============================================
# ANALYSIS PROCESSING
# ============================================

def process_sentiment_analysis(
    product_id: str,
    uid: str,
    file_url: str,
    product_name: str,
    platform: str
) -> dict:
    """
    Core analysis logic - processes CSV and returns results
    """
    print(f"🔬 Starting analysis for: {product_name} (ID: {product_id})")
    
    # 1. Download and load CSV
    df = cached_read_csv(file_url)
    if df is None:
        raise Exception("Could not download or parse CSV file")
    
    # 2. Find review column
    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    if not review_col:
        raise Exception(f"No review column found. Available columns: {df.columns.tolist()}")
    
    # 3. Get all reviews
    reviews = df[review_col].dropna().astype(str).tolist()
    total_reviews = len(reviews)
    
    if total_reviews == 0:
        raise Exception("No reviews found in file")
    
    print(f"📊 Processing {total_reviews} reviews...")
    
    # 4. Batch predict sentiments
    sentiments = batch_predict_cached(reviews)
    
    # 5. Count sentiments
    pos = sentiments.count("positive")
    neu = sentiments.count("neutral")
    neg = sentiments.count("negative")
    
    # 6. Determine overall sentiment
    if pos >= neu and pos >= neg:
        overall_sentiment = "Positive"
    elif neu >= pos and neu >= neg:
        overall_sentiment = "Neutral"
    else:
        overall_sentiment = "Negative"
    
    # 7. Calculate sentiment score (-1 to 1)
    sentiment_score = round((pos*1 + neu*0 + neg*(-1)) / total_reviews, 2) if total_reviews > 0 else 0
    
    # 8. Build review samples (first 100)
    reviews_list = []
    for i, (review_text, sentiment) in enumerate(zip(reviews[:100], sentiments[:100])):
        reviews_list.append({
            "id": i,
            "text": review_text[:200],  # Limit text length
            "sentiment": sentiment,
            "aspects": extract_aspects(review_text)
        })
    
    # 9. Build result object
    result = {
        "counts": {
            "Positive": pos,
            "Neutral": neu,
            "Negative": neg
        },
        "percentages": {
            "Positive": f"{(pos/total_reviews)*100:.1f}%",
            "Neutral": f"{(neu/total_reviews)*100:.1f}%",
            "Negative": f"{(neg/total_reviews)*100:.1f}%"
        },
        "breakdown": {
            "positive": pos,
            "neutral": neu,
            "negative": neg
        },
        "total_reviews": total_reviews,
        "overall_sentiment": overall_sentiment,
        "sentiment_score": sentiment_score,
        "sentiment_label": overall_sentiment.lower(),
        "reviews": reviews_list,
        "timestamp": datetime.now().isoformat(),
        "platform": platform,
        "analyzed": True
    }
    
    print(f"✅ Analysis complete! Results: {pos} pos, {neu} neu, {neg} neg")
    
    return result

# ============================================
# API ENDPOINTS
# ============================================

@router.post("/trigger_analysis")
async def trigger_analysis(
    request: AnalysisRequest,
    background_tasks: BackgroundTasks
):
    """
    Trigger sentiment analysis for a product
    This is called by the frontend after file upload
    """
    try:
        print(f"🎯 Received analysis request for: {request.product_name}")
        print(f"   Product ID: {request.product_id}")
        print(f"   User: {request.uid}")
        print(f"   File URL: {request.file_url}")
        
        if not firestore_client:
            raise HTTPException(status_code=500, detail="Firestore not configured")
        
        if not hybrid_analyzer:
            raise HTTPException(status_code=500, detail="Sentiment analyzer not initialized")
        
        # Update status to "analyzing"
        doc_ref = firestore_client.collection("UsersProduct").document(request.product_id)
        doc_ref.update({
            "analysis_status": "analyzing",
            "analysis_started": datetime.now().isoformat()
        })
        
        # Process analysis (this is the heavy lifting)
        print(f"🔄 Processing analysis...")
        analysis_result = process_sentiment_analysis(
            product_id=request.product_id,
            uid=request.uid,
            file_url=request.file_url,
            product_name=request.product_name,
            platform=request.platform
        )
        
        # Store results in Firestore
        print(f"💾 Storing results in Firestore...")
        doc_ref.update({
            "sentimentAnalysis": analysis_result,
            "analysis_status": "complete",
            "analysis_completed": datetime.now().isoformat(),
            "lastAnalyzed": datetime.now().isoformat()
        })
        
        # Log analysis activity
        if firestore_client:
            try:
                firestore_client.collection('analysis_logs').add({
                    'product': request.product_name,
                    'product_id': request.product_id,
                    'uid': request.uid,
                    'timestamp': datetime.now(),
                    'counts': analysis_result['counts'],
                    'percentages': analysis_result['percentages'],
                    'total_reviews': analysis_result['total_reviews'],
                    'product_type': 'user_product',
                    'platform': request.platform
                })
                print(f"📊 Logged analysis activity")
            except Exception as e:
                print(f"⚠️ Could not log analysis: {e}")
        
        print(f"✅ Analysis complete and stored!")
        
        return {
            "success": True,
            "product_id": request.product_id,
            "message": "Analysis completed successfully",
            "analysis": analysis_result
        }
    
    except Exception as e:
        print(f"❌ Analysis failed: {e}")
        import traceback
        traceback.print_exc()
        
        # Update status to "failed"
        if firestore_client:
            try:
                doc_ref = firestore_client.collection("UsersProduct").document(request.product_id)
                doc_ref.update({
                    "analysis_status": "failed",
                    "analysis_error": str(e),
                    "analysis_failed_at": datetime.now().isoformat()
                })
            except:
                pass
        
        raise HTTPException(
            status_code=500,
            detail=f"Analysis failed: {str(e)}"
        )

@router.get("/analysis_status/{product_id}")
async def get_analysis_status(product_id: str, uid: str):
    """
    Check the analysis status of a product
    """
    if not firestore_client:
        raise HTTPException(status_code=500, detail="Firestore not configured")
    
    try:
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Product not found")
        
        data = doc.to_dict()
        
        # Check authorization
        if data.get("uid") != uid:
            raise HTTPException(status_code=403, detail="Unauthorized")
        
        return {
            "product_id": product_id,
            "status": data.get("analysis_status", "pending"),
            "has_results": "sentimentAnalysis" in data,
            "last_analyzed": data.get("lastAnalyzed"),
            "error": data.get("analysis_error")
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/reanalyze/{product_id}")
async def reanalyze_product(product_id: str, uid: str):
    """
    Re-run analysis for an existing product
    """
    if not firestore_client:
        raise HTTPException(status_code=500, detail="Firestore not configured")
    
    try:
        # Get product data
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Product not found")
        
        data = doc.to_dict()
        
        # Check authorization
        if data.get("uid") != uid:
            raise HTTPException(status_code=403, detail="Unauthorized")
        
        # Prepare analysis request
        request = AnalysisRequest(
            product_id=product_id,
            uid=uid,
            file_url=data.get("fileURL"),
            product_name=data.get("productName"),
            platform=data.get("platform", "Unknown"),
            email=data.get("email", ""),
            first_name=data.get("firstName", ""),
            row_count=data.get("rowCount", 0)
        )
        
        # Trigger analysis
        return await trigger_analysis(request, BackgroundTasks())
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ============================================
# HEALTH CHECK
# ============================================

@router.get("/analysis/health")
async def analysis_health():
    """Check if analysis system is ready"""
    return {
        "status": "healthy",
        "firestore_connected": firestore_client is not None,
        "analyzer_loaded": hybrid_analyzer is not None,
        "keyword_extractor_loaded": keyword_extractor is not None
    }