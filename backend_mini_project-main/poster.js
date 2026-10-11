import dotenv from "dotenv";

dotenv.config();

const TMDB_TOKEN = process.env.TMDB_TOKEN;

async function getPosterUrl(movieName) {
  if (!TMDB_TOKEN) {
    throw new Error("TMDB_TOKEN is not configured.");
  }

  const searchUrl = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(movieName)}`;
  const response = await fetch(searchUrl, {
    headers: {
      Authorization: `Bearer ${TMDB_TOKEN}`,
      accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`TMDB movie search failed with status ${response.status}.`);
  }

  const searchData = await response.json();
  const posterPath = searchData.results?.[0]?.poster_path;

  return posterPath ? `https://image.tmdb.org/t/p/w500${posterPath}` : null;
}

export default getPosterUrl;
