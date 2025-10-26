import pickle
import os

# Path to your model file
MODEL_PATH = os.path.join(os.path.dirname(__file__), "karllonganisa.pkl")

# Load your trained model
with open(MODEL_PATH, "rb") as f:
    model = pickle.load(f)

def predict_sentiment(text):
    """Predict the sentiment (positive, negative, neutral) for a given text."""
    prediction = model.predict([text])[0]
    return prediction
