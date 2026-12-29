"""Flask REST API wrapping the repository's Movie Review Sentiment Analysis models.

Load priority (preserves original model logic without altering notebook code):
  1. backend/movie_sentiment_model.keras (Universal Sentence Encoder v4 from clg_project.ipynb)
  2. backend/svc_model.joblib            (TF-IDF + Linear SVM from sentiment-analysis-on-imdb-movie-reviews.ipynb)
"""
from __future__ import annotations

import csv
import io
import json
import os
import time
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

from movie_lookup import evaluate_watch_verdict, lookup_movie, suggest_movies

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

def _resolve_backend_path(env_name: str, default_name: str) -> Path:
    raw = os.getenv(env_name, "").strip()
    p = Path(raw) if raw else Path(default_name)
    return p if p.is_absolute() else BASE_DIR / p


PORT = int(os.getenv("PORT", "5000"))
KERAS_MODEL_PATH = _resolve_backend_path("MODEL_PATH", "movie_sentiment_model.keras")
SVC_MODEL_PATH = _resolve_backend_path("SVC_MODEL_PATH", "svc_model.joblib")
SVC_META_PATH = BASE_DIR / "svc_metadata.json"
NEUTRAL_LOW = float(os.getenv("NEUTRAL_LOW", "0.40"))
NEUTRAL_HIGH = float(os.getenv("NEUTRAL_HIGH", "0.60"))
MAX_TEXT_LENGTH = int(os.getenv("MAX_TEXT_LENGTH", "10000"))
MAX_BATCH_ROWS = int(os.getenv("MAX_BATCH_ROWS", "500"))

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Global runtime state populated at startup
MODEL_STATE: dict[str, Any] = {
    "loaded": False,
    "kind": None,          # "keras_use" | "tfidf_svm" | None
    "model": None,
    "metadata": None,
    "error": None,
}

# Verified benchmark metrics recorded directly from repository notebooks
NOTEBOOK_BENCHMARKS = [
    {
        "name": "USE v4 + Dense(128)",
        "source": "clg_project.ipynb",
        "accuracy": 0.9016,
        "dataset": "IMDB 50k (Keras)",
        "note": "Peak val accuracy at epoch 2; weights not saved in repo (Cell 15 bug).",
    },
    {
        "name": "GRU (mask_zero=True)",
        "source": "clg_project.ipynb",
        "accuracy": 0.8756,
        "dataset": "IMDB 50k (Keras)",
        "note": "Peak val accuracy at epoch 3 (vocab_size=1000, embed=128).",
    },
    {
        "name": "Linear SVC (TF-IDF)",
        "source": "sentiment-analysis-on-imdb-movie-reviews.ipynb",
        "accuracy": 0.8409,
        "dataset": "IMDB CSV (2k bal.)",
        "note": "Best classical model (C=1, kernel='linear', GridSearchCV 5-fold).",
    },
    {
        "name": "Logistic Regression",
        "source": "sentiment-analysis-on-imdb-movie-reviews.ipynb",
        "accuracy": 0.8303,
        "dataset": "IMDB CSV (2k bal.)",
        "note": "TF-IDF baseline with stop_words='english'.",
    },
    {
        "name": "Decision Tree",
        "source": "sentiment-analysis-on-imdb-movie-reviews.ipynb",
        "accuracy": 0.6515,
        "dataset": "IMDB CSV (2k bal.)",
        "note": "Unpruned default DecisionTreeClassifier.",
    },
    {
        "name": "Gaussian Naive Bayes",
        "source": "sentiment-analysis-on-imdb-movie-reviews.ipynb",
        "accuracy": 0.6348,
        "dataset": "IMDB CSV (2k bal.)",
        "note": "Dense TF-IDF input.",
    },
]

# Training curve read from clg_project.ipynb Cell 14 stdout
USE_TRAINING_CURVE = [
    {"epoch": 1, "train_acc": 0.8793, "val_acc": 0.8868, "val_loss": 0.2757},
    {"epoch": 2, "train_acc": 0.9930, "val_acc": 0.9016, "val_loss": 0.3109},
    {"epoch": 3, "train_acc": 0.9997, "val_acc": 0.8964, "val_loss": 0.4055},
    {"epoch": 4, "train_acc": 1.0000, "val_acc": 0.8964, "val_loss": 0.4426},
    {"epoch": 5, "train_acc": 1.0000, "val_acc": 0.8968, "val_loss": 0.4725},
    {"epoch": 6, "train_acc": 1.0000, "val_acc": 0.8968, "val_loss": 0.5265},
    {"epoch": 7, "train_acc": 1.0000, "val_acc": 0.8948, "val_loss": 0.5839},
    {"epoch": 8, "train_acc": 1.0000, "val_acc": 0.8936, "val_loss": 0.6431},
    {"epoch": 9, "train_acc": 1.0000, "val_acc": 0.8952, "val_loss": 0.6714},
    {"epoch": 10, "train_acc": 1.0000, "val_acc": 0.8920, "val_loss": 0.7241},
]


