// backend/utils/questionAnswer.js
import { createEmbedding, cosineSimilarity } from './embeddings.js';
import OpenAI from "openai";
import dotenv from 'dotenv';
dotenv.config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export function findMostSimilar(questionEmbedding, documentChunks, topK = 5) {
    const similarities = documentChunks.map((chunk, index) => ({
        index,
        similarity: cosineSimilarity(questionEmbedding, chunk.embedding),
        text: chunk.text
    }));

    return similarities
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, topK);
}

export async function answerQuestion(question, documentChunks) {
    try {
        console.log(`Answering question: "${question}"`);
        // Step 1: Convert question to embedding
        const questionEmbedding = await createEmbedding(question);

        // Step 2: Find most relevant chunks
        const relevantChunks = findMostSimilar(questionEmbedding, documentChunks, 5);

        // Filter by similarity threshold
        const goodChunks = relevantChunks.filter(chunk => chunk.similarity > 0.3); // Lowered threshold
        console.log('Most relevant chunks found:');
        goodChunks.forEach((chunk, i) => {
            console.log(`${i + 1}. Similarity: ${chunk.similarity.toFixed(3)} - ${chunk.text.substring(0, 150)}...`);
        });

        if (goodChunks.length === 0) {
            return {
                answer: "I couldn't find relevant information in the document to answer your question. Please try rephrasing your question or ask about a different topic.",
                relevantChunks: [],
                confidence: 0
            };
        }

        // Step 3: Create context from relevant chunks
        const context = goodChunks
            .map((chunk, i) => `Context ${i + 1}:\n${chunk.text}`)
            .join('\n\n');

        // Step 4: Ask AI to answer based on context
        const prompt = `
            Answer the question based only on the provided context. If the answer isn't in the context, say "I don't have enough information to answer that question."

            Context: ${context}
            Question: ${question}

            Instructions:
                - Use specific information from the context
                - If the answer spans multiple contexts, combine the information
                - Be comprehensive but concise
                - If you're not completely sure, mention what information is available
                - Don't make assumptions beyond what's in the context
            
            Answer:`;

        const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [
                { role: "system", content: "You are a helpful assistant that answers questions based on provided context. Be accurate and cite the context when possible." },
                { role: "user", content: prompt }
            ],
            max_tokens: 600,
            temperature: 0.1
        });

        return {
            answer: response.choices[0].message.content,
            relevantChunks: relevantChunks.map(chunk => ({
                id: chunk.id,
                text: chunk.text.substring(0, 200) + (chunk.text.length > 200 ? '...' : ''),
                similarity: Math.round(chunk.similarity * 1000) / 1000
            })),
            confidence: relevantChunks[0]?.similarity || 0
        };
    } catch (error) {
        console.error('Error in answerQuestion:', error.message);
        throw error;
    }
}

// module.exports = {
//   answerQuestion,
//   findMostSimilar
// };