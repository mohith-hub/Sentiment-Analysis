"""Movie metadata & critical reception lookup powered by OMDb API + Wikipedia API.

- OMDb supplies poster, year, runtime, rating/certification, IMDb, Rotten Tomatoes,
  Metascore, Director, Actors (lead cast), Genre, and Plot.
- Wikipedia (free, no key) enriches Producer name(s) from the film infobox and
  extracts the Critical Reception section text so the repository's own ML model
  can score audience/critic sentiment directly.
"""
from __future__ import annotations

import difflib
import html
import os
import re
from typing import Any

import requests

OMDB_URL = "https://www.omdbapi.com/"
WIKI_API_URL = "https://en.wikipedia.org/w/api.php"
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"
WIKI_HEADERS = {"User-Agent": "CineSenseMovieAnalyzer/1.0 (local-dev educational project)"}
REQUEST_TIMEOUT = 10
_SUGGEST_CACHE: dict[str, dict[str, Any]] = {}
_POSTER_CACHE: dict[str, dict[str, Any]] = {}

# Curated popularity-ranked catalog (lower index = higher global/Indian popularity).
# Used for instant 1-letter next-word predictions and boosting popular films in OMDb results.
POPULAR_MOVIES: list[tuple[str, str]] = [
    ("The Shawshank Redemption", "1994"),
    ("The Godfather", "1972"),
    ("The Dark Knight", "2008"),
    ("Inception", "2010"),
    ("Interstellar", "2014"),
    ("Avengers: Endgame", "2019"),
    ("Avatar", "2009"),
    ("Titanic", "1997"),
    ("Oppenheimer", "2023"),
    ("Dune: Part Two", "2024"),
    ("Dune", "2021"),
    ("RRR", "2022"),
    ("Baahubali 2: The Conclusion", "2017"),
    ("Baahubali: The Beginning", "2015"),
    ("K.G.F: Chapter 2", "2022"),
    ("K.G.F: Chapter 1", "2018"),
    ("3 Idiots", "2009"),
    ("Dangal", "2016"),
    ("Pushpa: The Rise", "2021"),
    ("Pushpa 2: The Rule", "2024"),
    ("Kalki 2898 AD", "2024"),
    ("Jawan", "2023"),
    ("Pathaan", "2023"),
    ("Animal", "2023"),
    ("Leo", "2023"),
    ("Vikram", "2022"),
    ("Jailer", "2023"),
    ("Kantara", "2022"),
    ("Salaar: Part 1 - Ceasefire", "2023"),
    ("Devara: Part 1", "2024"),
    ("Stree 2", "2024"),
    ("PK", "2014"),
    ("Lagaan", "2001"),
    ("Sholay", "1975"),
    ("Dilwale Dulhania Le Jayenge", "1995"),
    ("Spider-Man: No Way Home", "2021"),
    ("Spider-Man: Into the Spider-Verse", "2018"),
    ("Spider-Man: Across the Spider-Verse", "2023"),
    ("Spider-Man", "2002"),
    ("Spider-Man 2", "2004"),
    ("Spider-Man: Homecoming", "2017"),
    ("The Matrix", "1999"),
    ("Fight Club", "1999"),
    ("Pulp Fiction", "1994"),
    ("Forrest Gump", "1994"),
    ("Gladiator", "2000"),
    ("Joker", "2019"),
    ("Parasite", "2019"),
    ("Avengers: Infinity War", "2018"),
    ("The Avengers", "2012"),
    ("Iron Man", "2008"),
    ("Black Panther", "2018"),
    ("Batman Begins", "2005"),
    ("The Batman", "2022"),
    ("The Prestige", "2006"),
    ("Memento", "2000"),
    ("Tenet", "2020"),
    ("The Wolf of Wall Street", "2013"),
    ("Shutter Island", "2010"),
    ("The Departed", "2006"),
    ("Goodfellas", "1990"),
    ("Se7en", "1995"),
    ("Whiplash", "2014"),
    ("La La Land", "2016"),
    ("Barbie", "2023"),
    ("Frozen", "2013"),
    ("Frozen II", "2019"),
    ("The Lion King", "1994"),
    ("Toy Story", "1995"),
    ("Finding Nemo", "2003"),
    ("Inside Out", "2015"),
    ("Inside Out 2", "2024"),
    ("WALL-E", "2008"),
    ("Coco", "2017"),
    ("Up", "2009"),
    ("Spirited Away", "2001"),
    ("Your Name.", "2016"),
    ("Harry Potter and the Sorcerer's Stone", "2001"),
    ("The Lord of the Rings: The Return of the King", "2003"),
    ("The Lord of the Rings: The Fellowship of the Ring", "2001"),
    ("Star Wars", "1977"),
    ("Jurassic Park", "1993"),
    ("Top Gun: Maverick", "2022"),
    ("Mission: Impossible - Fallout", "2018"),
    ("John Wick", "2014"),
    ("John Wick: Chapter 4", "2023"),
    ("Mad Max: Fury Road", "2015"),
    ("Blade Runner 2049", "2017"),
    ("Arrival", "2016"),
    ("The Martian", "2015"),
    ("Gravity", "2013"),
    ("Ex Machina", "2014"),
    ("Her", "2013"),
    ("Get Out", "2017"),
    ("Everything Everywhere All at Once", "2022"),
    ("Deadpool & Wolverine", "2024"),
    ("Guardians of the Galaxy", "2014"),
    ("Doctor Strange", "2016"),
    ("Thor: Ragnarok", "2017"),
    ("Captain America: Civil War", "2016"),
    ("Black Swan", "2010"),
    ("Gone Girl", "2014"),
    ("No Country for Old Men", "2007"),
    ("There Will Be Blood", "2007"),
    ("Inglourious Basterds", "2009"),
    ("Django Unchained", "2012"),
    ("Once Upon a Time in Hollywood", "2019"),
    ("Kill Bill: Vol. 1", "2003"),
    ("Oldboy", "2003"),
    ("Train to Busan", "2016"),
    ("A Quiet Place", "2018"),
    ("The Conjuring", "2013"),
    ("Zindagi Na Milegi Dobara", "2011"),
    ("Taare Zameen Par", "2007"),
    ("Swades", "2004"),
    ("Drishyam", "2015"),
    ("Andhadhun", "2018"),
    ("Gangs of Wasseypur", "2012"),
    ("Tumbbad", "2018"),
    ("Ratsasan", "2018"),
    ("Super Deluxe", "2019"),
    ("Jersey", "2019"),
    ("Sita Ramam", "2022"),
    ("Eega", "2012"),
    ("Magadheera", "2009"),
    ("Rangasthalam", "2018"),
    ("Arjun Reddy", "2017"),
    ("Chak De! India", "2007"),
    ("Bajrangi Bhaijaan", "2015"),
    ("Yeh Jawaani Hai Deewani", "2013"),
    ("Rockstar", "2011"),
    ("Barfi!", "2012"),
]