def load_models() -> None:
    """Load the Keras USE model if present, otherwise load the TF-IDF + Linear SVM model."""
    # 1. Primary path: Universal Sentence Encoder v4 Keras model from clg_project.ipynb
    if KERAS_MODEL_PATH.is_file() and KERAS_MODEL_PATH.stat().st_size > 0:
        try:
            import tensorflow as tf
            import tensorflow_hub as hub

            class USELayer(tf.keras.layers.Layer):
                def __init__(self, **kwargs):
                    super().__init__(**kwargs)
                    self.use_layer = hub.KerasLayer(
                        "https://tfhub.dev/google/universal-sentence-encoder/4",
                        trainable=True,
                        name="USE_embedding",
                    )

                def call(self, inputs):
                    return self.use_layer(inputs)

            keras_model = tf.keras.models.load_model(
                str(KERAS_MODEL_PATH),
                custom_objects={"USELayer": USELayer},
            )
            MODEL_STATE.update(
                {
                    "loaded": True,
                    "kind": "keras_use",
                    "model": keras_model,
                    "metadata": {
                        "model_name": "Universal Sentence Encoder v4 + Dense Classifier",
                        "algorithm": "USE v4 (TF Hub, trainable=True) -> Dense(128, relu) -> Dense(1, sigmoid)",
                        "source_notebook": "clg_project.ipynb",
                        "dataset": "IMDB Movie Reviews (tf.keras.datasets.imdb, 50,000 reviews)",
                        "train_samples": 22500,
                        "val_samples": 2500,
                        "test_samples": 25000,
                        "test_accuracy": 0.9016,
                        "supports_highlights": False,
                    },
                    "error": None,
                }
            )
            print(f"[OK] Loaded Keras USE model from {KERAS_MODEL_PATH}")
            return
        except Exception as exc:
            MODEL_STATE["error"] = f"Failed to load Keras model: {exc}"
            print(f"[WARN] {MODEL_STATE['error']}")

    # 2. Secondary path: TF-IDF + Linear SVM model from sentiment-analysis-on-imdb-movie-reviews.ipynb
    if SVC_MODEL_PATH.is_file() and SVC_MODEL_PATH.stat().st_size > 0:
        try:
            bundle = joblib.load(SVC_MODEL_PATH)
            metadata = None
            if SVC_META_PATH.is_file():
                metadata = json.loads(SVC_META_PATH.read_text(encoding="utf-8"))
            MODEL_STATE.update(
                {
                    "loaded": True,
                    "kind": "tfidf_svm",
                    "model": bundle,
                    "metadata": metadata
                    or {
                        "model_name": "TF-IDF + Linear SVM (Platt Calibrated)",
                        "algorithm": "LinearSVC(C=1.0) + TfidfVectorizer(stop_words='english', ngram_range=(1, 2))",
                        "source_notebook": "sentiment-analysis-on-imdb-movie-reviews.ipynb",
                        "dataset": "IMDB Movie Reviews (50,000 reviews)",
                        "supports_highlights": True,
                    },
                    "error": None,
                }
            )
            print(f"[OK] Loaded TF-IDF + Linear SVM model from {SVC_MODEL_PATH}")
            return
        except Exception as exc:
            MODEL_STATE["error"] = f"Failed to load SVM model: {exc}"
            print(f"[WARN] {MODEL_STATE['error']}")

    if MODEL_STATE["error"] is None:
        MODEL_STATE["error"] = (
            "No trained model file found in backend/. "
            "Place movie_sentiment_model.keras or run `python backend/train_svc_model.py`."
        )
    print(f"[ERROR] {MODEL_STATE['error']}")


