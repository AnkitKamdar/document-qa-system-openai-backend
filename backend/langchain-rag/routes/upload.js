import { Router } from 'express';
import multer from 'multer';
import fs from 'fs/promises';
import { extractRawText } from '../chains/ragChain.js';

const upload = multer({ dest: 'uploads/' });
const router = Router();

const rawDocuments = new Map(); 

router.post('/upload', upload.single('document'), async (req, res) => {
    try {
        const { file } = req;
        if (!file) {
            return res.status(400).send('No file uploaded.');
        }
        const { path: filePath, mimetype: fileType } = file;
        const documentId = 'doc-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);

        console.log(`Received file: ${file.originalname} (${fileType}) at ${filePath}`);

        const extractedText = await extractRawText(filePath, fileType);

        rawDocuments.set(documentId, {
            text: extractedText,
            fileName: file.originalname,
            fileType: file.mimetype
        });
        // Clean up uploaded file
        await fs.unlink(filePath);

        res.json({
            message: 'File uploaded and processed successfully!',
            documentId,
            fileName: file.originalname,
            extractedText: extractedText,
            textLength: extractedText.length,
            fileType: fileType,
            processedAt: new Date().toISOString()
        });
    } catch (error) {
        console.error('Upload error:', error.message);
        
        // Clean up file if processing fails
        if (req.file) {
            try {
                await fs.unlink(req.file.path);
            } catch (cleanupError) {
                console.error('Cleanup error:', cleanupError.message);
            }
        }
        
        res.status(500).json({ 
            error: 'File processing failed',
            details: error.message 
        });
    }
});

export default router;