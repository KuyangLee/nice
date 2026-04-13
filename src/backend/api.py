import os
import io
from typing import Optional, Dict, List
import pandas as pd
import requests
import torch
from functools import lru_cache
import bert_topic
from praise_complaints_config import PRAISE_PATTERNS, COMPLAINT_PATTERNS
from collections import Counter

def transform_topics_to_keywords(topics_dict, top_n=7):
    """
    Helper to transform BERTopic dictionary into a flat list of keywords
    for frontend compatibility.
    """
    if not topics_dict:
        return []
    
    keywords_list = []
    seen_words = set()
    
    # BERTopic returns topics with several words. 
    # We want to pick the most representative ones.
    # We'll assign artificial "counts" based on the importance.
    
    # Priority words from the first few topics
    for topic_name, words in list(topics_dict.items())[:3]:
        for i, word in enumerate(words[:3]): # Top 3 words from top 3 topics
            if word.lower() not in seen_words and len(word) > 2:
                # Artificial count based on position (higher is better)
                count = (10 - i) * 2
                keywords_list.append({"text": word, "count": count})
                seen_words.add(word.lower())
                
    # Fill remaining from other words if needed
    for topic_name, words in list(topics_dict.items()):
        for word in words:
            if word.lower() not in seen_words and len(word) > 2:
                keywords_list.append({"text": word, "count": 5})
                seen_words.add(word.lower())
                if len(keywords_list) >= top_n + 5:
                    break
        if len(keywords_list) >= top_n + 5:
            break
            
    # Sort and take top N
    return sorted(keywords_list, key=lambda x: x['count'], reverse=True)[:top_n]


# BERTopic c-TF-IDF can surface formal / praise-like bigrams in the negative slice — strip obvious mismatches.
_KEYWORD_LEX_POSITIVE = frozenset({
    "great", "good", "best", "love", "loves", "loved", "perfect", "excellent", "amazing", "awesome",
    "wonderful", "fantastic", "superb", "strengthens", "strengthen", "strengthened", "empowers", "empower",
    "empowered", "famous", "outstanding", "brilliant", "incredible", "delighted", "pleased", "happy",
    "satisfied", "recommend", "recommended", "beautiful", "nice", "complete", "completes", "completed",
    "importance", "important", "supporting", "supports", "famous", "feel", "feels", "feeling",
})

_KEYWORD_LEX_NEGATIVE = frozenset({
    "bad", "worst", "worse", "hate", "hates", "hated", "poor", "terrible", "awful", "horrible", "horrid",
    "broken", "defective", "scam", "waste", "wasted", "disappointing", "disappointed", "cheap", "flimsy",
    "junk", "useless", "failed", "fails", "wrong", "damaged", "sucks", "suck", "refund", "returned",
})


def _tokens_from_keyword_phrase(text: str) -> List[str]:
    return re.findall(r"[a-z0-9']+", (text or "").lower())


