import { OpenAIEmbeddings } from "@langchain/openai";
import { FaissStore } from '@langchain/community/vectorstores/faiss'; // FAISS import seems missing
export async function createEmbedding(input, retries = 3) {
    try {
        const embeddings = new OpenAIEmbeddings({
            modelName: 'text-embedding-3-small'
        });
        const vectorStore = await FaissStore.fromDocuments(input, embeddings);
        return vectorStore;
    } catch (error) {
        if (error.status === 429 && retries > 0) {
            console.log('Rate limited, waiting 10 seconds...');
            await delay(10000);
            return createEmbedding(input, retries - 1);
        }
    }
}

export async function similaritySearch(vectorStore, query, k = 4) {
    try {
        const results = await vectorStore.similaritySearch(query, k);
        return results;
    } catch (error) {
        console.error('Error during similarity search:', error);
        throw error;
    }   
}