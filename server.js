
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));

// Détection automatique du dossier contenant le site
const publicPath = path.join(__dirname, "public");
app.use(express.static(publicPath));

// Informations juridiques générales
const glossary = {
  bail: "Le bail est un contrat qui définit les conditions de location d'un logement ou d'un local.",
  expulsion: "L'expulsion est une procédure encadrée par la loi permettant, sous certaines conditions, de faire quitter un logement à son occupant.",
  licenciement: "Le licenciement est la rupture du contrat de travail à l'initiative de l'employeur.",
  prescription: "La prescription est le délai au-delà duquel une action en justice peut ne plus être recevable.",
  "mise en demeure": "La mise en demeure est une demande formelle adressée à une personne pour qu'elle respecte une obligation.",
  "vice caché": "Un vice caché est un défaut non apparent qui existait au moment de l'achat et qui peut rendre le bien impropre à son usage ou en diminuer fortement l'utilité.",
  "periode d'essai": "La période d'essai permet à l'employeur et au salarié d'évaluer si la relation de travail leur convient.",
  rétractation: "Le droit de rétractation permet, dans certains cas prévus par la loi, de revenir sur un achat ou un contrat dans un délai déterminé."
};

const topics = [
  {
    name: "logement",
    words: ["logement", "proprietaire", "locataire", "loyer", "loyers", "appartement", "maison", "expulsion", "bail", "location"]
  },
  {
    name: "travail",
    words: ["travail", "employeur", "salarie", "licenciement", "salaire", "patron", "contrat", "entreprise", "stage"]
  },
  {
    name: "consommation",
    words: ["achat", "acheter", "remboursement", "rembourser", "commande", "garantie", "magasin", "vendeur", "arnaque", "retractation"]
  },
  {
    name: "famille",
    words: ["famille", "divorce", "parents", "garde", "enfant", "pension", "mariage", "heritage"]
  },
  {
    name: "penal",
    words: ["plainte", "vol", "violence", "agression", "menace", "police", "gendarmerie", "infraction", "victime"]
  },
  {
    name: "ecole",
    words: ["college", "lycee", "ecole", "eleve", "professeur", "exclusion", "harcelement", "scolaire"]
  }
];

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, " ");
}

function detectTopic(message) {
  const text = normalize(message);

  let bestTopic = null;
  let bestScore = 0;

  for (const topic of topics) {
    const score = topic.words.filter(word => {
      return text.includes(normalize(word));
    }).length;

    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic.name;
    }
  }

  return bestTopic;
}

function officialSources(topic) {
  const links = [
    {
      name: "Légifrance - Textes officiels",
      url: "https://www.legifrance.gouv.fr/"
    },
    {
      name: "Service-Public.fr",
      url: "https://www.service-public.fr/"
    },
    {
      name: "Justice.fr",
      url: "https://www.justice.fr/"
    }
  ];

  const searches = {
    logement: "https://www.service-public.fr/particuliers/vosdroits/N19808",
    travail: "https://www.service-public.fr/particuliers/vosdroits/N19806",
    consommation: "https://www.service-public.fr/particuliers/vosdroits/N240",
    famille: "https://www.service-public.fr/particuliers/vosdroits/N19805",
    penal: "https://www.service-public.fr/particuliers/vosdroits/N19807",
    ecole: "https://www.education.gouv.fr/"
  };

  if (searches[topic]) {
    links.unshift({
      name: "Informations sur le domaine concerné",
      url: searches[topic]
    });
  }

  return links;
}

function makeAnswer(message) {
  const text = normalize(message);

  if (text.length < 8) {
    return "Peux-tu préciser ta question ? Décris simplement ce qui s'est passé et ce que tu souhaites savoir.";
  }

  // Recherche dans le petit glossaire intégré
  for (const [word, explanation] of Object.entries(glossary)) {
    if (text.includes(normalize(word))) {
      return `### Définition : ${word}\n\n${explanation}\n\nCette définition est générale. Pour t'expliquer les règles applicables à ta situation, peux-tu me donner un peu plus de contexte ?`;
    }
  }

  const topic = detectTopic(message);

  if (!topic) {
    return "Je n'arrive pas encore à identifier précisément le domaine juridique concerné.\n\nPeux-tu préciser s'il s'agit de logement, de travail, de consommation, de famille, de pénal ou d'école ? Tu peux aussi reformuler ta question avec des mots plus simples.";
  }

  const questions = {
    logement: "Ton propriétaire veut-il mettre fin à ton bail, te donner un préavis ou te demander de partir immédiatement ?",
    travail: "Es-tu salarié, stagiaire ou en période d'essai ? Que t'a annoncé ton employeur exactement ?",
    consommation: "As-tu acheté en magasin ou sur Internet ? Quand as-tu effectué cet achat ?",
    famille: "Ta question concerne-t-elle tes parents, la garde d'un enfant, une séparation ou un autre sujet familial ?",
    penal: "Parles-tu d'une situation que tu as vécue, dont tu as été témoin ou d'une question générale sur la loi ?",
    ecole: "Ta question concerne-t-elle une sanction, une exclusion, le règlement intérieur ou une situation de harcèlement ?"
  };

  const names = {
    logement: "Logement",
    travail: "Droit du travail",
    consommation: "Consommation",
    famille: "Droit de la famille",
    penal: "Droit pénal",
    ecole: "Droit scolaire"
  };

  const links = officialSources(topic);

  return `### Domaine détecté : ${names[topic]}

J'ai identifié le domaine général de ta question.

### Pour mieux comprendre

${questions[topic]}

### Sources officielles à consulter

${links.map(link => `- [${link.name}](${link.url})`).join("\n")}

Je préfère te demander des précisions plutôt que d'inventer une règle ou un article de loi.`;
}

// Vérification du fonctionnement
app.get("/api/status", (_req, res) => {
  res.json({
    configured: true,
    mode: "local-rules",
    message: "Moteur juridique local actif"
  });
});

// Conversation
app.post("/api/chat", (req, res) => {
  try {
    const { messages } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Aucun message reçu."
      });
    }

    const lastMessage = messages[messages.length - 1];

    if (!lastMessage || !lastMessage.content) {
      return res.status(400).json({
        error: "Message vide."
      });
    }

    const answer = makeAnswer(lastMessage.content);

    res.json({ answer });

  } catch (error) {
    console.error("Erreur Lexis IA :", error);

    res.status(500).json({
      error: "Une erreur interne est survenue."
    });
  }
});

// Page principale
app.get("/", (_req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Lexis IA démarré sur le port ${PORT}`);
});