POPULAR_RANK: dict[str, int] = {
    title.lower(): idx for idx, (title, _) in enumerate(POPULAR_MOVIES)
}


def _split_people(raw: str | None) -> list[str]:
    if not raw or raw.strip().upper() == "N/A":
        return []
    return [p.strip() for p in raw.split(",") if p.strip() and p.strip().upper() != "N/A"]


def _parse_rating_value(ratings: list[dict[str, str]], source_match: str) -> str | None:
    for item in ratings or []:
        src = (item.get("Source") or "").lower()
        if source_match in src:
            val = (item.get("Value") or "").strip()
            if val and val.upper() != "N/A":
                return val
    return None


def _clean_wikitext_field(raw: str) -> list[str]:
    """Strip common Wikipedia infobox markup and split into clean person names."""
    if not raw:
        return []
    text = re.sub(r"<!--.*?-->", " ", raw, flags=re.S)
    text = re.sub(r"<ref[^>]*>.*?</ref>", " ", text, flags=re.S | re.I)
    text = re.sub(r"<ref[^/>]*/>", " ", text, flags=re.I)
    # Replace wiki links [[Page|Display]] -> Display, [[Page]] -> Page
    text = re.sub(r"\[\[[^\]|]*\|([^\]]+)\]\]", r"\1", text)
    text = re.sub(r"\[\[([^\]]+)\]\]", r"\1", text)
    # Replace list templates markers with newline separators
    text = re.sub(r"\{\{\s*(?:plainlist|unbulleted list|ubl|ublist|hlist|flatlist)\s*\|?", "\n", text, flags=re.I)
    text = re.sub(r"<br\s*/?>", "\n", text, flags=re.I)
    text = re.sub(r"\{\{[^}]*\}\}", " ", text)
    text = text.replace("}}", "\n").replace("|", "\n").replace("*", "\n")
    text = html.unescape(text)
    text = re.sub(r"'{2,}", "", text)

    names: list[str] = []
    for part in re.split(r"[\n,;]+", text):
        cleaned = re.sub(r"\([^)]*\)", "", part).strip(" -–—•·\t\r\n")
        cleaned = re.sub(r"\s+", " ", cleaned)
        if not cleaned or len(cleaned) < 2 or len(cleaned) > 60:
            continue
        if cleaned.lower() in {"film", "uncredited", "co-producer", "executive producer"}:
            continue
        if cleaned not in names:
            names.append(cleaned)
    return names[:8]


def _extract_infobox_field(wikitext: str, field_name: str) -> list[str]:
    """Extract a multi-line parameter from a Wikipedia {{Infobox film}} block."""
    pattern = re.compile(
        rf"^\s*\|\s*{re.escape(field_name)}\s*=\s*(.*?)(?=^\s*\|\s*[a-zA-Z_]+\s*=|^\s*\}}\}})",
        flags=re.I | re.M | re.S,
    )
    match = pattern.search(wikitext)
    if not match:
        return []
    return _clean_wikitext_field(match.group(1))


