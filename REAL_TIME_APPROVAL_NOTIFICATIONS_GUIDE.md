# Guide de Test - Notifications d'Approbation en Temps Réel

## Vue d'ensemble

Ce guide explique comment tester le nouveau système de notifications d'approbation en temps réel qui permet au livreur de demander l'approbation du vendeur directement depuis l'interface.

## Fonctionnalités implémentées

### 1. **Demande d'approbation automatique**
- Lorsque le livreur clique sur "Récupérer la commande", une demande d'approbation est automatiquement envoyée au vendeur
- Le livreur reçoit une notification confirmant l'envoi de la demande
- Le vendeur reçoit une notification avec une question Oui/Non

### 2. **Interface de notification pour le vendeur**
- Notification visuelle avec bordure orange
- Question claire : "Autorisez-vous la récupération de cette commande ?"
- Boutons d'action : "Oui, autoriser", "Non, rejeter", "Ignorer"
- Informations détaillées sur la commande et le client

### 3. **Réponses rapides**
- Approbation directe depuis la notification
- Rejet avec possibilité de saisir une raison
- Gestion des états de chargement

## Étapes de test

### Phase 1 : Préparation

1. **Vérifier la base de données**
   ```bash
   cd backend
   node check-database-schema.js
   ```

2. **Démarrer les serveurs**
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm start

   # Terminal 2 - Frontend
   cd frontend
   npm run dev
   ```

### Phase 2 : Test du livreur

1. **Se connecter en tant que livreur**
   - Email : `delivery@test.com`
   - Mot de passe : `password123`

2. **Naviguer vers le tableau de bord livreur**
   - Vérifier qu'il y a des commandes en attente
   - Noter l'ID d'une commande disponible

3. **Cliquer sur "Récupérer la commande"**
   - Observer la notification "Demande envoyée"
   - Vérifier dans la console du navigateur les logs
   - La commande doit rester en attente

### Phase 3 : Test du vendeur

1. **Se connecter en tant que vendeur**
   - Email : `seller@test.com`
   - Mot de passe : `password123`

2. **Naviguer vers le tableau d'approbation**
   - URL : `/seller-approvals`

3. **Observer la notification d'approbation**
   - Une notification orange doit apparaître en haut
   - Vérifier les informations de la commande
   - Tester les trois boutons d'action

### Phase 4 : Test des réponses

#### Test d'approbation
1. **Cliquer sur "Oui, autoriser"**
   - Observer l'état de chargement
   - Vérifier que la notification disparaît
   - Recharger la page pour voir l'historique

2. **Retourner chez le livreur**
   - Se reconnecter en tant que livreur
   - Vérifier que la commande peut maintenant être récupérée
   - Tester la récupération complète

#### Test de rejet
1. **Cliquer sur "Non, rejeter"**
   - Saisir une raison de rejet
   - Confirmer le rejet
   - Vérifier que la notification disparaît

2. **Retourner chez le livreur**
   - Vérifier que la commande ne peut pas être récupérée
   - Observer les messages d'erreur

## Points de vérification

### ✅ **Fonctionnement correct**
- [ ] Demande d'approbation envoyée automatiquement
- [ ] Notification reçue par le vendeur
- [ ] Interface de notification claire et intuitive
- [ ] Approbation fonctionne et autorise la récupération
- [ ] Rejet fonctionne et bloque la récupération
- [ ] Messages d'erreur appropriés

### ✅ **Interface utilisateur**
- [ ] Notification bien visible avec bordure orange
- [ ] Informations complètes sur la commande
- [ ] Boutons d'action clairs
- [ ] États de chargement appropriés
- [ ] Messages de confirmation

### ✅ **Gestion des erreurs**
- [ ] Erreur si le livreur n'est pas autorisé
- [ ] Erreur si la livraison n'existe pas
- [ ] Gestion des erreurs réseau
- [ ] Messages d'erreur en français

## API Endpoints testés

### 1. **Demande d'approbation**
```
POST /api/delivery/:deliveryId/request-approval
Authorization: Bearer <token_livreur>
Content-Type: application/json

{
  "orderId": "123",
  "deliveryId": 456,
  "requestType": "pickup_approval"
}
```

**Réponse attendue :**
```json
{
  "success": true,
  "message": "Demande d'approbation envoyée au vendeur",
  "data": {
    "deliveryId": 456,
    "orderId": "123",
    "sellerId": 789,
    "sellerEmail": "seller@test.com",
    "notificationSent": true
  }
}
```

### 2. **Vérification d'approbation**
```
GET /api/delivery/:deliveryId/check-approval
Authorization: Bearer <token_livreur>
```

**Réponse attendue :**
```json
{
  "approved": true,
  "message": "Tous les produits ont été approuvés par le vendeur"
}
```

## Logs de débogage

### Console du livreur
```
📤 Envoi de demande d'approbation au vendeur...
✅ Demande d'approbation envoyée: {success: true, ...}
📤 Demande envoyée - Demande d'approbation envoyée au vendeur. En attente de réponse...
```

### Console du vendeur
```
📨 Demande d'approbation reçue: {deliveryId: 456, orderId: "123", ...}
✅ Approbation rapide effectuée
```

### Logs du serveur
```
📤 Demande d'approbation - Livreur: 123, Livraison: 456
📱 Notification WebSocket envoyée au vendeur 789
```

## Problèmes courants et solutions

### 1. **Notification non reçue**
- Vérifier la connexion WebSocket
- Vérifier que le vendeur est connecté
- Vérifier les logs du serveur

### 2. **Erreur d'autorisation**
- Vérifier que le livreur est bien connecté
- Vérifier que la livraison appartient au livreur
- Vérifier le token d'authentification

### 3. **Interface non mise à jour**
- Recharger la page du vendeur
- Vérifier la console pour les erreurs JavaScript
- Vérifier les appels API dans l'onglet Network

## Avantages du système

1. **Automatisation** : Plus besoin de naviguer manuellement vers les approbations
2. **Temps réel** : Notification immédiate au vendeur
3. **Interface intuitive** : Question claire avec boutons d'action
4. **Traçabilité** : Historique complet des approbations
5. **Sécurité** : Validation côté serveur et client

## Améliorations futures possibles

1. **Notifications push** : Intégration avec les notifications du navigateur
2. **Son d'alerte** : Notification audio pour les demandes urgentes
3. **Expiration automatique** : Délai d'attente pour les demandes
4. **Bulk approval** : Approbation de plusieurs commandes en une fois
5. **Template de rejet** : Raisons prédéfinies pour les rejets

---

## Conclusion

Ce système de notifications d'approbation en temps réel améliore significativement l'expérience utilisateur en automatisant le processus d'approbation et en fournissant une interface claire et intuitive pour les vendeurs. Les tests doivent couvrir tous les scénarios possibles pour garantir un fonctionnement optimal.
