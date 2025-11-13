# 🛠️ Commandes Utiles - Système Multi-Boutiques

## 🚀 Démarrage Rapide

### 1. Tester le Système

```bash
# Aller dans le répertoire backend
cd backend

# Exécuter le script de test
node test-multi-shop-order.js
```

**Ce script va** :
- ✅ Créer automatiquement une commande multi-boutiques
- ✅ Vérifier que tout fonctionne correctement
- ✅ Afficher un rapport détaillé

---

## 📊 Vérifications Base de Données

### Voir les Dernières Commandes

```sql
SELECT 
  id, 
  buyer_id, 
  shop_id, 
  total, 
  status,
  created_at,
  CASE 
    WHEN shop_id IS NULL THEN '📦 Multi-boutiques'
    ELSE '🏪 Mono-boutique'
  END as type_commande
FROM orders 
ORDER BY created_at DESC 
LIMIT 10;
```

### Voir les Commandes Multi-Boutiques

```sql
SELECT 
  o.id,
  o.total,
  o.created_at,
  COUNT(DISTINCT p.shop_id) as nombre_boutiques,
  GROUP_CONCAT(DISTINCT s.name SEPARATOR ', ') as boutiques
FROM orders o
JOIN order_items oi ON o.id = oi.order_id
JOIN products p ON oi.product_id = p.id
JOIN shops s ON p.shop_id = s.id
WHERE o.shop_id IS NULL
GROUP BY o.id
ORDER BY o.created_at DESC;
```

### Détails d'une Commande Spécifique

```sql
-- Remplacer 123 par l'ID de votre commande
SELECT 
  o.id as commande_id,
  o.total,
  s.name as boutique,
  p.name as produit,
  oi.quantity as quantite,
  oi.price as prix
FROM orders o
JOIN order_items oi ON o.id = oi.order_id
JOIN products p ON oi.product_id = p.id
JOIN shops s ON p.shop_id = s.id
WHERE o.id = 123;
```

---

## 🔧 Débogage

### Voir les Logs du Serveur

```bash
# Avec PM2
pm2 logs

# Ou directement les fichiers
tail -f backend/logs/combined-0.log
tail -f backend/logs/err-0.log
```

### Vérifier l'État du Serveur

```bash
# Statut PM2
pm2 status

# Liste des processus
pm2 list

# Redémarrer si nécessaire
pm2 restart all
```

### Tester une Requête API

```bash
# Obtenir toutes les commandes (remplacer TOKEN par votre token admin)
curl -X GET http://localhost:4000/api/admin/orders \
  -H "Authorization: Bearer TOKEN"

# Format plus lisible avec jq (si installé)
curl -X GET http://localhost:4000/api/admin/orders \
  -H "Authorization: Bearer TOKEN" | jq
```

---

## 📈 Statistiques

### Compter les Commandes par Type

```sql
SELECT 
  CASE 
    WHEN shop_id IS NULL THEN 'Multi-boutiques'
    ELSE 'Mono-boutique'
  END as type,
  COUNT(*) as nombre,
  SUM(total) as total_ventes
FROM orders
GROUP BY 
  CASE 
    WHEN shop_id IS NULL THEN 'Multi-boutiques'
    ELSE 'Mono-boutique'
  END;
```

### Top 10 des Boutiques les Plus Vendues Ensemble

```sql
SELECT 
  s1.name as boutique_1,
  s2.name as boutique_2,
  COUNT(DISTINCT o.id) as nombre_commandes
FROM orders o
JOIN order_items oi1 ON o.id = oi1.order_id
JOIN products p1 ON oi1.product_id = p1.id
JOIN shops s1 ON p1.shop_id = s1.id
JOIN order_items oi2 ON o.id = oi2.order_id
JOIN products p2 ON oi2.product_id = p2.id
JOIN shops s2 ON p2.shop_id = s2.id
WHERE s1.id < s2.id  -- Éviter les doublons
  AND o.shop_id IS NULL  -- Seulement les multi-boutiques
GROUP BY s1.id, s2.id
ORDER BY nombre_commandes DESC
LIMIT 10;
```

