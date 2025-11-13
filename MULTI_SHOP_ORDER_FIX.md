# Fix: Commandes Multi-Boutiques

## Problème

Lors de la création d'une commande avec des articles provenant de plusieurs boutiques, le système essayait de créer une seule commande avec `shop_id = NULL`, ce qui causait une erreur SQL car la base de données n'accepte pas les valeurs NULL pour ce champ.

**Erreur:**
```
Error: Le champ 'shop_id' ne peut être vide (null)
code: 'ER_BAD_NULL_ERROR'
```

## Solution Implémentée

Le système modifie automatiquement la structure de la base de données pour permettre `shop_id = NULL` et crée maintenant **une seule commande** qui contient tous les produits de toutes les boutiques.

### Changements dans `backend/controllers/buyerController.js`

1. **Modification automatique de la base de données** (NOUVEAU)
   - Au premier lancement, modifie la colonne `shop_id` pour accepter `NULL`
   - `ALTER TABLE orders MODIFY COLUMN shop_id INT NULL`

2. **Détection des commandes multi-boutiques** (déjà présent)
   - Identifie toutes les boutiques uniques dans le panier
   - Détermine si c'est une commande mono-boutique ou multi-boutiques

3. **Création d'une seule commande** (NOUVEAU)
   - **Multi-boutiques**: `shop_id = NULL` (tous les produits dans une commande)
   - **Mono-boutique**: `shop_id = ID de la boutique` (comme avant)
   - Tous les articles sont ajoutés à la même commande via `order_items`

4. **Code de livraison unique** (NOUVEAU)
   - Un seul code de livraison pour la commande complète
   - Permet au livreur de valider la livraison de tous les articles en une fois

5. **Notifications mises à jour** (NOUVEAU)
   - Admin : reçoit une notification avec l'ID de la commande unique
   - Vendeurs : chaque vendeur reçoit une notification avec ses articles spécifiques mais le même `orderId`

### Changements dans `database/allow_null_shop_id_for_multi_shop_orders.sql`

Script SQL manuel (optionnel) pour modifier la base de données si nécessaire :
```sql
ALTER TABLE orders MODIFY COLUMN shop_id INT NULL;
```

## Avantages

✅ **Une seule commande** : Tous les produits regroupés dans une commande unique

✅ **Modification automatique** : La base de données est modifiée automatiquement au besoin

✅ **Suivi centralisé** : Un seul numéro de commande pour l'acheteur

✅ **Code de livraison unique** : Une seule validation pour tous les articles

✅ **Transparence pour les vendeurs** : Chaque vendeur voit ses articles dans la notification

## Exemple de Flux

### Panier avec 3 boutiques

**Boutique A:**
- Produit 1: 15000 FCFA
- Produit 2: 10000 FCFA
- Sous-total: 25000 FCFA

**Boutique B:**
- Produit 3: 20000 FCFA
- Sous-total: 20000 FCFA

**Boutique C:**
- Produit 4: 10500 FCFA
- Sous-total: 10500 FCFA

**Frais de livraison:** 1000 FCFA

**Résultat:**
- 🛒 **Une seule commande** (ID: 123)
  - `shop_id = NULL` (multi-boutiques)
  - Sous-total produits: 55500 FCFA
  - Frais de livraison: 1000 FCFA
  - **Total:** 56500 FCFA
  - Code de livraison: `60zsry`
  
- 📦 **Order Items:**
  - Item 1: Produit 1 (Boutique A) - 15000 FCFA
  - Item 2: Produit 2 (Boutique A) - 10000 FCFA
  - Item 3: Produit 3 (Boutique B) - 20000 FCFA
  - Item 4: Produit 4 (Boutique C) - 10500 FCFA

**Notifications envoyées:**
- 👨‍💼 **Admin** : Commande #123, 3 boutiques, 56500 FCFA
- 🏪 **Vendeur A** : Commande #123, ses produits (25000 FCFA)
- 🏪 **Vendeur B** : Commande #123, ses produits (20000 FCFA)
- 🏪 **Vendeur C** : Commande #123, ses produits (10500 FCFA)

## Tests Recommandés

1. ✅ Commande mono-boutique (shop_id = ID boutique)
2. ✅ Commande avec 2 boutiques (shop_id = NULL)
3. ✅ Commande avec 3+ boutiques (shop_id = NULL)
4. ✅ Vérifier que chaque vendeur reçoit la notification avec ses produits
5. ✅ Vérifier que l'admin voit la commande multi-boutiques
6. ✅ Vérifier que le code de livraison fonctionne
7. ✅ Vérifier que tous les articles sont dans order_items
8. ✅ Vérifier que la base de données accepte shop_id = NULL

## Changements Frontend

### `frontend/src/components/CheckoutPage.tsx`

1. **Messages de succès simplifiés** (MIS À JOUR)
   - "Commande créée avec succès !" pour toutes les commandes
   - Le backend retourne le message approprié dans la réponse

2. **Gestion des orderIds** (déjà présent)
   - Le frontend gère correctement le tableau d'IDs
   - Utilise toujours le premier ID (qui est maintenant l'unique ID)

### `frontend/src/services/cartService.ts`

- Déjà configuré pour retourner `orderIds: number[]` ✅
- Aucun changement nécessaire

## Date de Modification

17 octobre 2025

