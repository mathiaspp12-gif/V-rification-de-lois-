# Lexis IA — Assistant d'information juridique

Application web responsive en français : interface de chat, historique local, recherche vers les sources officielles et export PDF via l'impression du navigateur.

## Démarrage

1. Installer Node.js 18 ou plus récent.
2. Dans ce dossier, lancer `npm install`.
3. Copier `.env.example` vers `.env`.
4. Ajouter une clé API Gemini dans `GEMINI_API_KEY` dans `.env` (cette clé reste côté serveur).
5. Lancer `npm start` puis ouvrir `http://localhost:3000`.

Sans clé API, l'interface et les liens officiels fonctionnent, mais l'assistant ne peut pas générer de réponses. L'API Gemini peut entraîner des coûts ou avoir des quotas selon le compte et l'offre. Ne publiez jamais votre fichier `.env`.

## Fonctionnalités

- Chat avec historique conservé dans le navigateur (localStorage)
- Assistant configuré pour l'information juridique française et la prudence sur les références
- Liens vers Légifrance, Service-Public.fr et Justice.fr
- Recherche sur Légifrance
- Export/Impression PDF
- Mode sombre, interface mobile

## Limites importantes

Cette version ne dispose pas encore d'une connexion directe à l'API officielle Légifrance ni d'une base de jurisprudence indexée. Les réponses générées par l'IA doivent être vérifiées sur les sites officiels. L'historique est local à l'appareil et n'est pas synchronisé entre appareils. Avant une mise en production, ajouter une authentification, une politique de confidentialité, une protection anti-abus, une limitation de débit et une vraie base de données sécurisée.
