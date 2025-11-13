# Guide de Dépannage - Wallet Administrateur

## Problème: Erreur lors de l'enregistrement du compte Mobile Money

### Étapes de résolution

#### 1. Ajouter la colonne manquante à la base de données

Exécutez le script SQL suivant dans votre base de données MySQL:

```bash
cd backend
mysql -u root -p sombago < add_bank_account_holder.sql
```

Ou exécutez manuellement dans MySQL:

```sql
USE sombago;

ALTER TABLE `users` ADD COLUMN `bank_account_holder` VARCHAR(100) NULL AFTER `bank_provider`;
```

#### 2. Vérifier la structure de la table

```sql
DESCRIBE users;
```

Vous devriez voir ces colonnes:
- `bank_account` VARCHAR(50)
- `bank_name` VARCHAR(100)
- `bank_provider` VARCHAR(50)
- `bank_account_holder` VARCHAR(100) ← **NOUVELLE COLONNE**
- `bank_verified` BOOLEAN
- `wallet_balance` DECIMAL(10,2)

#### 3. Tester la configuration

Exécutez le script de test:

```bash
cd backend
node test-admin-wallet-setup.js
```

Ce script va:
- ✅ Vérifier la structure de la table
- ✅ Trouver un utilisateur admin
- ✅ Tester la mise à jour du compte bancaire
- ✅ Vérifier que tout fonctionne

#### 4. Redémarrer le serveur backend

```bash
cd backend
npm start
# ou
node server.js
```

#### 5. Tester dans l'interface

1. Connectez-vous en tant qu'admin
2. Allez dans Dashboard Admin → Portefeuille
3. Cliquez sur l'onglet "Paramètres"
4. Remplissez le formulaire:
   - **Fournisseur**: MTN Mobile Money / Airtel Money / Orange Money
   - **Numéro**: Votre numéro de téléphone
   - **Titulaire**: Votre nom (optionnel)
5. Cliquez sur "Enregistrer"

### Erreurs courantes

#### Erreur: "Column 'bank_account_holder' doesn't exist"

**Solution**: Exécutez l'étape 1 ci-dessus pour ajouter la colonne.

#### Erreur: "Fournisseur invalide"

**Solution**: Assurez-vous d'utiliser l'un des fournisseurs valides:
- `mtn_money`
- `airtel_money`
- `orange_money`

#### Erreur: "Token invalide" ou "Non autorisé"

**Solution**: 
1. Vérifiez que vous êtes connecté en tant qu'admin (role: superadmin)
2. Déconnectez-vous et reconnectez-vous
3. Vérifiez que le token JWT est valide

#### Erreur réseau (CORS, 404, etc.)

**Solution**:
1. Vérifiez que le backend tourne sur `http://localhost:4000`
2. Vérifiez que les routes sont bien configurées dans `backend/routes/adminRoutes.js`
3. Vérifiez les logs du serveur backend

### Vérification des routes API

Les routes suivantes doivent être disponibles:

```
GET    /api/admin/wallet                 - Récupérer le solde
GET    /api/admin/wallet/bank-account    - Récupérer le compte
PUT    /api/admin/wallet/bank-account    - Mettre à jour le compte
POST   /api/admin/wallet/withdraw        - Effectuer un retrait
```

### Test manuel des API avec curl

#### Tester GET wallet
```bash
curl -X GET http://localhost:4000/api/admin/wallet \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Tester PUT bank-account
```bash
curl -X PUT http://localhost:4000/api/admin/wallet/bank-account \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "mtn_money",
    "account": "+242 06 123 4567",
    "account_holder_name": "John Doe"
  }'
```

### Logs de débogage

Activez les logs dans la console du navigateur (F12) pour voir:
- Les requêtes API envoyées
- Les réponses du serveur
- Les erreurs éventuelles

Dans `AdminWallet.tsx`, les logs sont préfixés par:
- `🚀` pour les requêtes
- `📡` pour les réponses
- `❌` pour les erreurs

### Support

Si le problème persiste:
1. Vérifiez les logs du serveur backend
2. Vérifiez la console du navigateur (F12 → Console)
3. Vérifiez que la base de données est accessible
4. Vérifiez que tous les fichiers ont été sauvegardés

## Résumé des fichiers modifiés

### Backend
- ✅ `backend/controllers/adminController.js` - Ajout de 4 fonctions wallet
- ✅ `backend/routes/adminRoutes.js` - Ajout de 4 routes wallet
- ✅ `backend/prisma/schema.prisma` - Ajout du champ bank_account_holder

### Frontend  
- ✅ `frontend/src/components/AdminWallet.tsx` - Nouveau composant
- ✅ `frontend/src/components/AdminDashboard.tsx` - Intégration du composant
- ✅ `frontend/src/services/adminService.ts` - Ajout de 4 méthodes

### Scripts utiles
- ✅ `backend/add_bank_account_holder.sql` - Migration SQL
- ✅ `backend/test-admin-wallet-setup.js` - Script de test
