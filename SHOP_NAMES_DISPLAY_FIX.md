# Fix: Affichage des Noms de Boutiques dans les Commandes Multi-Boutiques

## Problème

Dans les commandes multi-boutiques, au lieu d'afficher les noms réels des boutiques impliquées, le système affichait juste "2 boutiques" ou "X boutiques".

**Exemple avant:**
```
Commande #123: 3 boutiques
```

**Exemple après:**
```
Commande #123: Boutique Mode, Boutique Électronique et Boutique Alimentation
```

## Solution Implémentée

Le système a été modifié pour afficher les vrais noms des boutiques séparés par des virgules, avec "et" avant la dernière boutique.

### Fichiers Modifiés

#### 1. `backend/controllers/buyerController.js`

**Ligne ~1077-1090** - Dans la création de commande (notifications):
```javascript
// AVANT
const shopNames = isMultiShopOrder 
  ? `${uniqueShops.length} boutiques` 
  : cartItems[0].shop_name;

// APRÈS
let shopNames = '';
if (isMultiShopOrder) {
  // Récupérer les noms de toutes les boutiques impliquées
  const shopNamesArray = [...new Set(cartItems.map(item => item.shop_name))];
  if (shopNamesArray.length > 1) {
    // Joindre avec des virgules et "et" pour la dernière
    const lastShop = shopNamesArray.pop();
    shopNames = shopNamesArray.join(', ') + ' et ' + lastShop;
  } else {
    shopNames = shopNamesArray[0];
  }
} else {
  shopNames = cartItems[0].shop_name;
}
```

**Ligne ~1240-1251** - Dans `getOrders` (liste des commandes de l'acheteur):
```javascript
// AVANT
if (!order.shop_name && order.shops.length > 0) {
  order.shop_name = `${order.shops.length} boutique${order.shops.length > 1 ? 's' : ''}`;
}

// APRÈS
if (!order.shop_name && order.shops.length > 0) {
  const shopNamesArray = order.shops.map(shop => shop.name);
  if (shopNamesArray.length > 1) {
    const lastShop = shopNamesArray.pop();
    order.shop_name = shopNamesArray.join(', ') + ' et ' + lastShop;
  } else {
    order.shop_name = shopNamesArray[0];
  }
}
```

**Ligne ~1323-1333** - Dans `getOrderById` (détails d'une commande):
```javascript
// Même modification que ci-dessus
```

#### 2. `backend/controllers/adminController.js`

**Ligne ~904-913** - Dans `getAllOrders` (liste des commandes pour l'admin):
```javascript
// AVANT
if (!order.shop_name && order.shops.length > 0) {
  order.shop_name = `${order.shops.length} boutique${order.shops.length > 1 ? 's' : ''}`;
}

// APRÈS
if (!order.shop_name && order.shops.length > 0) {
  const shopNamesArray = order.shops.map(shop => shop.name);
  if (shopNamesArray.length > 1) {
    const lastShop = shopNamesArray.pop();
    order.shop_name = shopNamesArray.join(', ') + ' et ' + lastShop;
  } else {
    order.shop_name = shopNamesArray[0];
  }
}
```

## Exemples de Résultats

### Commande avec 2 boutiques
**Avant:** `2 boutiques`  
**Après:** `Boutique Mode et Boutique Électronique`

### Commande avec 3 boutiques
**Avant:** `3 boutiques`  
**Après:** `Boutique Mode, Boutique Électronique et Boutique Alimentation`

### Commande avec 1 boutique
**Avant:** `Boutique Mode`  
**Après:** `Boutique Mode` (inchangé)

## Zones Affectées

✅ **Notifications admin** : L'admin voit maintenant les vrais noms des boutiques dans les notifications

✅ **Liste des commandes (acheteur)** : L'acheteur voit les noms des boutiques dans sa liste de commandes

✅ **Détails de commande (acheteur)** : Les détails d'une commande affichent les vrais noms

✅ **Liste des commandes (admin)** : L'admin voit les vrais noms dans le tableau des commandes

## Test Rapide

1. Créer un panier avec des produits de 2-3 boutiques différentes
2. Passer la commande
3. Vérifier dans les notifications admin → doit afficher "Boutique A et Boutique B"
4. Vérifier dans la liste des commandes → doit afficher les vrais noms au lieu de "2 boutiques"

## Date de Modification

18 octobre 2025

