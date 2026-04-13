
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import os
import sys
from api import HybridSentimentAnalyzer

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "sentiview")

tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
device = torch.device("cpu")
model.to(device)
model.eval()

analyzer = HybridSentimentAnalyzer(model, tokenizer, device)

tests = [
    "Fast delivery, no damages, good quality, friendly driver. I will order again next time. Thank you seller!",
    "Shipped immediately. The package is well sealed and the item was in good condition. Thank you seller and courier!"
]

for i, text in enumerate(tests):
    print(f"\n--- TEST {i+1} ---")
    result = analyzer.predict(text, return_details=True)
    print(f"Text: {text}")
    print(f"Final: {result['sentiment']}")
    print(f"Source: {result['source']}")
    print(f"Reason: {result['reason']}")
    print(f"Model: {result['model_prediction']['sentiment']} ({result['model_prediction']['confidence']:.2f})")
    print(f"Negation Detected: {analyzer.detect_negation(text)}")
    damage = analyzer.detect_damage_context(text)
    print(f"Damage Context: {damage['has_damage']} ({damage['intensity']})")