def filter_negative_keywords_drop_positive_only(keywords: List[Dict], top_n: int) -> List[Dict]:
    """Keep negative-tab phrases that include a negative cue, or no clear positive-only praise token."""
    if not keywords:
        return keywords
    out: List[Dict] = []
    for k in keywords:
        toks = set(_tokens_from_keyword_phrase(k.get("text", "")))
        if not toks:
            out.append(k)
            continue
        has_neg = bool(toks & _KEYWORD_LEX_NEGATIVE)
        has_pos = bool(toks & _KEYWORD_LEX_POSITIVE)
        if has_neg or not has_pos:
            out.append(k)
    if not out:
        return keywords
    if len(out) < max(1, min(top_n // 2, 4)):
        return keywords
    return sorted(out, key=lambda x: x.get("count", 0), reverse=True)[:top_n]


from fastapi import FastAPI, Query, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import warnings
warnings.filterwarnings("ignore", category=UserWarning)
from collections import Counter
import re
from typing import List, Dict
from datetime import datetime, timedelta
import hashlib
import json
import time
from concurrent.futures import ThreadPoolExecutor
from praise_complaints_config import PRAISE_PATTERNS, COMPLAINT_PATTERNS
from collections import Counter
import re
from typing import List, Dict
from sentiment_rules import SentimentRules
from analysis_router import router as analysis_router
import asyncio
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import multiprocessing as mp
import json



# ============================================
# TIME-BASED FILTERING HELPERS
# ============================================

def find_date_column(df: pd.DataFrame) -> Optional[str]:
    """Find a date column in a DataFrame from common names."""
    possible_date_cols = [
        "date", "review_date", "timestamp", "created_at", "Review Date", 
        "Date", "ReviewDate", "time", "cmt_time", "created_time"
    ]
    for col in df.columns:
        if col.strip().lower() in [c.lower() for c in possible_date_cols]:
            return col
    return None

def get_period_date_ranges(period: str):
    """
    Returns (current_start, current_end, previous_start, previous_end)
    based on the requested period string.
    """
    now = datetime.now()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    if period == "today":
        current_start = today_start
        current_end = now
        previous_start = today_start - timedelta(days=1)
        previous_end = today_start
    elif period == "week":
        # This Week (last 7 days)
        current_start = today_start - timedelta(days=7)
        current_end = now
        # Previous Week (7 to 14 days ago)
        previous_start = today_start - timedelta(days=14)
        previous_end = current_start
    elif period == "month":
        # This Month (last 30 days)
        current_start = today_start - timedelta(days=30)
        current_end = now
        # Previous Month (30 to 60 days ago)
        previous_start = today_start - timedelta(days=60)
        previous_end = current_start
    else: # all time
        return None, None, None, None
        
    return current_start, current_end, previous_start, previous_end

# ============================================
# HYBRID SENTIMENT ANALYZER
# Model predicts base sentiment, rules refine it
# ============================================

class HybridSentimentAnalyzer:
    """
    Combines ML model predictions with rule-based refinements.
    Model handles general patterns, rules handle specific cases.
    """
    
    def __init__(self, model, tokenizer, device):   
        self.model = model
        self.tokenizer = tokenizer
        self.device = device
        
        # ✅ Load all rules from separate file
        rules = SentimentRules.get_all_patterns()
        
        self.negation_patterns = rules['negation_patterns']
        self.damage_keywords = rules['damage_keywords']
        self.negative_intensifiers = rules['negative_intensifiers']
        self.positive_intensifiers = rules['positive_intensifiers']
        self.quantity_phrases = rules['quantity_phrases']
        self.positive_keywords = rules['positive_keywords']
        self.negative_keywords = rules['negative_keywords']
        self.neutral_keywords = rules['neutral_keywords']
        self.conditional_neutral = rules['conditional_neutral']
        self.performance_praise = rules.get('performance_praise', [])
    
    # ... (rest of your methods stay exactly the same) ...
    
    def preprocess_text(self, text: str) -> str:
        """Clean and normalize text"""
        text = str(text).lower().strip()
        text = re.sub(r'[!?]{2,}', '!', text)
        return text
    
    def detect_negation(self, text: str) -> bool:
        """Check if text contains negation"""
        for pattern in self.negation_patterns.values():
            if re.search(pattern, text, re.IGNORECASE):
                return True
        return False
    
    def detect_damage_context(self, text: str) -> Dict[str, any]:
        """
        Detect damage/defect mentions with context.
        Returns: {has_damage: bool, intensity: str, with_quantity: bool}
        """
        result = {
            'has_damage': False,
            'intensity': 'none',
            'with_quantity': False,
            'with_intensifier': False
        }
        
        # Check for damage keywords
        for keyword in self.damage_keywords:
            if keyword in text:
                result['has_damage'] = True
                break
        
        if not result['has_damage']:
            return result
        
        # Check for quantity phrases (makes it worse)
        for phrase in self.quantity_phrases:
            if phrase in text:
                result['with_quantity'] = True
                result['intensity'] = 'high'
                break
        
        # Check for negative intensifiers
        for intensifier in self.negative_intensifiers:
            if intensifier in text:
                result['with_intensifier'] = True
                if result['intensity'] == 'none':
                    result['intensity'] = 'medium'
                break
        
        if result['intensity'] == 'none':
            result['intensity'] = 'low'
        
        return result
    
    def check_conditional_neutral(self, text: str) -> bool:
        """Check if text has 'negative BUT okay' pattern (neutral)"""
        for pattern in self.conditional_neutral:
            if re.search(pattern, text, re.IGNORECASE):
                return True
        return False
    
    def calculate_keyword_score(self, text: str) -> Dict[str, float]:
        """
        Calculate sentiment scores based on keyword presence.
        Returns: {positive: float, neutral: float, negative: float}
        """
        scores = {'positive': 0.0, 'neutral': 0.0, 'negative': 0.0}
        
        # Count keyword matches
        pos_count = sum(1 for kw in self.positive_keywords if kw in text)
        neg_count = sum(1 for kw in self.negative_keywords if kw in text)
        neu_count = sum(1 for kw in self.neutral_keywords if kw in text)
        
        # Normalize scores
        total = pos_count + neg_count + neu_count
        if total > 0:
            scores['positive'] = pos_count / total
            scores['negative'] = neg_count / total
            scores['neutral'] = neu_count / total
        
        return scores
    
    def detect_negated_negatives(self, text: str) -> bool:
        """Detect patterns like 'no damage', 'walang sira', etc."""
        text_lower = text.lower()
        patterns = [
            r"no\s+(damage|problem|issue|defect|scratch|broken)",
            r"walang\s+(sira|problema|gasgas|defect|issue)",
            r"(hindi|di|not)\s+(sira|pangit|bad|bulok|fake)"
        ]
        return any(re.search(p, text_lower) for p in patterns)

    def apply_hybrid_rules(self, text: str, model_sentiment: str, model_confidence: float) -> Dict:
        """
        Combine ML model results with human-defined rules (Heuristics)
        """
        # Rule 0: Instant Praise / Polite closing (Fixes False Negatives)
        # If the review contains praise phrases and ZERO negative indicators, it's positive.
        praise_phrases = ['thank you', 'thanks', 'salamat', 'salute', 'highly recommended', 'will order again', 'good job']
        text_lower = text.lower()
        if any(p in text_lower for p in praise_phrases):
            neg_count = sum(1 for kw in self.negative_keywords if kw.lower() in text_lower)
            if neg_count == 0:
                return {
                    'sentiment': 'positive',
                    'confidence': 0.95,
                    'source': 'rule',
                    'reason': 'instant_praise'
                }
        
        # Rule 0.1: Positive Surprise Check (Fixes Negative Topic Pollution)
        # "didn't expect it to be good" -> Positive
        # "beyond expectations" -> Positive
        surprise_pos = ['beyond expectation', 'better than expected', 'didnt expect it to be good', 'did not expect it to be good', 'didnt expect maganda']
        if any(p in text_lower.replace("'", "") for p in surprise_pos):
             return {
                'sentiment': 'positive',
                'confidence': 0.90,
                'source': 'rule',
                'reason': 'positive_surprise'
            }

        # Rule 0.2: Performance Praise Check (Fixes High-Quality Battery False Negatives)
        # If text contains "reliable", "impressive performance", etc., and NO negatives.
        if any(re.search(p, text_lower) for p in self.performance_praise):
            neg_count = sum(1 for kw in self.negative_keywords if kw.lower() in text_lower)
            if neg_count == 0:
                return {
                    'sentiment': 'positive',
                    'confidence': 0.98,
                    'source': 'rule',
                    'reason': 'performance_praise'
                }

        # Rule 1: Empty or very short text -> Neutral
        if not text or len(text.strip()) < 3:
            return {
                'sentiment': 'neutral',
                'confidence': 1.0,
                'source': 'rule',
                'reason': 'short_text'
            }

        # Rule 2: Strong damage context (usually negative)
        damage_context = self.detect_damage_context(text)
        if damage_context['has_damage']:
            # BUT: Check if it's negated (e.g., "no damage")
            if self.detect_negated_negatives(text):
                # If they said "no damage", this is a POSITIVE signal
                pass # Continue to Rule 5
            else:
                if damage_context['intensity'] == 'high':
                    return {
                        'sentiment': 'negative',
                        'confidence': 0.95,
                        'source': 'rule',
                        'reason': 'damage_detected_high'
                    }
                if damage_context['intensity'] == 'medium' and model_sentiment != 'negative':
                    return {
                        'sentiment': 'negative',
                        'confidence': 0.85,
                        'source': 'rule',
                        'reason': 'damage_detected_medium'
                    }
                if damage_context['intensity'] == 'low' and model_sentiment == 'positive' and model_confidence < 0.9:
                    return {
                        'sentiment': 'negative',
                        'confidence': 0.8,
                        'source': 'rule',
                        'reason': 'damage_detected_low_override'
                    }

        # Rule 3: Conditional Neutral (negative word but okay context)
        if self.check_conditional_neutral(text):
            return {
                'sentiment': 'neutral',
                'confidence': 0.8,
                'source': 'rule',
                'reason': 'conditional_neutral'
            }

        # Rule 4: Negation Check (General)
        # We skip this if it's a "negated negative" (like 'no damage') which we handle in Rule 5
        if self.detect_negation(text) and not self.detect_negated_negatives(text):
            if model_sentiment == 'positive' and model_confidence < 0.8:
                return {
                    'sentiment': 'negative',
                    'confidence': 0.75,
                    'source': 'rule',
                    'reason': 'negated_positive'
                }

        # ✅ Rule 5: Strong Positive Signal Override (UPGRADED)
        # Forced override even if model is 99% confident in negative
        pos_count = sum(1 for kw in self.positive_keywords if kw.lower() in text.lower())
        neg_count = sum(1 for kw in self.negative_keywords if kw.lower() in text.lower())
        
        # 'no damage' or 'no issue' also counts as a positive score
        if self.detect_negated_negatives(text):
            pos_count += 2
            
        if model_sentiment in ['negative', 'neutral']:
            # If we see 2+ strong positive words AND 0 negative words
            if pos_count >= 2 and neg_count == 0:
                return {
                    'sentiment': 'positive',
                    'confidence': 0.9,
                    'source': 'rule',
                    'reason': f'strong_positive_override (pos:{pos_count})'
                }

        return {
            'sentiment': model_sentiment,
            'confidence': model_confidence,
            'source': 'model',
            'reason': 'model_prediction'
        }
    
    def predict(self, text: str, return_details: bool = False) -> Dict:
        """
        Main prediction method combining model + rules.
        """
        # Get model prediction
        inputs = self.tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            padding=True,
            max_length=128
        )
        inputs = {k: v.to(self.device) for k, v in inputs.items()}
            
        with torch.no_grad():
            outputs = self.model(**inputs)
            probs = torch.softmax(outputs.logits, dim=1)
            model_confidence, prediction = probs.max(dim=1)

            print(f"\n--- DEBUG SENTIMENT ---")
            print(f"Text: {text[:50]}...")
            print(f"Raw Prediction Index: {prediction.item()}")
            print(f"Probabilities: {probs}")
        
        label_map = {0: "positive", 1: "neutral", 2: "negative"}
        model_sentiment = label_map[prediction.item()]
        model_conf = float(model_confidence.item())
        
        # Apply hybrid rules
        final_result = self.apply_hybrid_rules(text, model_sentiment, model_conf)
        
        if return_details:
            final_result['model_prediction'] = {
                'sentiment': model_sentiment,
                'confidence': model_conf,
                'all_scores': {
                    label_map[i]: float(probs[0][i].item())
                    for i in range(len(label_map))
                }
            }
        
        return final_result
    
    def batch_predict(self, texts: List[str]) -> List[str]:
        """Batch prediction for efficiency"""
        results = []
        for text in texts:
            result = self.predict(text, return_details=False)
            results.append(result['sentiment'])
        return results


# ============================================
# OPTIMIZED LEARNING HYBRID ANALYZER
# ============================================

class OptimizedLearningHybridSentimentAnalyzer(HybridSentimentAnalyzer):
    """
    🚀 OPTIMIZED VERSION with:
    - Deduplication (no duplicate logs)
    - Batch logging (save 20 at once)
    - Async logging (non-blocking)
    - Text hash indexing (fast lookups)
    """
    
    def __init__(self, model, tokenizer, device, firestore_client=None):
        super().__init__(model, tokenizer, device)
        self.firestore_client = firestore_client
        self.override_count = 0
        self.logged_texts = set()  # ✅ Track logged text hashes
        self.pending_logs = []     # ✅ Batch buffer
        self.batch_size = 20       # ✅ Save every 20 logs
        self.executor = ThreadPoolExecutor(max_workers=2)  # ✅ Async workers
        
        if firestore_client:
            self._init_logging()
            self._load_logged_texts()
    
    def _init_logging(self):
        """Initialize logging system"""
        try:
            doc_ref = self.firestore_client.collection('system_stats').document('override_counter')
            doc = doc_ref.get()
            
            if doc.exists:
                self.override_count = doc.to_dict().get('count', 0)
                print(f"API: Loaded override counter: {self.override_count}")
            else:
                doc_ref.set({'count': 0, 'last_reset': datetime.now()})
                print("API: Initialized override counter")
        except Exception as e:
            print(f"⚠️ Could not init logging: {e}")
            self.override_count = 0
    
    def _load_logged_texts(self):
        """
        ✅ OPTIMIZED: Load only text hashes (not full documents)
        This is 10x faster than loading full documents
        """
        try:
            print("📥 Loading existing log hashes...")
            docs = (
                self.firestore_client
                .collection('model_overrides')
                .select(['text_hash'])  # ✅ Only load hash field
                .stream()
            )
            
            count = 0
            for doc in docs:
                data = doc.to_dict()
                if 'text_hash' in data:
                    self.logged_texts.add(data['text_hash'])
                    count += 1
            
            print(f"API: Loaded {count} existing log hashes")
        except Exception as e:
            print(f"API: Could not load logged texts: {e}")
    
    def get_text_hash(self, text: str) -> str:
        """Generate MD5 hash for text deduplication"""
        return hashlib.md5(text.encode('utf-8')).hexdigest()
    
    def _increment_counter(self, amount: int = 1):
        """Increment override counter"""
        if not self.firestore_client:
            return
        
        try:
            self.override_count += amount
            
            # ✅ Update every 10 increments (not every single one)
            if self.override_count % 10 == 0:
                doc_ref = self.firestore_client.collection('system_stats').document('override_counter')
                doc_ref.update({
                    'count': self.override_count, 
                    'last_updated': datetime.now()
                })
                print(f"API: Counter updated: {self.override_count}")
            
            if self.override_count >= 1000 and self.override_count % 1000 == 0:
                print(f"API: MILESTONE: {self.override_count} overrides - Ready for retraining!")
                self._create_notification()
                
        except Exception as e:
            print(f"⚠️ Counter error: {e}")
    
    def _create_notification(self):
        """Create retraining notification"""
        try:
            notif = {
                'type': 'retraining_ready',
                'timestamp': datetime.now(),
                'count': self.override_count,
                'status': 'pending',
                'message': f'Ready for retraining! {self.override_count} cases collected.'
            }
            self.firestore_client.collection('system_notifications').add(notif)
        except Exception as e:
            print(f"API: Notification error: {e}")
    
    def log_override(self, text: str, model_result: dict, final_result: dict):
        """
        ✅ OPTIMIZED: Add to batch buffer instead of immediate save
        Checks for duplicates first
        """
        if not self.firestore_client:
            return
        
        # ✅ Check if already logged (instant lookup)
        text_hash = self.get_text_hash(text)
        if text_hash in self.logged_texts:
            # print(f"⏭️ Skipping duplicate: {text[:50]}...")
            return
        
        # ✅ Add to batch buffer
        data = {
            'text': text,
            'text_hash': text_hash,  # ✅ For deduplication
            'timestamp': datetime.now(),
            'model_sentiment': model_result['sentiment'],
            'model_confidence': model_result['confidence'],
            'final_sentiment': final_result['sentiment'],
            'final_confidence': final_result['confidence'],
            'override_reason': final_result['reason'],
            'text_length': len(text),
            'word_count': len(text.split()),
            'used_for_retraining': False
        }
        
        self.pending_logs.append(data)
        self.logged_texts.add(text_hash)  # ✅ Mark as logged
        
        # ✅ Flush batch when full
        if len(self.pending_logs) >= self.batch_size:
            self._flush_logs()
    
    def log_override_async(self, text: str, model_result: dict, final_result: dict):
        """
        ✅ ASYNC VERSION: Submit to background thread (non-blocking)
        """
        text_hash = self.get_text_hash(text)
        if text_hash in self.logged_texts:
            return
        
        # ✅ Mark immediately to prevent duplicates
        self.logged_texts.add(text_hash)
        
        # ✅ Submit to background worker
        self.executor.submit(
            self._log_in_background, 
            text, text_hash, model_result, final_result
        )
    
    def _log_in_background(self, text: str, text_hash: str, model_result: dict, final_result: dict):
        """Background logging task"""
        data = {
            'text': text,
            'text_hash': text_hash,
            'timestamp': datetime.now(),
            'model_sentiment': model_result['sentiment'],
            'model_confidence': model_result['confidence'],
            'final_sentiment': final_result['sentiment'],
            'final_confidence': final_result['confidence'],
            'override_reason': final_result['reason'],
            'text_length': len(text),
            'word_count': len(text.split()),
            'used_for_retraining': False
        }
        
        self.pending_logs.append(data)
        
        if len(self.pending_logs) >= self.batch_size:
            self._flush_logs()
    
    def _flush_logs(self):
        """
        ✅ BATCH SAVE: Save all pending logs at once
        This is 20x faster than individual saves
        """
        if not self.pending_logs:
            return
        
        try:
            batch = self.firestore_client.batch()
            collection_ref = self.firestore_client.collection('model_overrides')
            
            for log_data in self.pending_logs:
                doc_ref = collection_ref.document()
                batch.set(doc_ref, log_data)
            
            batch.commit()
            print(f"💾 Batch saved {len(self.pending_logs)} logs")
            
            # ✅ Update counter once for entire batch
            self._increment_counter(len(self.pending_logs))
            self.pending_logs.clear()
            
        except Exception as e:
            print(f"API: Batch logging error: {e}")
            self.pending_logs.clear()  # ✅ Clear to prevent memory leak
    
    def predict(self, text: str, return_details: bool = False) -> Dict:
        """
        ✅ OPTIMIZED: Use async logging (non-blocking)
        """
        inputs = self.tokenizer(
            text, 
            return_tensors="pt", 
            truncation=True, 
            padding=True, 
            max_length=128
        )
        inputs = {k: v.to(self.device) for k, v in inputs.items()}
        
        with torch.no_grad():
            outputs = self.model(**inputs)
            probs = torch.softmax(outputs.logits, dim=1)
            model_confidence, prediction = probs.max(dim=1)
        
        label_map = {0: "positive", 1: "neutral", 2: "negative"}
        model_sentiment = label_map[prediction.item()]
        model_conf = float(model_confidence.item())
        
        model_result = {'sentiment': model_sentiment, 'confidence': model_conf}
        final_result = self.apply_hybrid_rules(text, model_sentiment, model_conf)
        
        # ✅ Async logging (non-blocking) - only if rule overrode model
        if final_result['source'] == 'rule':
            self.log_override_async(text, model_result, final_result)
        
        if return_details:
            final_result['model_prediction'] = {
                'sentiment': model_sentiment,
                'confidence': model_conf,
                'all_scores': {
                    label_map[i]: float(probs[0][i].item()) 
                    for i in range(len(label_map))
                }
            }
        
        return final_result
    
    def __del__(self):
        """
        ✅ Cleanup: Flush remaining logs on shutdown
        """
        if hasattr(self, 'pending_logs') and self.pending_logs:
            print("API: Flushing remaining logs on shutdown...")
            self._flush_logs()
        
        if hasattr(self, 'executor'):
            self.executor.shutdown(wait=True)



app = FastAPI(title="Optimized Hybrid Sentiment API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ INCLUDE THE ROUTER
app.include_router(analysis_router)


# ============================================
# FASTAPI SETUP
# ============================================

# ---- Firestore Setup ----
try:
    from google.cloud import firestore
    from google.oauth2 import service_account
    FIRESTORE_AVAILABLE = True
except Exception:
    FIRESTORE_AVAILABLE = False

# ---- Directories ----
BASE_DIR = os.path.dirname(__file__)
MODEL_DIR = os.path.join(BASE_DIR, "sentiview")

# ---- Load Model ----
print("Loading model...")
tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model.to(device)
model.eval()
print(f"Model loaded on {device}")

# ============================================
# LOGGING HELPER FUNCTIONS
# ============================================

def log_system_activity(firestore_client, activity_type: str, details: dict):
    """Log system activities"""
    if not firestore_client:
        return
    try:
        firestore_client.collection('system_activity_logs').add({
            'activity_type': activity_type,
            'timestamp': datetime.now(),
            'details': details
        })
        print(f"API: Logged: {activity_type}")
    except Exception as e:
        print(f"Logging error: {e}")


def log_analysis_to_firestore(firestore_client, product_name: str, result: dict, uid: str = None, product_id: str = None):
    """Log analysis results for both regular products and user products"""
    if not firestore_client:
        return
    try:
        log_data = {
            'product': product_name,
            'timestamp': datetime.now(),
            'counts': result['counts'],
            'percentages': result['percentages'],
            'total_reviews': result['total_reviews']
        }
        
        # ✅ Add user info if it's a UsersProduct
        if uid:
            log_data['uid'] = uid
            log_data['product_type'] = 'user_product'
            log_data['product_id'] = product_id
        else:
            log_data['product_type'] = 'admin_product'
        
        firestore_client.collection('analysis_logs').add(log_data)
        print(f"API: Logged analysis: {product_name} (type: {log_data['product_type']})")
    except Exception as e:
        print(f"API: Analysis logging error: {e}")

# ---- Initialize Firestore ----
firestore_client = None
if FIRESTORE_AVAILABLE:
    try:
        key_path = os.path.join(BASE_DIR, "seviceKey.json")
        creds = service_account.Credentials.from_service_account_file(key_path)
        firestore_client = firestore.Client(credentials=creds, project=creds.project_id)
        print("API: Firestore client initialized")
        
        # Log startup
        log_system_activity(firestore_client, 'api_startup', {
            'device': str(device),
            'model_dir': MODEL_DIR,
            'firestore_enabled': True
        })
    except Exception as e:
        firestore_client = None
        print(f"API: Firestore initialization failed: {e}")

# ---- Initialize OPTIMIZED Learning Hybrid Analyzer ----
hybrid_analyzer = OptimizedLearningHybridSentimentAnalyzer(model, tokenizer, device, firestore_client)
print("API: Optimized hybrid analyzer initialized (Async + Batch + Deduplication)")


# ---- FastAPI ----
app = FastAPI(title="Optimized Hybrid Sentiment API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- Performance Monitoring ----
@app.middleware("http")
async def add_process_time_header(request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(round(process_time, 3))
    return response

# ---- Caching ----
processing_cache: Dict[str, dict] = {}
sentiment_cache: Dict[str, dict] = {}

possible_cols = ["review", "Reviews", "reviews", "Review", "text", "comment", "feedback", "message", "Comment Text", "reviewText"]

@lru_cache(maxsize=100)
def cached_read_csv(url: str) -> Optional[pd.DataFrame]:
    try:
        resp = requests.get(url, timeout=30, stream=True)
        resp.raise_for_status()
        return pd.read_csv(io.StringIO(resp.content.decode("utf-8")), dtype=str)
    except Exception as e:
        print(f"API: CSV load error: {e}")
        return None

def get_text_hash(text: str) -> str:
    return hashlib.md5(text.encode('utf-8')).hexdigest()

def batch_predict_cached(texts: List[str]) -> List[str]:
    """Batch predict with caching using hybrid analyzer"""
    results = []
    uncached = []
    uncached_indices = []
    
    for i, text in enumerate(texts):
        text_hash = get_text_hash(text)
        if text_hash in sentiment_cache:
            results.append(sentiment_cache[text_hash]['sentiment'])
        else:
            uncached.append(text)
            uncached_indices.append(i)
            results.append(None)
    
    # Process uncached
    if uncached:
        predictions = hybrid_analyzer.batch_predict(uncached)
        for j, (orig_idx, pred) in enumerate(zip(uncached_indices, predictions)):
            results[orig_idx] = pred
            text_hash = get_text_hash(uncached[j])
            sentiment_cache[text_hash] = {'sentiment': pred}

    return results


def load_product_file(name: str) -> Optional[pd.DataFrame]:
    if firestore_client:
        try:
            # First try assuming the 'name' parameter is actually a document ID
            doc_ref = firestore_client.collection("products").document(name)
            doc_snap = doc_ref.get()
            if doc_snap.exists:
                data = doc_snap.to_dict()
                file_url = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")
                if file_url:
                    return cached_read_csv(file_url)
                    
            # Fallback for older usages: search by the literal name field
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

def load_user_product_file_by_id(product_id: str) -> Optional[pd.DataFrame]:
    """
    ✅ OPTIMIZED: Load CSV file directly using product_id
    """
    if not firestore_client:
        return None
    
    try:
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            return None
        
        data = doc.to_dict()
        file_url = data.get("fileURL")
        
        if not file_url:
            return None
        
        return cached_read_csv(file_url)
        
    except Exception as e:
        print(f"API: Error loading file: {e}")
        return None

def load_product_file_by_doc_id(product_id: str) -> Optional[pd.DataFrame]:
    """
    Load CSV file using the Firestore document ID from the 'products' collection.
    This is for admin products where only fileURL is stored.
    """
    if not firestore_client:
        return None
    try:
        doc_ref = firestore_client.collection("products").document(product_id)
        doc_snap = doc_ref.get()
        if not doc_snap.exists:
            return None
        data = doc_snap.to_dict()
        file_url = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")
        if not file_url:
            return None
        return cached_read_csv(file_url)
    except Exception as e:
        print(f"API: Error loading file by doc ID: {e}")
        return None


def extract_csv_metadata(df: pd.DataFrame) -> dict:
    """
    Extract product & shop metadata from the FIRST ROW of a CSV.
    The CSV is expected to have columns like:
    Platform, Product Link, Product Name, Price, Star Rating,
    Product Description, Category, Shop Image, Shop Link, Shop Name,
    Image 1, Image 2, Image 3, Total Reviews, etc.
    """
    if df is None or df.empty:
        return {}

    first_row = df.iloc[0]

    def get_val(row, possible_names, default=""):
        for name in possible_names:
            for col in df.columns:
                if col.strip().lower() == name.strip().lower():
                    val = row.get(col, default)
                    if pd.notna(val) and str(val).strip():
                        return str(val).strip()
        return default

    # Product metadata
    product_name = get_val(first_row, ["Product Name", "ProductName", "product_name", "name"])
    platform = get_val(first_row, ["Platform", "platform"])
    product_link = get_val(first_row, ["Product Link", "ProductLink", "product_link", "productURL"])
    price = get_val(first_row, ["Price", "price"], "0")
    star_rating = get_val(first_row, ["Star Rating", "StarRating", "star_rating", "product_rating"], "0")
    description = get_val(first_row, ["Product Description", "ProductDescription", "product_description", "description"])
    category = get_val(first_row, ["Category", "category"])

    # Shop metadata
    shop_name = get_val(first_row, ["Shop Name", "ShopName", "shop_name", "shopName"])
    shop_image = get_val(first_row, ["Shop Image", "ShopImage", "shop_image", "shopImage"])
    shop_link = get_val(first_row, ["Shop Link", "ShopLink", "shop_link", "shopURL", "Shop URL"])

    # Product images
    image1 = get_val(first_row, ["Image 1", "Image1", "image_1", "image1"])
    image2 = get_val(first_row, ["Image 2", "Image2", "image_2", "image2"])
    image3 = get_val(first_row, ["Image 3", "Image3", "image_3", "image3"])
    image4 = get_val(first_row, ["Image 4", "Image4", "image_4", "image4"])
    image5 = get_val(first_row, ["Image 5", "Image5", "image_5", "image5"])
    images = [img for img in [image1, image2, image3, image4, image5] if img]


    # Total reviews - get from column or count rows
    total_reviews_str = get_val(first_row, ["Total Reviews", "TotalReviews", "total_reviews"], "0")
    try:
        total_reviews = int(float(total_reviews_str))
    except:
        total_reviews = 0
    
    # If total_reviews is 0 or missing, count the review rows
    if total_reviews == 0:
        review_col = next((c for c in df.columns if c.strip().lower() in 
                          ["review", "reviews", "text", "comment", "feedback", "message", "comment text", "reviewtext"]), None)
        if review_col:
            total_reviews = df[review_col].dropna().shape[0]

    # Star rating parsing
    try:
        star_rating_float = float(star_rating)
    except:
        star_rating_float = 0.0

    # If star rating is 0, calculate average from the reviews' rating column
    if star_rating_float == 0.0:
        rating_col = next((c for c in df.columns if c.lower() == 'star rating'), next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None))
        if rating_col:
            valid_ratings = pd.to_numeric(df[rating_col], errors='coerce').dropna()
            if not valid_ratings.empty:
                star_rating_float = round(float(valid_ratings.mean()), 1)

    # Price parsing
    try:
        price_float = float(str(price).replace(",", "").replace("₱", "").replace("$", "").strip())
    except:
        price_float = 0.0

    return {
        "name": product_name,
        "platform": platform,
        "productLink": product_link,
        "price": price_float,
        "starRating": star_rating_float,
        "description": description,
        "category": category,
        "shopName": shop_name,
        "shopImage": shop_image,
        "shopLink": shop_link,
        "images": images,
        "image": images[0] if images else "",
        "totalReviews": total_reviews,
    }


# ============================================
# KEYWORD EXTRACTION
# ============================================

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
        """
        ✅ FIXED: Prioritizes bigrams (2-word phrases) over single words to avoid duplicates
        """
        all_words = []
        all_bigrams = []
        
        target_words = self.positive_words if sentiment == 'positive' else self.negative_words
        
        for text in texts:
            cleaned = self.clean_text(text)
            words = cleaned.split()
            
            # Extract bigrams FIRST (priority)
            for i in range(len(words) - 1):
                w1, w2 = words[i], words[i + 1]
                if ((w1 in target_words or w2 in target_words) and
                    w1 not in self.neutral_words and w2 not in self.neutral_words and
                    w1 not in self.stop_words and w2 not in self.stop_words and
                    len(w1) > 2 and len(w2) > 2):
                    bigram = f"{w1} {w2}"
                    all_bigrams.append(bigram)
            
            # Extract single words
            filtered_words = [
                w for w in words
                if w in target_words
                and w not in self.stop_words
                and w not in self.neutral_words
                and len(w) > 2
            ]
            all_words.extend(filtered_words)
        
        # Count frequencies
        word_counts = Counter(all_words)
        bigram_counts = Counter(all_bigrams)
        
        # ✅ NEW LOGIC: Remove single words that are part of bigrams
        combined = {}
        
        # Add bigrams first (PRIORITY)
        for bigram, count in bigram_counts.most_common():
            if count >= 2:  # Only include bigrams that appear at least twice
                combined[bigram] = int(count * 1.5)  # Boost bigram importance
        
        # Add single words ONLY if they're not part of any bigram
        bigram_words = set()
        for bigram in combined.keys():
            bigram_words.update(bigram.split())
        
        for word, count in word_counts.most_common():
            # ✅ Skip if this word is part of any bigram
            if word not in bigram_words:
                combined[word] = count
        
        # Sort by count and get top N
        sorted_keywords = sorted(combined.items(), key=lambda x: x[1], reverse=True)[:top_n]
        
        return [{"text": word, "count": count} for word, count in sorted_keywords]

keyword_extractor = KeywordExtractor()

def apply_star_rating_logic(sentiments, ratings):
    """
    STRICT LOGIC: (DISABLED as per user request to follow ML Model Sentiment only)
    - 4 to 5 Stars -> Positive
    - 3 Stars -> Neutral
    - 1 to 2 Stars -> Negative
    """
    # Return sentiments unchanged to prioritize ML model text analysis over star ratings
    return sentiments


# ============================================
# API ROUTES
# ============================================

@app.get("/")
def root():
    return {
        "message": "Optimized Hybrid Sentiment API",
        "version": "4.0-optimized",
        "features": [
            "ml_model", 
            "rule_based_refinement", 
            "async_logging", 
            "batch_logging", 
            "deduplication",
            "text_hash_indexing"
        ],
        "optimizations": {
            "logging": "20x faster (batch + async)",
            "deduplication": "Instant hash lookup",
            "caching": "In-memory + LRU"
        }
    }

# ============================================
# CSV-FIRST DATA ENDPOINTS
# These replace direct Firestore reads from the frontend.
# All product/shop metadata now comes from the CSV.
# ============================================

@app.get("/product_info/{product_id}")
def get_product_info(product_id: str):
    """
    Get full product metadata from CSV by Firestore document ID.
    Returns: name, platform, category, description, images, shop details,
    star rating, total reviews, price, product link.
    """
    if not firestore_client:
        raise HTTPException(status_code=500, detail="Firestore not available")

    try:
        doc_ref = firestore_client.collection("products").document(product_id)
        doc_snap = doc_ref.get()

        if not doc_snap.exists:
            raise HTTPException(status_code=404, detail="Product not found")

        data = doc_snap.to_dict()
        file_url = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")

        if not file_url:
            raise HTTPException(status_code=404, detail="No CSV file associated with this product")

        df = cached_read_csv(file_url)
        if df is None or df.empty:
            raise HTTPException(status_code=500, detail="Could not read CSV file")

        metadata = extract_csv_metadata(df)
        metadata["id"] = product_id
        metadata["fileURL"] = file_url
        metadata["fileType"] = data.get("fileType", "text/csv")
        metadata["updatedAt"] = str(data.get("updatedAt", ""))

        # Add shop object for easy frontend consumption
        metadata["shop"] = {
            "shopName": metadata.get("shopName", ""),
            "shopImage": metadata.get("shopImage", ""),
            "shopURL": metadata.get("shopLink", ""),
        }

        return metadata

    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error in /product_info/{product_id}: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/product_info_user")
def get_product_info_user(uid: str, product_id: str):
    """
    Get full metadata from a user's uploaded CSV by Firestore document ID.
    Reads from the UsersProduct collection.
    """
    if not firestore_client:
        raise HTTPException(status_code=500, detail="Firestore not available")
        
    try:
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc_snap = doc_ref.get()
        
        if not doc_snap.exists:
            raise HTTPException(status_code=404, detail="Product not found")
            
        data = doc_snap.to_dict()
        file_url = data.get("fileURL")
        
        if not file_url:
            raise HTTPException(status_code=404, detail="No CSV file associated with this product")
            
        df = cached_read_csv(file_url)
        if df is None or df.empty:
            raise HTTPException(status_code=500, detail="Could not read CSV file")
            
        metadata = extract_csv_metadata(df)
        metadata["id"] = product_id
        metadata["fileURL"] = file_url
        metadata["fileType"] = data.get("fileType", "text/csv")
        metadata["createdAt"] = data.get("createdAt", "")
        
        # Add shop object for easy frontend consumption
        metadata["shop"] = {
            "shopName": metadata.get("shopName", ""),
            "shopImage": metadata.get("shopImage", ""),
            "shopURL": metadata.get("shopLink", ""),
        }
        
        return metadata
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error in /product_info_user: {e}")
        raise HTTPException(status_code=500, detail=str(e))



@app.get("/all_products")
def get_all_products():
    """
    Get ALL products with metadata extracted from their CSV files.
    Replaces the frontend's direct Firestore collection read.
    """
    if not firestore_client:
        return {"products": [], "total": 0}

    try:
        docs = firestore_client.collection("products").stream()
        products = []

        for doc_snap in docs:
            product_id = doc_snap.id
            data = doc_snap.to_dict()
            file_url = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")

            if not file_url:
                print(f"⚠️ Product {product_id} has no fileURL, skipping")
                continue

            try:
                df = cached_read_csv(file_url)
                if df is None or df.empty:
                    print(f"⚠️ Could not read CSV for product {product_id}, skipping")
                    continue

                metadata = extract_csv_metadata(df)
                metadata["id"] = product_id
                metadata["fileURL"] = file_url
                metadata["updatedAt"] = str(data.get("updatedAt", ""))

                products.append(metadata)
            except Exception as e:
                print(f"⚠️ Error processing product {product_id}: {e}")
                continue

        print(f"✅ Loaded {len(products)} products from CSVs")
        return {"products": products, "total": len(products)}

    except Exception as e:
        print(f"❌ Error in /all_products: {e}")
        import traceback
        traceback.print_exc()
        return {"products": [], "total": 0, "error": str(e)}


@app.get("/all_shops")
def get_all_shops():
    """
    Get all unique shops derived from product CSV files.
    Replaces the frontend's direct Firestore 'shops' collection read.
    Deduplicates by shop name.
    """
    if not firestore_client:
        return {"shops": [], "total": 0}

    try:
        docs = firestore_client.collection("products").stream()
        shops_map = {}  # shopName -> shop data (dedup by name)

        for doc_snap in docs:
            data = doc_snap.to_dict()
            file_url = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")

            if not file_url:
                continue

            try:
                df = cached_read_csv(file_url)
                if df is None or df.empty:
                    continue

                metadata = extract_csv_metadata(df)
                shop_name = metadata.get("shopName", "").strip()

                if not shop_name:
                    continue

                # Get the date from this product document
                # doc_snap.create_time is the most reliable "first added" date
                product_time = data.get("createdAt") or data.get("updatedAt") or doc_snap.create_time
                
                ts_secs = 0
                try:
                    if hasattr(product_time, "timestamp"):
                        ts_secs = int(product_time.timestamp())
                    elif hasattr(product_time, "seconds"):
                        ts_secs = product_time.seconds
                    else:
                        dt = pd.to_datetime(product_time, errors='coerce')
                        if pd.notnull(dt):
                            ts_secs = int(dt.timestamp())
                except:
                    pass

                if shop_name not in shops_map:
                    # First time seeing this shop? Register it with this product's date
                    shops_map[shop_name] = {
                        "id": shop_name.lower().replace(" ", "_"),
                        "shopName": shop_name,
                        "shopImage": metadata.get("shopImage", ""),
                        "shopURL": metadata.get("shopLink", ""),
                        "platform": metadata.get("platform", ""),
                        "shopDescription": "",
                        "dateAdded": {"seconds": ts_secs} if ts_secs > 0 else None
                    }
                elif ts_secs > 0:
                    # If we found an earlier product for this shop, update the date
                    existing = shops_map[shop_name].get("dateAdded")
                    existing_ts = existing.get("seconds", 0) if existing else 0
                    if existing_ts == 0 or ts_secs < existing_ts:
                        shops_map[shop_name]["dateAdded"] = {"seconds": ts_secs}
            except Exception as e:
                continue

        shops_list = list(shops_map.values())
        print(f"✅ Found {len(shops_list)} unique shops from CSVs")
        return {"shops": shops_list, "total": len(shops_list)}

    except Exception as e:
        print(f"❌ Error in /all_shops: {e}")
        return {"shops": [], "total": 0, "error": str(e)}


@app.get("/predict_sentiment")
async def predict_sentiment(
    name: str = Query(..., description="Product name"),
    background_tasks: BackgroundTasks = None,
    use_cache: bool = Query(True, description="Use cached results")
):
    """Fast sentiment prediction with hybrid approach"""
    if use_cache and name in processing_cache:
        cached = processing_cache[name]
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

    # Get the subset of rows that have reviews
    df_clean = df.dropna(subset=[review_col])
    reviews = df_clean[review_col].astype(str).tolist()
    total_reviews = len(reviews)
    
    # Find rating column (same logic as other endpoints)
    rating_col = next((c for c in df.columns if c.lower() == 'stars'), 
                      next((c for c in df.columns if c.lower() == 'star rating'),
                      next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None)))
    
    # Process with hybrid analyzer
    sentiments = batch_predict_cached(reviews)

    # ✅ Apply star rating correction (same as /aspect_reviews, /detailed_reviews_paginated)
    if rating_col:
        ratings = df_clean[rating_col].tolist()
        sentiments = apply_star_rating_logic(sentiments, ratings)

    pos = sentiments.count("positive")
    neu = sentiments.count("neutral")
    neg = sentiments.count("negative")
    total = max(1, len(sentiments))

    result = {
        "product": name,
        "counts": {"Positive": pos, "Neutral": neu, "Negative": neg},
        "percentages": {
            "Positive": f"{(pos/total)*100:.1f}%",
            "Neutral": f"{(neu/total)*100:.1f}%",
            "Negative": f"{(neg/total)*100:.1f}%"
        },
        "total_reviews": len(sentiments),
        "method": "hybrid"
    }
    
    # Cache result
    processing_cache[name] = {
        "counts": result["counts"],
        "total_reviews": result["total_reviews"],
        "timestamp": datetime.now()
    }
    
    # Log analysis in background
    if firestore_client and background_tasks:
        background_tasks.add_task(log_analysis_to_firestore, firestore_client, name, result)
    
    return result

@app.get("/predict_single")
def predict_single(
    text: str = Query(..., description="Text to analyze"),
    details: bool = Query(False, description="Return detailed analysis")
):
    """
    Predict sentiment for a single text with optional details.
    Shows how hybrid system makes decisions.
    """
    result = hybrid_analyzer.predict(text, return_details=details)
    return result

@app.get("/detailed_reviews_paginated")
def detailed_reviews_paginated(
    name: str = Query(..., description="Product name"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    sentiment: str = Query(None, description="Filter by sentiment"),
    aspect: str = Query(None, description="Filter by aspect")
):
    """Get paginated detailed reviews"""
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
    rating_col = next((c for c in df.columns if c.lower() == 'star rating'), next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None))
    date_col = next((c for c in df.columns if 'date' in c.lower() or 'time' in c.lower()), None)
    
    if not review_col:
        return {"product": name, "reviews": [], "total": 0, "page": page}
    
    df_clean = df.dropna(subset=[review_col])
    total_count = len(df_clean)
    total_pages = (total_count + per_page - 1) // per_page
    
    offset = (page - 1) * per_page
    df_page = df_clean.iloc[offset:offset+per_page]
    
    reviews = df_page[review_col].astype(str).tolist()
    ratings = df_page[rating_col].astype(str).tolist() if rating_col else [None] * len(reviews)
    dates = df_page[date_col].astype(str).tolist() if date_col else [None] * len(reviews)
    
    sentiments = batch_predict_cached(reviews)

    if rating_col:
        # Get the ratings specifically for this page of reviews
        page_ratings = df_page[rating_col].tolist()
        sentiments = apply_star_rating_logic(sentiments, page_ratings)
    
    aspect_keywords = {
        'battery': ['battery', 'charge', 'charging', 'power'],
        'sound': ['sound', 'audio', 'music', 'bass', 'volume'],
        'shipping': ['shipping', 'delivery', 'arrived', 'package'],
        'quality': ['quality', 'build', 'material', 'durability'],
        'comfort': ['comfort', 'comfortable', 'fit', 'wear'],
        'price': ['price', 'value', 'worth', 'expensive'],
        'design': ['design', 'look', 'style', 'appearance']
    }
    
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
    """Same BERTopic pipeline as extract_keywords_user: model sentiment slice → overall_topics."""
    df = load_product_file(name)
    if df is None:
        return {"product": name, "sentiment": sentiment, "keywords": []}

    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    if not review_col:
        return {"product": name, "sentiment": sentiment, "keywords": []}

    df_clean = df.dropna(subset=[review_col])
    reviews = df_clean[review_col].astype(str).tolist()
    if not reviews:
        return {"product": name, "sentiment": sentiment, "keywords": []}

    sent_tab = (sentiment or "positive").strip().lower()
    sentiments = batch_predict_cached(reviews)

    if sent_tab == "positive":
        filtered_reviews = [reviews[i] for i, s in enumerate(sentiments) if s == "positive"]
    elif sent_tab == "negative":
        filtered_reviews = [reviews[i] for i, s in enumerate(sentiments) if s == "negative"]
    else:
        filtered_reviews = reviews

    MIN_REVIEWS_THRESHOLD = 4
    if len(filtered_reviews) < MIN_REVIEWS_THRESHOLD and sent_tab in ["positive", "negative"]:
        print(f"⚠️ Skipping Admin extraction: Only {len(filtered_reviews)} {sent_tab} reviews (min {MIN_REVIEWS_THRESHOLD} required)")
        return {
            "product": name,
            "sentiment": sent_tab,
            "keywords": [],
            "total_reviews_analyzed": len(reviews),
            "nlp_engine": "BERTopic (skipped)",
            "keyword_scope": "too_few_reviews"
        }

    keyword_scope = "filtered"
    corpus = filtered_reviews
    if not corpus:
        corpus = reviews
        keyword_scope = "all_reviews_fallback"

    print(f"🔄 Admin BERTopic: {len(corpus)} reviews (tab={sent_tab}, scope={keyword_scope})")
    bert_results = bert_topic.generate_review_topics(corpus, None)
    raw_topics = bert_results.get("overall_topics", {})
    keywords = transform_topics_to_keywords(raw_topics, top_n)

    if not keywords and filtered_reviews and keyword_scope == "filtered":
        bert_results = bert_topic.generate_review_topics(reviews, None)
        raw_topics = bert_results.get("overall_topics", {})
        keywords = transform_topics_to_keywords(raw_topics, top_n)
        keyword_scope = "all_reviews_fallback"

    if not keywords:
        keywords = bert_topic.keywords_as_ui_list(reviews, top_n)
        keyword_scope = f"{keyword_scope}+lexical_fallback"

    if sent_tab == "negative":
        keywords = filter_negative_keywords_drop_positive_only(keywords, top_n)

    print(f"✅ Returning {len(keywords)} Admin BERTopic keywords (scope={keyword_scope})")

    return {
        "product": name,
        "sentiment": sent_tab,
        "keywords": keywords,
        "total_reviews_analyzed": len(reviews),
        "nlp_engine": "BERTopic",
        "keyword_scope": keyword_scope,
    }


# ─── Praises & Complaints Extraction ────────────────────────────────
def extract_praises_and_complaints(reviews, sentiments, top_n=5):
    """
    Extract top praises and complaints from reviews using pattern matching.
    Uses PRAISE_PATTERNS and COMPLAINT_PATTERNS from praise_complaints_config.py.
    Supports English, Tagalog, and Taglish reviews.
    """
    praise_counts = {}   # label -> count
    complaint_counts = {}  # label -> count

    for i, review in enumerate(reviews):
        review_lower = review.lower().strip()
        sentiment = sentiments[i].lower() if i < len(sentiments) else "neutral"

        # Only look for praises in positive reviews
        if sentiment == "positive":
            for pattern_key, pattern in PRAISE_PATTERNS.items():
                # Check if any keyword exists in the review
                has_keyword = any(kw in review_lower for kw in pattern['keywords'])
                if not has_keyword:
                    continue
                # Check if any positive context phrase appears
                has_context = any(ctx.lower() in review_lower for ctx in pattern['positive_contexts'])
                if has_context:
                    label = pattern['label']
                    praise_counts[label] = praise_counts.get(label, 0) + 1

        # Only look for complaints in negative reviews
        if sentiment == "negative":
            for pattern_key, pattern in COMPLAINT_PATTERNS.items():
                has_keyword = any(kw in review_lower for kw in pattern['keywords'])
                if not has_keyword:
                    continue
                has_context = any(ctx.lower() in review_lower for ctx in pattern['negative_contexts'])
                if has_context:
                    label = pattern['label']
                    complaint_counts[label] = complaint_counts.get(label, 0) + 1

    # Sort by frequency and take top N
    top_praises = sorted(praise_counts.items(), key=lambda x: x[1], reverse=True)[:top_n]
    top_complaints = sorted(complaint_counts.items(), key=lambda x: x[1], reverse=True)[:top_n]

    return {
        "praises": [{"label": label, "count": count} for label, count in top_praises],
        "complaints": [{"label": label, "count": count} for label, count in top_complaints],
    }


@app.get("/top_praises_complaints")
def top_praises_complaints(
    name: str = Query(..., description="Product name"),
    top_n: int = Query(5, description="Number of top items to return")
):
    """
    Admin endpoint: Extract top praises & complaints from a product's reviews.
    Uses pattern matching with praise_complaints_config.py.
    """
    df = load_product_file(name)
    if df is None:
        return {"product": name, "praises": [], "complaints": [], "error": "Product not found"}

    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    if not review_col:
        return {"product": name, "praises": [], "complaints": [], "error": "Review column not found"}

    rating_col = next((c for c in df.columns if c.lower() == 'stars'),
                      next((c for c in df.columns if c.lower() == 'star rating'),
                      next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None)))

    df_clean = df.dropna(subset=[review_col])
    reviews = df_clean[review_col].astype(str).tolist()

    if not reviews:
        return {"product": name, "praises": [], "complaints": []}

    # Get sentiments
    sentiments = batch_predict_cached(reviews)

    # Apply star rating correction
    if rating_col:
        ratings = df_clean[rating_col].tolist()
        sentiments = apply_star_rating_logic(sentiments, ratings)

    result = extract_praises_and_complaints(reviews, sentiments, top_n)

    print(f"✅ Praises & Complaints for '{name}': {len(result['praises'])} praises, {len(result['complaints'])} complaints")

    return {
        "product": name,
        "praises": result["praises"],
        "complaints": result["complaints"],
        "total_reviews_analyzed": len(reviews),
    }


@app.get("/sentiment_by_star_rating")
def sentiment_by_star_rating(name: str = Query(...)):
    df = load_product_file(name)
    if df is None:
        return {"product": name, "star_ratings": [], "error": "Product file not found"}
    
    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    rating_col = next((c for c in df.columns if c.lower() == 'stars'), next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None))
    
    if not review_col or not rating_col:
        return {"product": name, "star_ratings": [], "error": "Review or rating column not found"}
    
    df_clean = df[[review_col, rating_col]].dropna()
    reviews = df_clean[review_col].astype(str).tolist()
    ratings = df_clean[rating_col].tolist()
    
    # 1. Get AI Sentiment (Text Only)
    sentiments = batch_predict_cached(reviews)

    # 2. ✅ APPLY THE FIX: Overwrite AI with Star Ratings
    sentiments = apply_star_rating_logic(sentiments, ratings)
    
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
        result.append({
            "star": star,
            "positive": sentiments_list.count("positive"),
            "neutral": sentiments_list.count("neutral"),
            "negative": sentiments_list.count("negative"),
            "total": len(sentiments_list)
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
    rating_col = next((c for c in df.columns if c.lower() == 'stars'), next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None))
    date_col = next((c for c in df.columns if 'date' in c.lower() or 'time' in c.lower()), None)
    
    if not review_col:
        return {"product": name, "reviews": [], "total": 0, "error": "Review column not found"}
    
    df_clean = df.dropna(subset=[review_col])
    reviews = df_clean[review_col].astype(str).tolist()
    ratings = df_clean[rating_col].astype(str).tolist() if rating_col else [None] * len(reviews)
    dates = df_clean[date_col].astype(str).tolist() if date_col else [None] * len(reviews)
    
    # 1. Get AI Sentiment
    sentiments = batch_predict_cached(reviews)

    # 2. ✅ APPLY STRICT STAR LOGIC
    if rating_col:
        sentiments = apply_star_rating_logic(sentiments, ratings)
    
    aspect_keywords = {
        'battery': ['battery', 'charge', 'charging', 'power', 'dies', 'last'],
        'sound': ['sound', 'audio', 'music', 'bass', 'volume', 'quality', 'clear'],
        'price': ['price', 'value', 'worth', 'expensive', 'cheap', 'cost'],
        'design': ['design', 'look', 'style', 'appearance', 'color', 'beautiful']
    }
    
    detailed_reviews_list = []
    
    # ---> THIS IS THE MISSING LOOP <---
    for i in range(len(reviews)):
        review_text = str(reviews[i])
        overall_sentiment = sentiments[i]
        
        # If rating and date columns exist, get their values for this specific review
        rating_val = ratings[i] if rating_col else None
        date_val = dates[i] if 'date_col' in locals() and date_col else None
        
        # Now the indentation makes sense!
        review_lower = review_text.lower()
        
        mentioned_aspects = []
        aspect_sentiments = {}
        
        for aspect_name, keywords in aspect_keywords.items():
            if any(kw in review_lower for kw in keywords):
                mentioned_aspects.append(aspect_name.capitalize())
                # For specific aspects, we usually default to overall sentiment 
                # unless we do sentence-level analysis. For speed/consistency with stars:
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
        
        # Filtering Logic
        if aspect and aspect != 'all':
            if aspect.lower() not in [a.lower() for a in mentioned_aspects]:
                continue
            if sentiment and sentiment != 'all':
                if overall_sentiment.lower() != sentiment.lower():
                    continue
        else:
            if sentiment and sentiment != 'all':
                if overall_sentiment.lower() != sentiment.lower():
                    continue
        
        detailed_reviews_list.append(review_obj)
    
    # Sort by date
    detailed_reviews_list.sort(key=lambda x: x['date'], reverse=True)
    
    # ✅ LIMIT REMOVED: Returns ALL reviews now
    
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
def overall_sentiment(period: str = Query("all")):
    if not firestore_client:
        return {"counts": {"Positive":0, "Neutral":0, "Negative":0}, "total_reviews": 0, "growth": 0}

    total_positive = total_neutral = total_negative = 0
    total_reviews_current = 0
    total_reviews_previous = 0

    c_start, c_end, p_start, p_end = get_period_date_ranges(period)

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
            if df is None or df.empty:
                continue

            review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
            if not review_col:
                continue
                
            date_col = find_date_column(df)
            
            # Find star rating column
            star_col = next((c for c in df.columns if "star rating" in c.lower() or "stars" in c.lower() or "rating" in c.lower()), None)

            # Get the subset of rows that have reviews
            df_clean = df.dropna(subset=[review_col]).copy()
            
            # Convert date column to datetime if filtering is enabled
            if date_col and c_start is not None:
                df_clean[date_col] = pd.to_datetime(df_clean[date_col], errors='coerce')
                
                # Filter for Growth comparison (Previous Period)
                df_prev = df_clean[(df_clean[date_col] >= p_start) & (df_clean[date_col] < p_end)]
                total_reviews_previous += len(df_prev)
                
                # Filter for Current Stats
                df_clean = df_clean[(df_clean[date_col] >= c_start) & (df_clean[date_col] <= c_end)]

            total_reviews_current += len(df_clean)
            
            if df_clean.empty:
                continue

            revs = df_clean[review_col].astype(str).tolist()
            
            # Predict base ML sentiments
            sentiments = batch_predict_cached(revs)
            
            # Apply star rating logic correctly (pass lists)
            if star_col:
                ratings = df_clean[star_col].tolist()
                sentiments = apply_star_rating_logic(sentiments, ratings)

            total_positive += sentiments.count("positive") + sentiments.count("Positive")
            total_neutral += sentiments.count("neutral") + sentiments.count("Neutral")
            total_negative += sentiments.count("negative") + sentiments.count("Negative")

        total = total_positive + total_neutral + total_negative
        growth = total_reviews_current - total_reviews_previous

        return {
            "counts": {
                "Positive": total_positive,
                "Neutral": total_neutral,
                "Negative": total_negative,
            },
            "total_reviews": total,
            "growth": growth,
            "period": period
        }

    except Exception as e:
        print("Error:", e)
        return {"counts": {"Positive":0,"Neutral":0,"Negative":0}, "total_reviews": 0}



        
@app.get("/filtered_reviews")
def filtered_reviews(
    name: str = Query(...),
    filter_type: str = Query("all")
):
    df = load_product_file(name)
    if df is None:
        return {"product": name, "reviews": [], "total": 0, "filter": filter_type, "error": "Product file not found"}
    
    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    rating_col = next((c for c in df.columns if c.lower() == 'stars'), next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None))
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
    
    
    
    
    #for Users
    # Add these helper functions BEFORE your routes