### Panier Moyen par Type de Commande

```sql
SELECT 
  CASE 
    WHEN o.shop_id IS NULL THEN 'Multi-boutiques'
    ELSE 'Mono-boutique'
  END as type,
  AVG(o.total) as panier_moyen,
  AVG(item_count) as nombre_produits_moyen
FROM orders o
JOIN (
  SELECT 
    order_id,
    COUNT(*) as item_count
  FROM order_items
  GROUP BY order_id
) items ON o.id = items.order_id
GROUP BY 
  CASE 
    WHEN o.shop_id IS NULL THEN 'Multi-boutiques'
    ELSE 'Mono-boutique'
  END;
```

---

## 🧹 Maintenance

### Nettoyer les Paniers Abandonnés (Optionnel)

```sql
-- Supprimer les items de paniers vieux de plus de 30 jours
DELETE ci FROM cart_items ci
JOIN carts c ON ci.cart_id = c.id
WHERE c.created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
  AND NOT EXISTS (
    SELECT 1 FROM orders o WHERE o.buyer_id = c.buyer_id
  );
```

### Sauvegarder la Base de Données

```bash
# Sauvegarde complète
mysqldump -u root -p sombango > backup_$(date +%Y%m%d).sql

# Sauvegarde seulement les commandes
mysqldump -u root -p sombango orders order_items > backup_orders_$(date +%Y%m%d).sql
```

---

## 🔄 Rollback (Si Nécessaire)

### Restaurer les Fichiers d'Origine

```bash
# Si vous avez un backup Git
git checkout HEAD backend/controllers/buyerController.js
git checkout HEAD backend/controllers/adminController.js
git checkout HEAD backend/controllers/deliveryController.js
git checkout HEAD backend/controllers/sellerController.js

# Redémarrer le serveur
pm2 restart all
```

⚠️ **Note** : Aucune modification de base de données à annuler car nous n'avons rien changé !

---

## 📞 Aide Rapide

### Problèmes Courants

| Problème | Solution |
|----------|----------|
| Commandes ne s'affichent pas | Vérifier les logs : `pm2 logs` |
| shop_id NULL cause erreur | Vérifier que tous les fichiers sont modifiés |
| Vendeur ne voit pas ses commandes | Vider le cache : `pm2 restart all` |
| Test script échoue | Vérifier les données de test dans la BDD |

### Commandes Essentielles

```bash
# État du système
pm2 status

# Redémarrer
pm2 restart all

# Voir les logs en temps réel
pm2 logs --lines 50

# Tester le système
node backend/test-multi-shop-order.js

# Accéder à MySQL
mysql -u root -p sombango
```

---

## 📚 Ressources

### Documentation

| Fichier | Description |
|---------|-------------|
| `COMMANDES_MULTI_BOUTIQUES_README.md` | 📖 README principal |
| `GUIDE_COMMANDES_MULTI_BOUTIQUES.md` | 👥 Guide utilisateur |
| `backend/MULTI_SHOP_ORDERS_GUIDE.md` | 🔧 Guide technique |
| `RESUME_IMPLEMENTATION.md` | ✅ Résumé complet |
| `COMMANDES_UTILES.md` | 🛠️ Ce fichier |

### Support

En cas de problème :
1. Consultez les guides ci-dessus
2. Vérifiez les logs serveur
3. Exécutez le script de test
4. Vérifiez la base de données

---

## ✅ Checklist de Vérification

Avant de passer en production :

- [ ] Script de test exécuté avec succès
- [ ] Commande mono-boutique fonctionne
- [ ] Commande multi-boutiques fonctionne
- [ ] Admin voit toutes les boutiques
- [ ] Vendeurs voient leurs produits
- [ ] Livreurs voient leurs livraisons
- [ ] Notifications envoyées correctement
- [ ] Aucune erreur dans les logs
- [ ] Backup de la base de données effectué

---

**🎉 Système Prêt à l'Emploi !**

Si toutes les vérifications sont ✅, vous pouvez utiliser le système en toute confiance.