def map_sentiment(prob_positive: float) -> tuple[str, float]:
    """Map binary P(Positive) sigmoid/calibrated probability into Positive/Neutral/Negative."""
    if prob_positive > NEUTRAL_HIGH:
        return "Positive", prob_positive
    if prob_positive < NEUTRAL_LOW:
        return "Negative", 1.0 - prob_positive
    return "Neutral", max(prob_positive, 1.0 - prob_positive)


def extract_svm_highlights(
    bundle: dict[str, Any], vec_row: Any, limit: int = 12
) -> list[dict[str, Any]]:
    """Compute exact per-term contributions (tfidf_value * svm_coef) for a single review."""
    vectorizer = bundle["vectorizer"]
    svc = bundle["svc"]
    coef = svc.coef_[0]
    feature_names = vectorizer.get_feature_names_out()

    indices = vec_row.indices
    data = vec_row.data
    contributions = []
    for idx, val in zip(indices, data):
        impact = float(val * coef[idx])
        if abs(impact) < 1e-4:
            continue
        contributions.append(
            {
                "word": str(feature_names[idx]),
                "impact": round(impact, 4),
            }
        )

    contributions.sort(key=lambda item: abs(item["impact"]), reverse=True)
    top = contributions[:limit]
    if not top:
        return []

    max_abs = max(abs(item["impact"]) for item in top) or 1.0
    for item in top:
        item["normalized"] = round(item["impact"] / max_abs, 3)
        item["direction"] = "positive" if item["impact"] >= 0 else "negative"
    return top


def predict_texts(texts: list[str], include_highlights: bool = True) -> list[dict[str, Any]]:
    """Run batch inference through whichever model is currently loaded."""
    if not MODEL_STATE["loaded"]:
        raise RuntimeError(MODEL_STATE["error"] or "Model is not loaded.")

    kind = MODEL_STATE["kind"]
    model = MODEL_STATE["model"]
    results: list[dict[str, Any]] = []

    if kind == "keras_use":
        probs = model.predict(texts, verbose=0).reshape(-1)
        for p in probs:
            prob_pos = float(np.clip(p, 0.0, 1.0))
            label, confidence = map_sentiment(prob_pos)
            results.append(
                {
                    "sentiment": label,
                    "confidence": round(confidence, 4),
                    "probabilities": {
                        "positive": round(prob_pos, 4),
                        "negative": round(1.0 - prob_pos, 4),
                    },
                    "word_highlights": [],
                }
            )
        return results

    # TF-IDF + Linear SVM
    vectorizer = model["vectorizer"]
    svc = model["svc"]
    calibrator = model["calibrator"]

    x_vec = vectorizer.transform(texts)
    raw_scores = svc.decision_function(x_vec).reshape(-1, 1)
    probs_pos = calibrator.predict_proba(raw_scores)[:, 1]

    for row_idx, prob_pos_val in enumerate(probs_pos):
        prob_pos = float(np.clip(prob_pos_val, 0.0, 1.0))
        label, confidence = map_sentiment(prob_pos)
        highlights = (
            extract_svm_highlights(model, x_vec[row_idx])
            if include_highlights
            else []
        )
        results.append(
            {
                "sentiment": label,
                "confidence": round(confidence, 4),
                "probabilities": {
                    "positive": round(prob_pos, 4),
                    "negative": round(1.0 - prob_pos, 4),
                },
                "word_highlights": highlights,
            }
        )
    return results


@app.get("/api/health")
def health():
    meta = MODEL_STATE["metadata"] or {}
    return jsonify(
        {
            "status": "ok" if MODEL_STATE["loaded"] else "degraded",
            "model_loaded": MODEL_STATE["loaded"],
            "model_kind": MODEL_STATE["kind"],
            "model_name": meta.get("model_name"),
            "supports_highlights": bool(meta.get("supports_highlights", False)),
            "neutral_band": [NEUTRAL_LOW, NEUTRAL_HIGH],
            "omdb_configured": bool(os.getenv("OMDB_API_KEY", "").strip()),
            "llm_configured": bool(os.getenv("GEMINI_API_KEY", "").strip()),
            "error": MODEL_STATE["error"],
        }
    )


@app.get("/api/movie/suggest")
def movie_suggest():
    """Return popularity-ranked movie suggestions + inline next-word prediction."""
    query = request.args.get("q", "").strip()
    if not query:
        return jsonify({"suggestions": [], "prediction": None, "llm_used": False})
    data, err, status = suggest_movies(query, limit=6)
    if err:
        return jsonify({"error": err, "suggestions": [], "prediction": None, "llm_used": False}), status
    return jsonify(data)


