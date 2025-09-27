import OpenAI from "openai";
import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function createEmbedding(input, retries = 3) {
    try {
        const response = await openai.embeddings.create({
            model: 'text-embedding-3-small',
            input: input,
            encoding_format: 'float',
            dimensions: 100,
        });

        return response.data[0].embedding;
    } catch (error) {
        if (error.status === 429 && retries > 0) {
            console.log('Rate limited, waiting 10 seconds...');
            await delay(10000);
            return createEmbedding(input, retries - 1);
        }
        throw error;
    }   
}

export function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function cosineSimilarity(vecA, vecB) {
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (magnitudeA * magnitudeB);
}

// module.exports = {
//   createEmbedding,
//   cosineSimilarity,
//   delay
// };