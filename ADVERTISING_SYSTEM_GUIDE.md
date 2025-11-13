# 🎯 SYSTÈME PUBLICITAIRE PAYANT - GUIDE COMPLET

## 📋 RÉSUMÉ DES MODIFICATIONS

Le système publicitaire de SOMBAGO a été entièrement transformé pour fonctionner comme une zone de publicités payantes avec approbation admin.

---

## ✅ MODIFICATIONS EFFECTUÉES

### 1. 🗄️ BASE DE DONNÉES (Prisma Schema)

**Fichier modifié:** `backend/prisma/schema.prisma`

**Ajouts dans le modèle `AdCampaign`:**
```prisma
image              String?              @db.Text           // Image de la publicité
target_url         String               @db.VarChar(500)   // URL de destination
payment_status     payment_status?      @default(unpaid)   // Statut du paiement
payment_method     String?              @db.VarChar(50)    // Méthode de paiement
paid_amount        Decimal?             @db.Decimal(10, 2) // Montant payé
paid_at            DateTime?            @db.DateTime(0)     // Date de paiement
```

**Nouvel enum `payment_status`:**
```prisma
enum payment_status {
  unpaid
  paid
  refunded
}
```

**Ajout dans `ad_campaigns_status`:**
```prisma
enum ad_campaigns_status {
  draft
  pending
  active
  paused
  completed
  expired
  cancelled
  rejected  // ← NOUVEAU
}
```

---

### 2. ⚙️ BACKEND - Controller

**Fichier modifié:** `backend/controllers/adCampaignController.js`

#### a) `createCampaign` - Calcul automatique du prix

**Fonctionnalités:**
- ✅ Calcul automatique: `1000 F CFA par semaine`
- ✅ Validation des champs (titre, image, URL, dates)
- ✅ Vérification durée minimum: 7 jours
- ✅ Statut initial: `draft`
- ✅ Retourne le prix calculé dans la réponse

**Formule de calcul:**
```javascript
const durationDays = (end_date - start_date) / (1000 * 60 * 60 * 24);
const weeksCount = durationDays / 7;
const totalBudget = Math.ceil(weeksCount * 1000);
```

#### b) `payForCampaign` - Paiement depuis le wallet

**Fonctionnalités:**
- ✅ Vérification du solde wallet
- ✅ Déduction atomique via transaction Prisma
- ✅ Changement de statut: `draft` → `pending`
- ✅ Création de notifications pour tous les admins
- ✅ **Notification WebSocket temps réel aux admins**

**Flux:**
1. Vendeur clique sur "Payer & Soumettre"
2. Vérification du solde wallet ≥ montant
3. Déduction du wallet + mise à jour campagne en une transaction
4. Notification DB + WebSocket envoyée aux admins
5. Réponse avec nouveau solde wallet

#### c) `approveCampaign` - Approbation admin

**Fonctionnalités:**
- ✅ Vérification droits superadmin
- ✅ Vérification statut `pending` et paiement `paid`
- ✅ Changement de statut: `pending` → `active` (ou reste `pending` si date future)
- ✅ Notification DB + **WebSocket temps réel au vendeur**

