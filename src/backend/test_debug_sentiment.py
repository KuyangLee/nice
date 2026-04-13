
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import os
import sys

# Mocking the classes needed for testing
# We'll import them from api.py directly if possible, or just mock the logic
# Actually, it's easier to just call the API if it's running, or run the logic in a script.

# Path to model
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "sentiview")

print(f"Loading model from {MODEL_DIR}...")
tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
device = torch.device("cpu")
model.to(device)
model.eval()

# We need the HybridAnalyzer logic
from api import HybridSentimentAnalyzer

analyzer = HybridSentimentAnalyzer(model, tokenizer, device)

text = "My second time ordering because I was satisfied on the first order. Good quality boxer briefs and very affordable. Thanks inspi and rider"

result = analyzer.predict(text, return_details=True)
print("\n--- RESULTS ---")
print(f"Final Sentiment: {result['sentiment']}")
print(f"Source: {result['source']}")
print(f"Reason: {result['reason']}")
print(f"Model Prediction: {result['model_prediction']['sentiment']} (Conf: {result['model_prediction']['confidence']:.2f})")
print(f"Rules Breakdown: {result.get('source', 'N/A')}")
