"""
BERTopic NLP Module
Topic Modeling for Product Reviews (Tagalog + English + Taglish)

Upgrades vs original:
  ✅ Multilingual embedding model (paraphrase-multilingual-MiniLM-L12-v2)
     → Trained on 50+ languages including Filipino — much better for Taglish reviews
  ✅ KeyBERT for positive/negative exclusive keyword extraction
     → More stable than BERTopic for small sentiment-split datasets
  ✅ Exclusive frequency scoring (Option 1)
     → Prevents topic bleed-over between positive and negative groups
  ✅ BERTopic retained for overall topics (still best for clustering large corpus)
  ✅ Concern grouping (group_keywords_to_concerns)
     → Maps raw keywords to human-readable concern labels
     → Covers Electronics, Skincare, Clothing, Food, Home Appliances, Universal

This module generates:
  • Overall topics from all reviews (BERTopic)
  • Positive-exclusive keywords (KeyBERT + exclusivity scoring + concern grouping)
  • Negative-exclusive keywords (KeyBERT + exclusivity scoring + concern grouping)

Author: Your Thesis System
"""

from bertopic import BERTopic
from keybert import KeyBERT
from sklearn.feature_extraction.text import CountVectorizer, ENGLISH_STOP_WORDS
from collections import Counter

# ---------------------------------------------------
# CONFIGURATION
# ---------------------------------------------------

TAGALOG_STOPWORDS = [
    "ang","ng","sa","na","yung","mga","ako","ikaw","siya",
    "ko","mo","po","din","rin","lang","naman","kasi",
    "ito","iyan","iyon","dito","diyan","doon",
    "nila","nito","nayan","ninyo","niyo","mo","iyo",
    "pala","kaya","ka","ba","na","nga","lang","at","o",
    "para","dahil","kapag","kung","pero","maging",
    "ung","yung","yong","ni","si","kay","kanila",
    "masyado","sobra","talaga","medyo","ay","rin","din",
    "salamat", "thank", "thanks", "dreams", "hughes", "shopee", "lazada",
    # Tagalog pronouns (possessive + personal) — fix for "akin" slipping through
    "akin", "amin", "atin", "inyo", "namin", "natin", "nila", "nito",
    "nyan", "nun", "dun", "jan", "nung", "yun", "yan", "ganun", "ganyan",
    "siya", "sila", "tayo", "kami", "kayo", "kita", "ikaw", "ako",
]

EXTRA_ENGLISH_NOISE = [
    # delivery/shipping words removed — needed for phrases like "fast delivery", "well packed", "good packaging"
    "item", "items", "product", "seller", "courier",
    "actually", "just", "even", "expect", "expected", "though", "although",
    "really", "very", "much", "more", "most", "looking", "looked", "waiting",
    "ordered", "bought", "purchase", "purchased",
    # "ready", "parcel" kept — useful for "ready to use", "parcel intact"
    "ready", "rider", "driver", "you", "your", "mine", "ours", "their", "theirs",
    "lives", "pulls", "shares", "writer", "short",
    "didn", "didnt", "dont", "don", "isnt", "isn", "wasnt", "wasn", "werent", "weren",
    "havent", "haven", "hasnt", "hasn", "hadnt", "hadn", "way", "goes", "go",
    "something", "anything", "everything", "maybe", "perhaps", "quite", "rather",
    "already", "still", "yet", "since", "until", "while", "during", "always",
    "never", "sometimes", "often", "usually", "almost", "nearly", "another",
    # Sentiment/quality words removed from stopwords so KeyBERT can form
    # meaningful phrases like "good quality", "best item", "perfect for travel".
    # Purely standalone noise (single words) are caught by _clean_keyword_candidates.
    # Only keep clearly negative/irrelevant single-sentiment words as stopwords:
    "highly", "bad", "worse", "worst", "poor", "terrible", "awful",
    "hate", "hated", "disappointed", "disappointing", "sad", "sorry",
    "work", "works", "working", "job",
    "poem", "poems", "poet", "poetry", "langston", "american", "african", "harlem",
    "renaissance", "literature", "literary", "assignment", "homework", "essay", "class",
    "teacher", "student", "author", "verse", "stanza", "metaphor",
    "importance", "important", "strengthens", "strengthen", "strengthened",
    "empowers", "empower", "empowered", "complete", "completes", "completed",
    "holds", "holding", "hold", "famous", "feel", "feels", "feeling",
    "support", "supports", "supporting", "supported",
    "dreams", "dream", "dreaming", "hope", "hopes", "hoping",
    "makes", "making", "made", "thing", "things",
    "able", "using", "used", "need", "needed", "needs",
    "said", "says", "saying", "know", "known", "knowing",
    "come", "comes", "coming", "came", "going", "gone", "went",
    "want", "wants", "wanted", "wanting",
    "like", "likely", "getting", "got",
    "take", "takes", "taking", "taken", "took",
    "trying", "tried", "try", "find", "found", "finding",
    "keep", "keeps", "keeping", "kept",
    "give", "gives", "giving", "given", "gave",
    "think", "thinking", "thought", "thoughts",
    "believe", "believes", "believing", "believed",
    "help", "helps", "helping", "helped",
    "start", "starts", "starting", "started",
    "seem", "seems", "seemed", "seeming",
    "tell", "tells", "telling", "told",
    "ask", "asks", "asking", "asked",
    "let", "lets", "letting",
    "put", "puts", "putting",
    "show", "shows", "showing", "shown", "showed",
    "real", "really", "truly", "actually",
    "different", "many", "every", "also", "however", "therefore",
    "certain", "certainly", "simply",
    "example", "especially", "including", "overall", "bit",
]