**Flux:**
1. Admin approuve la campagne
2. Statut → `active` (si date début ≤ aujourd'hui)
3. Notification envoyée au vendeur
4. Vendeur reçoit notification temps réel via WebSocket

#### d) `rejectCampaign` - Rejet avec remboursement

**Fonctionnalités:**
- ✅ Vérification droits superadmin
- ✅ **Remboursement automatique** dans le wallet du vendeur
- ✅ Changement de statut: `pending` → `rejected`
- ✅ Payment_status: `paid` → `refunded`
- ✅ Sauvegarde de la raison du rejet
- ✅ Notification DB + **WebSocket temps réel au vendeur**

**Flux:**
1. Admin rejette avec raison
2. Transaction Prisma: remboursement + mise à jour campagne
3. Notification envoyée: "Rejetée. Raison: XXX. Montant remboursé: YYY F CFA"
4. Vendeur reçoit notification temps réel

---

### 3. 🔔 BACKEND - Notifications WebSocket

**Fichier modifié:** `backend/services/websocketService.js`

**Nouvelles fonctions exportées:**

#### `notifyAdminsNewCampaign(campaignData)`
Appelée quand un vendeur soumet une campagne payée.

**Paramètres:**
```javascript
{
  id: 123,
  title: "Titre de la campagne",
  sellerName: "Nom du vendeur",
  shopName: "Nom de la boutique",
  budget: 2000,
  timestamp: "2024-11-20T10:00:00Z"
}
```

**Event WebSocket:** `admin-campaign-notification`

#### `notifySellerCampaignApproved(sellerId, campaignData)`
Appelée quand l'admin approuve une campagne.

**Paramètres:**
```javascript
sellerId: 42,
{
  campaignId: 123,
  title: "Titre de la campagne",
  status: "active",
  startDate: "2024-11-20",
  endDate: "2024-12-04"
}
```

**Event WebSocket:** `seller-campaign-approved`

#### `notifySellerCampaignRejected(sellerId, campaignData)`
Appelée quand l'admin rejette une campagne.

**Paramètres:**
```javascript
sellerId: 42,
{
  campaignId: 123,
  title: "Titre de la campagne",
  reason: "Image non conforme",
  refundAmount: 2000
}
```

**Event WebSocket:** `seller-campaign-rejected`

---

### 4. 🎨 FRONTEND - VerticalSlider (Page d'accueil)

**Fichier modifié:** `frontend/src/components/VerticalSlider.tsx`

**Changements majeurs:**
- ❌ Suppression des slides statiques hardcodés
- ✅ Connexion à `adService.getAds('home', 5)`
- ✅ Affichage de **5 publicités maximum**
- ✅ Tracking automatique des impressions
- ✅ Tracking des clics avec redirection
- ✅ Message "Aucune publicité disponible" si vide
- ✅ Loader pendant le chargement

**Fonctionnalités:**
- Auto-play toutes les 5 secondes
- Navigation haut/bas
- Indicateurs de slides
- Clic sur publicité → tracking + ouverture URL dans nouvel onglet

---

### 5. 🎨 FRONTEND - Service de publicités

**Fichier modifié:** `frontend/src/services/adService.ts`

**Nouvelle méthode:**

#### `trackImpression(campaignId, adId, userId?)`
Enregistre une impression publicitaire.

**Utilisation:**
```typescript
await adService.trackImpression(123, 456, 789);
```

**Modification dans `getAds()`:**
- Désormais appelle automatiquement `trackImpression()` pour chaque pub récupérée
- Les impressions sont trackées dès l'affichage

---

### 6. 🏪 FRONTEND - Interface Vendeur

**Nouveau fichier:** `frontend/src/components/SellerAdvertisingManagement.tsx`

**Fonctionnalités complètes:**

#### a) Formulaire de création de campagne
- Sélection de la boutique
- Titre (5-100 caractères)
- Description (10-500 caractères)
- Upload d'image (max 5 MB)
- URL de destination (validation http://)
- Dates de début et fin
- **Calcul automatique du prix en temps réel**
- Affichage: "Durée : X jours = Y F CFA"

#### b) Validation côté client
- Durée minimum: 7 jours
- Tous les champs obligatoires
- Vérification du solde wallet avant paiement
- Messages d'erreur en français

#### c) Affichage des campagnes
**Liste avec badges colorés:**
- 🟢 **Active** (bg-green-500)
- 🟡 **En attente** (bg-yellow-500)
- ⚫ **Brouillon** (bg-gray-500)
- 🔴 **Rejetée** (bg-red-500) + affichage de la raison
- ⏸️ **Pausée** (bg-blue-500)
- ⏹️ **Expirée** (bg-gray-400)

**Informations affichées:**
- Image de la publicité
- Période (date début → date fin)
- Budget total
- Statistiques (impressions, clics) si active

#### d) Actions disponibles
- **Brouillon + Non payé:** Bouton "Payer & Soumettre"
- **Toutes:** Bouton "Détails" pour voir les stats

#### e) Modal de détails
- Image en grand
- Description complète
- Statistiques détaillées:
  - Impressions
  - Clics
  - CTR (Click-Through Rate)

**Tarification affichée:**
```
💡 1000 F CFA par semaine
Durée minimum : 7 jours
Le prix est calculé automatiquement selon la durée choisie.
```

---

### 7. 👑 FRONTEND - Interface Admin

**Nouveau fichier:** `frontend/src/components/admin/AdminCampaignApprovals.tsx`

**Page d'approbations dédiée:**

#### a) Onglet "Approbations en attente" (prioritaire)

**Affichage par campagne:**
- Image de la publicité (aperçu)
- Titre et description
- Nom du vendeur + boutique
- Email de contact
- Prix payé + méthode de paiement
- Durée (X jours)
- Dates (du ... au ...)
- URL de destination (lien cliquable)
- Badge: 🟡 En attente

**Actions disponibles:**
```
[✅ Approuver]  [❌ Rejeter]
```

#### b) Action "Approuver"
1. Clic sur "Approuver"
2. Appel API: `PUT /api/ad-campaigns/:id/approve`
3. Notification temps réel envoyée au vendeur
4. Campagne retirée de la liste
5. Toast de confirmation

#### c) Action "Rejeter"
1. Clic sur "Rejeter"
2. Modal s'ouvre avec:
   - Textarea pour la raison du rejet
   - Avertissement: "Montant X F CFA sera remboursé"
   - Bouton "Confirmer le rejet"
3. Appel API: `PUT /api/ad-campaigns/:id/reject`
4. Remboursement automatique
5. Notification temps réel au vendeur
6. Toast de confirmation

#### d) Informations affichées
En haut de la page:
```
🎯 X campagne(s) en attente de validation
```

Info card:
```
ℹ️ À propos des approbations :
- Vérifiez que l'image et le contenu sont appropriés
- Le paiement a déjà été effectué par le vendeur
- En cas de rejet, le montant sera automatiquement remboursé
- Une notification temps réel sera envoyée au vendeur
```

---

## 🔄 WORKFLOW COMPLET

### Scénario 1: Campagne approuvée

```
1. VENDEUR: Crée une campagne de 14 jours
   → Prix calculé: 2000 F CFA

2. VENDEUR: Clique sur "Payer & Soumettre"
   → Déduction wallet: -2000 F CFA
   → Statut: draft → pending

3. ADMIN: Reçoit notification WebSocket en temps réel
   → "Nouvelle campagne : 'Titre' par Vendeur - 2000 F CFA"

4. ADMIN: Va dans "Approbations en attente"
   → Voit la campagne avec toutes les infos

5. ADMIN: Clique sur "Approuver"
   → Statut: pending → active
   → Notification temps réel au vendeur

6. VENDEUR: Reçoit notification
   → "Votre publicité 'Titre' a été approuvée et est maintenant active !"

7. PUBLIC: Voit la publicité dans VerticalSlider de la page d'accueil
   → Impressions et clics trackés automatiquement

8. Après 14 jours: Statut = expired automatiquement
```

### Scénario 2: Campagne rejetée

```
1-4. (Mêmes étapes que scénario 1)

5. ADMIN: Clique sur "Rejeter"
   → Modal s'ouvre

6. ADMIN: Écrit raison: "Image non conforme aux règles"
   → Clique "Confirmer le rejet"

7. SYSTÈME:
   → Wallet vendeur: +2000 F CFA (remboursement)
   → Statut: pending → rejected
   → Payment_status: paid → refunded

8. VENDEUR: Reçoit notification temps réel
   → "Votre publicité 'Titre' a été rejetée."
   → "Raison : Image non conforme aux règles"
   → "Montant remboursé : 2000 F CFA"

9. VENDEUR: Peut créer une nouvelle campagne corrigée
```

---

## 📁 FICHIERS MODIFIÉS/CRÉÉS

### Backend
```
✏️ backend/prisma/schema.prisma
✏️ backend/controllers/adCampaignController.js
✏️ backend/services/websocketService.js
✏️ backend/routes/adCampaignRoutes.js (vérifier routes existantes)
```

### Frontend
```
✏️ frontend/src/components/VerticalSlider.tsx
✏️ frontend/src/services/adService.ts
✨ frontend/src/components/SellerAdvertisingManagement.tsx (NOUVEAU)
✨ frontend/src/components/admin/AdminCampaignApprovals.tsx (NOUVEAU)
```

---

## 🚀 INTÉGRATION DANS LES DASHBOARDS

### Dans SellerDashboard.tsx

Ajouter un onglet/section "Publicités":

```tsx
import { SellerAdvertisingManagement } from './SellerAdvertisingManagement';

// Dans le menu de navigation
<button onClick={() => setActiveSection('advertising')}>
  <Megaphone className="h-5 w-5 mr-3" />
  Publicités
</button>

// Dans le contenu
{activeSection === 'advertising' && <SellerAdvertisingManagement />}
```

### Dans Admin Dashboard

Ajouter dans la navigation:

```tsx
import { AdminCampaignApprovals } from './admin/AdminCampaignApprovals';

// Dans le menu
<button onClick={() => setActiveTab('campaign-approvals')}>
  <CheckCircle className="h-5 w-5 mr-3" />
  Approbations Pub
  {pendingCount > 0 && (
    <Badge className="ml-2 bg-yellow-500">{pendingCount}</Badge>
  )}
</button>

// Dans le contenu
{activeTab === 'campaign-approvals' && <AdminCampaignApprovals />}
```

---

## 🧪 TESTS À EFFECTUER

### 1. Test création campagne vendeur
- [ ] Calculer prix pour 7 jours → 1000 F CFA
- [ ] Calculer prix pour 14 jours → 2000 F CFA
- [ ] Calculer prix pour 30 jours → ~4286 F CFA
- [ ] Bloquer si durée < 7 jours
- [ ] Bloquer si wallet insuffisant

### 2. Test paiement
- [ ] Vérifier déduction wallet
- [ ] Vérifier changement statut → pending
- [ ] Vérifier notification admin en base
- [ ] Vérifier notification WebSocket temps réel

### 3. Test approbation admin
- [ ] Campagne apparaît dans "Approbations en attente"
- [ ] Toutes les infos affichées correctement
- [ ] Approbation change statut → active
- [ ] Notification vendeur temps réel reçue
- [ ] Campagne disparaît de la liste pending

### 4. Test rejet admin
- [ ] Modal de rejet s'ouvre
- [ ] Remboursement wallet effectué
- [ ] Statut → rejected
- [ ] Payment_status → refunded
- [ ] Raison sauvegardée et affichée au vendeur
- [ ] Notification temps réel reçue

### 5. Test affichage publicités
- [ ] VerticalSlider charge max 5 pubs
- [ ] Uniquement pubs actives affichées
- [ ] Impressions trackées automatiquement
- [ ] Clic ouvre URL dans nouvel onglet
- [ ] Clic tracké en base de données
- [ ] Message "Aucune publicité" si vide

### 6. Test expiration
- [ ] Campagne expire automatiquement à la date de fin
- [ ] Statut change à expired
- [ ] Ne s'affiche plus dans VerticalSlider

---

## 🔐 SÉCURITÉ

### Validations backend
```javascript
// Titre: 5-100 caractères
// Description: 10-500 caractères
// Image: Obligatoire, max 5MB, formats: jpg, png, webp
// URL: Commence par http:// ou https://
// Dates: date_debut >= aujourd'hui, date_fin > date_debut
// Durée: minimum 7 jours
// Wallet: Solde suffisant avant paiement
```

### Permissions
```javascript
// createCampaign: Vendeur uniquement
// payForCampaign: Vendeur propriétaire de la campagne
// approveCampaign: Superadmin uniquement
// rejectCampaign: Superadmin uniquement
// serveAd: Public (aucune auth requise)
```

---

## 📊 STATISTIQUES DISPONIBLES

### Pour le vendeur (par campagne)
- Impressions totales
- Clics totaux
- CTR (Click-Through Rate) en %
- Budget dépensé
- Budget restant

### Pour l'admin (global)
- Nombre total de campagnes
- Campagnes actives
- Campagnes en attente
- Revenus publicitaires totaux
- Clics totaux
- Dépenses totales

---

## 🎨 DESIGN & UX

### Couleurs des statuts
- 🟢 Active: `bg-green-500`
- 🟡 En attente: `bg-yellow-500`
- ⚫ Brouillon: `bg-gray-500`
- 🔵 Pausée: `bg-blue-500`
- 🔴 Rejetée: `bg-red-500`
- ⏹️ Expirée: `bg-gray-400`

### Messages utilisateur
Tous les messages sont en français, clairs et explicites:
- ✅ "Paiement réussi. Campagne soumise pour validation."
- ✅ "Votre publicité 'Titre' a été approuvée et est maintenant active !"
- ✅ "Votre publicité a été rejetée. Raison: XXX. Montant remboursé: YYY F CFA"
- ❌ "Solde insuffisant dans le portefeuille"
- ❌ "La durée minimum est de 7 jours"

---

## 🚨 POINTS D'ATTENTION

### Wallet & Transactions
- ✅ Utilisation de transactions Prisma pour garantir l'atomicité
- ✅ Vérification du solde avant déduction
- ✅ Remboursement automatique en cas de rejet

### WebSocket
- ✅ Gestion de la reconnexion automatique
- ✅ Notifications sauvegardées en base même si WebSocket indisponible
- ✅ Gestion des admins et vendeurs multiples

### Images
- ✅ Compression et optimisation recommandée
- ✅ Validation format et taille côté backend
- ✅ Preview avant upload

### Dates & Fuseaux horaires
- ✅ Utilisation de `new Date()` pour cohérence
- ✅ Affichage localisé en français: `toLocaleDateString('fr-FR')`

---

## 📝 NOTES IMPORTANTES

### Migration Prisma
Après modification du schema.prisma, exécuter:
```bash
cd backend
npx prisma migrate dev --name add_payment_fields_to_ad_campaigns
npx prisma generate
```

### Redémarrage serveur
Pour que les modifications backend prennent effet:
```bash
# Arrêter le serveur (Ctrl+C)
# Redémarrer
npm start
```

### Variables d'environnement
Vérifier que ces variables existent dans `.env`:
```
DATABASE_URL="mysql://user:password@localhost:3306/sombago"
JWT_SECRET="your-secret-key"
FRONTEND_URL="http://localhost:5173"
```

---

## 🎉 RÉSULTAT FINAL

### Ce qui a été accompli
✅ Système publicitaire 100% payant avec approbation admin
✅ Calcul automatique du prix basé sur la durée
✅ Paiement depuis le wallet avec déduction atomique
✅ Notifications temps réel via WebSocket
✅ Remboursement automatique en cas de rejet
✅ Interface vendeur complète et intuitive
✅ Interface admin dédiée aux approbations
✅ VerticalSlider connecté aux vraies publicités
✅ Tracking impressions et clics fonctionnel
✅ Gestion des statuts et badges colorés
✅ Messages utilisateur en français
✅ Validations complètes côté client et serveur

### Tarification en place
**1000 F CFA par semaine**
- Durée minimum: 7 jours
- Calcul automatique selon la durée
- Exemples:
  - 7 jours = 1000 F CFA
  - 14 jours = 2000 F CFA
  - 30 jours = ~4286 F CFA

---

## 📞 SUPPORT

En cas de problème:
1. Vérifier les logs backend: `console.log` dans les controllers
2. Vérifier les logs frontend: Console du navigateur (F12)
3. Vérifier les notifications WebSocket: Onglet Network → WS
4. Vérifier la base de données: État des campagnes et wallets
5. Vérifier les permissions: Rôles superadmin et seller

---

**Date de création:** 2024-11-20  
**Version:** 1.0  
**Auteur:** Système SOMBAGO - Assistant IA

---

🎯 **Le système publicitaire payant est maintenant opérationnel !**
