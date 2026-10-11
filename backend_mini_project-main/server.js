import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import recommendMoviesUsingOpenAI from "./recommendations.js";
import getPosterUrl from "./poster.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.get("/api", (req, res) => {
  res.json({ message: "Backend connected successfully" });
});

app.post("/api/search", async (req, res) => {
  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
  const { no_recommend } = req.body ?? {};

  if (!title) {
    return res.status(400).json({
      error: "Please enter a valid movie name.",
      movie: null,
      recommendations: []
    });
  }

  let result;
  try {
    result = await recommendMoviesUsingOpenAI(title, no_recommend);
  } catch (error) {
    console.error("Failed to generate movie recommendations:", error);
    return res.status(502).json({
      error: "Unable to generate recommendations right now.",
      movie: null,
      recommendations: []
    });
  }

  if (result?.status === "error") {
    return res.status(404).json({
      error: "Movie not found in database.",
      movie: null,
      recommendations: []
    });
  }

  if (result?.error || !Array.isArray(result?.recommendations)) {
    console.error("Recommendation service returned an invalid response:", result?.error);
    return res.status(502).json({
      error: "Unable to generate recommendations right now.",
      movie: null,
      recommendations: []
    });
  }

  let moviePosterPath = null;
  try {
    moviePosterPath = await getPosterUrl(title);
  } catch (error) {
    console.error("Failed to fetch the searched movie poster:", error);
  }

  for (const movie of result.recommendations) {
    try {
      movie.posterPath = await getPosterUrl(movie.title) || null;
    } catch (error) {
      console.error(`Failed to fetch a poster for "${movie.title}":`, error);
      movie.posterPath = null;
    }
  }

  return res.json({
    movie: result.basedOn,
    moviePosterPath,
    recommendations: result.recommendations,
    error: null
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Backend running on port", PORT);
});
