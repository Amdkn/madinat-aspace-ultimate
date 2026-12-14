# ADR-012 — La chaîne personnage : image → modèle → squelette → mouvement → GLB → jeu

- Statut : adopté · 2026-12-14
- Contexte : l'Art Bible (§9, §11) prévoit des planches de personnages comme références pour Blender et des GLB au
  runtime. Aucun personnage n'avait encore traversé toute la chaîne ; sans outil de génération d'images (choix
  Low-Tech), la chaîne doit partir des planches existantes et produire des fichiers ouverts.
- Décision : un premier personnage, **Noor (technicienne B3)**, mené au bout :
  1. **Image** : planche « Solarpunk Utility Jumpsuit Turnaround » du dossier Drive « MAS Art Bible » (non copiée dans
     ce dépôt public ; référence par son titre).
  2. **Modèle** : `src/characters/b3Technician.ts`, pièces basse définition aux couleurs de sommets reprises de la
     planche (marine, émeraude, noir, peau, cheveux, lunettes).
  3. **Squelette** : 18 os humanoïdes (noms de type Mixamo), liaison rigide par pièce.
  4. **Mouvement** : Repos, Marche, Travail (elle lit son terminal de poignet), Salut — pistes de quaternions.
  5. **Fichier** : `npm run export:character` → `public/models/b3-technician.glb` (256 Ko, sommets indexés),
     ouvrable dans Blender pour la passe L3 (retopologie, PBR, poids lissés).
  6. **Jeu** : `src/world/noor.ts` charge **ce fichier** (GLTFLoader + AnimationMixer) ; elle marche de la Porte
     Royale à la place de Harat al-Qanat, travaille à la fontaine, salue le joueur, et sa fiche (E) raconte la chaîne.
- Preuve : 3 tests (squelette et clips valides, GLB conforme avec 18 articulations et 4 animations, trajet
  praticable) ; scénario navigateur : chargement, marche, salut, fiche, travail atteint à la fontaine ; captures
  `19-noor-walk`, `20-noor-wave`.
- Limites : pas de lissage des poids aux articulations ni de visage détaillé dans cette passe ; c'est le rôle de la
  passe Blender, qui repart de ce GLB.