# ✅ Helper: Load product file from UsersProduct collection
def predict_sentiment_single(text: str) -> str:
    """Predict sentiment for a single text"""
    if not text or pd.isna(text):
        return "neutral"
    
    predictions = batch_predict_cached([str(text)])
    return predictions[0] if predictions else "neutral"


def extract_aspects(text: str) -> list:
    """Extract aspects mentioned in review text"""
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
# REMOVE THE DUPLICATE - Keep only ONE
# ============================================
@app.get("/products_summary_users/{uid}")
def products_summary_by_user(uid: str, background_tasks: BackgroundTasks = None):
    """
    Get all products for a specific user with sentiment analysis
    Now includes logging to analysis_logs collection
    """
    try:
        if not firestore_client:
            return {
                "summary": {"Positive": 0, "Neutral": 0, "Negative": 0, "total_reviews": 0},
                "products": []
            }

        total_positive = 0
        total_neutral = 0
        total_negative = 0

        # ✅ Filter by UID
        products_stream = firestore_client.collection("UsersProduct").where("uid", "==", uid).stream()
        results = []

        for doc in products_stream:
            data = doc.to_dict()
            product_id = doc.id

            file_url = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")
            product_name = data.get("productName", "Unknown")
            platform = data.get("platform", "Unknown")
            category = data.get("category", "General")
            row_count = data.get("rowCount", 0)
            file_name = data.get("fileName", "")
            created_at = data.get("createdAt")
            user_uid = data.get("uid")

            # ✅ Attempt to parse authentic Product Name from the CSV itself
            if file_url:
                try:
                    df = cached_read_csv(file_url)
                    if df is not None and not df.empty:
                        metadata = extract_csv_metadata(df)
                        
                        csv_name = metadata.get("product_name") or metadata.get("ProductName") or metadata.get("name") or metadata.get("Product Name") or metadata.get("shopName")
                        if csv_name and csv_name.strip():
                            product_name = csv_name.strip()
                            
                        csv_platform = metadata.get("platform") or metadata.get("Platform")
                        if csv_platform and csv_platform.strip():
                            platform = csv_platform.strip()
                except Exception as e:
                    pass

            # ✅ Handle createdAt timestamp conversion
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
            reviews_list = []
            sentiment_counts = {"Positive": 0, "Neutral": 0, "Negative": 0}
            needs_analysis = False

            # ✅ Check if sentiment is already computed
            if "sentimentAnalysis" in data:
                sentiment = data["sentimentAnalysis"]
                counts = sentiment.get("counts", {})
                
                pos = counts.get("Positive", 0)
                neu = counts.get("Neutral", 0)
                neg = counts.get("Negative", 0)
                
                sentiment_counts = {
                    "Positive": pos,
                    "Neutral": neu,
                    "Negative": neg
                }
                
                total_positive += pos
                total_neutral += neu
                total_negative += neg
                
                total_reviews = sentiment.get("total_reviews", 0)
                reviews_list = sentiment.get("reviews", [])
                
                if total_reviews > 0:
                    if pos >= neu and pos >= neg:
                        sentiment_label = "positive"
                    elif neu >= pos and neu >= neg:
                        sentiment_label = "neutral"
                    else:
                        sentiment_label = "negative"
                    
                    sentiment_value = round((pos*1 + neu*0 + neg*(-1)) / total_reviews, 2)
                else:
                    sentiment_label = "analyzed"
            
            else:
                # ✅ Product needs analysis - mark it
                needs_analysis = True
                sentiment_label = "pending"

            # ✅ Build product object
            product_obj = {
                "id": product_id,
                "name": product_name,
                "fileName": file_name,
                "fileURL": file_url,
                "platform": platform,
                "category": category,
                "rowCount": row_count,
                "createdAt": created_at,
                "total_reviews": total_reviews,
                "sentiment_label": sentiment_label,
                "sentiment_value": sentiment_value,
                "sentiment_counts": sentiment_counts,
                "reviews": reviews_list,
                "uid": user_uid
            }
            
            results.append(product_obj)
            
            # ✅ LOG ANALYSIS (only if already analyzed, not pending)
            if not needs_analysis and total_reviews > 0 and background_tasks:
                result_for_logging = {
                    "counts": sentiment_counts,
                    "percentages": {
                        "Positive": f"{(sentiment_counts['Positive']/total_reviews)*100:.1f}%",
                        "Neutral": f"{(sentiment_counts['Neutral']/total_reviews)*100:.1f}%",
                        "Negative": f"{(sentiment_counts['Negative']/total_reviews)*100:.1f}%"
                    },
                    "total_reviews": total_reviews
                }
                
                background_tasks.add_task(
                    log_analysis_to_firestore,
                    firestore_client,
                    product_name,
                    result_for_logging,
                    uid,  # ✅ User ID
                    product_id  # ✅ Product ID
                )

        total = total_positive + total_neutral + total_negative

        return {
            "summary": {
                "Positive": total_positive,
                "Neutral": total_neutral,
                "Negative": total_negative,
                "total_reviews": total
            },
            "products": results,
            "total": len(results),
            "uid": uid
        }

    except Exception as e:
        print("Error:", e)
        import traceback
        traceback.print_exc()
        return {
            "summary": {"Positive": 0, "Neutral": 0, "Negative": 0, "total_reviews": 0},
            "products": [],
            "error": str(e)
        }

