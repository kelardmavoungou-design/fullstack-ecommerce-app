# 🧪 Plan de Test - Système de Notifications Livreur

## 📋 Résumé des Tests

Ce document décrit tous les tests à effectuer pour valider les améliorations du système de notifications livreur.

---

## ✅ Test 1 : Persistence des Notifications

### Objectif
Vérifier que les notifications sont sauvegardées et restaurées après rechargement de la page.

### Étapes
1. Ouvrir l'application avec le composant `DeliveryNotificationDemo`
2. Créer 3 notifications différentes :
   - 1 nouvelle commande
   - 1 rappel de collecte
   - 1 notification urgente
3. Noter le nombre total de notifications affichées
4. Recharger la page (F5 ou Ctrl+R)
5. Observer le résultat

### Résultat Attendu
- ✅ Les 3 notifications sont toujours présentes
- ✅ Le compteur de non lues est maintenu
- ✅ L'ordre des notifications est préservé
- ✅ Les informations (titre, message, numéro) sont correctes

### Vérification Technique
```javascript
// Ouvrir la console du navigateur
console.log(localStorage.getItem('delivery_notifications'));
console.log(localStorage.getItem('delivery_unread_count'));
// Les données doivent être présentes au format JSON
```

### Statut : ⬜ À tester

---

## ✅ Test 2 : Limitation du Nombre de Notifications

### Objectif
Vérifier que le système limite correctement le nombre de notifications selon les paramètres.

### Étapes
1. Ouvrir le centre de notifications (bouton flottant)
2. Cliquer sur "Paramètres"
3. Régler le "Nombre maximum de notifications" à **20**
4. Fermer les paramètres
5. Cliquer sur "Test Limitation" (créer 15 notifications)
6. Attendre que toutes les notifications soient créées
7. Ouvrir le centre de notifications
8. Compter le nombre de notifications affichées

### Résultat Attendu
- ✅ Maximum 20 notifications sont présentes
- ✅ Les notifications les plus récentes sont conservées
- ✅ Les plus anciennes sont automatiquement supprimées
- ✅ Aucune erreur dans la console

### Test de Limite Extrême
1. Régler la limite à **10**
2. Créer 25 notifications rapidement
3. ✅ Vérifier que seulement 10 sont conservées

### Statut : ⬜ À tester

---

## ✅ Test 3 : Configuration du Son

### Objectif
Vérifier que les paramètres audio fonctionnent correctement.

### Test 3.1 : Activation/Désactivation
1. Ouvrir les paramètres
2. **Désactiver** "Son des notifications"
3. Créer une nouvelle notification
4. ✅ Aucun son ne doit être émis
5. **Réactiver** "Son des notifications"
6. Créer une nouvelle notification
7. ✅ Un son doit être émis

### Test 3.2 : Contrôle du Volume
1. Ouvrir les paramètres
2. S'assurer que le son est activé
3. Régler le volume à **100%**
4. Créer une notification urgente
5. Noter le volume sonore
6. Régler le volume à **20%**
7. Créer une notification urgente
8. ✅ Le son doit être nettement plus faible

### Test 3.3 : Sons par Priorité
1. Activer les sons à 50% volume
2. Cliquer sur "Test Son" dans la démo
3. Observer les 3 notifications :
   - Haute : Son aigu (1200Hz) + double bip
   - Moyenne : Son moyen (1000Hz)
   - Basse : Son grave (800Hz)
4. ✅ Les sons doivent être différenciés

### Statut : ⬜ À tester

---

## ✅ Test 4 : Vibration (Mobile uniquement)

### Objectif
Vérifier que la vibration fonctionne pour les notifications de priorité haute sur mobile.

### Prérequis
- Appareil mobile (Android/iOS)
- Navigateur compatible (Chrome, Safari, Firefox mobile)

### Étapes
1. Ouvrir l'application sur mobile
2. Ouvrir les paramètres
3. S'assurer que "Vibration" est **activée**
4. Créer une notification de **priorité haute** :
   - Nouvelle commande
   - Notification urgente
5. ✅ L'appareil doit vibrer (pattern: 200ms-100ms-200ms)

### Test Désactivation
1. Désactiver "Vibration" dans les paramètres
2. Créer une notification urgente
3. ✅ Aucune vibration

### Note
Sur desktop, la vibration ne fonctionnera pas (normal).

### Statut : ⬜ À tester

---

## ✅ Test 5 : Durées Personnalisées

### Objectif
Vérifier que les durées d'affichage sont respectées selon les paramètres.

### Étapes
1. Ouvrir les paramètres
2. S'assurer que "Fermeture automatique" est **activée**
3. Configurer les durées :
   - Basse : **3 secondes** (3000ms)
   - Moyenne : **5 secondes** (5000ms)
   - Haute : **10 secondes** (10000ms)