def _strip_html(raw_html: str) -> str:
    text = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", raw_html, flags=re.S | re.I)
    text = re.sub(r"<sup[^>]*>.*?</sup>", "", text, flags=re.S | re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    text = re.sub(r"\[[^\]]{1,12}\]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def fetch_wikipedia_enrichment(title: str, year: str | None = None) -> dict[str, Any]:
    """Fetch Producer(s), fallback cast/director, Wikipedia URL, and Critical Reception text."""
    result: dict[str, Any] = {
        "url": None,
        "page_title": None,
        "producers": [],
        "directors": [],
        "starring": [],
        "reception_text": "",
    }
    try:
        search_queries = [f"{title} {year} film" if year else f"{title} film", f"{title} film", title]
        page_title = None
        for q in search_queries:
            resp = requests.get(
                WIKI_API_URL,
                params={
                    "action": "query",
                    "list": "search",
                    "srsearch": q,
                    "srlimit": 3,
                    "format": "json",
                },
                headers=WIKI_HEADERS,
                timeout=REQUEST_TIMEOUT,
            )
            if resp.status_code != 200:
                continue
            hits = resp.json().get("query", {}).get("search", [])
            if not hits:
                continue
            # Prefer results explicitly mentioning the title and "film"
            title_lower = title.lower()
            ranked = sorted(
                hits,
                key=lambda h: (
                    title_lower in (h.get("title") or "").lower(),
                    "film" in (h.get("title") or "").lower()
                    or "film" in (h.get("snippet") or "").lower(),
                    bool(year and year in (h.get("snippet") or "")),
                ),
                reverse=True,
            )
            if ranked:
                page_title = ranked[0]["title"]
                break

        if not page_title:
            return result

        result["page_title"] = page_title
        result["url"] = f"https://en.wikipedia.org/wiki/{page_title.replace(' ', '_')}"

        # 1. Fetch infobox wikitext (section 0)
        info_resp = requests.get(
            WIKI_API_URL,
            params={
                "action": "parse",
                "page": page_title,
                "section": 0,
                "prop": "wikitext",
                "redirects": 1,
                "format": "json",
            },
            headers=WIKI_HEADERS,
            timeout=REQUEST_TIMEOUT,
        )
        if info_resp.status_code == 200:
            wikitext = info_resp.json().get("parse", {}).get("wikitext", {}).get("*", "")
            if wikitext:
                result["producers"] = _extract_infobox_field(wikitext, "producer")
                result["directors"] = _extract_infobox_field(wikitext, "director")
                result["starring"] = _extract_infobox_field(wikitext, "starring")

        # 2. Find Reception / Critical response section index
        sec_resp = requests.get(
            WIKI_API_URL,
            params={
                "action": "parse",
                "page": page_title,
                "prop": "sections",
                "redirects": 1,
                "format": "json",
            },
            headers=WIKI_HEADERS,
            timeout=REQUEST_TIMEOUT,
        )
        if sec_resp.status_code == 200:
            sections = sec_resp.json().get("parse", {}).get("sections", [])
            preferred_keywords = ("critical response", "critical reception", "reception", "reviews")
            target_idx = None
            for kw in preferred_keywords:
                for sec in sections:
                    heading = (sec.get("line") or "").lower()
                    if kw in heading:
                        target_idx = sec.get("index")
                        break
                if target_idx is not None:
                    break

            if target_idx is not None:
                rec_resp = requests.get(
                    WIKI_API_URL,
                    params={
                        "action": "parse",
                        "page": page_title,
                        "section": target_idx,
                        "prop": "text",
                        "redirects": 1,
                        "format": "json",
                    },
                    headers=WIKI_HEADERS,
                    timeout=REQUEST_TIMEOUT,
                )
                if rec_resp.status_code == 200:
                    raw_html = rec_resp.json().get("parse", {}).get("text", {}).get("*", "")
                    # Pull only <p> paragraphs to avoid table noise
                    paras = re.findall(r"<p[^>]*>(.*?)</p>", raw_html, flags=re.S | re.I)
                    cleaned_paras = [_strip_html(p) for p in paras]
                    joined = " ".join(p for p in cleaned_paras if len(p) > 40)
                    result["reception_text"] = joined[:2200]
    except Exception:
        # Wikipedia enrichment is best-effort; OMDb response still succeeds cleanly
        return result

    return result


def evaluate_family_friendly(rated: str | None, genres: list[str]) -> dict[str, Any]:
    """Classify whether a movie is suitable for family viewing based on certification + genre."""
    cert = (rated or "").strip().upper()
    genre_set = {g.lower() for g in genres}

    if cert in {"G", "TV-G", "TV-Y", "TV-Y7", "U"}:
        return {
            "is_family_friendly": True,
            "level": "family",
            "label": "Yes — Family Friendly",
            "certificate": cert,
            "reason": f"Rated {cert}; suitable for audiences of all ages.",
        }
    if cert in {"PG", "TV-PG", "U/A", "UA", "UA 7+", "UA 13+"}:
        return {
            "is_family_friendly": True,
            "level": "pg",
            "label": "Mostly Family Friendly (PG)",
            "certificate": cert,
            "reason": f"Rated {cert}; great for families, though younger kids may appreciate parental guidance.",
        }
    if cert in {"PG-13", "TV-14", "UA 16+"}:
        return {
            "is_family_friendly": False,
            "level": "teen",
            "label": "Teen / Parental Guidance",
            "certificate": cert,
            "reason": f"Rated {cert}; best for teens and older viewers due to intense action or mature themes.",
        }
    if cert in {"R", "NC-17", "TV-MA", "A", "18+", "X"}:
        return {
            "is_family_friendly": False,
            "level": "mature",
            "label": "Not a Family Show (18+ / Mature)",
            "certificate": cert,
            "reason": f"Rated {cert}; contains adult themes, violence, or strong language.",
        }

    if genre_set & {"horror", "erotic", "adult"}:
        return {
            "is_family_friendly": False,
            "level": "mature",
            "label": "Likely Not a Family Show",
            "certificate": "Not Rated",
            "reason": "No official certificate listed, but genres suggest mature/intense content.",
        }
    if genre_set & {"family", "animation", "children"}:
        return {
            "is_family_friendly": True,
            "level": "pg",
            "label": "Likely Family Friendly",
            "certificate": "Not Rated",
            "reason": "No official certificate listed, though its genres are typically family-oriented.",
        }
    return {
        "is_family_friendly": None,
        "level": "unknown",
        "label": "Check Local Rating",
        "certificate": rated if rated and rated != "N/A" else "Not Rated",
        "reason": "Official age certification is unavailable from OMDb for this title.",
    }


def evaluate_watch_verdict(
    imdb_rating: float | None,
    rt_pct: int | None,
    metascore: int | None,
    ml_prob_positive: float | None,
) -> dict[str, Any]:
    """Compute a transparent 0-100 audience score and 'Good to Watch?' verdict."""
    components: list[tuple[float, float]] = []
    if imdb_rating is not None:
        components.append((imdb_rating * 10.0, 0.45))
    if rt_pct is not None:
        components.append((float(rt_pct), 0.30))
    if metascore is not None:
        components.append((float(metascore), 0.15))
    if ml_prob_positive is not None:
        components.append((ml_prob_positive * 100.0, 0.10 if components else 1.0))

    if not components:
        return {
            "score": None,
            "verdict": "Insufficient Ratings",
            "tone": "neutral",
            "summary": "Ratings are unavailable yet for this movie.",
        }

    total_weight = sum(w for _, w in components)
    score = round(sum(val * w for val, w in components) / total_weight)

    if score >= 80:
        return {
            "score": score,
            "verdict": "Must Watch!",
            "tone": "positive",
            "summary": "Strong acclaim from both critics and audiences—definitely worth your time.",
        }
    if score >= 68:
        return {
            "score": score,
            "verdict": "Good to Watch",
            "tone": "positive",
            "summary": "Well-received overall and a solid pick for movie night.",
        }
    if score >= 52:
        return {
            "score": score,
            "verdict": "Mixed / Decent Watch",
            "tone": "neutral",
            "summary": "Divided opinions—worth watching if you enjoy the genre or cast.",
        }
    return {
        "score": score,
        "verdict": "Skip Unless You're a Fan",
        "tone": "negative",
        "summary": "Reviews lean negative across critic and audience scores.",
    }


def _normalize_title(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (text or "").lower()).strip()


def _compact_title(text: str) -> str:
    """Remove all spaces and punctuation (e.g., 'K.G.F: Chapter 2' -> 'kgfchapter2')."""
    return re.sub(r"[^a-z0-9]+", "", (text or "").lower())


def _fuzzy_key(text: str) -> str:
    """Collapse repeated letters so 'baahubali' and 'bahubali' match identically."""
    compact = _compact_title(text)
    return re.sub(r"(.)\1+", r"\1", compact)


def _wiki_suggest_films(query: str, max_items: int = 4) -> list[tuple[str, str | None]]:
    """Use free, keyless Wikipedia search to rescue alternate spellings & regional films."""
    q = query.strip()
    if len(q) < 3:
        return []
    try:
        resp = requests.get(
            WIKI_API_URL,
            params={
                "action": "query",
                "list": "search",
                "srsearch": f"{q} film",
                "srlimit": 5,
                "format": "json",
            },
            headers=WIKI_HEADERS,
            timeout=3.0,
        )
        if resp.status_code != 200:
            return []
        hits = resp.json().get("query", {}).get("search", [])
        results: list[tuple[str, str | None]] = []
        for h in hits:
            raw_title = (h.get("title") or "").strip()
            snippet = (h.get("snippet") or "").lower()
            # Filter out lists/awards/non-film pages
            low_t = raw_title.lower()
            if any(bad in low_t for bad in ("list of ", "filmography", "awards", "soundtrack", "category:", "franchise", "film series")):
                continue
            if "film" not in low_t and "film" not in snippet and "movie" not in snippet:
                continue
            year_match = re.search(r"\b(19\d{2}|20\d{2})\b", raw_title) or re.search(
                r"\b(19\d{2}|20\d{2})\b", snippet
            )
            year = year_match.group(1) if year_match else None
            clean_title = re.sub(r"\s*\((?:\d{4}\s+)?(?:[a-zA-Z\s]+)?film\)\s*$", "", raw_title, flags=re.I).strip()
            if clean_title and clean_title.lower() not in {t.lower() for t, _ in results}:
                results.append((clean_title, year))
            if len(results) >= max_items:
                break
        return results
    except Exception:
        return []


def _llm_predict_titles(query: str, max_items: int = 4) -> list[str]:
    """Optional Gemini LLM next-word / fuzzy movie title prediction.

    Automatically activates when GEMINI_API_KEY is set in backend/.env.
    """
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not gemini_key or len(query.strip()) < 2:
        return []
    try:
        prompt = (
            f'User is typing a movie search query: "{query.strip()}". '
            f"Predict the top {max_items} most popular real movie titles that best match or complete this query "
            "(handle partial words and typos, include global and Indian cinema). "
            "Return ONLY a JSON array of exact title strings, nothing else."
        )
        resp = requests.post(
            f"{GEMINI_URL}?key={gemini_key}",
            json={
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.1, "maxOutputTokens": 120},
            },
            timeout=3.5,
        )
        if resp.status_code != 200:
            return []
        text = (
            resp.json()
            .get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "")
        )
        match = re.search(r"\[.*\]", text, flags=re.S)
        if not match:
            return []
        import json

        parsed = json.loads(match.group(0))
        return [str(t).strip() for t in parsed if isinstance(t, str) and t.strip()][:max_items]
    except Exception:
        return []


