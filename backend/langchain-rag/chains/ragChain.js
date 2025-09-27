import { TextLoader } from 'langchain/document_loaders/fs/text';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';
import { OpenAIEmbeddings } from "@langchain/openai";
import dotenv from 'dotenv';
dotenv.config({ path: '../../.env' });

const vectorStores = new Map();

export const extractRawText = async (filePath, fileType) => {
    try {
        if (fileType === 'text/plain') {
            // Step 1: Load the document
            const loader = new TextLoader(filePath);
            const docs = await loader.load();
            console.log('Loaded text document:', docs);
            return docs.map(doc => doc.pageContent).join('\n');
        }

        throw new Error(`Unsupported file type: ${fileType}`);
    } catch (error) {
        console.error('Error processing file:', error);
        if (error.message.includes('ENOENT')) {
            throw new Error('File not found or cannot be read');
        } else {
            throw new Error(`Processing failed: ${error.message}`);
        }
    }
}
export const createRAGChainFromText = async (text, documentId) => {
    try {
        const docs = [{ 
            pageContent: text, 
            metadata: { source: documentId } 
        }];
        // Step 2: Split text into chunks
        const textSplitter = new RecursiveCharacterTextSplitter({
            chunkSize: 500,
            chunkOverlap: 50,
        });
        const chunks = await textSplitter.splitDocuments(docs);
        console.log(`Split into ${chunks.length} chunks.`);
        
        // Step 3: Create vector store
        const embeddings = new OpenAIEmbeddings({
            openAIApiKey: process.env.OPENAI_API_KEY,
            modelName: 'text-embedding-3-small'
        });
        
        // Create embeddings and vector store
        const vectorStore = await MemoryVectorStore.fromDocuments(chunks, embeddings);
        console.log('Created vector store with', chunks.length, 'vectors');

        vectorStores.set(documentId, {
            vectorStore: vectorStore,
            chunkCount: chunks.length,
            processedAt: new Date(),
            originalText: docs.map(doc => doc.pageContent).join('\n'),
        });

        return {
            vectorStore,
            chunkCount: chunks.length,
            textLength: docs.map(doc => doc.pageContent).join('').length
        };
    
    } catch (error) {
        console.error('Error processing file:', error);
        if (error.message.includes('OPENAI_API_KEY')) {
            throw new Error('OpenAI API configuration error');
        } else if (error.message.includes('ENOENT')) {
            throw new Error('File not found or cannot be read');
        } else {
            throw new Error(`Processing failed: ${error.message}`);
        }
    }
}

// Export function to get stored vector store (for queries)
export const getVectorStore = (documentId) => {
    return vectorStores.get(documentId);
};