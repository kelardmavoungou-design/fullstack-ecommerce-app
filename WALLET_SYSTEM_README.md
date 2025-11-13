# 💼 Système Wallet Vendeur - Guide Rapide

**Version**: 1.0.0  
**Date**: 23 Janvier 2025  
**Statut**: ✅ Production Ready

---

## 🚀 Démarrage Rapide

### Pour les Développeurs

#### 1. Tester le Système
```bash
cd backend
node test-wallet-improvements.js
```

#### 2. Vérifier la Base de Données
```bash
mysql -u root -p sombango < verification_wallet.sql
```

#### 3. Consulter les Logs
```bash
# Surveiller les paiements
grep "Commission appliquée" backend.log

# Surveiller les livraisons
grep "Fonds transférés" backend.log
```

---

## 📚 Documentation Complète

| Document | Description | Lignes |
|----------|-------------|--------|
| [`WALLET_IMPROVEMENTS_GUIDE.md`](./WALLET_IMPROVEMENTS_GUIDE.md) | Guide technique complet | 573 |
| [`WALLET_IMPROVEMENTS_SUMMARY.md`](./WALLET_IMPROVEMENTS_SUMMARY.md) | Résumé exécutif | 375 |
| [`WALLET_DATA_QUICK_REF.md`](./WALLET_DATA_QUICK_REF.md) | Référence rapide des données | 263 |
| [`verification_wallet.sql`](./backend/verification_wallet.sql) | Script SQL de vérification | 300 |
| [`test-wallet-improvements.js`](./backend/test-wallet-improvements.js) | Script de test automatisé | 261 |

---

## 🎯 Fonctionnement

### Concept

```
┌─────────────────────────────────────────┐
│ SOLDE TOTAL                              │
│ = Disponible + En Attente                │
├────────────────────┬────────────────────┤
│ 🟢 DISPONIBLE      │ 🟡 EN ATTENTE      │
│ Retirable          │ Bloqué             │
│ immédiatement      │ jusqu'à livraison  │
└────────────────────┴────────────────────┘
```

### Flux

```
Paiement Commande
    ↓
pending_balance += montant net
    ↓
Livraison Complétée
    ↓
pending_balance → available_balance
    ↓
Vendeur peut Retirer
```

---

## 🔑 Fichiers Clés

### Backend

| Fichier | Fonction Principale |
|---------|---------------------|
| `services/paymentService.js` | `applyCommission()`, `onDeliveryComplete()` |
| `controllers/deliveryController.js` | Appelle `onDeliveryComplete()` lors de livraison |
| `controllers/sellerController.js` | `getSellerWallet()`, `processSellerWithdrawal()` |

### Base de Données

| Table | Usage |
|-------|-------|
| `wallet_balances` | Soldes (total, available, pending) |
| `wallet_transactions` | Historique de toutes les transactions |
| `users` | Contient `wallet_balance` (legacy, sync) |

---

## 📊 Requêtes Utiles

### Voir le Wallet d'un Vendeur
```sql
SELECT 
  u.full_name,
  wb.balance as total,
  wb.available_balance as disponible,
  wb.pending_balance as en_attente
FROM users u
JOIN wallet_balances wb ON u.id = wb.user_id
WHERE u.id = 2;
```

### Historique Transactions
```sql
SELECT 
  transaction_type,
  amount,
  description,
  created_at
FROM wallet_transactions
WHERE user_id = 2
ORDER BY created_at DESC
LIMIT 10;
```

### Transactions de Release (Livraisons)
```sql
SELECT * FROM wallet_transactions
WHERE payment_method = 'delivery_release'
ORDER BY created_at DESC;
```

---

## ✅ Checklist de Vérification

### Après Paiement
- [ ] `wallet_balances.balance` augmenté
- [ ] `wallet_balances.pending_balance` augmenté
- [ ] Transaction enregistrée dans `wallet_transactions`
- [ ] `users.wallet_balance` synchronisé

### Après Livraison
- [ ] `wallet_balances.pending_balance` diminué
- [ ] `wallet_balances.available_balance` augmenté
- [ ] Transaction "delivery_release" créée
- [ ] `orders.status` = 'delivered'

### Après Retrait
- [ ] `wallet_balances.available_balance` diminué
- [ ] Transaction "withdrawal" créée
- [ ] Transaction "commission" créée si applicable

---

## 🐛 Debugging

### Problème: Fonds pas dans pending après paiement

**Vérifier**:
1. `applyCommission()` est-elle appelée après le paiement ?
2. Logs: `"✅ Wallet mis à jour pour vendeur..."`
3. Vérifier `wallet_transactions` pour le `order_id`

**Solution**:
```bash
# Vérifier les logs
grep "Commission appliquée" backend.log

# Vérifier la BDD
SELECT * FROM wallet_transactions 
WHERE metadata LIKE '%"order_id":123%';
```

### Problème: Fonds pas transférés après livraison

