# Guide de Test - Persistance des Notifications Vendeur

## Problème résolu
Les notifications du vendeur disparaissaient lors de l'actualisation de la page car elles n'étaient stockées que dans l'état React.

## Solution implémentée
- Ajout de la persistance des notifications dans `localStorage`
- Chargement automatique des notifications au démarrage
- Sauvegarde automatique lors des modifications

## Comment tester

### 1. Préparer l'environnement
```bash
# Démarrer le backend
cd backend
npm start

# Dans un autre terminal, démarrer le frontend
cd frontend
npm run dev
```

### 2. Test de persistance des notifications

#### Étape 1 : Se connecter en tant que vendeur
1. Ouvrir http://localhost:3000
2. Se connecter avec un compte vendeur
3. Aller sur le dashboard vendeur

#### Étape 2 : Générer des notifications
1. Ouvrir la console du navigateur (F12)
2. Exécuter le script de test backend :
```bash
cd backend
node test-seller-notifications.js
```

#### Étape 3 : Vérifier l'affichage
1. Vérifier que les notifications apparaissent dans le centre de notifications
2. Vérifier que le compteur de notifications non lues s'affiche correctement

#### Étape 4 : Test de persistance
1. **Actualiser la page** (F5 ou Ctrl+R)
2. Vérifier que les notifications sont toujours présentes
3. Vérifier que le compteur de notifications non lues est conservé

#### Étape 5 : Test des actions
1. Marquer toutes les notifications comme lues
2. Actualiser la page
3. Vérifier que le compteur est à 0
4. Supprimer une notification
5. Actualiser la page
6. Vérifier que la notification supprimée n'apparaît plus

### 3. Vérification dans le localStorage

Ouvrir la console du navigateur et vérifier :

```javascript
// Vérifier les notifications stockées
console.log('Notifications:', JSON.parse(localStorage.getItem('seller_notifications')));

// Vérifier le compteur
console.log('Compteur:', localStorage.getItem('seller_unread_count'));
```

### 4. Test de nettoyage

Pour tester le nettoyage complet :
```javascript
// Nettoyer le localStorage
localStorage.removeItem('seller_notifications');
localStorage.removeItem('seller_unread_count');

// Actualiser la page
location.reload();
```

## Résultats attendus

✅ **Avant la correction :**
- Les notifications disparaissent à l'actualisation
- Le compteur se remet à zéro

✅ **Après la correction :**
- Les notifications persistent après actualisation
- Le compteur de notifications non lues est conservé
- Les actions (marquer comme lu, supprimer) sont persistées

## Fichiers modifiés

- `frontend/src/hooks/useSellerNotifications.ts`
  - Ajout du chargement depuis localStorage au démarrage
  - Ajout de la sauvegarde automatique dans localStorage
  - Amélioration de la gestion du compteur de notifications

## Notes techniques

- Les notifications sont stockées avec la clé `seller_notifications`
- Le compteur est stocké avec la clé `seller_unread_count`
- La sauvegarde se fait automatiquement à chaque modification
- Gestion d'erreur en cas de problème avec localStorage
