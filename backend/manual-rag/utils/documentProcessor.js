// backend/utils/documentProcessor.js
import { createEmbedding, delay } from './embeddings.js';

export async function processDocument(text, documentId) {
    console.log(`Processing document ID: ${documentId}`);

    const cleanText = text.replace(/\s+/g, ' ').trim();

    // Step 1: Split document into chunks
    const chunks = chunkText(cleanText, 500, 50);
    console.log(`Created ${chunks.length} chunks`);

    // Step 2: Create embeddings for each chunk (with rate limiting!)
    const chunksWithEmbeddings = [];

    for (let i = 0; i < chunks.length; i++) {
        try {
            console.log(`Processing chunk ${i + 1}/${chunks.length}`);

            const embedding = await createEmbedding(chunks[i]);
            chunksWithEmbeddings.push({
                id: `${documentId}-chunk-${i}`,
                text: chunks[i],
                embedding: embedding,
                index: i,
                documentId: documentId,
            });

            // Wait to avoid rate limits
            if (i < chunks.length - 1) {
                await delay(2000); // 2 second delay between requests
            }
        } catch (error) {
            console.error(`Error processing chunk ${i + 1}:`, error);
        }

    }
    console.log(`Successfully processed ${chunksWithEmbeddings.length / chunks.length} chunks`);
    return chunksWithEmbeddings;
}

export function chunkText(text, chunkSize = 800, overlap = 100) {
    const chunks = [];
    const paragraphs = text.split(/[.!?]+/).filter(s => s.trim().length > 0);

    if (paragraphs.length > 1) {
        let currentChunk = '';

        for (const paragraph of paragraphs) {
            const potentialChunk = currentChunk + '\n\n' + paragraph.trim() + '. ';
            if (potentialChunk.length <= chunkSize) {
                currentChunk = potentialChunk;
            } else {
                if (currentChunk) {
                    chunks.push(currentChunk.trim());
                    currentChunk = paragraph.trim();
                    // // Keep some overlap
                    // const words = currentChunk.split(' ');
                    // const overlapWords = Math.min(Math.floor(overlap / 5), words.length);
                    // currentChunk = words.slice(-overlapWords).join(' ') + ' ' + sentence + '. ';
                } else {
                    chunks.push(paragraph.trim().substring(0, chunkSize));
                    currentChunk = '';
                }
            }
        }

        if (currentChunk.trim()) {
            chunks.push(currentChunk.trim());
        }
    } else {
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
        let currentChunk = '';

        for (const sentence of sentences) {
            const potentialChunk = currentChunk + sentence.trim() + '. ';

            if (potentialChunk.length <= chunkSize) {
                currentChunk = potentialChunk;
            } else {
                if (currentChunk.trim()) {
                    chunks.push(currentChunk.trim());
                    // Add overlap - keep last sentence
                    const lastSentence = sentence.trim() + '. ';
                    currentChunk = lastSentence;
                }
            }
        }

        if (currentChunk.trim()) {
            chunks.push(currentChunk.trim());
        }
    }

    return chunks.filter(chunk => chunk.length > 50);
}

// module.exports = {
//     processDocument,
//     chunkText
// };