// backend/server.js
import express, { json } from 'express';
import cors from 'cors';
import multer from 'multer';
import qaRoutes from './routes/qa.js'; // <-- Add this import
import dotenv from 'dotenv';
import { processFile } from './utils/fileProcessor.js';
import fs from 'fs/promises';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(json());
app.use('/api', qaRoutes);
// File upload configuration
const upload = multer({ dest: 'uploads/' });

// File upload route (we'll build this)
app.post('/api/upload', upload.single('document'), async (req, res) => {
    try {
      const file = req.file;
      const filePath = file.path;
      const fileType = file.mimetype;
  
      const extractedText = await processFile(filePath, fileType);
      await fs.unlink(filePath);
  
      const documentId = 'doc-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
      
      res.json({ 
        message: 'File uploaded and processed successfully!',
        fileName: file.originalname,
        extractedText: extractedText,
        fileType: fileType,
        documentId: documentId, // Include this for the frontend
        textLength: extractedText.length
      });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Error processing file: ' + error.message });
    }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});