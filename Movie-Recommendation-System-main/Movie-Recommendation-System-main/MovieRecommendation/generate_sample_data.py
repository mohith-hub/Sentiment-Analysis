"""Build sample movies.pkl and similarity.pkl using the same TF-IDF + cosine similarity
pipeline as Movie.ipynb so the Streamlit app can run locally without the external CSV.
Replace these files with outputs from your full movies.csv dataset whenever ready.
"""
from pathlib import Path
import pickle
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

SAMPLE_MOVIES = [
    ("Inception", "Action Sci-Fi Thriller", "dream heist subconscious mind reality", "Your mind is the scene of the crime.", "Leonardo DiCaprio Joseph Gordon-Levitt Elliot Page Tom Hardy", "Christopher Nolan"),
    ("Interstellar", "Adventure Drama Sci-Fi", "space wormhole time relativity black hole", "Mankind was born on Earth. It was never meant to die here.", "Matthew McConaughey Anne Hathaway Jessica Chastain Michael Caine", "Christopher Nolan"),
    ("The Dark Knight", "Action Crime Drama", "batman joker gotham superhero vigilante", "Why so serious?", "Christian Bale Heath Ledger Aaron Eckhart Michael Caine", "Christopher Nolan"),
    ("The Prestige", "Drama Mystery Sci-Fi", "magician rivalry illusion obsession twist", "Are you watching closely?", "Hugh Jackman Christian Bale Scarlett Johansson Michael Caine", "Christopher Nolan"),
    ("Tenet", "Action Sci-Fi Thriller", "time inversion espionage paradox", "Time runs out.", "John David Washington Robert Pattinson Elizabeth Debicki", "Christopher Nolan"),
    ("The Matrix", "Action Sci-Fi", "simulation reality hacker dystopia ai", "Welcome to the Real World.", "Keanu Reeves Laurence Fishburne Carrie-Anne Moss Hugo Weaving", "Lana Wachowski Lilly Wachowski"),
    ("Blade Runner 2049", "Drama Mystery Sci-Fi", "replicant cyberpunk dystopia future detective", "The key to the future is finally unearthed.", "Ryan Gosling Harrison Ford Ana de Armas Jared Leto", "Denis Villeneuve"),
    ("Arrival", "Drama Sci-Fi", "alien language communication time linguistics", "Why are they here?", "Amy Adams Jeremy Renner Forest Whitaker", "Denis Villeneuve"),
    ("Dune", "Action Adventure Drama Sci-Fi", "desert planet prophecy spice empire", "Beyond fear, destiny awaits.", "Timothee Chalamet Rebecca Ferguson Oscar Isaac Zendaya", "Denis Villeneuve"),
    ("Ex Machina", "Drama Sci-Fi Thriller", "artificial intelligence robot turing test consciousness", "There is nothing more human than the will to survive.", "Alicia Vikander Domhnall Gleeson Oscar Isaac", "Alex Garland"),
    ("Gravity", "Drama Sci-Fi Thriller", "space astronaut orbit survival", "Don't let go.", "Sandra Bullock George Clooney", "Alfonso Cuaron"),
    ("The Martian", "Adventure Drama Sci-Fi", "mars astronaut survival nasa science", "Bring him home.", "Matt Damon Jessica Chastain Kristen Wiig", "Ridley Scott"),
    ("Avatar", "Action Adventure Fantasy Sci-Fi", "alien planet pandora marine nature", "Enter the world of Pandora.", "Sam Worthington Zoe Saldana Sigourney Weaver", "James Cameron"),
    ("Titanic", "Drama Romance", "ship ocean love disaster historical", "Nothing on Earth could come between them.", "Leonardo DiCaprio Kate Winslet Billy Zane", "James Cameron"),
    ("The Shawshank Redemption", "Drama", "prison friendship hope escape redemption", "Fear can hold you prisoner. Hope can set you free.", "Tim Robbins Morgan Freeman", "Frank Darabont"),
    ("The Godfather", "Crime Drama", "mafia family power betrayal gangster", "An offer you can't refuse.", "Marlon Brando Al Pacino James Caan", "Francis Ford Coppola"),
    ("Pulp Fiction", "Crime Drama", "nonlinear gangster dialogue hitman anthology", "Just because you are a character doesn't mean you have character.", "John Travolta Samuel L. Jackson Uma Thurman Bruce Willis", "Quentin Tarantino"),
    ("Fight Club", "Drama Thriller", "insomnia identity underground rebellion twist", "Mischief. Mayhem. Soap.", "Brad Pitt Edward Norton Helena Bonham Carter", "David Fincher"),
    ("Se7en", "Crime Drama Mystery Thriller", "detective serial killer investigation dark", "Seven deadly sins. Seven ways to die.", "Brad Pitt Morgan Freeman Kevin Spacey", "David Fincher"),
    ("Shutter Island", "Mystery Thriller", "asylum detective psychological twist island", "Some places never let you go.", "Leonardo DiCaprio Mark Ruffalo Ben Kingsley", "Martin Scorsese"),
    ("The Departed", "Crime Drama Thriller", "undercover police mafia boston betrayal", "Lies. Betrayal. Sacrifice. How far will you take it?", "Leonardo DiCaprio Matt Damon Jack Nicholson", "Martin Scorsese"),
    ("The Wolf of Wall Street", "Biography Comedy Crime Drama", "stockbroker finance greed excess", "Earn. Spend. Party.", "Leonardo DiCaprio Jonah Hill Margot Robbie", "Martin Scorsese"),
    ("Forrest Gump", "Drama Romance", "history life journey love running", "Life is like a box of chocolates.", "Tom Hanks Robin Wright Gary Sinise", "Robert Zemeckis"),
    ("Parasite", "Drama Thriller", "class inequality family deception dark comedy", "Act like you own the place.", "Song Kang-ho Lee Sun-kyun Cho Yeo-jeong", "Bong Joon-ho"),
    ("Spirited Away", "Animation Adventure Family Fantasy", "magic spirit world coming of age", "The tunnel led Chihiro to a mysterious town.", "Rumi Hiiragi Miyu Irino Mari Natsuki", "Hayao Miyazaki"),
    ("Toy Story", "Animation Adventure Comedy Family", "toys friendship imagination adventure", "The adventure takes off when toys come to life.", "Tom Hanks Tim Allen Don Rickles", "John Lasseter"),
    ("Finding Nemo", "Animation Adventure Comedy Family", "ocean fish father rescue journey", "There are 3.7 trillion fish in the ocean. They're looking for one.", "Albert Brooks Ellen DeGeneres Alexander Gould", "Andrew Stanton"),
    ("WALL-E", "Animation Adventure Family Sci-Fi", "robot space earth dystopia love", "In space, no one can hear you clean.", "Ben Burtt Elissa Knight Jeff Garlin", "Andrew Stanton"),
    ("La La Land", "Comedy Drama Music Romance", "jazz hollywood love dreams ambition", "Here's to the fools who dream.", "Ryan Gosling Emma Stone John Legend", "Damien Chazelle"),
    ("The Grand Budapest Hotel", "Adventure Comedy Crime", "hotel concierge europe heist quirky", "A perfect holiday without leaving home.", "Ralph Fiennes Tony Revolori Saoirse Ronan", "Wes Anderson"),
    ("Avengers: Endgame", "Action Adventure Sci-Fi", "superhero team time travel battle", "Part of the journey is the end.", "Robert Downey Jr. Chris Evans Scarlett Johansson Mark Ruffalo", "Anthony Russo Joe Russo"),
    ("Iron Man", "Action Adventure Sci-Fi", "superhero billionaire armor technology", "Heroes aren't born. They're built.", "Robert Downey Jr. Gwyneth Paltrow Jeff Bridges", "Jon Favreau"),
    ("Guardians of the Galaxy", "Action Adventure Comedy Sci-Fi", "space team outlaw music galaxy", "All heroes start somewhere.", "Chris Pratt Zoe Saldana Dave Bautista Bradley Cooper", "James Gunn"),
    ("Spider-Man: Into the Spider-Verse", "Animation Action Adventure Sci-Fi", "multiverse superhero teenager comic", "Anyone can wear the mask.", "Shameik Moore Jake Johnson Hailee Steinfeld", "Bob Persichetti Peter Ramsey"),
    ("Batman Begins", "Action Crime Drama", "batman origin gotham fear training", "Evil fears the knight.", "Christian Bale Michael Caine Liam Neeson", "Christopher Nolan"),
    ("Gladiator", "Action Adventure Drama", "rome empire revenge arena honor", "A hero will rise.", "Russell Crowe Joaquin Phoenix Connie Nielsen", "Ridley Scott"),
    ("Mad Max: Fury Road", "Action Adventure Sci-Fi Thriller", "wasteland desert car chase survival", "What a lovely day.", "Tom Hardy Charlize Theron Nicholas Hoult", "George Miller"),
    ("John Wick", "Action Crime Thriller", "assassin revenge action underworld", "Don't set him off.", "Keanu Reeves Michael Nyqvist Alfie Allen", "Chad Stahelski"),
    ("Get Out", "Horror Mystery Thriller", "twist psychological suspense family secret", "Just because you're invited, doesn't mean you're welcome.", "Daniel Kaluuya Allison Williams Bradley Whitford", "Jordan Peele"),
    ("Her", "Drama Romance Sci-Fi", "artificial intelligence love loneliness future", "A Spike Jonze love story.", "Joaquin Phoenix Scarlett Johansson Amy Adams", "Spike Jonze"),
]

columns = ["title", "genres", "keywords", "tagline", "cast", "director"]
movies_df = pd.DataFrame(SAMPLE_MOVIES, columns=columns)

combined_features = (
    movies_df["genres"].fillna("")
    + " "
    + movies_df["keywords"].fillna("")
    + " "
    + movies_df["tagline"].fillna("")
    + " "
    + movies_df["cast"].fillna("")
    + " "
    + movies_df["director"].fillna("")
)

vectorizer = TfidfVectorizer(stop_words="english")
feature_vectors = vectorizer.fit_transform(combined_features)
similarity = cosine_similarity(feature_vectors)

out_dir = Path(__file__).resolve().parent
movies_df.to_pickle(out_dir / "movies.pkl")
with open(out_dir / "similarity.pkl", "wb") as f:
    pickle.dump(similarity, f)

print(f"Saved {len(movies_df)} movies to {out_dir / 'movies.pkl'}")
print(f"Saved similarity matrix {similarity.shape} to {out_dir / 'similarity.pkl'}")