@app.get("/api/movie/search")
def movie_search():
    """Search a movie by title or exact imdb_id via OMDb + Wikipedia and score its critical reception."""
    query = request.args.get("q", "").strip()
    imdb_id = request.args.get("imdb_id", "").strip()
    if not query and not imdb_id:
        return jsonify({"error": "Please enter a movie name to search."}), 400

    t0 = time.perf_counter()
    movie, err, status = lookup_movie(query, imdb_id=imdb_id or None)
    if err or movie is None:
        return jsonify({"error": err or "Movie lookup failed."}), status

    reception_text = movie.pop("reception_text", "") or ""
    reception_sentiment = None
    ml_prob_pos = None

    if reception_text and MODEL_STATE["loaded"]:
        try:
            pred = predict_texts([reception_text], include_highlights=True)[0]
            ml_prob_pos = pred["probabilities"]["positive"]
            reception_sentiment = {
                **pred,
                "source": "Wikipedia Critical Reception",
                "excerpt": reception_text[:420] + ("…" if len(reception_text) > 420 else ""),
            }
        except Exception:
            reception_sentiment = None

    ratings = movie.get("ratings", {})
    watch_verdict = evaluate_watch_verdict(
        imdb_rating=ratings.get("imdb"),
        rt_pct=ratings.get("rotten_tomatoes_pct"),
        metascore=ratings.get("metascore"),
        ml_prob_positive=ml_prob_pos,
    )

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
    return jsonify(
        {
            **movie,
            "watch_verdict": watch_verdict,
            "reception_sentiment": reception_sentiment,
            "processing_ms": elapsed_ms,
        }
    )


@app.get("/api/model-info")
def model_info():
    active = MODEL_STATE["metadata"] or {}
    kind = MODEL_STATE["kind"]

    if kind == "keras_use":
        pipeline_steps = [
            {
                "title": "Raw Review",
                "detail": "Accepts uncleaned English movie review text as a tf.string tensor.",
            },
            {
                "title": "USE Preprocessing",
                "detail": "Universal Sentence Encoder v4 internally tokenizes and normalizes sentences.",
            },
            {
                "title": "512-D Embedding",
                "detail": "Encodes semantic meaning into a dense 512-dimensional vector.",
            },
            {
                "title": "Dense Network",
                "detail": "Dense(128, ReLU) -> Dense(1, Sigmoid) outputs P(Positive).",
            },
            {
                "title": "Sentiment Label",
                "detail": f"Maps > {NEUTRAL_HIGH:.2f} Positive, < {NEUTRAL_LOW:.2f} Negative, else Neutral.",
            },
        ]
    else:
        pipeline_steps = [
            {
                "title": "Raw Review",
                "detail": "Accepts free-form movie review text (up to 10,000 characters).",
            },
            {
                "title": "Text Cleaning",
                "detail": "Lowercasing, punctuation tokenization, and English stop-word removal.",
            },
            {
                "title": "TF-IDF Vectorizer",
                "detail": "Scores unigrams & bigrams (35k vocab, sublinear TF scaling).",
            },
            {
                "title": "Linear SVM",
                "detail": "LinearSVC(C=1.0) hyperplane margin calibrated to P(Positive).",
            },
            {
                "title": "Sentiment & Words",
                "detail": f"Maps > {NEUTRAL_HIGH:.2f} Positive, < {NEUTRAL_LOW:.2f} Negative, else Neutral + exact word weights.",
            },
        ]

    return jsonify(
        {
            "active_model": active,
            "model_kind": kind,
            "model_loaded": MODEL_STATE["loaded"],
            "neutral_band": [NEUTRAL_LOW, NEUTRAL_HIGH],
            "pipeline_steps": pipeline_steps,
            "benchmarks": NOTEBOOK_BENCHMARKS,
            "use_training_curve": USE_TRAINING_CURVE,
            "tech_stack": [
                "Python 3.10",
                "Flask + CORS",
                "TensorFlow 2.15",
                "Universal Sentence Encoder v4",
                "scikit-learn",
                "TF-IDF + Linear SVM",
                "React 18 + Vite",
                "Tailwind CSS",
                "Framer Motion",
                "Recharts",
            ],
        }
    )


