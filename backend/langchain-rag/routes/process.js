import { Router } from 'express';
import { createRAGChainFromText } from '../chains/ragChain.js';
const router = Router();

router.post('/process-document', async (req, res) => {
    try {
        const { text, documentId } = req.body;
        if (!text || !documentId) {
            return res.status(400).json({ error: 'Missing text or documentId' });
        }

        const result = await createRAGChainFromText(text, documentId);
        res.json({
            message: 'Document processed successfully',
            documentId: documentId,
            chunkCount: result.chunkCount,
            processedAt: new Date(),
        });
    } catch (error) {
        console.error('Error processing document:', error);
        res.status(500).json({ error: 'Failed to process document' });
    }
});

export default router;