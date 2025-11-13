# Guide: Rechargement de Portefeuille Vendeur par l'Administrateur

## 📋 Vue d'ensemble

Ce système permet aux administrateurs de recharger les portefeuilles des vendeurs directement depuis le tableau de bord administrateur. Cette fonctionnalité est utile pour:
- Offrir des bonus aux vendeurs performants
- Compenser des problèmes ou erreurs
- Ajouter des fonds promotionnels
- Gérer les crédits vendeurs

## 🎯 Fonctionnalités

### Backend

#### 1. **API Endpoints**

**GET `/api/admin/sellers/recharge`**
- Récupère la liste des vendeurs avec leurs informations de portefeuille
- Paramètres de requête:
  - `search` (optionnel): Rechercher par nom, email ou téléphone
  - `page` (optionnel): Numéro de page (défaut: 1)
  - `limit` (optionnel): Éléments par page (défaut: 20)
- Réponse:
  ```json
  {
    "success": true,
    "sellers": [
      {
        "id": 10,
        "name": "Nom du Vendeur",
        "email": "vendeur@example.com",
        "phone": "0700000000",
        "wallet_balance": 5000,
        "shop_count": 2,
        "order_count": 15,
        "total_sales": 250000,
        "created_at": "2024-01-15T10:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 50,
      "total_pages": 3
    }
  }
  ```

**POST `/api/admin/sellers/recharge`**
- Recharge le portefeuille d'un vendeur
- Corps de la requête:
  ```json
  {
    "seller_id": 10,
    "amount": 5000,
    "reason": "Bonus de performance" // optionnel
  }
  ```
- Réponse:
  ```json
  {
    "success": true,
    "message": "Portefeuille rechargé avec succès",
    "data": {
      "seller": {
        "id": 10,
        "name": "Nom du Vendeur",
        "email": "vendeur@example.com"
      },
      "transaction": {
        "amount": 5000,
        "previous_balance": 5000,
        "new_balance": 10000,
        "reference_id": "ADM_RECH_1234567890_abc123",
        "reason": "Bonus de performance"
      }
    }
  }
  ```

#### 2. **Contrôleurs**

**Fichier**: `backend/controllers/adminController.js`

**Fonctions ajoutées**:

1. `getSellersForRecharge(req, res)`
   - Récupère tous les vendeurs avec statistiques
   - Supporte la recherche et la pagination
   - Inclut: solde, nombre de boutiques, commandes, ventes totales

2. `rechargeSellerWallet(req, res)`
   - Valide le vendeur et le montant
   - Montant minimum: 100 FCFA
   - Met à jour `users.wallet_balance`
   - Crée/met à jour `wallet_balances`
   - Enregistre dans `wallet_transactions`
   - Envoie notification au vendeur (optionnel)

#### 3. **Tables de Base de Données**

**wallet_balances**
```sql
CREATE TABLE wallet_balances (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  balance DECIMAL(10, 2) DEFAULT 0.00,
  available_balance DECIMAL(10, 2) DEFAULT 0.00,
  pending_balance DECIMAL(10, 2) DEFAULT 0.00,
  currency VARCHAR(10) DEFAULT 'XAF',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

**wallet_transactions**
```sql
CREATE TABLE wallet_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  transaction_type ENUM('credit', 'debit', 'withdrawal', 'commission', 'refund'),
  amount DECIMAL(10, 2) NOT NULL,
  balance_after DECIMAL(10, 2) NOT NULL,
  description TEXT,
  reference_id VARCHAR(100),
  status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
  payment_method VARCHAR(50),
  metadata JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Frontend

#### 1. **Composant AdminWallet**

**Fichier**: `frontend/src/components/AdminWallet.tsx`

**Nouvel onglet**: "Recharger Vendeur"

**Fonctionnalités**:
- Liste des vendeurs avec informations détaillées
- Barre de recherche en temps réel
- Affichage du solde actuel
- Modal de rechargement interactif
- Validation du montant minimum (100 FCFA)
- Calcul du nouveau solde en temps réel
- Raison de rechargement (optionnelle)

**États ajoutés**:
```typescript
const [sellers, setSellers] = useState<any[]>([]);
const [loadingSellers, setLoadingSellers] = useState(false);
const [searchQuery, setSearchQuery] = useState("");
const [selectedSeller, setSelectedSeller] = useState<any>(null);
const [rechargeAmount, setRechargeAmount] = useState("");
const [rechargeReason, setRechargeReason] = useState("");
const [recharging, setRecharging] = useState(false);
const [showRechargeModal, setShowRechargeModal] = useState(false);
```

#### 2. **Service Admin**

**Fichier**: `frontend/src/services/adminService.ts`

**Méthodes ajoutées**:

1. `getSellersForRecharge(search?, page, limit)`
   - Récupère la liste des vendeurs
   - Supporte la recherche et pagination
   - Retourne sellers + pagination

2. `rechargeSellerWallet(sellerId, amount, reason?)`
   - Envoie la requête de rechargement
   - Gère les erreurs
   - Retourne le résultat

## 🚀 Installation et Configuration

### 1. Migration de Base de Données

```bash
cd backend
node create-wallet-tables.js
```

Cette commande va:
- Créer la table `wallet_balances`
- Créer la table `wallet_transactions`
- Initialiser les portefeuilles pour les vendeurs existants

### 2. Test du Système

```bash
cd backend
node test-seller-recharge.js
```