4. Créer une notification de priorité **haute**
5. Chronométrer le temps avant fermeture
6. ✅ La notification doit se fermer après ~10 secondes
7. Répéter avec priorités moyenne et basse
8. ✅ Vérifier les durées respectives

### Test Désactivation Auto-Close
1. Désactiver "Fermeture automatique"
2. Créer une notification
3. Attendre 30 secondes
4. ✅ La notification ne doit PAS se fermer automatiquement
5. Fermer manuellement avec le bouton X
6. ✅ La notification doit disparaître

### Statut : ⬜ À tester

---

## ✅ Test 6 : Centre de Notifications

### Objectif
Vérifier toutes les fonctionnalités du centre de notifications.

### Test 6.1 : Badge de Compteur
1. S'assurer qu'il n'y a aucune notification
2. Créer 3 nouvelles notifications
3. ✅ Le badge doit afficher "3"
4. Créer 7 notifications supplémentaires (total: 10)
5. ✅ Le badge doit afficher "9+" (limite d'affichage)

### Test 6.2 : Ouverture/Fermeture
1. Cliquer sur le bouton flottant
2. ✅ Le panneau s'ouvre avec animation
3. Cliquer sur le bouton X en haut à droite
4. ✅ Le panneau se ferme
5. Cliquer en dehors du panneau
6. ⚠️ Le panneau reste ouvert (comportement actuel)

### Test 6.3 : Affichage des Notifications
1. Ouvrir le centre
2. Vérifier que chaque notification affiche :
   - ✅ Icône emoji appropriée (🛒, 📦, 🚚, 🚨)
   - ✅ Titre correct
   - ✅ Message complet
   - ✅ Numéro de commande (si applicable)
   - ✅ Horodatage relatif ("Il y a X min")
   - ✅ Bouton de suppression (X)

### Test 6.4 : Marquage comme Lu
1. Créer 5 notifications
2. Ouvrir le centre
3. Vérifier l'en-tête : "5 non lues"
4. Cliquer sur "Tout marquer comme lu"
5. ✅ Le compteur passe à "Tout est à jour"
6. ✅ Le badge disparaît du bouton flottant

### Test 6.5 : Suppression
1. Créer 3 notifications
2. Ouvrir le centre
3. Cliquer sur le X d'une notification
4. ✅ Cette notification disparaît
5. ✅ Les autres restent visibles
6. Cliquer sur "Tout effacer"
7. ✅ Toutes les notifications disparaissent
8. ✅ Message "Aucune notification" s'affiche

### Test 6.6 : Horodatage
1. Créer une notification
2. Ouvrir immédiatement le centre
3. ✅ Doit afficher "À l'instant"
4. Attendre 2 minutes
5. ✅ Doit afficher "Il y a 2 min"
6. Créer une notification vieille de 2 heures (modifier manuellement)
7. ✅ Doit afficher "Il y a 2h"

### Statut : ⬜ À tester

---

## ✅ Test 7 : Interface de Paramètres

### Objectif
Vérifier que tous les contrôles de paramètres fonctionnent.

### Test 7.1 : Toggles
1. Ouvrir les paramètres
2. Pour chaque toggle (5 au total) :
   - ✅ État initial correct (bleu = activé, gris = désactivé)
   - ✅ Clic change l'état
   - ✅ L'icône change de couleur
   - ✅ Animation fluide

Toggles à tester :
- Afficher les notifications
- Son des notifications
- Vibration
- Fermeture automatique

### Test 7.2 : Sliders
1. Tester le slider "Volume" :
   - ✅ Valeur affichée en % (0-100)
   - ✅ Modification fluide
   - ✅ Son immédiatement affecté
2. Tester les sliders "Durées" (3 sliders) :
   - ✅ Valeurs en ms et secondes
   - ✅ Plage correcte (2-15s ou 2-20s)
   - ✅ Modification enregistrée
3. Tester le slider "Nombre maximum" :
   - ✅ Plage 10-100
   - ✅ Marqueurs affichés (10, 50, 100)

### Test 7.3 : Réinitialisation
1. Modifier tous les paramètres
2. Noter les valeurs modifiées
3. Cliquer sur "Réinitialiser aux valeurs par défaut"
4. ✅ Tous les paramètres reviennent aux valeurs par défaut :
   - Son : activé
   - Vibration : activée
   - Toasts : activés
   - Max : 50
   - Volume : 30%
   - Durées : 5s, 7s, 10s
   - Auto-close : activé

### Test 7.4 : Persistence des Paramètres
1. Modifier plusieurs paramètres
2. Fermer les paramètres
3. Recharger la page (F5)
4. Rouvrir les paramètres
5. ✅ Les modifications sont conservées

### Statut : ⬜ À tester

---

## ✅ Test 8 : Affichage des Toasts

### Objectif
Vérifier l'affichage et les animations des toasts.

### Test 8.1 : Animation d'Entrée
1. Créer une notification
2. Observer l'animation :
   - ✅ Glisse depuis la droite
   - ✅ Opacité de 0 à 100%
   - ✅ Échelle de 95% à 100%
   - ✅ Animation fluide (~300ms)

### Test 8.2 : Animation de Sortie
1. Créer une notification
2. Cliquer sur le bouton X
3. Observer :
   - ✅ Glisse vers la droite
   - ✅ Opacité de 100% à 0%
   - ✅ Animation fluide

### Test 8.3 : Styles par Type
Vérifier que chaque type a les bonnes couleurs :

| Type | Couleur fond | Bordure | Icône |
|------|--------------|---------|-------|
| new_order | Orange clair | Orange | 🔔 Bell orange |
| collection_reminder | Bleu clair | Bleue | 📦 Package bleu |
| delivery_ready | Vert clair | Verte | 🚚 Truck vert |
| urgent | Rouge clair | Rouge | 🚨 AlertCircle rouge |

### Test 8.4 : Priorité Haute
1. Créer une notification urgente (priorité haute)
2. Observer :
   - ✅ Ring rouge pulsant autour du toast
   - ✅ Étoile rouge animée (bounce) à côté du titre
   - ✅ Effet visuel plus prononcé

### Test 8.5 : Barre de Progression
1. Créer une notification avec durée de 5 secondes
2. Observer la barre en bas du toast :
   - ✅ Commence à 100% de largeur
   - ✅ Diminue progressivement
   - ✅ Atteint 0% à la fermeture
   - ✅ Couleur correspond au type

### Test 8.6 : Notifications Cliquables
1. Créer une notification avec callback :
```tsx
notifyNewOrder('CMD-123', 'Jean Dupont', () => {
  alert('Notification cliquée!');
});
```
2. Observer :
   - ✅ Badge "👆 Cliquer pour voir" affiché
   - ✅ Cursor pointer au survol
   - ✅ Effet de scale au hover
   - ✅ Callback exécuté au clic
   - ✅ Toast se ferme après le clic

### Statut : ⬜ À tester

---

## ✅ Test 9 : Tests Automatiques (Démo)

### Objectif
Vérifier que tous les tests automatiques de la démo fonctionnent.

### Test 9.1 : Test Persistence
1. Cliquer sur "1. Test Persistence"
2. ✅ Une notification est créée
3. ✅ Une alerte avec instructions s'affiche
4. Suivre les instructions
5. ✅ Validation de la persistence

### Test 9.2 : Test Limitation
1. Cliquer sur "2. Test Limitation"
2. ✅ 15 notifications sont créées successivement
3. ✅ Animation espacée (~100ms entre chaque)
4. ✅ Alerte finale avec instructions
5. ✅ Vérifier que la limite est respectée

### Test 9.3 : Test Son
1. Cliquer sur "3. Test Son"
2. ✅ Alerte d'introduction
3. ✅ 3 notifications avec sons différents :
   - Son 1 : Aigu + double bip (500ms)
   - Son 2 : Moyen (2000ms après)
   - Son 3 : Grave (4000ms après)
4. ✅ Les sons sont bien différenciés

### Test 9.4 : Test Vibration
1. Cliquer sur "4. Test Vibration"
2. ✅ Alerte vérifie le support
3. Si non supporté : message d'erreur
4. Si supporté : notification + vibration
5. ✅ Pattern de vibration correct

### Test 9.5 : Test Durées
1. Cliquer sur "5. Test Durées"
2. ✅ Alerte d'explication
3. ✅ 3 notifications avec durées différentes
4. Observer les fermetures :
   - Haute : ~10 secondes
   - Moyenne : ~7 secondes
   - Basse : ~5 secondes
5. ✅ L'ordre de disparition est correct

### Statut : ⬜ À tester

---

## ✅ Test 10 : Intégration et Performance

### Test 10.1 : Notifications Multiples Simultanées
1. Créer 5 notifications rapidement (< 1 seconde)
2. Observer :
   - ✅ Toutes sont affichées (empilées)
   - ✅ Pas de lag ou freeze
   - ✅ Animations fluides
   - ✅ Sons ne se chevauchent pas mal

### Test 10.2 : Stress Test
1. Créer 50 notifications rapidement
2. ✅ L'application reste réactive
3. ✅ Le centre de notifications scrolle correctement
4. ✅ Pas d'erreur dans la console
5. Ouvrir les DevTools → Performance
6. ✅ Pas de memory leak
7. ✅ CPU usage raisonnable

### Test 10.3 : LocalStorage
1. Créer 50 notifications
2. Ouvrir la console :
```javascript
const data = localStorage.getItem('delivery_notifications');
console.log('Taille:', new Blob([data]).size, 'bytes');
// Doit être < 50KB
```
3. ✅ Taille raisonnable
4. ✅ Format JSON valide

### Test 10.4 : Compatibilité Navigateurs
Tester sur :
- ✅ Chrome (dernière version)
- ✅ Firefox (dernière version)
- ✅ Safari (dernière version)
- ✅ Edge (dernière version)
- ✅ Chrome Mobile
- ✅ Safari iOS

### Statut : ⬜ À tester

---

## ✅ Test 11 : Cas Limites

### Test 11.1 : LocalStorage Plein
1. Remplir le localStorage (~5MB)
2. Créer une notification
3. ✅ Erreur catchée proprement
4. ✅ Message dans la console
5. ✅ L'app ne crash pas

### Test 11.2 : LocalStorage Désactivé
1. Désactiver localStorage dans le navigateur
2. Créer des notifications
3. ✅ Les notifications s'affichent quand même
4. ✅ Pas de persistence (normal)
5. ✅ Pas d'erreur fatale

### Test 11.3 : Données Corrompues
1. Ouvrir la console :
```javascript
localStorage.setItem('delivery_notifications', 'invalid json{');
```
2. Recharger la page
3. ✅ Erreur catchée
4. ✅ État par défaut restauré
5. ✅ L'app fonctionne normalement

### Test 11.4 : Message Très Long
1. Créer une notification avec message de 500 caractères
2. ✅ Le texte est affiché correctement
3. ✅ Le toast s'agrandit si nécessaire
4. ✅ Le centre de notifications affiche tout

### Test 11.5 : Caractères Spéciaux
1. Créer une notification avec emojis et caractères spéciaux
```tsx
notifyUrgent(
  '🚨 Urgent! 🔥',
  'Client: Jean-François O\'Reilly & Co. <test@example.com>',
  'CMD-12345'
);
```
2. ✅ Affichage correct
3. ✅ Pas d'injection HTML/XSS
4. ✅ Sauvegarde/restauration OK

### Statut : ⬜ À tester

---

## 📊 Récapitulatif des Tests

| # | Test | Priorité | Statut |
|---|------|----------|--------|
| 1 | Persistence | 🔴 Haute | ⬜ |
| 2 | Limitation | 🔴 Haute | ⬜ |
| 3 | Configuration Son | 🟡 Moyenne | ⬜ |
| 4 | Vibration | 🟢 Basse | ⬜ |
| 5 | Durées | 🟡 Moyenne | ⬜ |
| 6 | Centre Notifications | 🔴 Haute | ⬜ |
| 7 | Interface Paramètres | 🟡 Moyenne | ⬜ |
| 8 | Affichage Toasts | 🟡 Moyenne | ⬜ |
| 9 | Tests Auto Démo | 🟢 Basse | ⬜ |
| 10 | Performance | 🔴 Haute | ⬜ |
| 11 | Cas Limites | 🟡 Moyenne | ⬜ |

---

## 🎯 Tests Prioritaires (MVP)

Si temps limité, faire au minimum :

1. ✅ **Test 1** - Persistence (critique)
2. ✅ **Test 2** - Limitation (critique)
3. ✅ **Test 6.1-6.5** - Centre de notifications (critique)
4. ✅ **Test 10.1-10.3** - Performance de base
5. ✅ **Test 8.6** - Notifications cliquables

---

## 📝 Rapport de Test (Template)

```markdown
# Rapport de Test - Notifications Livreur
Date: [DATE]
Testeur: [NOM]
Environnement: [OS] - [NAVIGATEUR]

## Tests Effectués
- [ ] Test 1: Persistence - ✅ PASS / ❌ FAIL
  Commentaires: 
  
- [ ] Test 2: Limitation - ✅ PASS / ❌ FAIL
  Commentaires:
  
[...]

## Bugs Identifiés
1. [Description du bug]
   Sévérité: Critique / Moyenne / Basse
   Reproduction: [Étapes]
   
## Recommandations
- [Recommandation 1]
- [Recommandation 2]

## Conclusion
- Total tests: X
- Réussis: Y
- Échoués: Z
- Système prêt pour production: OUI / NON
```

---

## ✅ Validation Finale

Avant de marquer le système comme "prêt pour production", vérifier :

- [ ] Tous les tests prioritaires passent
- [ ] Aucun bug critique
- [ ] Performance acceptable (< 100ms pour créer une notification)
- [ ] Compatibilité Chrome, Firefox, Safari
- [ ] Documentation complète
- [ ] Démo fonctionnelle
- [ ] Code propre (pas d'erreurs lint)
- [ ] LocalStorage testé et sécurisé

---

**Système prêt pour mise en production ! 🚀**

