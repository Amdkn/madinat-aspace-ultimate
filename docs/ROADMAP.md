# Feuille de route

Chaque étape : moins d'une journée, vérifiée sur l'artefact servi (`npm run verify`).

| Étape | Contenu | Preuve de « fait » |
| --- | --- | --- |
| **v2.0** (livré) | Civilization Engine, ville canonique, 5 modes de déplacement + parachute, Pont, Souk BD01, Mode Architecte, énergie, LIVE GitHub, journal R10 | 15 tests verts, 9 scénarios Playwright, 0 erreur console |
| **v2.1** (livré) | Adaptateur Cubefarm LIVE (ADR-006), courses Liberty Ride + balise de mission, couronne à 8 avenues (ADR-007), Galerie des Portails (Dunes, Planétarium, Grille) | 23 tests ; contrat contre un vrai `cubefarm --demo` ; 13 scénarios Playwright, 0 erreur |
| **v2.4a** (livré) | Adaptateur Agent Office en lecture seule, miroir côté serveur du jeu (ADR-009) | contrat contre un vrai Agent Office ; worker réel visible dans la Forge |
| **v2.2** (livré) | Écritures Cubefarm par relais (ADR-008) : merge au Gong, message au CEO ; collisions de bâtiments ; avatar articulé ; tours à vent, fontaines ; écran d'ouverture | 28 tests ; merge réel d'une PR démo cliqué dans le jeu ; 15 scénarios, 0 erreur |
| **v2.3** (livré) | Dépôt dédié ; CI GitHub (tests, build, contrat Cubefarm) ; Pont : demandes d'embauche Cubefarm (valider/refuser) et embauche par pavillon | 30 tests ; embauche validée et agent embauché côté démo (33 → 35 agents) |
| **v2.4b** (livré) | Passe performance (ADR-010) : fusion statique, instanciation, résolution adaptative, `?perf` | 315 → 95 appels de dessin à la Porte Sud |
| **v2.4c** (livré) | Harat al-Qanat : quartier dense assemblé à partir d'un kit de 12 pièces instanciées, foule de 70 passants (ADR-011) | 4 tests ; ≤ 116 appels de dessin |
| **v2.4d** (livré) | Chaîne personnage complète : Noor, technicienne B3 (image Drive → modèle → 18 os → 4 animations → GLB 256 Ko → jeu) (ADR-012) | 3 tests ; GLB chargé et animé dans le jeu |
| v2.3 | Blender Factory : lots 01–12 de l'Art Bible → GLB (LOD, collisions) remplaçant les primitives | taille des GLB, i/s mesurés sur GPU intégré |
| v2.4 | Intérieurs à étages (dollhouse, isolation d'étage), portails R&D jouables (Dunes solaires, Planétarium, Grille) | captures + navigation clavier |
| v2.5 | Visiteurs multi-joueurs (clients de la Marketplace) via Agent Office, hébergé sur Coolify | instance de test joignable |
| v2.6 | Économie réelle : offres BD01 → paiement → enclave (Stripe en mode test d'abord) | reçu de paiement test |
