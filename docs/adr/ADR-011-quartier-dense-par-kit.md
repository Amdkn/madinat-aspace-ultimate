# ADR-011 — Un quartier dense d'abord, assemblé à partir d'un kit

- Statut : adopté · 2026-12-14
- Contexte : la cité est vaste et clairsemée ; l'Art Bible (prompt 19) demande un kit modulaire, pas des bâtiments
  entiers générés. Élargir la ville avant d'avoir un quartier crédible diluerait l'effort.
- Décision : **Harat al-Qanat**, au sud-ouest (207°–243°, 179–214 m), dans le prolongement de l'avenue de la
  couronne à 225°. La disposition est **pure et déterministe** (`src/domain/district.ts`) : grand-rue radiale, rue en
  anneau à 197 m, place à fontaine, ~45 parcelles étroites remplies de pièces du kit (modules de mur par étage, portes
  en arc, moucharabiehs, fenêtres éclairées la nuit, auvents et étals sur les rues passantes, tours à vent, jardins et
  canopées solaires en toiture, lanternes, jardinières). Le rendu instancie chaque pièce (`src/world/district.ts`) ;
  les parcelles sont solides (collisions du domaine) ; 70 passants marchent sur les boucles de rues, s'arrêtent aux
  étals, et deux tiers rentrent la nuit. Les villas de ce secteur sont retirées.
- Preuve : 4 tests (densité, les 11 pièces employées, rues praticables, bâtiments solides, chemins hors bâtiments) ;
  captures `16-harat-aerial`, `17-harat-street`, `18-harat-night` ; coût mesuré : 91 appels dans la rue.
- Suite : intérieurs de quelques parcelles (échoppes), activités des passants liées à l'économie (clients du Souk).