@app.delete("/delete_user_product/{product_id}")
def delete_user_product(product_id: str):
    """
    Delete a user product from Firestore
    """
    if not firestore_client:
        raise HTTPException(status_code=500, detail="Firestore not available")
    
    try:
        # 1. Delete from UsersProduct collection
        firestore_client.collection("UsersProduct").document(product_id).delete()
        
        # 2. Also delete from analysis_logs if it exists
        logs = firestore_client.collection("analysis_logs").where("product_id", "==", product_id).stream()
        for log in logs:
            log.reference.delete()
            
        print(f"🗑️ Deleted product: {product_id}")
        return {"success": True, "message": f"Product {product_id} deleted successfully"}
    except Exception as e:
        print(f"❌ Error deleting product {product_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))
        
@app.post("/upload_user_product_sync")
async def upload_user_product_sync(request: dict):
    """
    Upload and analyze immediately (SYNCHRONOUS)
    User will wait for analysis to complete
    """
    try:
        uid = request.get("uid")
        product_name = request.get("product_name")
        file_url = request.get("file_url")
        platform = request.get("platform", "Unknown")
        email = request.get("email", "")
        first_name = request.get("first_name", "Unknown")
        file_name = request.get("file_name", "")
        row_count = request.get("row_count", 0)
        
        print(f"📤 Upload: {product_name} by {uid}")
        
        # ✅ Load CSV immediately to parse authentic Name and Platform
        df = cached_read_csv(file_url)
        if df is not None and not df.empty:
            metadata = extract_csv_metadata(df)
            csv_name = metadata.get("product_name") or metadata.get("ProductName") or metadata.get("name") or metadata.get("Product Name") or metadata.get("shopName")
            if csv_name and csv_name.strip():
                product_name = csv_name.strip()
                
            csv_platform = metadata.get("platform") or metadata.get("Platform")
            if csv_platform and csv_platform.strip():
                platform = csv_platform.strip()
                
            # fallback if still empty
            if not product_name.strip():
                product_name = file_name.split(".")[0]
        
        # Save to Firestore
        doc_data = {
            "uid": uid,
            "productName": product_name,
            "fileURL": file_url,
            "platform": platform,
            "email": email,
            "firstName": first_name,
            "fileName": file_name,
            "rowCount": row_count,
            "createdAt": datetime.now(),
            "category": "General"
        }
        
        _, doc_ref = firestore_client.collection("UsersProduct").add(doc_data)
        product_id = doc_ref.id
        print(f"✅ Saved: {product_id} with name {product_name}")
        
        # ✅ Analyze IMMEDIATELY (not background)
        print(f"🔄 Starting analysis...")
        
        if df is None:
            return {
                "success": True,
                "product_id": product_id,
                "error": "Could not load CSV"
            }
        
        review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
        
        if not review_col:
            return {
                "success": True,
                "product_id": product_id,
                "error": f"No review column. Available: {df.columns.tolist()}"
            }
        
        # Get all reviews
        reviews = df[review_col].dropna().astype(str).tolist()
        print(f"📊 Analyzing {len(reviews)} reviews...")
        
        # Try to find the rating column
        rating_cols = ["rating", "ratings", "star", "stars", "rate"]
        rating_col = next((c for c in df.columns if c.lower() in rating_cols), None)
        
        ratings = []
        if rating_col:
            # Align ratings with reviews (handle NaNs matching the review dropna)
            ratings = df.loc[df[review_col].notna(), rating_col].tolist()

        print(f"📊 Analyzing {len(reviews)} reviews...")
        
        # 1. Get AI Predictions (Text Only)
        sentiments = batch_predict_cached(reviews)

        # 2. Apply "Trust the Stars" Logic (Text + Stars)
        if ratings:
            print("⭐ Applying Star Rating Logic...")
            sentiments = apply_star_rating_logic(sentiments, ratings)
        
        pos = sentiments.count("positive")
        neu = sentiments.count("neutral")
        neg = sentiments.count("negative")
        total = len(sentiments)
        
        # Determine overall sentiment label
        if pos >= neu and pos >= neg:
            sentiment_label = "positive"
        elif neu >= pos and neu >= neg:
            sentiment_label = "neutral"
        else:
            sentiment_label = "negative"
        
        # Calculate sentiment value (-1 to 1)
        sentiment_value = round((pos*1 + neu*0 + neg*(-1)) / total, 2) if total > 0 else 0
        
        # Build reviews list with sentiments
        reviews_list = []
        for i, (review_text, sentiment) in enumerate(zip(reviews[:100], sentiments[:100])):
            reviews_list.append({
                "id": i,
                "text": review_text[:200],  # Limit text length
                "sentiment": sentiment
            })
        
        # Build result object
        result = {
            "counts": {"Positive": pos, "Neutral": neu, "Negative": neg},
            "percentages": {
                "Positive": f"{(pos/total)*100:.1f}%",
                "Neutral": f"{(neu/total)*100:.1f}%",
                "Negative": f"{(neg/total)*100:.1f}%"
            },
            "total_reviews": total,
            "sentiment_label": sentiment_label,
            "sentiment_value": sentiment_value,
            "reviews": reviews_list,
            "timestamp": datetime.now().isoformat()
        }
        
        # Save analysis results to Firestore
        firestore_client.collection("UsersProduct").document(product_id).update({
            "sentimentAnalysis": result
        })
        
        # Log analysis
        log_analysis_to_firestore(firestore_client, product_name, result, uid, product_id)
        
        print(f"✅ Analysis complete! {pos} pos, {neu} neu, {neg} neg")
        
        return {
            "success": True,
            "product_id": product_id,
            "message": "Upload and analysis complete!",
            "result": result
        }
    
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        return {"success": False, "error": str(e)}
        
        

@app.get("/predict_sentiment_user")
async def predict_sentiment_user(
    uid: str = Query(...),
    product_id: str = Query(...),
    background_tasks: BackgroundTasks = None
):
    """Get or compute sentiment for a user's product"""
    if not firestore_client:
        return {"error": "Firestore not configured"}
    
    try:
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            return {"error": "Product not found"}
        
        data = doc.to_dict()
        
        if data.get("uid") != uid:
            return {"error": "Unauthorized"}
        
        product_name = data.get("productName")

        # Always run hybrid model on the current file (no Firestore short-circuit).
        # Old cached sentimentAnalysis often disagreed with aspect / stars charts.
        sub, review_col, reviews, sentiments = _user_product_reviews_with_model_sentiments(product_id)
        if sub is None:
            return {"error": "Could not load file"}
        if not review_col or not reviews:
            return {"error": "No review column"}
        
        pos = sentiments.count("positive")
        neu = sentiments.count("neutral")
        neg = sentiments.count("negative")
        total = max(1, len(sentiments))
        
        result = {
            "counts": {"Positive": pos, "Neutral": neu, "Negative": neg},
            "percentages": {
                "Positive": f"{(pos/total)*100:.1f}%",
                "Neutral": f"{(neu/total)*100:.1f}%",
                "Negative": f"{(neg/total)*100:.1f}%"
            },
            "total_reviews": len(sentiments),
            "timestamp": datetime.now().isoformat()
        }
        
        # Store in Firestore
        doc_ref.update({"sentimentAnalysis": result})
        
        # ✅ ADD THIS: Log to analysis_logs (same as regular products)
        if background_tasks:
            background_tasks.add_task(
                log_analysis_to_firestore,
                firestore_client,
                product_name,
                result,
                uid,  # ✅ Pass uid
                product_id  # ✅ Pass product_id
            )
        
        return {
            "product": product_name,
            "product_id": product_id,
            **result
        }
    
    except Exception as e:
        return {"error": str(e)}




# ✅ Background task to process and store full sentiment analysis
async def process_and_store_user_sentiment(
    uid: str,
    product_id: str,
    product_name: str,
    file_url: str,
    reviews: list
):
    """
    Process full sentiment analysis and store in Firestore
    """
    try:
        # Process all reviews
        sentiments = batch_predict_cached(reviews)
        
        pos = sentiments.count("positive")
        neu = sentiments.count("neutral")
        neg = sentiments.count("negative")
        total = max(1, len(sentiments))
        
        result = {
            "counts": {"Positive": pos, "Neutral": neu, "Negative": neg},
            "percentages": {
                "Positive": f"{(pos/total)*100:.1f}%",
                "Neutral": f"{(neu/total)*100:.1f}%",
                "Negative": f"{(neg/total)*100:.1f}%"
            },
            "total_reviews": len(sentiments),
            "timestamp": datetime.now().isoformat(),
            "processing_complete": True
        }
        
        # Update Firestore
        if firestore_client:
            doc_ref = firestore_client.collection("UsersProduct").document(product_id)
            doc_ref.update({
                "sentimentAnalysis": result,
                "lastAnalyzed": datetime.now().isoformat()
            })
            
        print(f"✅ Completed sentiment analysis for user {uid}, product {product_id}")
    
    except Exception as e:
        print(f"❌ Error in background sentiment processing: {e}")


# ✅ User-specific aspect sentiment
@app.get("/aspect_sentiment_user")
async def aspect_sentiment_user(
    uid: str = Query(..., description="User ID"),
    product_id: str = Query(..., description="Product document ID")
):
    """
    Get aspect-based sentiment for a user's product
    """
    if not firestore_client:
        return {"error": "Firestore not configured"}
    
    try:
        # Get product document
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            return {"error": "Product not found"}
        
        data = doc.to_dict()
        
        # Check authorization
        if data.get("uid") != uid:
            return {"error": "Unauthorized"}
        
        # Check if aspect analysis exists
        if "aspectSentiment" in data:
            return data["aspectSentiment"]
        
        # Otherwise, compute it
        product_name = data.get("productName")
        df = load_product_file(product_name)
        
        if df is None:
            return {"error": "Could not load product file"}
        
        review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
        if not review_col:
            return {"error": "No review column found"}
        
        reviews = df[review_col].dropna().astype(str).tolist()
        
        # Compute aspect sentiment
        aspect_results = []
        aspects_found = set()
        
        for review in reviews[:500]:  # Limit for performance
            review_aspects = extract_aspects(review)
            sentiment = predict_sentiment_single(review)
            
            for aspect in review_aspects:
                aspects_found.add(aspect)
        
        # Count sentiments per aspect
        aspect_data = {}
        for aspect in aspects_found:
            aspect_data[aspect] = {"positive": 0, "neutral": 0, "negative": 0}
        
        for review in reviews[:500]:
            review_aspects = extract_aspects(review)
            sentiment = predict_sentiment_single(review)
            
            for aspect in review_aspects:
                if aspect in aspect_data:
                    aspect_data[aspect][sentiment] += 1
        
        # Format for chart
        chart_data = [
            {
                "aspect": aspect,
                "positive": counts["positive"],
                "neutral": counts["neutral"],
                "negative": counts["negative"]
            }
            for aspect, counts in aspect_data.items()
        ]
        
        result = {
            "chartData": chart_data,
            "timestamp": datetime.now().isoformat()
        }
        
        # Store in Firestore
        doc_ref.update({
            "aspectSentiment": result
        })
        
        return result
    
    except Exception as e:
        print(f"Error in user aspect sentiment: {e}")
        return {"error": str(e)}



# ✅ Delete user product and associated data
@app.delete("/user_product/{uid}/{product_id}")
async def delete_user_product(uid: str, product_id: str):
    """
    Delete a user's product from UsersProduct collection
    """
    if not firestore_client:
        return {"error": "Firestore not configured"}
    
    try:
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            return {"error": "Product not found"}
        
        data = doc.to_dict()
        
        # Verify ownership
        if data.get("uid") != uid:
            return {"error": "Unauthorized - Cannot delete another user's product"}
        
        # Delete the document
        doc_ref.delete()
        
        return {
            "success": True,
            "message": f"Product {product_id} deleted successfully"
        }
    
    except Exception as e:
        print(f"Error deleting user product: {e}")
        return {"error": str(e)}



# ============================================
# CRITICAL FIXES FOR YOUR BACKEND
# Add these to your main.py
# ============================================

# 1️⃣ ADD THIS HELPER FUNCTION (after load_product_file)
def load_user_product_file_by_id(product_id: str) -> Optional[pd.DataFrame]:
    """
    Load CSV file directly using product_id from UsersProduct collection
    This is faster and more reliable than searching by name
    """
    if not firestore_client:
        print("❌ Firestore not available")
        return None
    
    try:
        print(f"🔍 Loading file for product_id: {product_id}")
        
        # Get document directly by ID
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            print(f"❌ Document {product_id} not found")
            return None
        
        data = doc.to_dict()
        file_url = data.get("fileURL")
        
        if not file_url:
            print(f"❌ No fileURL found in document")
            return None
        
        print(f"📥 Downloading CSV from: {file_url}")
        df = cached_read_csv(file_url)
        
        if df is not None:
            print(f"✅ Loaded {len(df)} rows")
        else:
            print(f"❌ Failed to load CSV")
        
        return df
        
    except Exception as e:
        print(f"❌ Error loading file: {e}")
        import traceback
        traceback.print_exc()
        return None


def _user_product_rating_col(df: pd.DataFrame):
    """Prefer Stars, then Star Rating, then any rating/star column."""
    return next(
        (c for c in df.columns if c.lower() == "stars"),
        next(
            (c for c in df.columns if c.lower() == "star rating"),
            next(
                (c for c in df.columns if "rating" in c.lower() or "star" in c.lower()),
                None,
            ),
        ),
    )


def _user_product_reviews_with_model_sentiments(product_id: str):
    """
    One hybrid-model sentiment label per CSV row (after dropna on review text).
    Used so donut, aspect chart, and stars chart all read the same model output.
    """
    df = load_user_product_file_by_id(product_id)
    if df is None or df.empty:
        return None, None, [], []
    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    if not review_col:
        return None, None, [], []
    sub = df.dropna(subset=[review_col]).reset_index(drop=True)
    if sub.empty:
        return sub, review_col, [], []
    reviews = sub[review_col].astype(str).tolist()
    sentiments = batch_predict_cached(reviews)
    return sub, review_col, reviews, sentiments


# 2️⃣ FIX: aspect_sentiment_chart_user
@app.get("/aspect_sentiment_chart_user")
def aspect_sentiment_chart_user(
    uid: str = Query(..., description="User ID"),
    product_id: str = Query(..., description="Product document ID")
):
    """
    Get aspect-based sentiment chart data for a user's product
    """
    print(f"🔍 aspect_sentiment_chart_user called: uid={uid}, product_id={product_id}")
    
    if not firestore_client:
        return {"error": "Firestore not configured", "chartData": []}
    
    try:
        # Verify authorization first
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            print(f"❌ Product not found")
            return {"error": "Product not found", "chartData": []}
        
        data = doc.to_dict()
        
        if data.get("uid") != uid:
            print(f"❌ Unauthorized")
            return {"error": "Unauthorized", "chartData": []}
        
        product_name = data.get("productName")

        print(f"📂 Loading file for analysis (model-aligned aspect chart)")
        sub, review_col, reviews, sentiments = _user_product_reviews_with_model_sentiments(product_id)

        if sub is None:
            print(f"❌ Could not load file")
            return {"product": product_name, "chartData": [], "error": "Could not load file"}
        if not review_col or not reviews:
            print(f"❌ No review column found")
            return {"product": product_name, "chartData": [], "error": "No review column"}

        print(f"📊 Processing {len(reviews)} reviews (one model label per review → aspects)")

        whitelist = [
            "battery", "sound", "comfort", "shipping",
            "price", "connectivity", "performance", "quality",
            "durability", "appearance", "support", "design",
            "value", "packaging", "speed", "build", "service",
        ]

        batch_aspects = []
        aspect_sentiments = []
        for review, sent in zip(reviews, sentiments):
            text = review.lower()
            for aspect in whitelist:
                if aspect in text:
                    batch_aspects.append(aspect)
                    aspect_sentiments.append(sent)

        if len(batch_aspects) == 0:
            print(f"⚠️ No aspects found")
            return {"product": product_name, "chartData": [], "message": "No aspects detected"}

        df_aspect = pd.DataFrame({"aspect": batch_aspects, "sentiment": aspect_sentiments})
        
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
        
        chartData = sorted(
            chartData, 
            key=lambda x: (x["positive"] + x["neutral"] + x["negative"]), 
            reverse=True
        )[:6]
        
        result = {
            "chartData": chartData,
            "total_reviews": len(reviews),
            "timestamp": datetime.now().isoformat()
        }
        
        # Cache in Firestore
        doc_ref.update({"aspectSentimentChart": result})
        
        print(f"✅ Returning {len(chartData)} aspects")
        
        return {
            "product": product_name,
            "product_id": product_id,
            **result
        }
    
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        return {"error": str(e), "chartData": []}


# 3️⃣ FIX: extract_keywords_user
@app.get("/extract_keywords_user")
def extract_keywords_user(
    uid: str = Query(..., description="User ID"),
    product_id: str = Query(..., description="Product document ID"),
    sentiment: str = Query("positive", description="positive, negative, or all"),
    top_n: int = Query(7, description="Number of top keywords"),
    force: bool = Query(False, description="Force refresh and skip cache")
):
    """
    Extract keywords from a user's product reviews
    """
    print(f"🚀 CALL: extract_keywords_user | product_id={product_id} | sentiment={sentiment}")
    
    if not firestore_client:
        return {"error": "Firestore not configured", "keywords": []}
    
    try:
        # Verify authorization
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            return {"error": "Product not found", "keywords": []}
        
        data = doc.to_dict()
        
        if data.get("uid") != uid:
            return {"error": "Unauthorized", "keywords": []}
        
        product_name = data.get("productName")
        sent_tab = (sentiment or "positive").strip().lower()

        # ✅ DISABLED CACHE: Force fresh extraction to apply new noise filters and thresholds
        # cache_key = f"keywords_{sent_tab}_{top_n}"
        # if not force and "keywordCache" in data and cache_key in data["keywordCache"]:
        #     cached_keywords = data["keywordCache"][cache_key]
        #     if "timestamp" in cached_keywords:
        #         try:
        #             from dateutil import parser
        #             timestamp = parser.parse(cached_keywords["timestamp"]) if isinstance(cached_keywords["timestamp"], str) else cached_keywords["timestamp"]
        #             age_hours = (datetime.now() - timestamp).total_seconds() / 3600
        #             cached_list = cached_keywords.get("keywords") or []
        #             if age_hours < 24 and len(cached_list) > 0:
        #                 print(f"✅ Returning cached keywords")
        #                 return {
        #                     "product": product_name,
        #                     "product_id": product_id,
        #                     "sentiment": sent_tab,
        #                     "keywords": cached_list,
        #                     "cached": True
        #                 }
        #         except Exception:
        #             pass

        # Load file
        print(f"📂 Loading file for BERTopic keywords")
        df = load_user_product_file_by_id(product_id)

        if df is None:
            return {"product": product_name, "sentiment": sent_tab, "keywords": []}

        review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
        if not review_col:
            return {"product": product_name, "sentiment": sent_tab, "keywords": []}

        reviews = df[review_col].dropna().astype(str).tolist()
        print(f"📊 Analyzing {len(reviews)} reviews")

        sentiments = batch_predict_cached(reviews)

        if sent_tab == "positive":
            filtered_reviews = [reviews[i] for i, s in enumerate(sentiments) if s == "positive"]
        elif sent_tab == "negative":
            filtered_reviews = [reviews[i] for i, s in enumerate(sentiments) if s == "negative"]
        else:
            filtered_reviews = reviews

        MIN_REVIEWS_THRESHOLD = 4
        if len(filtered_reviews) < MIN_REVIEWS_THRESHOLD and sent_tab in ["positive", "negative"]:
            print(f"⚠️ Skipping User extraction: Only {len(filtered_reviews)} {sent_tab} reviews (min {MIN_REVIEWS_THRESHOLD} required)")
            return {
                "product": product_name,
                "product_id": product_id,
                "sentiment": sent_tab,
                "keywords": [],
                "total_reviews_analyzed": len(reviews),
                "nlp_engine": "BERTopic (skipped)",
                "keyword_scope": "too_few_reviews"
            }

        keyword_scope = "filtered"
        corpus = filtered_reviews
        if not corpus:
            corpus = reviews
            keyword_scope = "all_reviews_fallback"

        print(f"🔄 BERTopic processing {len(corpus)} reviews for {sent_tab} tab...")

        # One corpus → overall_topics = true BERTopic output for this slice
        bert_results = bert_topic.generate_review_topics(corpus, None)
        raw_topics = bert_results.get("overall_topics", {})
        print(f"🔍 Raw topics found: {len(raw_topics)}")

        keywords = transform_topics_to_keywords(raw_topics, top_n)

        if not keywords and filtered_reviews and keyword_scope == "filtered":
            bert_results = bert_topic.generate_review_topics(reviews, None)
            raw_topics = bert_results.get("overall_topics", {})
            keywords = transform_topics_to_keywords(raw_topics, top_n)
            keyword_scope = "all_reviews_fallback"

        if not keywords:
            keywords = bert_topic.keywords_as_ui_list(reviews, top_n)
            keyword_scope = f"{keyword_scope}+lexical_fallback"

        if sent_tab == "negative":
            keywords = filter_negative_keywords_drop_positive_only(keywords, top_n)

        # ✅ DISABLED CACHE UPDATE: Match the disabled read logic to avoid NameErrors
        # keyword_cache = data.get("keywordCache", {})
        # keyword_cache[cache_key] = {
        #     "keywords": keywords,
        #     "timestamp": datetime.now().isoformat()
        # }
        # doc_ref.update({"keywordCache": keyword_cache})
        
        print(f"✅ Returning {len(keywords)} BERTopic keywords for {sent_tab}")
        
        return {
            "product": product_name,
            "product_id": product_id,
            "sentiment": sent_tab,
            "keywords": keywords,
            "total_reviews_analyzed": len(reviews),
            "nlp_engine": "BERTopic",
            "keyword_scope": keyword_scope,
        }

    
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        return {"error": str(e), "keywords": []}


# 3.5️⃣ NEW: Top Praises & Complaints (User)
@app.get("/top_praises_complaints_user")
def top_praises_complaints_user(
    uid: str = Query(..., description="User ID"),
    product_id: str = Query(..., description="Product document ID"),
    top_n: int = Query(5, description="Number of top items to return")
):
    """
    User endpoint: Extract top praises & complaints from a user's product reviews.
    """
    print(f"🔍 top_praises_complaints_user: uid={uid}, product_id={product_id}")

    if not firestore_client:
        return {"error": "Firestore not configured", "praises": [], "complaints": []}

    try:
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()

        if not doc.exists:
            return {"error": "Product not found", "praises": [], "complaints": []}

        data = doc.to_dict()

        if data.get("uid") != uid:
            return {"error": "Unauthorized", "praises": [], "complaints": []}

        product_name = data.get("productName")
        file_url = data.get("fileURL") or data.get("fileUrl") or data.get("file_url")

        if not file_url:
            return {"error": "No CSV file", "praises": [], "complaints": []}

        df = cached_read_csv(file_url)
        if df is None or df.empty:
            return {"error": "Could not read CSV", "praises": [], "complaints": []}

        review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
        if not review_col:
            return {"error": "Review column not found", "praises": [], "complaints": []}

        rating_col = next((c for c in df.columns if c.lower() == 'stars'),
                          next((c for c in df.columns if c.lower() == 'star rating'),
                          next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None)))

        df_clean = df.dropna(subset=[review_col])
        reviews = df_clean[review_col].astype(str).tolist()

        if not reviews:
            return {"product": product_name, "praises": [], "complaints": []}

        sentiments = batch_predict_cached(reviews)

        if rating_col:
            ratings = df_clean[rating_col].tolist()
            sentiments = apply_star_rating_logic(sentiments, ratings)

        result = extract_praises_and_complaints(reviews, sentiments, top_n)

        print(f"✅ User Praises & Complaints: {len(result['praises'])} praises, {len(result['complaints'])} complaints")

        return {
            "product": product_name,
            "product_id": product_id,
            "praises": result["praises"],
            "complaints": result["complaints"],
            "total_reviews_analyzed": len(reviews),
        }

    except Exception as e:
        print(f"❌ Error in top_praises_complaints_user: {e}")
        import traceback
        traceback.print_exc()
        return {"error": str(e), "praises": [], "complaints": []}


