# Site de Tout à un prix

Pages publiques de l'app (GitHub Pages, branche `main`, dossier racine) :

- https://syzengod.github.io/tout-a-un-prix-site/
- https://syzengod.github.io/tout-a-un-prix-site/confidentialite.html (URL donnée à Apple et Google)
- https://syzengod.github.io/tout-a-un-prix-site/assistance.html (URL d'assistance et de suppression de compte)
- https://syzengod.github.io/tout-a-un-prix-site/duel.html?c=CODE (liens de duel envoyés entre amis)
- les mêmes pages traduites dans `en/`, `es/`, `pt/`, `de/`, `it/`, `nl/`, `pl/` et `tr/` (sauf la politique, en français)

**Ne pas modifier ces pages à la main.** Elles sont fabriquées depuis le dépôt de l'app :

```bash
cd tout-a-un-prix
npm test
node outils/site/generer.mjs ../tout-a-un-prix-site
```

Ne pas renommer ce dépôt : les adresses sont enregistrées chez Apple, chez Google et dans l'app.
