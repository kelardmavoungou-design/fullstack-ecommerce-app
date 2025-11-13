# 🗑️ Guide de Suppression des Commandes - Administrateur

## ✅ Fonctionnalité Améliorée

La fonctionnalité de suppression de commandes a été **améliorée** pour mieux gérer les commandes multi-boutiques et inclure des restrictions de sécurité importantes.

---

## 🔐 Restrictions de Sécurité

### ❌ Commandes qui NE PEUVENT PAS être supprimées

1. **Commandes livrées** (`status = 'delivered'`)
   - Message : "Impossible de supprimer une commande déjà livrée. Vous pouvez seulement l'annuler."
   - Raison : Les commandes livrées doivent être conservées pour l'historique et la comptabilité

2. **Commandes en cours de livraison** (`status = 'in_transit'` ou `'shipped'`)
   - Message : "Impossible de supprimer une commande en cours de livraison. Veuillez d'abord l'annuler."
   - Raison : Le livreur est déjà en route, il faut d'abord annuler la livraison

### ✅ Commandes qui PEUVENT être supprimées

- **Commandes en attente** (`status = 'pending'`)
- **Commandes en traitement** (`status = 'processing'`)
- **Commandes assignées mais pas encore en route** (`status = 'assigned'`)
- **Commandes annulées** (`status = 'cancelled'`)

---

## 📋 Comment Supprimer une Commande

### Depuis l'Interface Admin

1. **Accéder au Dashboard Admin**
   - Menu : Gestion des Commandes

2. **Trouver la Commande**
   - Utilisez la recherche ou les filtres
   - Ou parcourez la liste

3. **Cliquer sur le Bouton Supprimer** 🗑️
   - Bouton rouge avec icône de corbeille
   - Disponible dans la colonne "Actions"

4. **Confirmer la Suppression**
   - Une boîte de dialogue apparaît
   - Affiche les détails de la commande
   - Cliquez sur "Supprimer définitivement"

### Depuis l'API (Pour développeurs)

```bash
DELETE /api/admin/orders/:id
Authorization: Bearer {token}
```

**Exemple avec curl :**
```bash
curl -X DELETE http://localhost:4000/api/admin/orders/123 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🔔 Notifications Automatiques

Lorsqu'une commande est supprimée, **des notifications sont automatiquement envoyées** à :

### 1. L'Acheteur
```
Titre : "Commande supprimée"
Message : "Votre commande #123 a été supprimée par l'administrateur"
```

### 2. Les Vendeurs
**Pour CHAQUE boutique impliquée** (important pour les commandes multi-boutiques) :
```
Titre : "Commande supprimée"
Message : "La commande #123 contenant vos produits a été supprimée par l'administrateur"
Données : shop_id, shop_name
```

### 3. Le Livreur (si assigné)
```
Titre : "Livraison annulée"
Message : "La livraison de la commande #123 a été annulée car la commande a été supprimée"
```

---

## 🏬 Gestion Multi-Boutiques

### Suppression Complète

Lorsqu'une commande **multi-boutiques** est supprimée :

1. ✅ **Tous les items** de toutes les boutiques sont supprimés
2. ✅ **Tous les vendeurs** concernés sont notifiés
3. ✅ **Toutes les livraisons** associées sont supprimées
4. ✅ **L'acheteur** est notifié
5. ✅ **Le livreur** (si assigné) est notifié

### Exemple

```
Commande #456 (Multi-boutiques)
├─ Boutique A : T-shirt
├─ Boutique B : Chaussures
└─ Boutique C : Accessoires

Suppression → Tout est supprimé + 3 vendeurs notifiés
```

---

## 🔄 Processus de Suppression (Technique)

### Transaction SQL

La suppression utilise une **transaction** pour garantir l'intégrité :

```sql
START TRANSACTION;

-- 1. Supprimer les items
DELETE FROM order_items WHERE order_id = ?;

-- 2. Supprimer les livraisons
DELETE FROM deliveries WHERE order_id = ?;

-- 3. Supprimer la commande
DELETE FROM orders WHERE id = ?;

COMMIT;
```

Si une erreur survient, **tout est annulé** (ROLLBACK).

### Logs Détaillés

Chaque suppression est loguée avec :
- ✅ ID de la commande
- ✅ ID de l'administrateur
- ✅ Type (Mono ou Multi-boutiques)
- ✅ Nombre de boutiques impliquées
- ✅ Statut au moment de la suppression

```
✅ Commande 123 supprimée par l'administrateur 5
   - Type: Multi-boutiques
   - Boutiques impliquées: 3
   - Statut: pending
