
class SentimentRules:
    """
    Contains all rule-based patterns for sentiment analysis
    Separated from main analyzer for better organization
    """
    
    NEGATION_PATTERNS = {
        'hindi': r'\b(hindi|di)\s+(\w+)',
        'wala': r'\b(wala|walang)\s+(\w+)',
        'ayaw': r'\b(ayaw|ayoko)\s+(\w+)',
        'not': r"\b(not|no|never|don'?t|doesn'?t|didn'?t)\s+(\w+)",
        'cant': r"\b(can'?t|couldn'?t|won'?t|wouldn'?t)\s+(\w+)",
        'isnt': r"\b(isn'?t|wasn'?t|aren'?t|weren'?t)\s+(\w+)",
    }
    
    DAMAGE_KEYWORDS = {
        'gasgas', 'scratched', 'scratch', 'scratches',
        'used', 'ginamit', 'second hand', 'secondhand',
        'luma', 'old', 'defect', 'defective', 'sira', 'broken',
        'damage', 'damaged', 'dents', 'cracks', 'bulok'
    }
    
    NEGATIVE_INTENSIFIERS = {
        'napaka', 'sobrang', 'grabe ang', 'super',
        'very', 'extremely', 'really', 'too'
    }
    
    POSITIVE_INTENSIFIERS = {
        'napaka', 'sobrang', 'grabe ang', 'super',
        'very', 'extremely', 'really', 'so'
    }
    
    QUANTITY_PHRASES = {
        'ang daming', 'maraming', 'puno ng', 'dami ng',
        'sobrang dami', 'lots of', 'many', 'full of'
    }
    
    POSITIVE_KEYWORDS = {
        'ganda', 'maganda', 'goods', 'sulit', 'perfect',
        'excellent', 'amazing', 'great', 'love', 'panalo',
        'ayos', 'satisfied', 'worth it', 'walang problema',
        'walang issue', 'legit', 'solid', 'petmalu', 'lupet',
        'satisfied', 'recommend', 'satisfy', 'quality', 'affordable',
        'thanks', 'magaling', 'mabuti', 'nice', 'good', 'fast',
        'mabilis', 'maayos', 'sealed', 'well sealed', 'immediately',
        'friendly', 'recommend', 'will order again', 'second time',
        'thank', 'salamat', 'salute', 'masarap', 'malinis', 'cozy',
        'mataas quality', 'durable', 'user-friendly', 'responsive',
        'touching', 'inspiring', 'helpful', 'polite', 'mabilis service',
        'long-lasting', 'reliable', 'impressive', 'high-quality',
        'worth the investment', 'perfect fit', 'good battery', 'quality battery'
    }

    # High-confidence positive signals
    PERFORMANCE_PRAISE = [
        r'long-lasting', r'reliable', r'impressive', r'high-quality',
        r'worth\s+the\s+investment', r'perfect\s+fit', r'good\s+battery',
        r'quality\s+battery', r'well\s+packed', r'best\s+buy', r'panalo'
    ]
    
    NEGATIVE_KEYWORDS = {
        'pangit', 'bad', 'poor', 'terrible', 'awful',
        'disappointed', 'disappointing', 'basura', 'baduy',
        'sayang', 'nabigo', 'walang kwenta', 'fake',
        'maalat', 'mabagal', 'madumi', 'maingay', 'sirain',
        'mahal', 'low quality', 'scam', 'crash', 'lag', 'error',
        'confusing', 'boring', 'predictable', 'corny', 'rude',
        'late response', 'bulok'
    }
    
    NEUTRAL_KEYWORDS = {
        'okay lang', 'pwede na', 'ayos lang', 'sakto lang',
        'fair enough', 'decent', 'average', 'standard', 'normal'
    }
    
    CONDITIONAL_NEUTRAL = [
        r'may\s+(gasgas|scratches?|damage)\s+(pero|but)\s+(okay|working|ayos)',
        r'(okay|working|ayos)\s+(pero|but)\s+may\s+(gasgas|scratches?|damage)',
        r'not\s+perfect\s+(pero|but)\s+(okay|acceptable|pwede)',
    ]
    
    @classmethod
    def get_all_patterns(cls):
        """Get all patterns as a dictionary"""
        return {
            'negation_patterns': cls.NEGATION_PATTERNS,
            'damage_keywords': cls.DAMAGE_KEYWORDS,
            'negative_intensifiers': cls.NEGATIVE_INTENSIFIERS,
            'positive_intensifiers': cls.POSITIVE_INTENSIFIERS,
            'quantity_phrases': cls.QUANTITY_PHRASES,
            'positive_keywords': cls.POSITIVE_KEYWORDS,
            'negative_keywords': cls.NEGATIVE_KEYWORDS,
            'neutral_keywords': cls.NEUTRAL_KEYWORDS,
            'conditional_neutral': cls.CONDITIONAL_NEUTRAL,
            'performance_praise': cls.PERFORMANCE_PRAISE
        }