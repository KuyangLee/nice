
import bert_topic
import sys

reviews = [
    "Maayos naman ang product, mabilis dumating.",
    "Maganda ang quality, sulit sa presyo.",
    "Mabilis ang delivery, maayos ang pagkabalot.",
    "Good quality product, will order again.",
    "Very satisfied with my purchase.",
    "The item is in good condition.",
    "Sulit ang bayad dito, recommend ko ito.",
    "Excellent service and fast shipping."
]

sentiments = ["Positive"] * len(reviews)

print("Testing Improved BERTopic...")
try:
    result = bert_topic.generate_review_topics(reviews, sentiments)
    print("SUCCESS! Result keys:", result.keys())
    print("Overall Topics:", result['overall_topics'])
    
    # Test with very few reviews to trigger fallback
    small_revs = ["Bad items.", "Worst purchase ever."]
    small_sents = ["Negative", "Negative"]
    print("\nTesting small dataset fallback...")
    small_result = bert_topic.generate_review_topics(small_revs, small_sents)
    print("Small Result Negative Topics:", small_result['negative_topics'])
    
except Exception as e:
    print("ERROR:", e)
    import traceback
    traceback.print_exc()