TAGALOG_TOPIC_NOISE = [
    "maganda", "ganda", "gandang", "sulit", "mabuti", "magaling", "napakaganda",
    "okay", "oo", "yes", "yup", "wow",
    "naman", "talaga", "sobra", "grabe", "parang", "medyo",
    "gusto", "gustong", "ayaw", "kailangan", "pwede", "dapat",
    "sana", "baka", "siguro", "pag", "kapag",
]

# Override: remove useful context words that sklearn blocks but we need for phrases
# e.g. "well" is in sklearn stopwords but needed for "well packed", "well received"
_SKLEARN_STOPS_OVERRIDE = set(ENGLISH_STOP_WORDS) - {
    "well", "very", "too", "not", "no", "nor",
    "long", "far", "fast", "good", "great", "best",
    "new", "own", "same", "few", "more", "most",
}

CUSTOM_STOPWORDS = list(
    set(list(_SKLEARN_STOPS_OVERRIDE) + TAGALOG_STOPWORDS + EXTRA_ENGLISH_NOISE + TAGALOG_TOPIC_NOISE)
)

_ABSTRACT_FILLER_WORDS = frozenset({
    "holding", "hold", "holds", "held",
    "strengthens", "strengthen", "strengthened", "strong", "strength",
    "importance", "important", "empowers", "empower", "empowered",
    "complete", "completes", "completed", "completing", "completion",
    "famous", "support", "supports", "supporting", "supported",
    "feel", "feels", "feeling", "felt",
    "having", "making", "taking", "giving", "getting", "keeping",
    "short", "long", "high", "low", "new", "old",
    "real", "true", "full", "whole", "entire",
    "not", "no", "none", "neither", "nor",
    # "great", "good", "best", "better", "nice" removed — needed for phrases like "best item", "good quality"
    "able", "possible", "impossible", "necessary",
    "certain", "sure", "clear", "simple", "easy", "hard",
    "big", "small", "large", "little", "deep",
    "open", "close", "closed", "opening", "closing",
    "place", "point", "part", "side", "end", "set",
    "form", "means", "line", "kind", "type",
    "fact", "case", "result", "reason", "sense",
    "world", "life", "time", "day", "year", "way",
    "idea", "power", "force", "change", "action",
    "state", "level", "order", "system", "process",
    "right", "left", "next", "last", "first",
    "special", "general", "common", "free", "single",
})

_STOPWORD_SET = {w.lower() for w in CUSTOM_STOPWORDS}
_STOPWORD_SET_MINIMAL = {
    w.lower() for w in set(list(ENGLISH_STOP_WORDS) + TAGALOG_STOPWORDS)
}

# ---------------------------------------------------
# CONCERN CLUSTERS
# Maps extracted keywords → human-readable concern labels
# Covers: Universal, Electronics, Skincare, Clothing, Food, Home Appliances
# ---------------------------------------------------