```

---

## 🆚 Suppression vs Annulation

| Aspect | Suppression | Annulation |
|--------|-------------|------------|
| **Action** | Efface définitivement | Change le statut |
| **Récupération** | ❌ Impossible | ✅ Historique conservé |
| **Commandes livrées** | ❌ Non autorisé | ✅ Possible |
| **En cours de livraison** | ❌ Non autorisé | ✅ Possible |
| **Base de données** | Données supprimées | Données conservées |
| **Recommandation** | Erreurs de test | Situations normales |

### Quand Utiliser Quoi ?

**Utilisez SUPPRESSION pour :**
- ❌ Commandes de test créées par erreur
- ❌ Commandes en double
- ❌ Données corrompues

**Utilisez ANNULATION pour :**
- ✅ Commandes réelles qui ne peuvent pas être honorées
- ✅ Demande du client
- ✅ Problème avec le produit
- ✅ Commandes en cours de livraison

---

## 📊 Réponse API

### Succès

```json
{
  "success": true,
  "message": "Commande supprimée avec succès",
  "deletedOrderId": 123,
  "details": {
    "shops_affected": 3,
    "was_multi_shop": true,
    "had_delivery": true
  }
}
```

### Erreurs

#### Commande Non Trouvée (404)
```json
{
  "success": false,
  "message": "Commande non trouvée"
}
```

#### Commande Livrée (403)
```json
{
  "success": false,
  "message": "Impossible de supprimer une commande déjà livrée. Vous pouvez seulement l'annuler."
}
```

#### Commande En Transit (403)
```json
{
  "success": false,
  "message": "Impossible de supprimer une commande en cours de livraison. Veuillez d'abord l'annuler."
}
```

---

## 🧪 Tests

### Test Manuel

1. **Créer une commande de test**
   ```bash
   cd backend
   node test-multi-shop-order.js
   ```

2. **Accéder au Dashboard Admin**

3. **Supprimer la commande créée**
   - Vérifier que le bouton est actif
   - Vérifier les restrictions
   - Vérifier les notifications

### Test Automatique (Optionnel)

Créez un script `test-delete-order.js` :

```javascript
const axios = require('axios');

async function testDeleteOrder() {
  const token = 'VOTRE_TOKEN_ADMIN';
  const orderId = 123; // ID de la commande de test
  
  try {
    const response = await axios.delete(
      `http://localhost:4000/api/admin/orders/${orderId}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );
    
    console.log('✅ Suppression réussie:', response.data);
  } catch (error) {
    console.error('❌ Erreur:', error.response?.data || error.message);
  }
}

testDeleteOrder();
```

---

## ⚠️ Avertissements Importants

### 🔴 Suppression Définitive

- ⚠️ **La suppression est IRRÉVERSIBLE**
- ⚠️ **Toutes les données sont DÉFINITIVEMENT effacées**
- ⚠️ **Aucune sauvegarde automatique**

### 💡 Bonnes Pratiques

1. **Privilégiez l'annulation** pour les commandes réelles
2. **Utilisez la suppression** uniquement pour les erreurs/tests
3. **Vérifiez toujours** avant de confirmer
4. **Documentez** les raisons de suppression dans vos logs

### 🛡️ Sécurité

- ✅ Seuls les **Super Admins** peuvent supprimer
- ✅ Token d'authentification **requis**
- ✅ Restrictions de statut **appliquées**
- ✅ Transaction SQL pour **intégrité des données**

---

## 📞 Support

En cas de problème :

1. **Vérifier les logs serveur**
   ```bash
   pm2 logs
   ```

2. **Vérifier la base de données**
   ```sql
   SELECT id, status FROM orders WHERE id = 123;
   ```

3. **Consulter ce guide**

---

## 🎉 Résumé

### ✅ Fonctionnalités

- ✅ Suppression sécurisée avec restrictions
- ✅ Support complet des commandes multi-boutiques
- ✅ Notifications automatiques à toutes les parties
- ✅ Transaction SQL pour intégrité
- ✅ Logs détaillés

### 📋 Commandes Supprimables

| Statut | Supprimable | Alternative |
|--------|-------------|-------------|
| Pending | ✅ Oui | Annulation |
| Processing | ✅ Oui | Annulation |
| Assigned | ✅ Oui | Annulation |
| In Transit | ❌ Non | Annulation obligatoire |
| Delivered | ❌ Non | Annulation seulement |
| Cancelled | ✅ Oui | - |

---

**Dernière mise à jour** : 17 Janvier 2025  
**Statut** : ✅ FONCTIONNEL  
**Compatible avec** : Commandes Multi-Boutiques ✅