def _match_score(title: str, query: str, year: str | None = None) -> tuple[int, int, int, int]:
    """Higher tuple = better suggestion rank (prefix > word-prefix > popular > newer)."""
    t_low = title.lower()
    q_low = query.lower()
    t_norm = _normalize_title(title)
    q_norm = _normalize_title(query)
    t_compact = _compact_title(title)
    q_compact = _compact_title(query)
    t_fuzzy = _fuzzy_key(title)
    q_fuzzy = _fuzzy_key(query)

    exact_prefix = (
        1
        if (
            t_low.startswith(q_low)
            or t_norm.startswith(q_norm)
            or (q_compact and t_compact.startswith(q_compact))
            or (len(q_fuzzy) >= 3 and t_fuzzy.startswith(q_fuzzy))
        )
        else 0
    )
    word_prefix = (
        1
        if (
            any(w.startswith(q_norm) for w in t_norm.split())
            or (len(q_fuzzy) >= 3 and q_fuzzy in t_fuzzy)
        )
        else 0
    )
    pop_idx = POPULAR_RANK.get(t_low)
    pop_score = (len(POPULAR_MOVIES) - pop_idx) if pop_idx is not None else 0

    year_num = 0
    if year:
        m = re.match(r"(\d{4})", str(year))
        if m:
            year_num = int(m.group(1))
    return (exact_prefix, pop_score, word_prefix, year_num)


def _pick_ghost_prediction(query: str, suggestions: list[dict[str, Any]]) -> str | None:
    """Choose the best inline next-letter / next-word completion strictly prefixed by query."""
    q = query.strip()
    if not q:
        return None
    q_low = q.lower()
    # First check ranked suggestions that strictly extend the user's exact typed prefix
    for item in suggestions:
        title = item.get("title") or ""
        if title.lower().startswith(q_low) and len(title) > len(q):
            return title
    # Fallback to popular catalog prefix match
    for title, _ in POPULAR_MOVIES:
        if title.lower().startswith(q_low) and len(title) > len(q):
            return title
    return None


