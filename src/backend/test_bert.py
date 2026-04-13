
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

print("Testing BERTopic...")
try:
    result = bert_topic.generate_review_topics(reviews, sentiments)
    print("Result:", result)
except Exception as e:
    print("FATAL ERROR:", e)
    import traceback
    traceback.print_exc()
