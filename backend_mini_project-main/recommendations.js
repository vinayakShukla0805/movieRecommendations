import OpenAI from "openai";
import dotenv from "dotenv";
dotenv.config();

const client = new OpenAI({
  apiKey: process.env.OPENAI_KEY
});

async function recommendMoviesUsingOpenAI(movieName, n = 12) {
  try {
    const response = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [
        {
          role: "user",
          content: `
You are a movie expert.
A user gave this movie: "${movieName}"

1. Understand its genres.
2. Recommend ${n} similar movies.
3. For each movie return:
   - title
   - 3–5 genres
   - top 3–6 cast actors
   - IMDb rating (numeric)

STRICT RULES:
- Return ONLY JSON.
- NO markdown.
- NO backticks.
- NO code blocks.
- NO explanation.
- NO comments.

JSON Format:

{
  "basedOn": "<movie name>",
  "recommendations": [
    {
      "title": "Movie 1",
      "genres": ["Genre1"],
      "cast": ["Actor1"],
      "rating": 7.5
    }
  ]
}

Return ONLY JSON.
`
        }
      ]
    });

    // Clean possible markdown junk
    let raw = response.choices[0].message.content.trim();

    raw = raw
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    // Extract only the part inside { ... }
    raw = raw.substring(raw.indexOf("{"), raw.lastIndexOf("}") + 1);

    const data = JSON.parse(raw);

    return data;

  } catch (error) {
    return { error: error.message };
  }
}

export default recommendMoviesUsingOpenAI;