def suggest_movies(
    query: str, api_key: str | None = None, limit: int = 6
) -> tuple[dict[str, Any], str | None, int]:
    """Return popularity-ranked movie suggestions + inline next-word prediction.

    Blends:
      1. Optional Gemini LLM completion (when GEMINI_API_KEY is set in backend/.env)
      2. Curated popular global + Indian movie catalog (exact, compact 'kgf', double-letter 'bahubali', fuzzy)
      3. Live OMDb search results (for real poster thumbnails & exact imdb_id)
      4. Free Wikipedia film search fallback (when OMDb misses alternate spellings/regional titles)
    """
    q = (query or "").strip()
    if not q:
        return {"suggestions": [], "prediction": None, "llm_used": False}, None, 200

    cache_key = q.lower()
    if cache_key in _SUGGEST_CACHE:
        cached = _SUGGEST_CACHE[cache_key]
        return (
            {
                "suggestions": cached["suggestions"][:limit],
                "prediction": cached["prediction"],
                "llm_used": cached["llm_used"],
            },
            None,
            200,
        )

    candidates: dict[str, dict[str, Any]] = {}
    llm_titles = _llm_predict_titles(q) if len(q) >= 2 else []
    llm_used = bool(llm_titles)

    # 1. Seed with matching popular catalog entries (handles 'kgf' -> 'K.G.F', 'bahubali' -> 'Baahubali')
    q_low = q.lower()
    q_norm = _normalize_title(q)
    q_compact = _compact_title(q)
    q_fuzzy = _fuzzy_key(q)
    matched_popular = 0
    for title, year in POPULAR_MOVIES:
        t_low = title.lower()
        t_norm = _normalize_title(title)
        t_compact = _compact_title(title)
        t_fuzzy = _fuzzy_key(title)
        is_match = (
            t_low.startswith(q_low)
            or t_norm.startswith(q_norm)
            or (len(q_compact) >= 2 and t_compact.startswith(q_compact))
            or (len(q_compact) >= 3 and q_compact in t_compact)
            or (len(q_fuzzy) >= 4 and q_fuzzy in t_fuzzy)
        )
        if is_match:
            matched_popular += 1
            candidates[t_compact] = {
                "imdb_id": None,
                "title": title,
                "year": year,
                "poster": None,
                "is_popular": True,
                "llm_match": False,
            }

    # Fuzzy typo rescue against popular catalog if still empty (e.g. 'incepshon', 'openehimer')
    if matched_popular == 0 and len(q_norm) >= 4:
        pop_map = {_normalize_title(t): (t, y) for t, y in POPULAR_MOVIES}
        close = difflib.get_close_matches(q_norm, list(pop_map.keys()), n=3, cutoff=0.68)
        for key_norm in close:
            title, year = pop_map[key_norm]
            candidates[_compact_title(title)] = {
                "imdb_id": None,
                "title": title,
                "year": year,
                "poster": None,
                "is_popular": True,
                "llm_match": False,
            }

    # 2. Seed any optional LLM predicted titles (highest intent boost)
    for rank_idx, title in enumerate(llm_titles):
        c_key = _compact_title(title)
        if c_key in candidates:
            candidates[c_key]["llm_match"] = True
            candidates[c_key]["llm_rank"] = len(llm_titles) - rank_idx
        else:
            candidates[c_key] = {
                "imdb_id": None,
                "title": title,
                "year": None,
                "poster": None,
                "is_popular": True,
                "llm_match": True,
                "llm_rank": len(llm_titles) - rank_idx,
            }

    # 3. Enrich with live OMDb search results (for real poster thumbnails + any movie worldwide)
    key = (api_key or os.getenv("OMDB_API_KEY") or "").strip()
    omdb_hits = 0
    if key and len(q) >= 2:
        try:
            resp = requests.get(
                OMDB_URL,
                params={"apikey": key, "s": q, "type": "movie"},
                timeout=REQUEST_TIMEOUT,
            )
            if resp.status_code == 200:
                data = resp.json()
                if data.get("Response") == "True" and data.get("Search"):
                    for entry in data["Search"]:
                        imdb_id = entry.get("imdbID")
                        title = entry.get("Title", "")
                        if not imdb_id or not title:
                            continue
                        omdb_hits += 1
                        poster = entry.get("Poster")
                        poster_clean = poster if poster and poster != "N/A" else None
                        year_clean = entry.get("Year") if entry.get("Year") != "N/A" else None
                        c_key = _compact_title(title)
                        is_pop = title.lower() in POPULAR_RANK

                        # Exact match merge
                        if c_key in candidates and not candidates[c_key].get("imdb_id"):
                            candidates[c_key]["imdb_id"] = imdb_id
                            candidates[c_key]["poster"] = poster_clean
                            candidates[c_key]["year"] = year_clean or candidates[c_key]["year"]
                            candidates[c_key]["title"] = title
                            continue

                        # Also merge if OMDb title adds "- Part 1" etc. onto a popular candidate
                        merged = False
                        for existing in candidates.values():
                            if (
                                existing.get("is_popular")
                                and not existing.get("imdb_id")
                                and existing.get("year") == year_clean
                                and _compact_title(existing["title"])[:6] == c_key[:6]
                            ):
                                existing["imdb_id"] = imdb_id
                                existing["poster"] = poster_clean
                                merged = True
                                break
                        if merged:
                            continue

                        candidates[f"omdb::{imdb_id}"] = {
                            "imdb_id": imdb_id,
                            "title": title,
                            "year": year_clean,
                            "poster": poster_clean,
                            "is_popular": is_pop,
                            "llm_match": False,
                        }
            elif resp.status_code == 401 and not candidates:
                return {"suggestions": [], "prediction": None, "llm_used": False}, "OMDb API key rejected (401).", 401
        except requests.RequestException:
            pass

    # 3b. Free Wikipedia fallback when OMDb + catalog return few matches OR query has natural hints
    # (catches new Indian/regional releases, typos, 'joe tamil movie', 'Ramayana: Rise of A Legend')
    has_natural_hint = bool(
        re.search(r"\b(movie|film|tamil|telugu|hindi|kannada|malayalam|bengali|marathi|korean)\b", q_low)
    )
    if (len(candidates) < 3 or has_natural_hint) and len(q) >= 3:
        for wiki_title, wiki_year in _wiki_suggest_films(q, max_items=4):
            w_key = _compact_title(wiki_title)
            if w_key in candidates:
                continue
            # Skip near-duplicate titles already present
            if any(_fuzzy_key(c["title"]) == _fuzzy_key(wiki_title) for c in candidates.values()):
                continue
            candidates[f"wiki::{w_key}"] = {
                "imdb_id": None,
                "title": wiki_title,
                "year": wiki_year,
                "poster": None,
                "is_popular": False,
                "llm_match": False,
            }

    # 4. Sort: LLM boost > exact/compact/fuzzy prefix > popularity rank > has poster > word prefix > newer year
    ranked = sorted(
        candidates.values(),
        key=lambda item: (
            1 if item.get("llm_match") else 0,
            _match_score(item["title"], q, item.get("year"))[0],
            _match_score(item["title"], q, item.get("year"))[1],
            1 if item.get("poster") else 0,
            _match_score(item["title"], q, item.get("year"))[2],
            _match_score(item["title"], q, item.get("year"))[3],
        ),
        reverse=True,
    )

    cleaned: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    seen_keys: set[str] = set()
    for item in ranked:
        imdb_id = item.get("imdb_id")
        fuzzy_norm = f"{_fuzzy_key(item['title'])}::{item.get('year') or ''}"
        if imdb_id and imdb_id in seen_ids:
            continue
        if fuzzy_norm in seen_keys:
            continue
        if imdb_id:
            seen_ids.add(imdb_id)
        seen_keys.add(fuzzy_norm)
        cleaned.append(
            {
                "imdb_id": imdb_id,
                "title": item["title"],
                "year": item.get("year"),
                "poster": item.get("poster"),
                "is_top_popular": len(cleaned) == 0,
                "is_popular": bool(item.get("is_popular")),
                "source": "llm" if item.get("llm_match") else ("popular" if item.get("is_popular") else "omdb"),
            }
        )
        if len(cleaned) >= 8:
            break

    # 5. Best-effort poster hydration for top 4 missing-poster popular/LLM/Wikipedia matches
    # (cached permanently per title so each movie hits OMDb at most once)
    if key:
        hydrated = 0
        for item in cleaned[:4]:
            if item.get("poster"):
                continue
            p_key = item["title"].lower()
            if p_key in _POSTER_CACHE:
                cached_p = _POSTER_CACHE[p_key]
                item["imdb_id"] = item["imdb_id"] or cached_p.get("imdb_id")
                item["poster"] = cached_p.get("poster")
                continue
            if hydrated >= 4:
                continue
            hydrated += 1
            try:
                p_resp = requests.get(
                    OMDB_URL,
                    params={"apikey": key, "t": item["title"], "type": "movie"},
                    timeout=3.0,
                )
                if p_resp.status_code == 200:
                    p_data = p_resp.json()
                    if p_data.get("Response") == "True":
                        p_url = p_data.get("Poster")
                        info = {
                            "imdb_id": p_data.get("imdbID"),
                            "poster": p_url if p_url and p_url != "N/A" else None,
                        }
                        _POSTER_CACHE[p_key] = info
                        item["imdb_id"] = item["imdb_id"] or info["imdb_id"]
                        item["poster"] = info["poster"]
            except requests.RequestException:
                pass

    # Final dedupe pass in case hydration assigned an imdb_id already present in the list
    final_items: list[dict[str, Any]] = []
    final_ids: set[str] = set()
    for item in cleaned:
        iid = item.get("imdb_id")
        if iid and iid in final_ids:
            continue
        if iid:
            final_ids.add(iid)
        item["is_top_popular"] = len(final_items) == 0
        final_items.append(item)

    prediction = _pick_ghost_prediction(q, final_items)

    result = {
        "suggestions": final_items,
        "prediction": prediction,
        "llm_used": llm_used,
    }
    if len(_SUGGEST_CACHE) >= 128:
        _SUGGEST_CACHE.clear()
    _SUGGEST_CACHE[cache_key] = result
    return (
        {
            "suggestions": final_items[:limit],
            "prediction": prediction,
            "llm_used": llm_used,
        },
        None,
        200,
    )


