import axios from "axios";
import OpenAI from "openai";
import dotenv from "dotenv";
dotenv.config();

const TMDB_KEY = process.env.TMDB_KEY;
const OPENAI_KEY = process.env.OPENAI_KEY;

const client = new OpenAI({ apiKey: OPENAI_KEY });

/* --------------------------
    1. Get Genres of User Movie
--------------------------- */
async function getMovieGenres(movieName) {
    const url = "https://api.themoviedb.org/3/search/movie";
    const res = await axios.get(url, {
        params: {
            api_key: TMDB_KEY,
            query: movieName
        }
    });
    if (!res.data.results.length) return [];
    const movie = res.data.results[0];
    const movieId = movie.id;
    const detailRes = await axios.get(
        `https://api.themoviedb.org/3/movie/${movieId}`,
        { params: { api_key: TMDB_KEY } }
    );
    return detailRes.data.genres.map(g => g.name);
}

/* --------------------------
    2. Ask OpenAI for Recommended Movies
--------------------------- */
async function getRecommendedMovieNames(genres) {
    const prompt = `
        Give me 6 movie names that match these genres:
        ${genres.join(", ")}.
        Only return a list of movie names, no description.
        One per line.
        `;

    const res = await client.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [{ role: "user", content: prompt }]
    });

    return res.choices[0].message.content
        .split("\n")
        .map(m => m.trim())
        .filter(m => m.length > 0);
}

/* --------------------------
    3. Fetch Full TMDB Details
--------------------------- */
async function getMovieFullDetails(movieName) {
    const searchURL = "https://api.themoviedb.org/3/search/movie";

    const searchRes = await axios.get(searchURL, {
        params: {
            api_key: TMDB_KEY,
            query: movieName
        }
    });

    if (!searchRes.data.results.length) return null;

    const movie = searchRes.data.results[0];
    const id = movie.id;

    // Fetch Movie Details
    const details = await axios.get(
        `https://api.themoviedb.org/3/movie/${id}`,
        { params: { api_key: TMDB_KEY } }
    );

    // Fetch Credits (Cast)
    const credits = await axios.get(
        `https://api.themoviedb.org/3/movie/${id}/credits`,
        { params: { api_key: TMDB_KEY } }
    );

    return {
        title: details.data.title,
        genres: details.data.genres.map(g => g.name),
        poster: `https://image.tmdb.org/t/p/w500${details.data.poster_path}`,
        description: details.data.overview,
        rating: details.data.vote_average,
        cast: credits.data.cast.slice(0, 5).map(a => a.name)
    };
}

/* --------------------------
    4. Final Function
--------------------------- */
async function recommendMoviesByGenre(movieName) {
    const genres = await getMovieGenres(movieName);

    if (genres.length === 0) {
        console.log("No genres found for this movie.");
        return;
    }

    const recommendedNames = await getRecommendedMovieNames(genres);

    console.log("\n🎬 FINAL RECOMMENDATIONS:\n");

    const finalData = [];

    for (let name of recommendedNames) {
        const info = await getMovieFullDetails(name);

        if (info) finalData.push(info);
    }

    console.log(JSON.stringify(finalData, null, 2));
}

recommendMoviesByGenre("Inception");
