require('dotenv').config();
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const systemInstruction = `Tu es Lexis IA, un assistant d'information juridique spécialisé dans le droit français. Tu réponds en français clair, pédagogique et prudent. Tu n'es pas avocat et tu ne remplaces pas un professionnel du droit. Pour chaque question, structure la réponse avec : 1) résumé, 2) règles et textes potentiellement applicables, 3) explication simple, 4) application aux faits communiqués, 5) démarches ou recours généraux, 6) sources officielles à vérifier. N'invente jamais un numéro d'article, une décision, une date ou une citation. Si tu n'es pas sûr de la référence exacte, dis-le explicitement et donne un lien de recherche officiel plutôt qu'une référence supposée. Précise que le droit dépend des faits, des dates et des éventuelles évolutions législatives. Ne demande pas de données personnelles inutiles. Pour les situations urgentes ou à forts enjeux, recommande de contacter un avocat, un service public compétent ou un adulte de confiance si l'utilisateur est mineur. Refuse de présenter une réponse comme un avis juridique définitif.`;

app.get('/api/status', (_req, res) => {
  res.json({ configured: Boolean(process.env.GEMINI_API_KEY), model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' });
});

app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) return res.status(400).json({ error: 'Aucun message reçu.' });
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'Le moteur IA n’est pas encore connecté. Ajoute une clé Gemini dans le fichier .env du serveur pour activer les réponses.' });
    const safeMessages = messages.slice(-16).map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content || '').slice(0, 12000) }] }));
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: systemInstruction }] }, contents: safeMessages, generationConfig: { temperature: 0.25, maxOutputTokens: 1800 } })
    });
    const data = await response.json();
    if (!response.ok) return res.status(502).json({ error: data.error?.message || 'Le service IA a rencontré une erreur.' });
    const answer = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('\n').trim();
    if (!answer) return res.status(502).json({ error: 'La réponse IA est vide. Réessaie dans un instant.' });
    res.json({ answer });
  } catch (e) {
    res.status(500).json({ error: 'Impossible de contacter le service IA pour le moment.' });
  }
});

app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`Lexis IA disponible sur http://localhost:${PORT}`));