def _infer_genres_from_summary(summary: str) -> list[str]:
    """Infer basic movie genres from the first sentence of a Wikipedia film article."""
    low = (summary or "").lower()[:260]
    genre_keywords = [
        ("epic", "Epic"),
        ("action", "Action"),
        ("adventure", "Adventure"),
        ("legal drama", "Drama"),
        ("courtroom drama", "Drama"),
        ("romantic drama", "Romance"),
        ("romance", "Romance"),
        ("romantic", "Romance"),
        ("comedy", "Comedy"),
        ("thriller", "Thriller"),
        ("horror", "Horror"),
        ("sci-fi", "Sci-Fi"),
        ("science fiction", "Sci-Fi"),
        ("fantasy", "Fantasy"),
        ("mythological", "Mythology"),
        ("biographical", "Biography"),
        ("crime", "Crime"),
        ("mystery", "Mystery"),
        ("drama", "Drama"),
        ("animated", "Animation"),
        ("family", "Family"),
    ]
    found: list[str] = []
    for kw, label in genre_keywords:
        if kw in low and label not in found:
            found.append(label)
        if len(found) >= 4:
            break
    return found


def _fetch_wiki_page_details(page_title: str) -> dict[str, Any]:
    """Fetch intro plot summary, thumbnail poster, infobox crew/cast, and reception text."""
    details: dict[str, Any] = {
        "page_title": page_title,
        "url": f"https://en.wikipedia.org/wiki/{page_title.replace(' ', '_')}",
        "plot": None,
        "poster": None,
        "directors": [],
        "producers": [],
        "starring": [],
        "writers": [],
        "language": None,
        "country": None,
        "runtime": None,
        "released": None,
        "reception_text": "",
    }
    try:
        # Intro summary + poster thumbnail (if available)
        ext_resp = requests.get(
            WIKI_API_URL,
            params={
                "action": "query",
                "titles": page_title,
                "prop": "extracts|pageimages",
                "exintro": 1,
                "explaintext": 1,
                "pithumbsize": 500,
                "redirects": 1,
                "format": "json",
            },
            headers=WIKI_HEADERS,
            timeout=REQUEST_TIMEOUT,
        )
        if ext_resp.status_code == 200:
            pages = ext_resp.json().get("query", {}).get("pages", {})
            for page in pages.values():
                if page.get("extract"):
                    details["plot"] = page["extract"].strip()[:900]
                thumb = page.get("thumbnail", {}).get("source")
                if thumb:
                    details["poster"] = thumb
                break

        # Infobox wikitext for Director, Producer, Starring, Language, Country, Runtime
        info_resp = requests.get(
            WIKI_API_URL,
            params={
                "action": "parse",
                "page": page_title,
                "section": 0,
                "prop": "wikitext",
                "redirects": 1,
                "format": "json",
            },
            headers=WIKI_HEADERS,
            timeout=REQUEST_TIMEOUT,
        )
        if info_resp.status_code == 200:
            wt = info_resp.json().get("parse", {}).get("wikitext", {}).get("*", "")
            if wt:
                details["directors"] = _extract_infobox_field(wt, "director")
                details["producers"] = _extract_infobox_field(wt, "producer")
                details["starring"] = _extract_infobox_field(wt, "starring")
                writers = _extract_infobox_field(wt, "writer") or _extract_infobox_field(wt, "screenplay")
                details["writers"] = writers
                langs = _extract_infobox_field(wt, "language")
                if langs:
                    details["language"] = ", ".join(langs[:3])
                countries = _extract_infobox_field(wt, "country")
                if countries:
                    details["country"] = ", ".join(countries[:2])
                rt_vals = _extract_infobox_field(wt, "runtime")
                if rt_vals:
                    details["runtime"] = rt_vals[0]

        # Reception / Critical response section
        rec_meta = fetch_wikipedia_enrichment(page_title)
        details["reception_text"] = rec_meta.get("reception_text", "")
    except Exception:
        pass
    return details