# 4️⃣ FIX: sentiment_by_star_rating_user
@app.get("/sentiment_by_star_rating_user")
def sentiment_by_star_rating_user(
    uid: str = Query(..., description="User ID"),
    product_id: str = Query(..., description="Product document ID")
):
    """
    Get sentiment distribution by star rating for a user's product
    """
    print(f"🔍 sentiment_by_star_rating_user: uid={uid}, product_id={product_id}")
    
    if not firestore_client:
        return {"error": "Firestore not configured", "star_ratings": []}
    
    try:
        # Verify authorization
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            return {"error": "Product not found", "star_ratings": []}
        
        data = doc.to_dict()
        
        if data.get("uid") != uid:
            return {"error": "Unauthorized", "star_ratings": []}
        
        product_name = data.get("productName")

        print(f"📂 Loading file (model-aligned star buckets)")
        sub, review_col, reviews, sentiments = _user_product_reviews_with_model_sentiments(product_id)

        if sub is None:
            return {"product": product_name, "star_ratings": [], "error": "Product file not found"}
        if not review_col or not reviews:
            return {"product": product_name, "star_ratings": [], "error": "Review column not found"}

        rating_col = _user_product_rating_col(sub)
        if not rating_col:
            print(f"❌ Missing rating column")
            return {"product": product_name, "star_ratings": [], "error": "Review or rating column not found"}

        print(f"📊 Bucketing {len(reviews)} reviews by stars (same model labels as summary)")

        star_data = {1: [], 2: [], 3: [], 4: [], 5: []}

        for i, sentiment in enumerate(sentiments):
            raw = sub.iloc[i][rating_col]
            if pd.isna(raw):
                continue
            try:
                star = int(float(str(raw).strip()))
                if 1 <= star <= 5:
                    star_data[star].append(sentiment)
            except (TypeError, ValueError):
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
        
        total_reviews = sum(r["total"] for r in result)
        
        # Cache in Firestore
        cache_data = {
            "star_ratings": result,
            "total_reviews": total_reviews,
            "timestamp": datetime.now().isoformat()
        }
        doc_ref.update({"starRatingSentiment": cache_data})
        
        print(f"✅ Returning star rating data")
        
        return {
            "product": product_name,
            "product_id": product_id,
            "star_ratings": result,
            "total_reviews": total_reviews
        }
    
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        return {"error": str(e), "star_ratings": []}


