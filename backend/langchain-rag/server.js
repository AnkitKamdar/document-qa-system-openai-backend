import express, { json } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import uploadRoutes from './routes/upload.js'; // Placeholder to ensure module is treated as ES module
import processRoutes from './routes/process.js'; // Placeholder to ensure module is treated as ES module
import qaRoutes from './routes/qa.js'; // Placeholder to ensure module is treated as ES module
dotenv.config({ path: '../.env' });

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(json());

app.use('/api', uploadRoutes);
app.use('/api', processRoutes);
app.use('/api', qaRoutes);

// app.use('/api/test', (req, res) => {
//     res.json({ message: 'LangChain RAG Backend connected!' });
// });

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});