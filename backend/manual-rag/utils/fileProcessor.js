// backend/utils/fileProcessor.js
import { promises as fs } from 'fs';
import pdfParse from 'pdf-parse';
import { extractRawText } from 'mammoth';

export async function processFile(filePath, fileType) {
  try {
    if (fileType === 'text/plain') {
      return await fs.readFile(filePath, 'utf8');
    }
    
    if (fileType === 'application/pdf') {
      const pdfBuffer = await fs.readFile(filePath);
      const pdfData = await pdfParse(pdfBuffer);
      return pdfData.text;
    }
    
    if (fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const result = await extractRawText({ path: filePath });
      return result.value;
    }
    
    throw new Error('Unsupported file type');
  } catch (error) {
    console.error('Error processing file:', error);
    throw error;
  }
}

// export default { processFile };