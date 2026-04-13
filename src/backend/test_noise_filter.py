
import bert_topic
import sys

# Test dataset with lots of noise
reviews = [
    "It is good but I didn't expect it to be this way.",
    "Actually it is nice or maybe not, but or so it goes.",
    "Product is even better than expected, even if it is late.",
    "Just received it, actually it's okay."
]
sentiments = ["Positive", "Negative", "Positive", "Neutral"]

print("Testing Noise Filtering...")
result = bert_topic.generate_review_topics(reviews, sentiments)

noise_words = ['but', 'or', 'didn', 'even', 'actually', 'just']

all_keywords = []
for t in result['overall_topics'].values():
    all_keywords.extend(t)

found_noise = [w for w in all_keywords if any(nw in w.split() for nw in noise_words)]

if found_noise:
    print(f"FAILED! Found noise: {found_noise}")
else:
    print("SUCCESS! No grammar noise found in keywords.")

print("\nKeywords extracted:", all_keywords)
