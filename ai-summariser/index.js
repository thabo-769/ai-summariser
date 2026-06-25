const path = require("path");
require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

/* =========================
   GOOGLE GEMINI (AI Studio)
========================= */
const { GoogleGenerativeAI } = require("@google/generative-ai");

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;

if (!GOOGLE_API_KEY) {
  console.error("Missing GOOGLE_API_KEY in environment variables.");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(GOOGLE_API_KEY);

const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_PROMPT = "Summarize this in exactly 3 sentences:";

/**
 * Sleep for a given number of milliseconds.
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Summarizes the given text using Google Gemini.
 *
 * @param {string} text - The text to summarize.
 * @param {object} [options] - Optional settings.
 * @param {string} [options.model=DEFAULT_MODEL] - The Gemini model to use.
 * @param {string} [options.prompt=DEFAULT_PROMPT] - The instruction prompt.
 * @param {number} [options.maxRetries=3] - Max retries on quota errors.
 * @returns {Promise<string>} The generated summary.
 * @throws {Error} If the input is empty or the API call fails.
 */
async function summarizeText(text, options = {}) {
  if (!text || !text.trim()) {
    throw new Error("Input text is empty. Please provide text to summarize.");
  }

  const modelName = options.model || DEFAULT_MODEL;
  const prompt = options.prompt || DEFAULT_PROMPT;
  const maxRetries = options.maxRetries ?? 3;

  const model = genAI.getGenerativeModel({ model: modelName });

  let lastError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await model.generateContent(`${prompt}\n\n${text}`);
      const response = result.response;
      return response.text();
    } catch (error) {
      lastError = error;

      // Retry on 429 (quota exceeded) or 500/503 (server errors)
      if (
        error.message?.includes("429") ||
        error.message?.includes("500") ||
        error.message?.includes("503") ||
        error.message?.includes("quota")
      ) {
        const delay = Math.min(1000 * Math.pow(2, attempt), 30000);
        console.warn(
          `⚠️  Rate limited (attempt ${attempt}/${maxRetries}). Retrying in ${delay / 1000}s...`
        );
        await sleep(delay);
      } else {
        // Non-retryable error
        throw error;
      }
    }
  }

  throw lastError;
}

/* =========================
   SAMPLE TEXT
========================= */
const sampleText = `
Artificial Intelligence is transforming many industries by automating tasks,
analyzing data, and improving decision-making. Businesses use AI to increase
efficiency and provide better customer experiences. As AI continues to evolve,
new opportunities and challenges will emerge.
`;

/* =========================
   RUN
========================= */
(async () => {
  try {
    const summary = await summarizeText(sampleText);
    console.log("\n🟢 Summary:\n");
    console.log(summary);
  } catch (error) {
    console.error("Gemini Error:", error.message);
    process.exit(1);
  }
})();