def _resolve_via_wikipedia(
    title_query: str, api_key: str
) -> tuple[dict[str, Any] | None, bool]:
    """Resolve missing/hinted movie queries via Wikipedia.

    Returns (omdb_data_dict, False) if Wikipedia led us to a real OMDb record,
    or (complete_wiki_movie_payload, True) if only Wikipedia has the film.
    """
    wiki_hits = _wiki_suggest_films(title_query, max_items=3)
    if not wiki_hits:
        return None, False

    best_title, best_year = wiki_hits[0]

    # Retry OMDb using the clean Wikipedia title + year (rescues 'joe tamil movie' -> 'Joe' 2023!)
    if api_key:
        for attempt_params in (
            {"apikey": api_key, "t": best_title, "y": best_year, "plot": "full", "type": "movie"}
            if best_year
            else None,
            {"apikey": api_key, "t": best_title, "plot": "full", "type": "movie"},
        ):
            if not attempt_params:
                continue
            try:
                r = requests.get(OMDB_URL, params=attempt_params, timeout=REQUEST_TIMEOUT)
                if r.status_code == 200:
                    d = r.json()
                    if d.get("Response") == "True":
                        return d, False
            except requests.RequestException:
                pass

    # Still missing from OMDb (e.g., brand-new 2026 releases like Ramayana): build full Wikipedia card!
    page_resp = None
    try:
        page_resp = requests.get(
            WIKI_API_URL,
            params={
                "action": "query",
                "list": "search",
                "srsearch": f"{title_query} film",
                "srlimit": 1,
                "format": "json",
            },
            headers=WIKI_HEADERS,
            timeout=REQUEST_TIMEOUT,
        )
    except requests.RequestException:
        return None, False

    hits = (
        page_resp.json().get("query", {}).get("search", [])
        if page_resp is not None and page_resp.status_code == 200
        else []
    )
    page_title = hits[0]["title"] if hits else best_title
    details = _fetch_wiki_page_details(page_title)
    genres = _infer_genres_from_summary(details.get("plot") or "")

    payload = {
        "title": best_title,
        "year": best_year,
        "released": None,
        "runtime": details.get("runtime"),
        "genres": genres,
        "language": details.get("language"),
        "country": details.get("country"),
        "awards": None,
        "box_office": None,
        "plot": details.get("plot"),
        "poster": details.get("poster"),
        "imdb_id": None,
        "directors": details.get("directors", []),
        "producers": details.get("producers", []),
        "writers": details.get("writers", []),
        "cast": details.get("starring", [])[:8],
        "ratings": {
            "imdb": None,
            "imdb_votes": None,
            "rotten_tomatoes": None,
            "rotten_tomatoes_pct": None,
            "metascore": None,
        },
        "family_info": evaluate_family_friendly(None, genres),
        "wikipedia_url": details.get("url"),
        "reception_text": details.get("reception_text", ""),
    }
    return payload, True


