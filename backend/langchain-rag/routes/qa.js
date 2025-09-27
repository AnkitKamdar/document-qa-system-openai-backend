import { Router } from "express";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatOpenAI } from '@langchain/openai'
import { getVectorStore } from '../chains/ragChain.js';

const router = Router();

router.post("/ask-question", async (req, res) => {
    // res.json({ message: "QA route is working!" });
    try {

        const { question, documentId } = req.body;

        if (!question || !documentId) {
            return res.status(400).json({ error: "Question and documentId are required" });
        }

        console.log(`Received question: ${question} for documentId: ${documentId}`);

        const storeData = getVectorStore(documentId);
        if (!storeData || !storeData.vectorStore) {
            return res.status(404).json({ error: "Document not found. Please upload and process a document first." });
        }
        const { vectorStore } = storeData;
        console.log("Vector store retrieved successfully.");

        const retriever = vectorStore.asRetriever({ k: 4 });
        const docs = await retriever.invoke(question);

        console.log('Retrieved documents:', docs);

        const context = docs
            .map(doc => doc.pageContent)
            .join('\n\n');

        console.log('Context created from retrieved documents');

        const promptTemplates = ChatPromptTemplate.fromMessages([
            [
                "system",
                "You are a helpful assistant that answers questions based only on the provided context. " +
                "If the answer cannot be found in the context, say 'I don't have enough information to answer that question.'"
            ],
            [
                "human",
                "Context:\n{context}\n\nQuestion: {question}\n\nAnswer:"
            ]
        ]);

        const formattedPrompt = await promptTemplates.formatMessages({ context, question });
        console.log('Prompt formatted successfully');

        const model = new ChatOpenAI({
            temperature: 0,
            model: "gpt-4"
        });

        const response = await model.invoke(formattedPrompt);
        console.log('Received response from LLM');

        res.json({
            answer: response.content,
            relevantChunks: docs.map((doc, index) => ({
                id: `chunk-${index}`,
                text: doc.pageContent.substring(0, 300) + (doc.pageContent.length > 300 ? '...' : ''),
                similarity: 0.8 // LangChain doesn't expose similarity scores easily
            })),
            chunkCount: docs.length,
            documentId: documentId
        });
    } catch (error) {
        console.error('Query error:', error);
        res.status(500).json({
            error: 'Failed to answer question',
            details: error.message
        });
    }
});

export default router;