# 5️⃣ KEEP THIS HELPER (add if missing)
def predict_sentiment_single(text: str) -> str:
    """Predict sentiment for a single text"""
    if not text or pd.isna(text):
        return "neutral"
    
    predictions = batch_predict_cached([str(text)])
    return predictions[0] if predictions else "neutral"


def extract_aspects(text: str) -> list:
    """Extract aspects mentioned in review text"""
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


    

# ✅ CORRECTED & OPTIMIZED: aspect_reviews_user
@app.get("/aspect_reviews_user")
async def aspect_reviews_user(
    uid: str = Query(..., description="User ID"),
    product_id: str = Query(..., description="Product document ID"),
    aspect: str = Query(None, description="Filter by specific aspect"),
    sentiment: str = Query("all", description="Filter by sentiment: all, positive, neutral, negative")
):
    """
    Get detailed reviews with aspect and sentiment filtering for a user's product.
    - Uses Strict Star Logic
    - No review limit
    - Batch processing for speed
    """
    if not firestore_client:
        return {"error": "Firestore not configured", "reviews": []}
    
    try:
        # Get product document
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            return {"error": "Product not found", "reviews": []}
        
        data = doc.to_dict()
        
        # Check authorization
        if data.get("uid") != uid:
            return {"error": "Unauthorized", "reviews": []}
        
        product_name = data.get("productName")
        
        # Load file
        df = load_user_product_file_by_id(product_id)
        if df is None:
            return {"product": product_name, "reviews": [], "error": "Product file not found"}
        
        review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
        if not review_col:
            return {"product": product_name, "reviews": [], "error": "Review column not found"}
        
        # Prefer CSV column "Stars", then "Star Rating", then any rating/star column
        rating_col = next((c for c in df.columns if c.lower() == 'stars'),
                          next((c for c in df.columns if c.lower() == 'star rating'),
                          next((c for c in df.columns if 'rating' in c.lower() or 'star' in c.lower()), None)))
        date_col = next((c for c in df.columns if 'date' in c.lower()), None)
        user_col = next((c for c in df.columns if 'user' in c.lower() or 'name' in c.lower()), None)
        
        # Prepare lists for batch processing
        df_clean = df.dropna(subset=[review_col])
        reviews_list = df_clean[review_col].astype(str).tolist()
        ratings_list = df_clean[rating_col].tolist() if rating_col else []
        
        print(f"📊 Processing {len(reviews_list)} reviews for {product_name}...")

        # 1. AI Prediction (Batch - Fast)
        all_sentiments = batch_predict_cached(reviews_list)
        
        # 2. ✅ APPLY STRICT STAR LOGIC
        if ratings_list:
            all_sentiments = apply_star_rating_logic(all_sentiments, ratings_list)
        
        reviews_data = []
        
        # Build Response
        for idx, (index, row) in enumerate(df_clean.iterrows()):
            review_text = str(row[review_col])
            
            # Use the corrected sentiment
            review_sentiment = all_sentiments[idx]
            
            # --- FILTERING ---
            if sentiment != "all" and review_sentiment.lower() != sentiment.lower():
                continue
            
            review_aspects = extract_aspects(review_text)
            
            if aspect and aspect.lower() != 'all':
                if aspect.capitalize() not in review_aspects:
                    continue
            
            # Assign sentiment to aspects
            aspect_sentiments = {asp.lower(): review_sentiment for asp in review_aspects}
            
            # Handle Date (Clean it up if possible)
            date_str = "N/A"
            if date_col and not pd.isna(row[date_col]):
                date_str = str(row[date_col])

            star_val = float(row[rating_col]) if rating_col and not pd.isna(row[rating_col]) else 0
            review_obj = {
                "id": str(index),
                "text": review_text,
                "overall_sentiment": review_sentiment.capitalize(),
                "aspects": review_aspects,
                "aspect_sentiments": aspect_sentiments,
                "stars": star_val,
                "rating": star_val,
                "date": date_str,
                "user": str(row[user_col]) if user_col and not pd.isna(row[user_col]) else "Anonymous"
            }
            
            reviews_data.append(review_obj)
            
            # ❌ LIMIT REMOVED (Was: if len(reviews_data) >= 50: break)
        
        print(f"✅ Returning {len(reviews_data)} reviews")

        return {
            "product": product_name,
            "product_id": product_id,
            "reviews": reviews_data,
            "total_returned": len(reviews_data),
            "filters": {
                "aspect": aspect or "all",
                "sentiment": sentiment
            }
        }
    
    except Exception as e:
        print(f"❌ Error in aspect_reviews_user: {e}")
        import traceback
        traceback.print_exc()
        return {"error": str(e), "reviews": []}
    


