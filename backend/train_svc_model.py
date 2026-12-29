"""Train and save the repository's TF-IDF + Linear SVM sentiment classifier
(adapted from sentiment-analysis-on-imdb-movie-reviews.ipynb) using the full
IMDB 50k dataset loaded via tf.keras.datasets.imdb (same loader as clg_project.ipynb).

Produces:
  - backend/svc_model.joblib   (bundle: vectorizer, linear_svc, calibrator)
  - backend/svc_metadata.json  (exact evaluation metrics on the 25k held-out test set)
"""
from __future__ import annotations

import json
import time
from pathlib import Path

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
)
from sklearn.model_selection import train_test_split
from sklearn.svm import LinearSVC
from tensorflow.keras.datasets import imdb

OUT_DIR = Path(__file__).resolve().parent


def decode_review(encoded_review: list[int], reverse_index: dict[int, str]) -> str:
    """Decode Keras IMDB integer sequence back to raw English text."""
    # Indices 0=PAD, 1=START, 2=OOV, 3=UNUSED; real words start at index 4 -> word_index + 3
    return " ".join(reverse_index.get(idx - 3, "") for idx in encoded_review if idx >= 4)


def main() -> None:
    t0 = time.perf_counter()
    print("Loading IMDB dataset via tf.keras.datasets.imdb...")
    (x_train_raw, y_train_raw), (x_test_raw, y_test_raw) = imdb.load_data()
    word_index = imdb.get_word_index()
    reverse_index = {v: k for k, v in word_index.items()}

    train_texts = [decode_review(r, reverse_index) for r in x_train_raw]
    test_texts = [decode_review(r, reverse_index) for r in x_test_raw]
    y_train_all = np.asarray(y_train_raw, dtype=int)
    y_test = np.asarray(y_test_raw, dtype=int)

    # Hold out 10% validation split strictly for Platt probability calibration (matches clg_project.ipynb)
    tr_texts, val_texts, y_tr, y_val = train_test_split(
        train_texts,
        y_train_all,
        test_size=0.10,
        stratify=y_train_all,
        random_state=42,
    )

    print(f"Vectorizing {len(tr_texts)} training reviews with TF-IDF (stop_words='english')...")
    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 2),
        max_features=35000,
        sublinear_tf=True,
    )
    x_tr_vec = vectorizer.fit_transform(tr_texts)
    x_val_vec = vectorizer.transform(val_texts)
    x_test_vec = vectorizer.transform(test_texts)

    print("Training Linear SVM (C=1.0, exact linear kernel counterpart of SVC(C=1, kernel='linear'))...")
    svc = LinearSVC(C=1.0, max_iter=5000, random_state=42)
    svc.fit(x_tr_vec, y_tr)

    # Calibrate SVM decision scores -> smooth probabilities using validation split
    val_scores = svc.decision_function(x_val_vec).reshape(-1, 1)
    calibrator = LogisticRegression()
    calibrator.fit(val_scores, y_val)

    # Evaluate on the completely unseen 25,000-review test set
    test_scores = svc.decision_function(x_test_vec)
    y_pred = (test_scores >= 0.0).astype(int)
    acc = float(accuracy_score(y_test, y_pred))
    f1_neg, f1_pos = [float(x) for x in f1_score(y_test, y_pred, average=None)]
    report = classification_report(
        y_test,
        y_pred,
        target_names=["negative", "positive"],
        output_dict=True,
    )
    cm = confusion_matrix(y_test, y_pred, labels=[1, 0]).tolist()  # [[TP, FN], [FP, TN]]

    bundle = {
        "vectorizer": vectorizer,
        "svc": svc,
        "calibrator": calibrator,
    }
    model_path = OUT_DIR / "svc_model.joblib"
    joblib.dump(bundle, model_path, compress=3)

    elapsed = round(time.perf_counter() - t0, 2)
    metadata = {
        "model_name": "TF-IDF + Linear SVM (Platt Calibrated)",
        "algorithm": "LinearSVC(C=1.0) + TfidfVectorizer(stop_words='english', ngram_range=(1, 2))",
        "source_notebook": "sentiment-analysis-on-imdb-movie-reviews.ipynb",
        "dataset": "IMDB Movie Reviews (tf.keras.datasets.imdb, 50,000 reviews)",
        "train_samples": len(tr_texts),
        "val_samples": len(val_texts),
        "test_samples": len(test_texts),
        "vocabulary_size": len(vectorizer.vocabulary_),
        "test_accuracy": round(acc, 4),
        "f1_positive": round(f1_pos, 4),
        "f1_negative": round(f1_neg, 4),
        "precision_positive": round(float(report["positive"]["precision"]), 4),
        "recall_positive": round(float(report["positive"]["recall"]), 4),
        "precision_negative": round(float(report["negative"]["precision"]), 4),
        "recall_negative": round(float(report["negative"]["recall"]), 4),
        "confusion_matrix": cm,
        "training_seconds": elapsed,
        "supports_highlights": True,
    }
    meta_path = OUT_DIR / "svc_metadata.json"
    meta_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    print(f"\nSaved model -> {model_path} ({model_path.stat().st_size / 1e6:.2f} MB)")
    print(f"Saved metrics -> {meta_path}")
    print(f"Test accuracy: {acc:.4f} | F1(pos): {f1_pos:.4f} | F1(neg): {f1_neg:.4f} | Time: {elapsed}s")


if __name__ == "__main__":
    main()
