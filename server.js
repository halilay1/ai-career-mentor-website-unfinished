// server.js
// OpenAI backend version (chat/completions)

const express = require('express');
const cors = require('cors');
require('dotenv').config();
const path = require('path');

// EXPRESS APP
const app = express();
const PORT = 3000;

// MIDDLEWARE
app.use(cors({ origin: '*' }));
app.use(express.json());

// index.html aynı klasördeyse bunu servis edelim
app.use(express.static(path.join(__dirname)));

// Sistem promptu (modelin kimliği gibi düşün)
const SYSTEM_PROMPT = `
You are an AI career mentor.
The user will tell you their university major.
Your job:
1. Suggest 3–5 realistic career paths for that major.
2. For each path:
   - Job Title
   - What you do daily (2 sentences, simple English)
   - Key skills to learn now (bullet style)
   - First step this month (1 concrete action)
Be honest if it usually requires a master's degree, license, or certification.
Be supportive, practical, not vague.
Return it as clean readable text, not JSON.
`;

// /chat endpoint'i: frontend buraya major yolluyor
app.post('/chat', async (req, res) => {
    try {
        const { major } = req.body;

        // input kontrol
        if (!major || typeof major !== 'string') {
            return res.status(400).json({ error: 'Major is required' });
        }

        // api key kontrol
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
            return res.status(500).json({ error: 'OpenAI API key not configured' });
        }

        // OpenAI API'ye istek at
        // endpoint: /v1/chat/completions
        // model: gpt-4o-mini (ucuz ve yeterli)
        const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    { role: 'system', content: SYSTEM_PROMPT },
                    { role: 'user', content: `My major is: ${major}` }
                ],
                temperature: 0.7,
                max_tokens: 500
            })
        });

        // OpenAI cevabını JSON'a çevir
        const data = await openaiResponse.json().catch(() => null);

        // OpenAI tarafında hata varsa
        if (!openaiResponse.ok) {
            console.error('OpenAI API Error:', data);
            return res.status(openaiResponse.status).json({
                error: data?.error?.message || 'Failed to get response from OpenAI'
            });
        }

        // Asıl cevap
        const aiText = data.choices?.[0]?.message?.content || 'No response';

        // frontend'e geri gönder
        return res.json({ response: aiText });

    } catch (err) {
        console.error('Server Error in /chat:', err);
        return res.status(500).json({
            error: err.message || 'Internal server error'
        });
    }
});

// sağlık testi
app.get('/health', (req, res) => {
    res.json({
        status: 'server is running',
        message: 'POST to /chat with { "major": "your_major" }'
    });
});

// server'ı başlat
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(
        `🔑 OPENAI_API_KEY loaded: ${
            process.env.OPENAI_API_KEY ? '✓ Yes' : '✗ No (check .env)'
        }`
    );
});