Ce test vérifie:
- ✅ Recherche d'un vendeur
- ✅ Mise à jour du solde
- ✅ Création des enregistrements wallet
- ✅ Enregistrement des transactions
- ✅ Vérification du solde final

## 📱 Utilisation

### Pour l'Administrateur

1. **Connexion**
   - Se connecter en tant qu'administrateur
   - Naviguer vers "Dashboard Admin" → "Portefeuille"

2. **Accéder à l'onglet Recharge**
   - Cliquer sur l'onglet "Recharger Vendeur"

3. **Rechercher un Vendeur**
   - Utiliser la barre de recherche pour trouver un vendeur
   - Recherche par: nom, email, ou numéro de téléphone

4. **Initier un Rechargement**
   - Cliquer sur la carte du vendeur
   - Le modal de rechargement s'ouvre

5. **Remplir les Informations**
   - **Montant**: Minimum 100 FCFA
   - **Raison**: (Optionnel) Ex: "Bonus de performance"
   - Voir le nouveau solde calculé en temps réel

6. **Confirmer**
   - Cliquer sur "Recharger"
   - Notification de succès apparaît
   - Le vendeur reçoit une notification

### Pour le Vendeur

1. **Notification**
   - Reçoit une notification de rechargement
   - Voir le montant et la raison

2. **Vérification**
   - Consulter le portefeuille
   - Voir le nouveau solde
   - Historique des transactions mis à jour

## 🔒 Sécurité et Validations

### Backend

1. **Authentification**
   - JWT token requis
   - Middleware `isSuperAdmin` vérifie les permissions

2. **Validations**
   - Vérification que le vendeur existe
   - Vérification du rôle (doit être 'seller')
   - Montant minimum: 100 FCFA
   - Montant doit être positif

3. **Transactions Database**
   - Utilise `START TRANSACTION` / `COMMIT` / `ROLLBACK`
   - Garantit l'intégrité des données
   - Rollback automatique en cas d'erreur

### Frontend

1. **Validations**
   - Montant minimum 100 FCFA
   - Vendeur doit être sélectionné
   - Boutons désactivés pendant le traitement

2. **UX**
   - Loading states
   - Messages d'erreur clairs
   - Confirmation visuelle

## 📊 Structure des Données

### Transaction Metadata

```json
{
  "admin_id": 3,
  "reason": "Bonus de performance",
  "previous_balance": 5000,
  "new_balance": 10000
}
```

### Référence de Transaction

Format: `ADM_RECH_{timestamp}_{random_string}`

Exemple: `ADM_RECH_1761171451037_1etfmh86t`

## 🧪 Tests Effectués

### Test 1: Migration de Base de Données
- ✅ Table wallet_balances créée
- ✅ Table wallet_transactions créée
- ✅ 4 portefeuilles vendeurs initialisés

### Test 2: Rechargement de Portefeuille
- ✅ Vendeur trouvé: Test Seller
- ✅ Solde initial: 5000 FCFA
- ✅ Montant rechargé: 5000 FCFA
- ✅ Solde final: 10000 FCFA
- ✅ Transaction enregistrée avec succès

## 📈 Statistiques et Rapports

Le système enregistre:
- Montant de chaque rechargement
- Qui a effectué le rechargement (admin_id)
- Raison du rechargement
- Date et heure
- Solde avant/après
- Référence unique

Ces données peuvent être utilisées pour:
- Audits financiers
- Rapports de performance
- Historique des transactions
- Suivi des bonus

## 🔧 Dépannage

### Problème: Table wallet_balances n'existe pas

**Solution**:
```bash
cd backend
node create-wallet-tables.js
```

### Problème: Vendeur non trouvé

**Vérification**:
```sql
SELECT u.id, u.full_name, r.name as role 
FROM users u 
JOIN roles r ON u.role_id = r.id 
WHERE r.name = 'seller';
```

### Problème: Transaction échoue

**Vérification**:
- Vérifier les logs backend
- Vérifier la connexion database
- Vérifier les permissions admin

## 📝 Changelog

### Version 1.0.0 (2024-01-22)

**Ajouté**:
- ✅ Backend: `rechargeSellerWallet` controller
- ✅ Backend: `getSellersForRecharge` controller
- ✅ Backend: Routes `/admin/sellers/recharge` (GET, POST)
- ✅ Frontend: Onglet "Recharger Vendeur" dans AdminWallet
- ✅ Frontend: Service methods pour rechargement
- ✅ Database: Tables `wallet_balances` et `wallet_transactions`
- ✅ Tests: Script de test complet
- ✅ Migration: Script de création des tables

## 🎨 Interface Utilisateur

### Onglet Recharge
- Liste des vendeurs avec cards élégantes
- Affichage du solde actuel en orange
- Statistiques: boutiques, commandes
- Barre de recherche en temps réel

### Modal de Rechargement
- Information du vendeur
- Solde actuel affiché
- Input montant avec validation
- Calcul du nouveau solde en temps réel
- Champ raison optionnel
- Informations importantes affichées
- Boutons Annuler/Confirmer

## 🚦 Statut du Projet

✅ **Backend**: Complété et testé
✅ **Frontend**: Complété et intégré
✅ **Database**: Migrée et testée
✅ **Tests**: 5/5 tests passés
✅ **Documentation**: Complète

## 👥 Support

Pour toute question ou problème:
1. Consulter les logs backend: `backend/logs/`
2. Vérifier la console navigateur
3. Exécuter le script de test: `node test-seller-recharge.js`

---

**Système de Rechargement Vendeur - Version 1.0.0**
*Développé pour SOMBAGO Platform*