def lookup_movie(
    query: str,
    api_key: str | None = None,
    imdb_id: str | None = None,
) -> tuple[dict[str, Any] | None, str | None, int]:
    """Fetch movie metadata from OMDb and enrich with Wikipedia Producer + Reception text.

    Returns (data, error_message, http_status).
    """
    key = (api_key or os.getenv("OMDB_API_KEY") or "").strip()
    if not key:
        return None, "OMDB_API_KEY is missing in backend/.env.", 503

    title_query = (query or "").strip()
    clean_imdb_id = (imdb_id or "").strip()
    if not title_query and not clean_imdb_id:
        return None, "Please enter a movie name.", 400

    try:
        # Step 0: Exact IMDb ID lookup (used when user picks from suggestion dropdown)
        if clean_imdb_id:
            resp = requests.get(
                OMDB_URL,
                params={"apikey": key, "i": clean_imdb_id, "plot": "full"},
                timeout=REQUEST_TIMEOUT,
            )
            if resp.status_code == 401:
                return (
                    None,
                    "OMDb API key rejected (401). Please click the activation link sent to your email by OMDb and try again.",
                    401,
                )
            data = resp.json() if resp.status_code == 200 else {}
            if data.get("Response") != "True":
                return None, "Could not load details for the selected movie.", 404
        else:
            # Step 1: Try exact title match first
            resp = requests.get(
                OMDB_URL,
                params={"apikey": key, "t": title_query, "plot": "full", "type": "movie"},
                timeout=REQUEST_TIMEOUT,
            )
            if resp.status_code == 401:
                return (
                    None,
                    "OMDb API key rejected (401). Please click the activation link sent to your email by OMDb and try again.",
                    401,
                )
            data = resp.json() if resp.status_code == 200 else {}

            # Step 2: If exact title misses, run fuzzy search and fetch the top hit by imdbID
            if data.get("Response") != "True":
                search_resp = requests.get(
                    OMDB_URL,
                    params={"apikey": key, "s": title_query, "type": "movie"},
                    timeout=REQUEST_TIMEOUT,
                )
                if search_resp.status_code == 401:
                    return (
                        None,
                        "OMDb API key rejected (401). Please click the activation link sent to your email by OMDb.",
                        401,
                    )
                search_data = search_resp.json() if search_resp.status_code == 200 else {}
                if search_data.get("Response") != "True" or not search_data.get("Search"):
                    # Fallback to Wikipedia resolution (rescues 'joe tamil movie', 'Ramayana: Rise of A Legend', etc.)
                    wiki_result, is_full_payload = _resolve_via_wikipedia(title_query, key)
                    if wiki_result is None:
                        return None, f'No movie found matching "{title_query}". Check the spelling and try again.', 404
                    if is_full_payload:
                        return wiki_result, None, 200
                    data = wiki_result
                else:
                    best_id = search_data["Search"][0]["imdbID"]
                    detail_resp = requests.get(
                        OMDB_URL,
                        params={"apikey": key, "i": best_id, "plot": "full"},
                        timeout=REQUEST_TIMEOUT,
                    )
                    data = detail_resp.json() if detail_resp.status_code == 200 else {}
                    if data.get("Response") != "True":
                        return None, f'Could not load movie details for "{title_query}".', 502
    except requests.RequestException as exc:
        return None, f"Could not reach OMDb API: {exc}", 502

    title = data.get("Title", title_query)
    year_raw = data.get("Year", "")
    year_digits = re.match(r"(\d{4})", year_raw or "")
    year_clean = year_digits.group(1) if year_digits else ""
    genres = _split_people(data.get("Genre"))
    directors = _split_people(data.get("Director"))
    actors = _split_people(data.get("Actors"))
    writers = _split_people(data.get("Writer"))
    ratings = data.get("Ratings") or []

    rt_str = _parse_rating_value(ratings, "rotten tomatoes")
    rt_pct = None
    if rt_str:
        m = re.search(r"(\d+)", rt_str)
        if m:
            rt_pct = int(m.group(1))

    imdb_rating = None
    if data.get("imdbRating") and data["imdbRating"] != "N/A":
        try:
            imdb_rating = float(data["imdbRating"])
        except ValueError:
            imdb_rating = None

    metascore = None
    if data.get("Metascore") and data["Metascore"] != "N/A":
        try:
            metascore = int(data["Metascore"])
        except ValueError:
            metascore = None

    # Enrich with Wikipedia (Producer + Critical Reception text)
    wiki = fetch_wikipedia_enrichment(title, year_clean)
    producers = wiki["producers"]
    if not directors and wiki["directors"]:
        directors = wiki["directors"]
    if len(actors) < 2 and wiki["starring"]:
        actors = wiki["starring"]

    poster = data.get("Poster")
    if not poster or poster == "N/A":
        poster = None

    payload = {
        "title": title,
        "year": year_raw if year_raw != "N/A" else None,
        "released": data.get("Released") if data.get("Released") != "N/A" else None,
        "runtime": data.get("Runtime") if data.get("Runtime") != "N/A" else None,
        "genres": genres,
        "language": data.get("Language") if data.get("Language") != "N/A" else None,
        "country": data.get("Country") if data.get("Country") != "N/A" else None,
        "awards": data.get("Awards") if data.get("Awards") != "N/A" else None,
        "box_office": data.get("BoxOffice") if data.get("BoxOffice") != "N/A" else None,
        "plot": data.get("Plot") if data.get("Plot") != "N/A" else None,
        "poster": poster,
        "imdb_id": data.get("imdbID"),
        "directors": directors,
        "producers": producers,
        "writers": writers,
        "cast": actors,
        "ratings": {
            "imdb": imdb_rating,
            "imdb_votes": data.get("imdbVotes") if data.get("imdbVotes") != "N/A" else None,
            "rotten_tomatoes": rt_str,
            "rotten_tomatoes_pct": rt_pct,
            "metascore": metascore,
        },
        "family_info": evaluate_family_friendly(data.get("Rated"), genres),
        "wikipedia_url": wiki["url"],
        "reception_text": wiki["reception_text"],
    }
    return payload, None, 200
