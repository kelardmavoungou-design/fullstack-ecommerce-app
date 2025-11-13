# 🚀 DÉMARRAGE RAPIDE - SYSTÈME PUBLICITAIRE PAYANT

## ⚡ Mise en route

### 1. Migration de la base de données

```bash
cd backend
npx prisma migrate dev --name add_payment_fields_to_ad_campaigns
npx prisma generate
```

### 2. Redémarrer le serveur backend

```bash
# Si le serveur tourne, arrêtez-le (Ctrl+C)
npm start
```

### 3. Intégrer les nouveaux composants

#### Dans SellerDashboard.tsx

```tsx
import { SellerAdvertisingManagement } from './SellerAdvertisingManagement';

// Ajouter dans le menu de navigation
<button onClick={() => setActiveSection('advertising')}>
  <Megaphone className="h-5 w-5 mr-3" />
  Publicités
</button>

// Ajouter dans le rendu du contenu
{activeSection === 'advertising' && <SellerAdvertisingManagement />}
```

#### Dans Admin Dashboard

```tsx
import { AdminCampaignApprovals } from './admin/AdminCampaignApprovals';

// Ajouter dans le menu
<button onClick={() => setActiveTab('campaign-approvals')}>
  <CheckCircle className="h-5 w-5 mr-3" />
  Approbations Publicités
</button>

// Ajouter dans le rendu
{activeTab === 'campaign-approvals' && <AdminCampaignApprovals />}
```

---

## 🧪 Tests rapides

### Test 1: Créer une campagne (Vendeur)

1. Connectez-vous en tant que vendeur
2. Allez dans "Publicités"
3. Cliquez sur "Nouvelle Campagne"
4. Remplissez le formulaire:
   - Titre: "Test Publicité"
   - Upload une image
   - URL: "https://example.com"
   - Date début: Aujourd'hui
   - Date fin: +14 jours
5. Vérifiez que le prix affiché est: **2000 F CFA**
6. Cliquez sur "Créer la campagne"

### Test 2: Payer la campagne

1. Dans la liste, trouvez votre campagne (statut: Brouillon)
2. Cliquez sur "Payer & Soumettre"
3. Vérifiez:
   - Wallet déduction: -2000 F CFA
   - Statut change: En attente
   - Message: "Paiement réussi. Campagne soumise pour validation."

### Test 3: Approuver (Admin)

1. Connectez-vous en tant qu'admin
2. Allez dans "Approbations Publicités"
3. Vous devriez voir votre campagne
4. Cliquez sur "Approuver"
5. Vérifiez:
   - Statut change: Active
   - La campagne disparaît de la liste

### Test 4: Voir la pub sur la page d'accueil

1. Déconnectez-vous ou ouvrez en navigation privée
2. Allez sur la page d'accueil
3. Vous devriez voir votre publicité dans le VerticalSlider
4. Cliquez dessus → vérifie que l'URL s'ouvre

### Test 5: Rejeter une campagne (Admin)

1. Créez une nouvelle campagne et payez (comme tests 1-2)
2. En tant qu'admin, cliquez sur "Rejeter"
3. Entrez une raison: "Image non conforme"
4. Cliquez sur "Confirmer le rejet"
5. Vérifiez:
   - Wallet vendeur: +2000 F CFA (remboursement)
   - Statut: Rejetée
   - Le vendeur peut voir la raison du rejet

---

## 📁 Fichiers créés/modifiés

### ✨ Nouveaux fichiers
- `frontend/src/components/SellerAdvertisingManagement.tsx`
- `frontend/src/components/admin/AdminCampaignApprovals.tsx`
- `ADVERTISING_SYSTEM_GUIDE.md` (Documentation complète)
- `QUICK_START.md` (Ce fichier)

### ✏️ Fichiers modifiés
- `backend/prisma/schema.prisma`
- `backend/controllers/adCampaignController.js`
- `backend/services/websocketService.js`
- `frontend/src/components/VerticalSlider.tsx`
- `frontend/src/services/adService.ts`

---

## 🎯 Tarification

**1000 F CFA par semaine**

Exemples:
- 7 jours = 1000 F CFA
- 14 jours = 2000 F CFA
- 21 jours = 3000 F CFA
- 30 jours = ~4286 F CFA

Durée minimum: **7 jours**

---

## 🔐 Permissions

- **Vendeur:** Créer, payer, voir ses campagnes
- **Admin:** Approuver, rejeter toutes les campagnes
- **Public:** Voir les publicités actives sur la page d'accueil

---

## 📞 En cas de problème

### Le prix ne se calcule pas
- Vérifiez que les dates sont valides
- Vérifiez que la durée >= 7 jours
- Regardez la console (F12) pour les erreurs

### La migration Prisma échoue
```bash
# Si erreur "already in use"
# Arrêtez d'abord le serveur backend (Ctrl+C)
cd backend
npx prisma migrate dev --name add_payment_fields_to_ad_campaigns
```

### Les notifications WebSocket ne fonctionnent pas
- Vérifiez que le serveur backend est démarré
- Vérifiez la connexion WebSocket dans l'onglet Network (F12)
- Regardez les logs du serveur

### Les publicités ne s'affichent pas
- Vérifiez qu'il y a des campagnes avec statut "active"
- Vérifiez que la date de début est passée
- Vérifiez la console navigateur pour les erreurs
- Vérifiez l'API: `http://localhost:4000/api/ad-campaigns/serve?placement=home`

---

## 📚 Documentation complète

Pour plus de détails, consultez: **[ADVERTISING_SYSTEM_GUIDE.md](./ADVERTISING_SYSTEM_GUIDE.md)**

Ce guide contient:
- Architecture complète du système
- Détails de chaque fonction
- Workflows complets
- Liste exhaustive des modifications
- Conseils de sécurité

---

## ✅ Checklist de déploiement

Avant de considérer le système comme prêt:

- [ ] Migration Prisma exécutée avec succès
- [ ] Serveur backend redémarré
- [ ] Composants intégrés dans les dashboards
- [ ] Test création de campagne (vendeur)
- [ ] Test paiement (déduction wallet)
- [ ] Test approbation (admin)
- [ ] Test rejet avec remboursement (admin)
- [ ] Test affichage publicités (page d'accueil)
- [ ] Test tracking impressions
- [ ] Test tracking clics
- [ ] Notifications WebSocket fonctionnelles
- [ ] Messages en français corrects

---

**🎉 Le système publicitaire payant est maintenant opérationnel !**

Date: 2024-11-20