CONCERN_CLUSTERS = {
    # ─── UNIVERSAL ───────────────────────────────────────────
    "Authenticity Concerns":    ["legit", "fake", "authentic", "original", "counterfeit", "replica", "peke"],
    "Delivery Issues":          ["late", "delivery", "shipping", "delayed", "packaging", "courier", "packed", "matagal", "padala"],
    "Price / Value":            ["mahal", "sulit", "overpriced", "worth", "value", "expensive", "cheap", "affordable", "mura"],
    "Customer Service":         ["seller", "response", "reply", "rude", "helpful", "support", "service", "refund", "return"],
    "Packaging Issues":         ["damaged box", "crushed", "box", "poorly packed", "open box", "leaking box"],

    # ─── ELECTRONICS ─────────────────────────────────────────
    "Charging Issues":          ["charging", "charge", "charging speed", "fast charge", "slow charge", "hindi nag-charge", "di nagcha-charge"],
    "Battery Issues":           ["battery", "capacity", "battery life", "sira battery", "mabilis maubos", "hindi tumatagal", "drain"],
    "Portability":              ["portability", "portable", "bulky", "size", "weight", "heavy", "mabigat", "malaki"],
    "Durability Issues":        ["fragile", "broken", "sira", "damage", "quality", "madaling masira", "basag"],
    "Compatibility Issues":     ["compatible", "incompatible", "hindi gumagana", "not working", "device", "connect", "bluetooth"],
    "Overheating":              ["hot", "init", "overheat", "mainit", "heating", "burns"],
    "Performance Issues":       ["slow", "lag", "performance", "speed", "hindi mabilis", "freeze", "hang"],

    # ─── SKINCARE / BEAUTY ───────────────────────────────────
    "Skin Reaction":            ["allergy", "allergic", "rash", "irritation", "breakout", "pimple", "itchy", "red", "nangihi", "nagallergy"],
    "Fake / Expired Product":   ["expired", "fake skincare", "tampered", "seal", "walang seal", "peke"],
    "Scent Issues":             ["smell", "amoy", "mabaho", "weird smell", "scent", "fragrance"],
    "Texture / Consistency":    ["texture", "consistency", "watery", "thick", "sticky", "greasy", "malagkit"],
    "No Effect":                ["walang effect", "no effect", "hindi effective", "di gumana", "useless", "ineffective"],

    # ─── CLOTHING / FASHION ──────────────────────────────────
    "Sizing Issues":            ["size", "maliit", "malaki", "fit", "fitting", "hindi magfit", "wrong size", "sukatan"],
    "Color Issues":             ["color", "faded", "kulay", "hindi pareho", "different color", "not as pictured"],
    "Material Quality":         ["material", "fabric", "manipis", "thin", "cheap fabric", "rough", "uncomfortable"],
    "Stitching / Defects":      ["stitching", "loose thread", "sira tahi", "defect", "hole", "torn"],

    # ─── FOOD / GROCERY ──────────────────────────────────────
    "Expired / Spoiled":        ["expired", "spoiled", "basi", "amag", "mold", "sour", "rancid", "mabaho"],
    "Taste Issues":             ["taste", "lasa", "hindi masarap", "weird taste", "bland", "maalat", "mapait"],
    "Wrong Item":               ["wrong item", "mali", "hindi yung inorder", "different product", "substituted"],
    "Quantity Issues":          ["kulang", "less", "shortage", "hindi buo", "missing", "incomplete"],

    # ─── HOME APPLIANCES ─────────────────────────────────────
    "Not Working":              ["hindi gumagana", "dead on arrival", "DOA", "not working", "broken", "sira"],
    "Noise Issues":             ["maingay", "loud", "noise", "sound", "ingay"],
    "Installation Issues":      ["hard to install", "walang manual", "instructions", "setup", "assemble"],
    "Energy Consumption":       ["kuryente", "malaking bill", "energy", "power consumption", "electricity"],
}


