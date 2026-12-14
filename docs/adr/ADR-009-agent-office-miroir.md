# ADR-009 — Agent Office en lecture seule, par un miroir du serveur du jeu

- Statut : adopté · 2026-12-14
- Contexte : Agent Office (AgentSystemLabs, MIT) exige une session authentifiée de sa propre origine sur `/ws` ;
  un navigateur ne peut pas s'y connecter depuis la page du jeu, et un simple relais HTTP ne suffit pas.
- Décision : le serveur Vite du jeu (dev et preview) tient **un** miroir (`src/server/agentOfficeMirror.ts`) : il se
  connecte avec `AGENT_OFFICE_PASSWORD` (jamais envoyé au navigateur), plie les trames avec la traduction pure
  (`src/adapters/agentOffice.ts`) et sert `GET /agentoffice/snapshot`. Le navigateur (`?agentoffice=1`) lit ce
  résumé toutes les 1,5 s et l'ingère avec l'origine `agentoffice`. Étage d'Agent Office n → pavillon n dans l'ordre
  de Cubefarm. Lecture seule : rien n'est envoyé à part la connexion.
- Preuve : `npm run contract:agent-office` contre un vrai Agent Office @852e2ab lancé sur un clone de ce dépôt
  (1 étage, 1 worker shell) ; 3 tests unitaires ; scénario navigateur : le worker réel apparaît dans la Forge.
- Limite constatée : dans la session de développement, Agent Office ne peut pas lire ses issues et PR (il passe par
  GraphQL GitHub, bloqué ici) ; la traduction de ces tableaux est couverte par les tests unitaires.
- Suite : commandes (embaucher un worker, envoyer un prompt) avec double clic, comme ADR-008.
