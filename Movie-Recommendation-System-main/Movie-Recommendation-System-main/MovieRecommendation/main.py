from pathlib import Path
import difflib
import streamlit as st
import pandas as pd

# Resolve pickle paths relative to this script so it works from any working directory
BASE_DIR = Path(__file__).resolve().parent
MOVIES_PATH = BASE_DIR / "movies.pkl"
SIMILARITY_PATH = BASE_DIR / "similarity.pkl"

movies = pd.read_pickle(MOVIES_PATH).reset_index(drop=True)
similarity = pd.read_pickle(SIMILARITY_PATH)


def recommend(movie_name: str):
    query = movie_name.strip()
    if not query:
        return None, "Please enter a movie name."

    titles = movies["title"].astype(str).tolist()
    lower_map = {t.lower(): idx for idx, t in enumerate(titles)}

    if query.lower() in lower_map:
        matched_title = titles[lower_map[query.lower()]]
        idx = lower_map[query.lower()]
    else:
        close_matches = difflib.get_close_matches(query, titles, n=1, cutoff=0.5)
        if not close_matches:
            return None, "Movie not found. Please check spelling or pick from the list."
        matched_title = close_matches[0]
        idx = lower_map[matched_title.lower()]

    distances = list(enumerate(similarity[idx]))
    distances = sorted(distances, key=lambda x: x[1], reverse=True)
    recommended = [
        (movies.iloc[i]["title"], float(score))
        for i, score in distances
        if i != idx
    ][:5]
    return matched_title, recommended


# Streamlit UI
st.set_page_config(page_title="Movie Recommendation System", page_icon="🎬")
st.title("🎬 Movie Recommendation System")
st.write("Type or select your favorite movie and get content-based recommendations!")
st.caption(
    f"Loaded {len(movies)} movies from local sample data (`movies.pkl` / `similarity.pkl`). "
    "Replace with outputs from the full `movies.csv` dataset whenever ready."
)

# Movie input
movie_input = st.text_input("Enter a movie name:", placeholder="e.g., Inception")

if st.button("Recommend"):
    matched_title, result = recommend(movie_input)
    if isinstance(result, str):
        st.error(result)
    else:
        if matched_title.lower() != movie_input.strip().lower():
            st.info(f"Showing closest match: **{matched_title}**")
        st.success(f"Because you liked **{matched_title}**, we recommend:")
        for rank, (title, score) in enumerate(result, start=1):
            st.write(f"{rank}. **{title}** (similarity: {score:.2f})")

with st.expander("Browse available movies"):
    st.write(", ".join(sorted(movies["title"].astype(str).tolist())))