def group_keywords_to_concerns(keywords):
    """
    Maps extracted raw keywords to human-readable concern labels.

    Pipeline:
      1. For each keyword, check if it matches any cluster in CONCERN_CLUSTERS
         (substring match: keyword in cluster_word OR cluster_word in keyword)
      2. Track match count per label (higher = more keywords matched to that label)
      3. Return matched labels sorted by frequency, then unmatched keywords as fallback

    Example:
      Input:  ["charging speed", "portability", "charge", "battery", "legit", "capacity"]
      Output: ["Charging Issues", "Battery Issues", "Portability", "Authenticity Concerns"]
    """
    matched = {}
    unmatched = []

    for kw in keywords:
        kw_lower = kw.lower().strip()
        found = False
        for label, cluster_words in CONCERN_CLUSTERS.items():
            if any(cw in kw_lower or kw_lower in cw for cw in cluster_words):
                if label not in matched:
                    matched[label] = 0
                matched[label] += 1
                found = True
                break
        if not found:
            unmatched.append(kw)

    # Sort matched labels by how many keywords mapped to them (most matched first)
    result = sorted(matched.keys(), key=lambda l: -matched[l])
    result += unmatched  # keywords with no match still shown as fallback
    return result


# ---------------------------------------------------
# MODEL INITIALIZATION
# ---------------------------------------------------

from sentence_transformers import SentenceTransformer
import torch

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
print(f"BERTopic Module: Using device {DEVICE}")

# ── UPGRADE: Multilingual embedding model ────────────────────────────────────
# Replaces "all-MiniLM-L6-v2" (English-only) with a model trained on 50+ languages
# including Filipino. This significantly improves Taglish review understanding.
# Model size is similar (~120MB) so load time is comparable.
EMBEDDING_MODEL_NAME = "paraphrase-multilingual-MiniLM-L12-v2"
embed_model = SentenceTransformer(EMBEDDING_MODEL_NAME, device=DEVICE)
print(f"BERTopic Module: Loaded multilingual embedding model → {EMBEDDING_MODEL_NAME}")

# ── KeyBERT model (shares the same multilingual embeddings) ──────────────────
# Used for positive/negative exclusive keyword extraction.
# Much more stable than BERTopic for small sentiment-split datasets.
keybert_model = KeyBERT(model=embed_model)

vectorizer_model = CountVectorizer(
    stop_words=CUSTOM_STOPWORDS,
    ngram_range=(1, 2)
)

topic_model = BERTopic(
    embedding_model=embed_model,
    vectorizer_model=vectorizer_model,
    verbose=False
)

# ---------------------------------------------------
# HELPERS
# ---------------------------------------------------

def _is_coherent_phrase(phrase):
    """Returns False for nonsensical bigrams like 'holding strengthens'."""
    tokens = phrase.lower().strip().split()
    if not tokens:
        return False
    if len(tokens) == 1:
        return tokens[0] not in _ABSTRACT_FILLER_WORDS
    abstract_count = sum(1 for t in tokens if t in _ABSTRACT_FILLER_WORDS)
    return abstract_count < len(tokens)


def _dedupe_subsumed_ngrams(words):
    """Drop shorter n-gram if a longer phrase already contains it."""
    cleaned = []
    for w in sorted(set(words), key=lambda x: (-len(x), x)):
        wl = w.lower().strip()
        if len(wl) < 3:
            continue
        if any(len(o) > len(wl) and wl in o.lower() for o in cleaned):
            continue
        cleaned.append(w)
    return cleaned


def _clean_keyword_candidates(words, max_out=8, aggressive=True):
    """Filter noise tokens, incoherent phrases, and redundant n-grams."""
    stopset = _STOPWORD_SET if aggressive else _STOPWORD_SET_MINIMAL

    def _filter_with_stopset(stop):
        o = []
        for w in words:
            if not w or not str(w).strip():
                continue
            wl = str(w).lower().strip()
            if len(wl) < 3:
                continue
            tokens = wl.split()
            # For single words: apply full stopword filter
            # For phrases (2+ words): only reject if ALL tokens are stopwords
            # This allows "well packed", "fast delivery", "good quality" to pass
            # even if individual tokens like "well" are in the stop list
            if len(tokens) == 1:
                if wl in stop:
                    continue
            else:
                if all(t in stop for t in tokens):
                    continue
            if not any(c.isalpha() for c in wl):
                continue
            if not _is_coherent_phrase(wl):
                continue
            o.append(w.strip())
        return _dedupe_subsumed_ngrams(o)[:max_out]

    out = _filter_with_stopset(stopset)
    if aggressive and not out:
        out = _filter_with_stopset(_STOPWORD_SET_MINIMAL)
    return out