**Vérifier**:
1. `onDeliveryComplete()` est-elle appelée ?
2. Logs: `"💰 Fonds transférés avec succès"`
3. `deliveries.status` = 'livré' ?

**Solution**:
```bash
# Vérifier les logs
grep "Livraison complétée" backend.log

# Vérifier la BDD
SELECT * FROM wallet_transactions 
WHERE payment_method = 'delivery_release'
AND metadata LIKE '%"order_id":123%';
```

### Problème: Incohérence entre balances

**Vérifier**:
```sql
SELECT 
  user_id,
  balance,
  (available_balance + pending_balance) as calculated
FROM wallet_balances
WHERE ABS(balance - (available_balance + pending_balance)) > 0.01;
```

**Solution**: Exécuter le script de vérification complet
```bash
mysql -u root -p sombango < verification_wallet.sql
```

---

## 🔧 Maintenance

### Vérifications Quotidiennes
```bash
# 1. Test automatique
node backend/test-wallet-improvements.js

# 2. Vérification BDD
mysql -u root -p sombango < backend/verification_wallet.sql

# 3. Surveiller les logs
tail -f backend.log | grep -E "Commission|Fonds transférés"
```

### Vérifications Hebdomadaires
```sql
-- Incohérences
SELECT * FROM wallet_balances 
WHERE balance != (available_balance + pending_balance);

-- Transactions échouées
SELECT * FROM wallet_transactions 
WHERE status = 'failed'
AND created_at > DATE_SUB(NOW(), INTERVAL 7 DAY);
```

---

## 📈 Métriques

### KPIs à Surveiller

| Métrique | Requête SQL |
|----------|-------------|
| Total disponible | `SELECT SUM(available_balance) FROM wallet_balances` |
| Total en attente | `SELECT SUM(pending_balance) FROM wallet_balances` |
| Retraits du jour | `SELECT SUM(amount) FROM wallet_transactions WHERE transaction_type='withdrawal' AND DATE(created_at)=CURDATE()` |
| Taux de commission moyen | `SELECT AVG(JSON_EXTRACT(metadata, '$.commission_rate')) FROM wallet_transactions WHERE transaction_type='credit'` |

---

## 🚨 Alertes

### Alertes Automatiques à Mettre en Place

1. **Solde négatif** → Email admin
2. **Incohérence balance** → Alerte Slack
3. **Transaction pending > 24h** → Notification
4. **Retrait échoué** → SMS vendeur + admin

---

## 📞 Support

### En cas de Problème

1. **Consulter** [`WALLET_IMPROVEMENTS_GUIDE.md`](./WALLET_IMPROVEMENTS_GUIDE.md)
2. **Exécuter** `test-wallet-improvements.js`
3. **Vérifier** logs backend
4. **Lancer** `verification_wallet.sql`
5. **Contacter** l'équipe technique

### Informations Utiles pour le Support

- ID vendeur
- ID commande
- Montant concerné
- Date/heure du problème
- Logs pertinents

---

## 🎓 Formation

### Pour les Nouveaux Développeurs

1. **Lire** ce README (5 min)
2. **Consulter** [`WALLET_IMPROVEMENTS_SUMMARY.md`](./WALLET_IMPROVEMENTS_SUMMARY.md) (10 min)
3. **Exécuter** le script de test (2 min)
4. **Lire** [`WALLET_IMPROVEMENTS_GUIDE.md`](./WALLET_IMPROVEMENTS_GUIDE.md) (20 min)

### Exercices Pratiques

1. Créer une commande de test
2. Vérifier l'état du wallet
3. Simuler une livraison
4. Vérifier le transfert des fonds
5. Tester un retrait

---

## 📝 Changelog

### Version 1.0.0 (23 Janvier 2025)
- ✅ Synchronisation `applyCommission()` avec `wallet_balances`
- ✅ Implémentation logique `pending_balance`
- ✅ Création fonction `onDeliveryComplete()`
- ✅ Intégration flux de livraison
- ✅ Support multi-boutiques complet
- ✅ Documentation complète
- ✅ Scripts de test et vérification

---

## 🔮 Roadmap

### Version 1.1.0 (Q1 2025)
- [ ] Validation compte bancaire obligatoire
- [ ] Historique détaillé avec pagination
- [ ] Notifications email/SMS
- [ ] Export PDF des relevés

### Version 1.2.0 (Q2 2025)
- [ ] Dashboard analytics
- [ ] Graphiques évolution solde
- [ ] Prévisions de gains
- [ ] Limites de retrait configurables

---

## 🙏 Contribution

Pour contribuer à l'amélioration du système wallet:

1. Créer une branche `feature/wallet-xxx`
2. Implémenter les changements
3. Ajouter des tests
4. Mettre à jour la documentation
5. Créer une Pull Request

---

## 📜 Licence

Propriétaire - Sombango Platform  
© 2025 Tous droits réservés

---

**Besoin d'aide ?** Consultez la documentation complète ou contactez l'équipe technique.

**Prêt à déployer !** 🚀
