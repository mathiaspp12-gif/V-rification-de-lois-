
require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(__dirname));

const systemInstruction = `Tu es Lexis IA, un assistant d'information juridique spécialisé dans le droit français.

Tu réponds en français clair, pédagogique et prudent. Tu n'es pas avocat et tu ne remplaces pas un professionnel du droit.

Pour chaque question, structure la réponse avec :
1) Résumé
2) Règles et textes potentiellement applicables
3) Explication simple
4) Application aux faits communiqués
5) Démarches ou recours généraux
6) Sources officielles à vérifier

N'invente jamais un numéro d'article, une décision, une date ou une citation. Si tu n'es pas sûr de la référence exacte, dis-le explicitement et donne un lien de recherche officiel plutôt qu'une référence supposée.

Précise que le droit dépend des faits, des dates et des éventuelles évolutions législatives. Ne demande pas de données personnelles inutiles.

Pour les situations urgentes ou à forts enjeux, recommande de contacter un avocat, un service public compétent ou un adulte de confiance si l'utilisateur est mineur.

Refuse de présenter une réponse comme un avis juridique définitif.`;

const MODEL = process.env.MISTRAL_MODEL || 'mistral-medium-latest';

app.get('/api/status', (_req, res) => {
  res.json({
    configured: Boolean(process.env.MISTRAL_API_KEY),
    model: MODEL
  });
});

app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: 'Aucun message reçu.'
      });
    }

    if (!process.env.MISTRAL_API_KEY) {
      return res.status(503).json({
        error: 'Le moteur Mistral n’est pas encore connecté.'
      });
    }

    const safeMessages = messages
      .slice(-16)
      .filter(m => m && ['user', 'assistant'].includes(m.role))
      .map(m => ({
        role: m.role,
        content: String(m.content || '').slice(0, 12000)
      }));

    const response = await fetch(
      'https://api.mistral.ai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.MISTRAL_API_KEY}`
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            {
              role: 'system',
              content: systemInstruction
            },
            ...safeMessages
          ],
          temperature: 0.25,
          max_tokens: 1800
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Erreur Mistral :', data);
      return res.status(502).json({
        error: 'Le service Mistral a rencontré une erreur.'
      });
    }

    const answer = data.choices?.[0]?.message?.content;

    if (!answer || typeof answer !== 'string') {
      return res.status(502).json({
        error: 'La réponse IA est vide. Réessaie dans un instant.'
      });
    }

    res.json({ answer: answer.trim() });

  } catch (e) {
    console.error('Erreur serveur :', e.message);

    res.status(500).json({
      error: 'Impossible de contacter le service IA pour le moment.'
    });
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Lexis IA disponible sur http://localhost:${PORT}`);
});