def _build_count_vectorizer(n_docs):
    min_df = 1 if n_docs < 8 else 2
    max_df = 0.92 if n_docs >= 10 else 1.0
    return CountVectorizer(
        ngram_range=(1, 4),   # allow up to 4-word phrases for richer keyword candidates
        stop_words=CUSTOM_STOPWORDS,
        min_df=min_df,
        max_df=max_df,
    )


def _get_frequent_keywords(reviews, top_n=6):
    """Fallback: extract most frequent words via CountVectorizer."""
    try:
        import pandas as pd
        if not reviews:
            return ["No data available"]

        n_docs = len(reviews)
        vectorizer = _build_count_vectorizer(n_docs)
        dtm = vectorizer.fit_transform(reviews)
        vocab = vectorizer.get_feature_names_out()

        if len(vocab) == 0:
            vectorizer = CountVectorizer(
                ngram_range=(1, 2), stop_words=CUSTOM_STOPWORDS, min_df=1, max_df=1.0
            )
            dtm = vectorizer.fit_transform(reviews)
            vocab = vectorizer.get_feature_names_out()

        counts = dtm.toarray().sum(axis=0)
        import pandas as pd
        freq_df = pd.DataFrame({"word": vocab, "count": counts})
        raw = freq_df.sort_values("count", ascending=False).head(top_n * 3)["word"].tolist()
        cleaned = _clean_keyword_candidates(raw, max_out=top_n, aggressive=True)
        if not cleaned:
            raw2 = freq_df.sort_values("count", ascending=False).head(top_n * 5)["word"].tolist()
            cleaned = _clean_keyword_candidates(raw2, max_out=top_n, aggressive=False)
        return cleaned if cleaned else ["keywords unavailable"]
    except Exception as e:
        print(f"Fallback Error: {e}")
        return ["General Feedback"]


def _get_keybert_keywords(reviews, top_n=6):
    """
    Use KeyBERT (multilingual embeddings) to extract keywords from a group of reviews.
    Joins all reviews into one document so KeyBERT finds the most representative phrases.

    KeyBERT advantages over BERTopic for small corpora:
      • No clustering needed — works even with 1-2 reviews
      • Uses cosine similarity between document and candidate phrases
      • Multilingual embeddings = understands Tagalog/Taglish natively
      • MMR (Maximal Marginal Relevance) reduces redundant keywords
    """
    if not reviews:
        return []

    try:
        combined_text = " ".join(reviews)

        keywords = keybert_model.extract_keywords(
            combined_text,
            keyphrase_ngram_range=(2, 4),   # 2-4 word phrases: "good quality", "well packed"
            stop_words=None,                 # handled in post-filter (_clean_keyword_candidates)
            use_mmr=True,                    # Maximal Marginal Relevance — reduces redundancy
            diversity=0.65,                  # higher diversity = more varied phrases
            top_n=top_n * 5,                 # pull more candidates before filtering
        )

        raw = [kw[0] for kw in keywords]
        cleaned = _clean_keyword_candidates(raw, max_out=top_n, aggressive=True)
        if not cleaned:
            cleaned = _clean_keyword_candidates(raw, max_out=top_n, aggressive=False)

        return cleaned

    except Exception as e:
        print(f"KeyBERT Error: {e}")
        return []


