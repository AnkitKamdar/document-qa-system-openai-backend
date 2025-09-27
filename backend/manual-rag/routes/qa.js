// backend/routes/qa.js
import { Router } from 'express';
const router = Router();
import { processDocument } from '../utils/documentProcessor.js';
import { answerQuestion } from '../utils/questionAnswer.js';

// Store processed documents in memory (in real apps, use database)
let processedDocuments = new Map();

router.post('/process-document', async (req, res) => {
  try {
    const { text, documentId } = req.body;

    if (!text || !documentId) {
      return res.status(400).json({ error: 'Missing text or documentId' });
    }
    console.log('Processing document...');
    const chunks = await processDocument(text, documentId);

    // Store in memory
    processedDocuments.set(documentId, {
      chunks: chunks,
      processedAt: new Date(),
      originalLength: text.length
    });

    res.json({
      message: 'Document processed successfully',
      documentId: documentId,
      chunkCount: chunks.length,
      processedAt: new Date()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/ask-question', async (req, res) => {
  try {
    const { question, documentId } = req.body;

    const documentChunks = processedDocuments.get(documentId);
    if (!documentChunks) {
      return res.status(404).json({ error: 'Document not found' });
    }

    console.log(`Answering question for document: ${documentId}`);
    const result = await answerQuestion(question, documentChunks.chunks);

    res.json({
      ...result,
      documentId: documentId,
      answeredAt: new Date(),
      chunkCount: documentChunks.chunks.length
    });
  } catch (error) {
    console.error('Ask question error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/documents', (req, res) => {
  const documents = Array.from(processedDocuments.entries()).map(([id, data]) => ({
    id,
    chunkCount: data.chunks.length,
    processedAt: data.processedAt,
    originalLength: data.originalLength
  }));

  res.json({ documents });
});

export default router;