@app.get("/product_stats_user")
def product_stats_user(
    uid: str = Query(..., description="User ID"),
    product_id: str = Query(..., description="Product document ID")
):
    """
    Get basic statistics for a user's product (total reviews, average rating)
    """
    print(f"🔍 product_stats_user called: uid={uid}, product_id={product_id}")
    
    if not firestore_client:
        return {"error": "Firestore not configured"}
    
    try:
        # Get product document
        doc_ref = firestore_client.collection("UsersProduct").document(product_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            print(f"❌ Product not found")
            return {"error": "Product not found"}
        
        data = doc.to_dict()
        
        # Check authorization
        if data.get("uid") != uid:
            print(f"❌ Unauthorized")
            return {"error": "Unauthorized"}
        
        product_name = data.get("productName")
        
        # Check if stats are cached
        if "productStats" in data:
            cached = data["productStats"]
            if "timestamp" in cached:
                try:
                    from dateutil import parser
                    timestamp = parser.parse(cached["timestamp"]) if isinstance(cached["timestamp"], str) else cached["timestamp"]
                    age_hours = (datetime.now() - timestamp).total_seconds() / 3600
                    if age_hours < 24:
                        print(f"✅ Returning cached stats")
                        return {
                            "product": product_name,
                            "product_id": product_id,
                            "total_reviews": cached.get("total_reviews", 0),
                            "average_rating": cached.get("average_rating", 0),
                            "cached": True
                        }
                except:
                    pass
        
        # ✅ FIX: Use product_id to load file
        print(f"📂 Loading file for analysis")
        df = load_user_product_file_by_id(product_id)
        
        if df is None:
            print(f"❌ Could not load file")
            return {"product": product_name, "total_reviews": 0, "average_rating": 0}
        
        review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
        rating_cols = ["rating", "ratings", "Rarting", "stars", "rate", "Rate", "Star"]
        rating_col = next((c for c in df.columns if c.lower() in [r.lower() for r in rating_cols]), None)
        
        print(f"📊 Found columns: review={review_col}, rating={rating_col}")
        
        total_reviews = 0
        if review_col:
            total_reviews = df[review_col].dropna().shape[0]
        
        avg_rating = 0
        if rating_col:
            ratings = pd.to_numeric(df[rating_col], errors="coerce").dropna()
            if len(ratings) > 0:
                avg_rating = ratings.mean()
        
        print(f"✅ Stats: {total_reviews} reviews, avg rating: {avg_rating:.2f}")
        
        result = {
            "total_reviews": int(total_reviews),
            "average_rating": float(round(avg_rating, 2)),
            "timestamp": datetime.now().isoformat()
        }
        
        # Cache in Firestore
        doc_ref.update({"productStats": result})
        
        return {
            "product": product_name,
            "product_id": product_id,
            **result
        }
    
    except Exception as e:
        print(f"❌ Error getting product stats: {e}")
        import traceback
        traceback.print_exc()
        return {"error": str(e)}



class PraiseComplaintsExtractor:
    """
    Extracts praise and complaints directly from review text
    No predefined patterns - pure extraction based on sentiment
    """
    
    def __init__(self):
        # Common stop words to filter out
        self.stop_words = {
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
            'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been',
            'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
            'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that',
            'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they',
            'my', 'your', 'his', 'her', 'its', 'our', 'their', 'me', 'him',
            'us', 'them', 'what', 'which', 'who', 'when', 'where', 'why', 'how',
            'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other',
            'some', 'such', 'only', 'own', 'same', 'so', 'than', 'too', 'very',
            'just', 'now', 'get', 'got', 'also', 'really', 'one', 'two', 'first',
            # Tagalog stop words
            'ang', 'ng', 'sa', 'na', 'ay', 'ko', 'mo', 'niya', 'natin', 'nila',
            'mga', 'si', 'ni', 'kay', 'para', 'dahil', 'kasi', 'kung', 'kapag',
            'pero', 'at', 'o', 'din', 'rin', 'lang', 'lamang', 'pa', 'po'
        }
        
        # Positive indicators
        self.positive_indicators = [
            'good', 'great', 'excellent', 'amazing', 'awesome', 'love', 'perfect',
            'best', 'fantastic', 'wonderful', 'nice', 'comfortable', 'smooth',
            'fast', 'easy', 'reliable', 'quality', 'solid', 'premium', 'beautiful',
            'works', 'highly recommend', 'satisfied', 'happy', 'pleased',
            # Tagalog positive
            'maganda', 'ganda', 'sulit', 'okay', 'ayos', 'maayos', 'satisfied',
            'recommend', 'worth it', 'magaling', 'mabuti', 'maginhawa', 'komportable',
            'mabilis', 'matibay', 'matagal', 'tahimik'
        ]
        
        # Negative indicators
        self.negative_indicators = [
            'bad', 'poor', 'terrible', 'horrible', 'awful', 'disappointed', 'worst',
            'broken', 'broke', 'issue', 'problem', 'doesn\'t work', 'not working',
            'defective', 'cheap', 'uncomfortable', 'hard', 'difficult', 'stopped',
            'died', 'waste', 'regret', 'return', 'refund',
            # Tagalog negative
            'pangit', 'sira', 'nasira', 'hindi', 'walang kwenta', 'problema',
            'masakit', 'mahirap', 'hindi maganda', 'maingay', 'mabilis ubos',
            'disappointed', 'sayang'
        ]
    
    def extract_meaningful_phrases(self, reviews: List[str], sentiment_filter: str = 'positive') -> List[str]:
        """
        Extract meaningful phrases from reviews
        """
        phrases = []
        indicators = self.positive_indicators if sentiment_filter == 'positive' else self.negative_indicators
        
        for review in reviews:
            # Split into sentences
            sentences = re.split(r'[.!?]+', review)
            
            for sentence in sentences:
                sentence = sentence.strip().lower()
                
                # Skip very short sentences
                if len(sentence) < 10:
                    continue
                
                # Check if sentence contains sentiment indicator
                has_indicator = any(indicator in sentence for indicator in indicators)
                
                if has_indicator:
                    # Clean and extract key phrase
                    phrase = self.extract_key_phrase(sentence)
                    if phrase:
                        phrases.append(phrase)
        
        return phrases
    
    def extract_key_phrase(self, sentence: str) -> str:
        """
        Extract the most meaningful part of a sentence
        """
        # Remove extra spaces
        sentence = ' '.join(sentence.split())
        
        # If sentence is short enough, use it as is
        if len(sentence.split()) <= 6:
            return sentence
        
        # Try to extract 3-6 word phrases
        words = sentence.split()
        
        # Look for phrases with adjectives/descriptors
        for i in range(len(words) - 2):
            phrase_2 = ' '.join(words[i:i+3])
            phrase_3 = ' '.join(words[i:i+4]) if i+4 <= len(words) else None
            phrase_4 = ' '.join(words[i:i+5]) if i+5 <= len(words) else None
            
            # Check for meaningful phrases (contains non-stop words)
            for phrase in [phrase_4, phrase_3, phrase_2]:
                if phrase:
                    phrase_words = phrase.split()
                    meaningful_words = [w for w in phrase_words if w not in self.stop_words and len(w) > 2]
                    
                    if len(meaningful_words) >= 2:
                        return phrase
        
        # Fallback: return first 5 words
        return ' '.join(words[:5])
    
    def extract_phrases(self, reviews: List[str], sentiment_filter: str = 'positive') -> List[Dict]:
        """
        Extract and count phrases from reviews
        
        Args:
            reviews: List of review texts
            sentiment_filter: 'positive' or 'negative'
        
        Returns:
            List of {text: str, count: int} with actual phrases from reviews
        """
        # Extract all meaningful phrases
        all_phrases = self.extract_meaningful_phrases(reviews, sentiment_filter)
        
        # Count phrase frequency
        phrase_counter = Counter(all_phrases)
        
        # Get top phrases with diversity
        top_phrases = phrase_counter.most_common(20)
        
        # Select diverse phrases
        selected = []
        used_words = set()
        
        for phrase, count in top_phrases:
            if count < 2:  # Must appear at least twice
                continue
            
            # Check if phrase is sufficiently different
            phrase_words = set(phrase.split())
            significant_words = phrase_words - self.stop_words
            
            # Avoid very similar phrases
            if not any(word in used_words for word in significant_words):
                selected.append({
                    "text": phrase.capitalize(),
                    "count": count
                })
                used_words.update(significant_words)
                
                if len(selected) >= 5:
                    break
        
        # If not enough diverse phrases, add more
        if len(selected) < 5:
            for phrase, count in top_phrases:
                if count >= 2:
                    phrase_dict = {"text": phrase.capitalize(), "count": count}
                    if phrase_dict not in selected:
                        selected.append(phrase_dict)
                        if len(selected) >= 5:
                            break
        
        return selected[:5]
    
    def get_praise_and_complaints(self, reviews: List[str]) -> Dict:
        """
        Get both praise and complaints from reviews
        
        Returns:
            {
                'praise': [{text: str, count: int}, ...],
                'complaints': [{text: str, count: int}, ...]
            }
        """
        return {
            'praise': [],
            'complaints': []
        }

# ============================================
# UPDATED ENDPOINT - Replace your existing one
# ============================================

@app.get("/praise_complaints")
def get_praise_complaints(
    name: str = Query(..., description="Product name"),
    product_id: str = Query(None, description="Product ID for user products")
):
    """
    Get common praise and complaints for a product
    Returns specific, actionable insights
    """
    print(f"🔍 praise_complaints called: name={name}, product_id={product_id}")
    
    # Load product file
    if product_id and firestore_client:
        df = load_user_product_file_by_id(product_id)
    else:
        df = load_product_file(name)
    
    if df is None:
        return {
            "product": name,
            "praise": [],
            "complaints": [],
            "error": "Could not load product file"
        }
    
    review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
    if not review_col:
        return {
            "product": name,
            "praise": [],
            "complaints": [],
            "error": "No review column"
        }
    
    reviews = df[review_col].dropna().astype(str).tolist()
    
    # Get sentiments for all reviews
    print(f"📊 Analyzing {len(reviews)} reviews")
    sentiments = batch_predict_cached(reviews)
    
    # Split by sentiment
    positive_reviews = [reviews[i] for i, s in enumerate(sentiments) if s == 'positive']
    negative_reviews = [reviews[i] for i, s in enumerate(sentiments) if s == 'negative']
    
    print(f"✅ Found {len(positive_reviews)} positive, {len(negative_reviews)} negative")
    
    # Initialize extractor
    extractor = PraiseComplaintsExtractor()
    
    # Extract praise and complaints
    praise = extractor.extract_phrases(positive_reviews, 'positive')
    complaints = extractor.extract_phrases(negative_reviews, 'negative')
    
    print(f"📝 Extracted {len(praise)} praise points, {len(complaints)} complaints")
    
    return {
        "product": name,
        "praise": praise[:5],
        "complaints": complaints[:5],
        "total_positive": len(positive_reviews),
        "total_negative": len(negative_reviews),
        "total_reviews": len(reviews)
    }



@app.get("/product_quality_service")
async def get_product_quality_service(
    name: str = Query(..., description="Product name"),
    uid: str = Query(None, description="User ID for user products"),
    product_id: str = Query(None, description="Product ID for user products")
):
    """
    Get Product Quality Rating and Seller Service Rating for a product.
    Returns null if ratings are not available.
    """
    print(f"🔍 product_quality_service called: name={name}, uid={uid}, product_id={product_id}")
    
    try:
        # Load the appropriate file
        if product_id and uid and firestore_client:
            doc_ref = firestore_client.collection("UsersProduct").document(product_id)
            doc = doc_ref.get()
            
            if not doc.exists:
                return {
                    "error": "Product not found",
                    "product": name,
                    "product_quality_rating": None,
                    "seller_service_rating": None,
                    "has_ratings": False
                }
            
            data = doc.to_dict()
            if data.get("uid") != uid:
                return {
                    "error": "Unauthorized",
                    "product": name,
                    "product_quality_rating": None,
                    "seller_service_rating": None,
                    "has_ratings": False
                }
            
            # Check cache
            if "qualityServiceRatings" in data:
                cached = data["qualityServiceRatings"]
                if "timestamp" in cached:
                    try:
                        from dateutil import parser
                        timestamp = parser.parse(cached["timestamp"]) if isinstance(cached["timestamp"], str) else cached["timestamp"]
                        age_hours = (datetime.now() - timestamp).total_seconds() / 3600
                        if age_hours < 24:
                            return {
                                "product": name,
                                "product_id": product_id,
                                "product_quality_rating": cached.get("product_quality_rating"),
                                "seller_service_rating": cached.get("seller_service_rating"),
                                "has_ratings": cached.get("has_ratings", False),
                                "cached": True
                            }
                    except:
                        pass
            
            df = load_user_product_file_by_id(product_id)
        else:
            df = load_product_file(name)
        
        if df is None:
            return {
                "product": name,
                "product_quality_rating": None,
                "seller_service_rating": None,
                "has_ratings": False,
                "error": "Could not load product file"
            }
        
        review_col = next((c for c in df.columns if c.lower() in map(str.lower, possible_cols)), None)
        if not review_col:
            return {
                "product": name,
                "product_quality_rating": None,
                "seller_service_rating": None,
                "has_ratings": False,
                "error": "No review column found"
            }
        
        reviews = df[review_col].dropna().astype(str).tolist()
        
        if len(reviews) == 0:
            return {
                "product": name,
                "product_quality_rating": None,
                "seller_service_rating": None,
                "has_ratings": False,
                "error": "No reviews found"
            }
        
        sentiments = batch_predict_cached(reviews)
        
        pos_count = sentiments.count("positive")
        neg_count = sentiments.count("negative")
        total = len(sentiments)
        
        positive_ratio = pos_count / total if total > 0 else 0
        negative_ratio = neg_count / total if total > 0 else 0
        
        product_quality = round((5 * positive_ratio) + (2.5 * (1 - negative_ratio)), 1)
        product_quality = max(0, min(5, product_quality))
        
        seller_service = round((4 * positive_ratio) + (3 * (1 - negative_ratio)), 1)
        seller_service = max(0, min(5, seller_service))
        
        has_ratings = total >= 10
        
        result = {
            "product": name,
            "product_quality_rating": product_quality if has_ratings else None,
            "seller_service_rating": seller_service if has_ratings else None,
            "has_ratings": has_ratings,
            "total_reviews": total,
            "timestamp": datetime.now().isoformat()
        }
        
        if product_id and uid and firestore_client:
            try:
                doc_ref.update({"qualityServiceRatings": result})
            except:
                pass
        
        return result
    
    except Exception as e:
        print(f"❌ Error calculating ratings: {e}")
        import traceback
        traceback.print_exc()
        return {
            "product": name,
            "product_quality_rating": None,
            "seller_service_rating": None,
            "has_ratings": False,
            "error": str(e)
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

@app.get("/health")
async def health_check():
    """Enhanced health check with logging status"""
    firestore_status = "connected"
    if firestore_client:
        try:
            firestore_client.collection('system_stats').document('health_check').set({
                'last_check': datetime.now()
            })
        except Exception as e:
            firestore_status = f"error: {str(e)}"
    else:
        firestore_status = "disabled"
    
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "model": "sentiview-optimized",
        "device": str(device),
        "firestore": firestore_status,
        "cache_sizes": {
            "processing": len(processing_cache),
            "sentiment": len(sentiment_cache)
        },
        "override_count": hybrid_analyzer.override_count,
        "pending_logs": len(hybrid_analyzer.pending_logs),
        "logged_texts": len(hybrid_analyzer.logged_texts),
        "optimizations": "enabled"
    }

@app.get("/stats")
async def get_stats():
    """Get system statistics including override count"""
    if not firestore_client:
        return {"error": "Firestore not available", "override_count": 0}
    
    try:
        doc_ref = firestore_client.collection('system_stats').document('override_counter')
        doc = doc_ref.get()
        
        stats = {"override_count": 0, "last_updated": None}
        
        if doc.exists:
            data = doc.to_dict()
            stats["override_count"] = data.get('count', 0)
            stats["last_updated"] = data.get('last_updated')
        
        stats["cache_sizes"] = {
            "processing": len(processing_cache),
            "sentiment": len(sentiment_cache)
        }
        
        stats["optimization_stats"] = {
            "pending_logs": len(hybrid_analyzer.pending_logs),
            "logged_texts_count": len(hybrid_analyzer.logged_texts),
            "batch_size": hybrid_analyzer.batch_size
        }
        
        stats["system_info"] = {
            "device": str(device),
            "model_loaded": True,
            "firestore_connected": True
        }
        
        return stats
    except Exception as e:
        return {"error": str(e)}

@app.post("/flush_logs")
async def flush_logs():
    """Manually flush pending logs"""
    if not hybrid_analyzer.pending_logs:
        return {"message": "No pending logs", "flushed": 0}
    
    count = len(hybrid_analyzer.pending_logs)
    hybrid_analyzer._flush_logs()
    
    return {
        "message": "Logs flushed successfully",
        "flushed": count
    }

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
        },
        "logged_texts_count": len(hybrid_analyzer.logged_texts),
        "pending_logs": len(hybrid_analyzer.pending_logs)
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