@app.post("/api/predict")
def predict():
    if not MODEL_STATE["loaded"]:
        return (
            jsonify(
                {
                    "error": MODEL_STATE["error"] or "Sentiment model is not loaded.",
                }
            ),
            503,
        )

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Request body must be valid JSON with a 'text' field."}), 400

    text = payload.get("text")
    if not isinstance(text, str):
        return jsonify({"error": "Field 'text' must be a string."}), 400

    cleaned = text.strip()
    if not cleaned:
        return jsonify({"error": "Please enter a movie review before analyzing."}), 400

    if len(cleaned) > MAX_TEXT_LENGTH:
        return (
            jsonify(
                {
                    "error": f"Review exceeds maximum length of {MAX_TEXT_LENGTH:,} characters.",
                }
            ),
            400,
        )

    t0 = time.perf_counter()
    try:
        result = predict_texts([cleaned], include_highlights=True)[0]
    except Exception as exc:
        return jsonify({"error": f"Prediction failed: {exc}"}), 500

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
    meta = MODEL_STATE["metadata"] or {}
    return jsonify(
        {
            **result,
            "model_used": meta.get("model_name", MODEL_STATE["kind"]),
            "processing_ms": elapsed_ms,
            "char_count": len(cleaned),
            "word_count": len(cleaned.split()),
        }
    )


def _detect_review_column(fieldnames: list[str]) -> str | None:
    preferred = ("review", "text", "comment", "content", "feedback", "sentence", "body")
    lower_map = {name.lower().strip(): name for name in fieldnames if name}
    for key in preferred:
        if key in lower_map:
            return lower_map[key]
    return fieldnames[0] if fieldnames else None


@app.post("/api/predict/batch")
def predict_batch():
    if not MODEL_STATE["loaded"]:
        return jsonify({"error": MODEL_STATE["error"] or "Sentiment model is not loaded."}), 503

    reviews: list[str] = []
    source_column = "text"

    if "file" in request.files:
        uploaded = request.files["file"]
        if not uploaded.filename:
            return jsonify({"error": "No CSV file selected."}), 400
        if not uploaded.filename.lower().endswith(".csv"):
            return jsonify({"error": "Please upload a .csv file."}), 400

        try:
            raw_bytes = uploaded.read()
            decoded = raw_bytes.decode("utf-8-sig", errors="replace")
            reader = csv.DictReader(io.StringIO(decoded))
            if not reader.fieldnames:
                return jsonify({"error": "CSV file is empty or missing a header row."}), 400
            col = _detect_review_column(list(reader.fieldnames))
            if not col:
                return jsonify({"error": "Could not detect a review text column in CSV."}), 400
            source_column = col
            for row in reader:
                val = (row.get(col) or "").strip()
                if val:
                    reviews.append(val[:MAX_TEXT_LENGTH])
                if len(reviews) >= MAX_BATCH_ROWS:
                    break
        except Exception as exc:
            return jsonify({"error": f"Failed to parse CSV: {exc}"}), 400
    else:
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict) or not isinstance(payload.get("reviews"), list):
            return (
                jsonify(
                    {
                        "error": "Upload a CSV as form-data field 'file' or send JSON { 'reviews': [...] }.",
                    }
                ),
                400,
            )
        for item in payload["reviews"][:MAX_BATCH_ROWS]:
            if isinstance(item, str) and item.strip():
                reviews.append(item.strip()[:MAX_TEXT_LENGTH])

    if not reviews:
        return jsonify({"error": "No non-empty reviews found to analyze."}), 400

    t0 = time.perf_counter()
    try:
        predictions = predict_texts(reviews, include_highlights=False)
    except Exception as exc:
        return jsonify({"error": f"Batch prediction failed: {exc}"}), 500

    summary = {"Positive": 0, "Negative": 0, "Neutral": 0}
    items = []
    for idx, (text, pred) in enumerate(zip(reviews, predictions), start=1):
        summary[pred["sentiment"]] += 1
        items.append(
            {
                "id": idx,
                "review": text,
                "sentiment": pred["sentiment"],
                "confidence": pred["confidence"],
                "probabilities": pred["probabilities"],
            }
        )

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
    return jsonify(
        {
            "count": len(items),
            "source_column": source_column,
            "summary": summary,
            "results": items,
            "processing_ms": elapsed_ms,
            "truncated_at": MAX_BATCH_ROWS if len(items) == MAX_BATCH_ROWS else None,
        }
    )


load_models()

if __name__ == "__main__":
    host = os.getenv("HOST", "0.0.0.0")
    app.run(host=host, port=PORT, debug=False)
