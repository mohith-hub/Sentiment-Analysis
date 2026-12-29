# CineSense — Movie Review Sentiment Analysis

Modern cinematic full-stack web application built on top of this repository's Movie Review Sentiment Analysis ML/NLP pipeline.

## Architecture

- **`backend/`** — Flask + CORS REST API wrapping:
  1. `backend/movie_sentiment_model.keras` (**Universal Sentence Encoder v4** from `clg_project.ipynb`, auto-loaded first when present).
  2. `backend/svc_model.joblib` (**TF-IDF + Linear SVM** adapted from `sentiment-analysis-on-imdb-movie-reviews.ipynb`, trained on 22,500 IMDB reviews, **87.83%** held-out accuracy on 25,000 test reviews, with **exact per-word influence weights**).
- **`frontend/`** — React 18 + Vite + Tailwind CSS + Framer Motion + Recharts + Lucide icons.
- **`Movie-Recommendation-System-main/`** — Separate Streamlit movie recommender app (`main.py`).

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server & active model status |
| `GET` | `/api/model-info` | Active model metadata, pipeline steps, and notebook benchmarks |
| `POST` | `/api/predict` | Single review JSON `{ "text": "..." }` → sentiment, confidence, probabilities, word highlights |
| `POST` | `/api/predict/batch` | Multipart CSV upload (`file`) or JSON `{ "reviews": [...] }` (max 500 rows) |

## Quick Start (Windows PowerShell)

### 1. Backend Setup & Run
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Optional: re-train the TF-IDF + Linear SVM model (already saved as svc_model.joblib)
python train_svc_model.py

# Start Flask API on http://127.0.0.1:5000
python app.py
```

### 2. Frontend Setup & Run
Open a second PowerShell terminal:
```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. Vite proxies `/api/*` requests directly to `http://127.0.0.1:5000` (configured in `frontend/.env` and `frontend/vite.config.js`).

### Using Your Trained Keras USE Model
If you fix Cell 15 of `clg_project.ipynb` (remove the re-initialization before `model.save(...)`) and copy the trained `movie_sentiment_model.keras` file into `backend/`, the Flask API will automatically load it on startup ahead of the Linear SVM model.