def _get_exclusive_keywords(target_reviews, other_reviews, top_n=6):
    """
    Extract keywords EXCLUSIVE to target_reviews vs other_reviews (Option 1).

    Pipeline:
      1. Get KeyBERT candidates from target_reviews (multilingual-aware)
      2. Merge with frequency-based vocab as fallback candidate pool
      3. Count how often each candidate appears in target vs other group
      4. Score = target_freq - (OVERLAP_PENALTY x other_freq)
      5. Return top_n words with highest positive exclusivity score

    Prevents topic bleed-over — e.g. "delivery" won't appear in both
    positive AND negative topic lists if it scores higher in one group.
    """
    if not target_reviews:
        return ["No data available"]

    try:
        import pandas as pd

        # Step 1: KeyBERT candidates from target group
        keybert_candidates = _get_keybert_keywords(target_reviews, top_n=top_n * 3)

        # Step 2: Frequency-based vocab as additional candidate pool
        n_target = len(target_reviews)
        vec_target = _build_count_vectorizer(n_target)
        dtm_target = vec_target.fit_transform(target_reviews)
        vocab_target = list(vec_target.get_feature_names_out())

        # Merge both candidate pools
        all_candidates = list(set(keybert_candidates) | set(vocab_target))
        if not all_candidates:
            return _get_frequent_keywords(target_reviews, top_n)

        # Step 3: Count in target group
        vec_combined = CountVectorizer(vocabulary=all_candidates, ngram_range=(1, 2))
        dtm_t = vec_combined.fit_transform(target_reviews)
        target_counts = dtm_t.toarray().sum(axis=0)
        target_freq = {
            word: count / n_target
            for word, count in zip(all_candidates, target_counts)
        }

        # Step 4: Count in other group
        other_freq = {}
        if other_reviews:
            n_other = len(other_reviews)
            dtm_o = vec_combined.transform(other_reviews)
            other_counts = dtm_o.toarray().sum(axis=0)
            other_freq = {
                word: count / n_other
                for word, count in zip(all_candidates, other_counts)
            }

        # Step 5: Exclusivity score
        # OVERLAP_PENALTY = 1.5 means a word must appear 50% more in target
        # than other group to get a positive score.
        # Tune this: higher = stricter separation, lower = more keywords survive
        OVERLAP_PENALTY = 1.5

        scores = {
            word: target_freq.get(word, 0) - (OVERLAP_PENALTY * other_freq.get(word, 0))
            for word in all_candidates
        }

        # Step 6: Rank, filter, clean
        sorted_words = sorted(scores, key=scores.get, reverse=True)
        positive_score_words = [w for w in sorted_words if scores[w] > 0]
        candidate_pool = positive_score_words if positive_score_words else sorted_words
        top_candidates = candidate_pool[: top_n * 4]

        cleaned = _clean_keyword_candidates(top_candidates, max_out=top_n, aggressive=True)
        if not cleaned:
            cleaned = _clean_keyword_candidates(top_candidates, max_out=top_n, aggressive=False)
        if not cleaned:
            cleaned = _get_frequent_keywords(target_reviews, top_n)

        return cleaned if cleaned else ["keywords unavailable"]

    except Exception as e:
        print(f"Exclusive Keywords Error: {e}")
        return _get_frequent_keywords(target_reviews, top_n)


