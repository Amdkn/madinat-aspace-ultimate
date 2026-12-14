# ADR-010 — Un budget de rendu mesurable : moins de 100 appels de dessin

- Statut : adopté · 2026-12-14
- Contexte : objectif SPEC-001, ≥ 50 i/s sur un portable à GPU intégré. Les images/s ne se mesurent pas dans la
  session de développement (rendu logiciel CPU). Ce qui coûte sur un GPU intégré et se mesure partout : le nombre
  d'appels de dessin (y compris la passe d'ombre), les triangles, la résolution.
- Décision :
  1. `src/world/batch.ts` fusionne toute géométrie statique non instanciée par (matériau, ombres) ; ce qui bouge porte
     `userData.dynamic` (gong, hologramme, voiles des portails, balise, membres de l'avatar, rotors).
  2. Instanciation de ce qui se répète : 48 lampes de pupitre (couleur par instance), 14 voitures autonomes.
  3. Résolution adaptative : ×0,25 par palier entre ×0,75 et min(écran, ×1,75) selon le temps de trame
     (> 22 ms : baisse ; < 13 ms : hausse). `?fixedres` la fige.
  4. `?perf` affiche i/s, ms, appels et triangles : la mesure finale se fait sur la machine du fondateur.
- Mesure (`node scripts/perf.mjs`, 1280×720) : Porte Sud 315 → **95** appels ; pavillon Forge 119 → **60** ;
  vue aérienne 318 → **96** ; ~80 k triangles.
- Conséquences : + marge pour le quartier dense et les personnages ; − la culture par objet est plus grossière
  (de grands maillages fusionnés), acceptable à l'échelle d'une cité de 436 m.
