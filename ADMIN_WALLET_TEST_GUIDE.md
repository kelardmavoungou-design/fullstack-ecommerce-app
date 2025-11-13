# 🧪 Test Rapide - Wallet Administrateur

## Étape 1: Démarrer le serveur backend

```bash
cd backend
npm start
```

Attendez le message: `✅ Server running on port 4000`

## Étape 2: Démarrer le frontend

Dans un nouveau terminal:

```bash
cd frontend
npm run dev
```

Attendez le message: `Local: http://localhost:5173/`

## Étape 3: Se connecter en tant qu'admin

1. Ouvrez `http://localhost:5173`
2. Cliquez sur "Connexion"
3. Utilisez les identifiants admin:
   - **Email**: `admin@sombango.com`
   - **Mot de passe**: [votre mot de passe admin]

## Étape 4: Accéder au wallet

1. Vous êtes maintenant sur le Dashboard Admin
2. Cliquez sur l'onglet **"Portefeuille"** (icône 💰 Wallet)
3. Vous devriez voir 3 cartes de solde:
   - 🟠 Solde Plateforme
   - 🟢 Solde Personnel
   - 🔵 Total

## Étape 5: Configurer le compte Mobile Money

1. Cliquez sur l'onglet **"Paramètres"**
2. Remplissez le formulaire:
   - **Fournisseur**: Choisissez MTN Money, Airtel Money, ou Orange Money
   - **Numéro de téléphone**: Ex: +242 06 123 4567
   - **Titulaire**: Votre nom (optionnel)
3. Cliquez sur **"Enregistrer"**

### ✅ Résultat attendu
- Toast vert: "Compte bancaire configuré avec succès"
- Le formulaire se ferme
- Votre compte s'affiche avec un badge ✅ "Vérifié"

### ❌ Si erreur
- Consultez la console du navigateur (F12 → Console)
- Vérifiez les logs du serveur backend
- Consultez `ADMIN_WALLET_TROUBLESHOOTING.md`

## Étape 6: Tester un retrait (optionnel)

1. Cliquez sur l'onglet **"Retrait"**
2. Entrez un montant (minimum 1000 F CFA)
3. Cliquez sur **"Retirer"**

### ✅ Résultat attendu
- Toast vert: "Retrait initié avec succès !"
- Le montant est déduit de votre solde
- Transaction visible dans l'historique

## Tests de l'API (avec curl ou Postman)

### 1. Récupérer le wallet
```bash
curl -X GET http://localhost:4000/api/admin/wallet \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Réponse attendue:**
```json
{
  "success": true,
  "wallet": {
    "platformBalance": 0,
    "adminBalance": 0,
    "totalBalance": 0
  },
  "transactions": []
}
```

### 2. Récupérer le compte bancaire
```bash
curl -X GET http://localhost:4000/api/admin/wallet/bank-account \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Réponse attendue (non configuré):**
```json
{
  "success": true,
  "bankAccount": null
}
```

**Réponse attendue (configuré):**
```json
{
  "success": true,
  "bankAccount": {
    "provider": "mtn_money",
    "account": "+242 06 123 4567",
    "accountHolderName": "John Doe",
    "verified": true,
    "providerType": "mobile"
  }
}
```

### 3. Configurer le compte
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

**Réponse attendue:**
```json
{
  "success": true,
  "message": "Compte bancaire mis à jour avec succès",
  "bankAccount": {
    "provider": "mtn_money",
    "account": "+242 06 123 4567",
    "verified": true
  }
}
```

### 4. Effectuer un retrait
```bash
curl -X POST http://localhost:4000/api/admin/wallet/withdraw \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount": 1000}'
```

**Réponse attendue (succès):**
```json
{
  "success": true,
  "message": "Retrait effectué avec succès",
  "withdrawal": {
    "amount": 1000,
    "provider": "mtn_money",
    "account": "+242 06 123 4567",
    "transactionId": "WD_3_..."
  }
}
```

**Réponse attendue (erreur - solde insuffisant):**
```json
{
  "success": false,
  "message": "Solde insuffisant"
}
```

## Checklist de validation

- [ ] Backend démarré sans erreurs
- [ ] Frontend démarré sans erreurs
- [ ] Connexion admin réussie
- [ ] Onglet Portefeuille visible
- [ ] 3 cartes de solde affichées
- [ ] Onglet Paramètres accessible
- [ ] Formulaire de configuration visible
- [ ] Enregistrement du compte réussi
- [ ] Badge "Vérifié" affiché
- [ ] Onglet Retrait accessible
- [ ] Formulaire de retrait visible
- [ ] Message d'erreur si solde insuffisant
- [ ] Toast de succès affiché

## Logs à vérifier

### Backend (terminal serveur)
Recherchez:
```
🚀 Mise à jour du compte bancaire admin:
📡 Réponse API updateAdminBankAccount:
```

### Frontend (Console navigateur F12)
Recherchez:
```
🚀 Mise à jour du compte bancaire admin: {provider: "mtn_money", account: "+242..."}
📡 Réponse API updateAdminBankAccount: {status: 200, data: {...}}
```

## Erreurs courantes et solutions

### Erreur: "Fournisseur invalide"
✅ **Solution**: Utilisez exactement: `mtn_money`, `airtel_money`, ou `orange_money`

### Erreur: "Non autorisé"
✅ **Solution**: Reconnectez-vous en tant qu'admin

### Erreur: "Cannot find name 'main'"
✅ **Solution**: Déjà corrigée dans les fichiers

### Erreur: Column 'bank_account_holder' doesn't exist
✅ **Solution**: Exécutez `node migrate-add-bank-account-holder.js`

## Résultat final attendu

✅ Vous devriez pouvoir:
1. Voir les 3 soldes (Plateforme, Personnel, Total)
2. Configurer un compte Mobile Money
3. Voir le compte configuré avec badge "Vérifié"
4. Tenter un retrait (même si solde = 0)
5. Voir les messages d'erreur appropriés

---

**Si tout fonctionne**: 🎉 Bravo ! Le wallet admin est opérationnel !  
**Si problème persiste**: Consultez `ADMIN_WALLET_TROUBLESHOOTING.md`