def _extract_topics_from_reviews(reviews, embeddings=None, top_words=6):
    """
    BERTopic topic extraction — used for OVERALL topics only.
    Multilingual embeddings passed in so Tagalog/Taglish clusters properly.
    """
    if not reviews:
        return {"General Keywords": ["No data available"]}

    n_reviews = len(reviews)
    if n_reviews < 4:
        # Don't return any topics if there are too few reviews (noise prevention)
        return {}

    try:
        if n_reviews <= 6:
            min_size = 2
        elif n_reviews <= 20:
            min_size = max(2, n_reviews // 6)
        else:
            min_size = max(4, min(n_reviews // 8, 18))

        v_model = _build_count_vectorizer(n_reviews)

        model = BERTopic(
            embedding_model=embed_model,   # multilingual model
            vectorizer_model=v_model,
            min_topic_size=min_size,
            top_n_words=max(20, top_words * 3),
            verbose=False,
        )

        if embeddings is not None:
            topics, probs = model.fit_transform(reviews, embeddings=embeddings)
        else:
            topics, probs = model.fit_transform(reviews)

        topic_info = model.get_topic_info()
        topics_dict = {}

        if hasattr(topic_info, "Topic"):
            for topic_id in topic_info.Topic:
                if topic_id == -1:
                    continue
                words = model.get_topic(topic_id)
                if words:
                    raw = [w[0] for w in words[: top_words * 4]]
                    cleaned = _clean_keyword_candidates(raw, max_out=top_words, aggressive=True)
                    if not cleaned:
                        cleaned = _clean_keyword_candidates(raw, max_out=top_words, aggressive=False)
                    if cleaned:
                        topics_dict[f"Topic {topic_id}"] = cleaned

        if not topics_dict:
            topics_dict["Frequent Mentions"] = _get_frequent_keywords(reviews, top_words)

        return topics_dict

    except Exception as e:
        print(f"BERTopic System Note: {e}")
        return {"Related Keywords": _get_frequent_keywords(reviews, top_words)}


def keywords_as_ui_list(reviews, top_n=7):
    """Last-resort keywords for API when BERTopic yields no tokens."""
    words = _get_frequent_keywords(reviews, top_n)
    out = []
    for i, w in enumerate(words[:top_n]):
        ws = str(w).strip()
        if ws and len(ws) > 2:
            out.append({"text": ws, "count": max(4, 14 - i * 2)})
    return out


# ---------------------------------------------------
# PUBLIC FUNCTION (MAIN NLP FEATURE)
# ---------------------------------------------------

def generate_review_topics(reviews, sentiments=None):
    """
    MAIN INTERFACE: Generates sentiment-aware topics from product reviews.

    Pipeline:
      1. Multilingual embeddings (paraphrase-multilingual-MiniLM-L12-v2)
         Computed ONCE for all reviews. Handles Tagalog/Taglish natively.

      2. Overall topics → BERTopic
         Best for clustering large mixed corpora into named topic groups.

      3. Positive/Negative topics → KeyBERT + Exclusivity Scoring + Concern Grouping
         KeyBERT uses multilingual embeddings to extract the most relevant
         phrases per sentiment group. Exclusivity scoring then penalizes
         words shared between groups — no more topic bleed-over.
         Concern grouping maps raw keywords to human-readable concern labels.
    """
    print(f"Analyzing topics for {len(reviews)} reviews...")

    # Step 1: Encode all reviews once with multilingual model
    if len(reviews) >= 2:
        print(f"  Encoding with: {EMBEDDING_MODEL_NAME}")
        all_embeddings = embed_model.encode(reviews, show_progress_bar=False)
    else:
        all_embeddings = None

    # Step 2: Overall topics via BERTopic
    overall_topics = _extract_topics_from_reviews(reviews, embeddings=all_embeddings)

    if sentiments is None:
        return {
            "overall_topics": overall_topics,
            "positive_topics": {},
            "negative_topics": {}
        }

    # Step 3: Split by sentiment
    pos_indices = [i for i, s in enumerate(sentiments) if str(s).lower() == "positive"]
    neg_indices = [i for i, s in enumerate(sentiments) if str(s).lower() == "negative"]

    pos_revs = [reviews[i] for i in pos_indices]
    neg_revs = [reviews[i] for i in neg_indices]

    print(f"  Positive reviews: {len(pos_revs)} | Negative reviews: {len(neg_revs)}")

    # Step 4: KeyBERT + exclusive scoring + concern grouping per group
    # Guard: only extract topics if there are enough reviews (at least 4).
    # This prevents nonsensical/noisy tags from appearing when data is scarce.
    MIN_REVIEWS_THRESHOLD = 4

    if len(pos_revs) >= MIN_REVIEWS_THRESHOLD:
        raw_pos_keywords = _get_exclusive_keywords(
            target_reviews=pos_revs,
            other_reviews=neg_revs,
            top_n=6,
        )
        grouped_pos = group_keywords_to_concerns(raw_pos_keywords)
        positive_topics = {"Positive Highlights": grouped_pos} if grouped_pos else {}
    else:
        print(f"  Too few positive reviews ({len(pos_revs)}) — skipping positive topic extraction.")
        positive_topics = {}

    if len(neg_revs) >= MIN_REVIEWS_THRESHOLD:
        raw_neg_keywords = _get_exclusive_keywords(
            target_reviews=neg_revs,
            other_reviews=pos_revs,
            top_n=6,
        )
        grouped_neg = group_keywords_to_concerns(raw_neg_keywords)
        negative_topics = {"Negative Concerns": grouped_neg} if grouped_neg else {}
    else:
        print(f"  Too few negative reviews ({len(neg_revs)}) — skipping negative topic extraction.")
        negative_topics = {}

    return {
        "overall_topics": overall_topics,
        "positive_topics": positive_topics,
        "negative_topics": negative_topics,
    }