# 🔧 INSTRUCTIONS D'INTÉGRATION - DASHBOARDS

Ce fichier explique comment intégrer les nouveaux composants dans les dashboards existants.

---

## 1️⃣ INTÉGRATION DANS SellerDashboard.tsx

### Étape 1: Importer le composant

Ajoutez cet import en haut du fichier `SellerDashboard.tsx`:

```tsx
import { SellerAdvertisingManagement } from "./SellerAdvertisingManagement";
```

### Étape 2: Ajouter l'icône Megaphone si nécessaire

Vérifiez si `Megaphone` est déjà importé de `lucide-react`. Sinon, ajoutez-le:

```tsx
import {
  // ... autres icônes existantes
  Megaphone,  // ← AJOUTER
} from "lucide-react";
```

### Étape 3: Ajouter dans le menu de navigation

Trouvez la section où les boutons de navigation sont définis (probablement dans une sidebar ou un menu).

Ajoutez ce bouton:

```tsx
<button
  onClick={() => setActiveSection('advertising')}
  className={`flex items-center px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors ${
    activeSection === 'advertising' ? 'bg-somba-accent text-white' : ''
  }`}
>
  <Megaphone className="h-5 w-5 mr-3" />
  <span>Publicités</span>
</button>
```

### Étape 4: Ajouter le composant dans le rendu

Trouvez la section où le contenu principal est affiché (probablement un gros switch ou des conditions).

Ajoutez cette condition:

```tsx
{activeSection === 'advertising' && (
  <div className="p-6">
    <SellerAdvertisingManagement />
  </div>
)}
```

**Exemple complet:**

```tsx
// ... imports
import { SellerAdvertisingManagement } from "./SellerAdvertisingManagement";
import { Megaphone } from "lucide-react";

export function SellerDashboard({ onLogout }: SellerDashboardProps) {
  const [activeSection, setActiveSection] = useState<string>('dashboard');

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r">
        {/* ... autres boutons ... */}
        
        <button
          onClick={() => setActiveSection('advertising')}
          className={`flex items-center px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg ${
            activeSection === 'advertising' ? 'bg-somba-accent text-white' : ''
          }`}
        >
          <Megaphone className="h-5 w-5 mr-3" />
          <span>Publicités</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {activeSection === 'dashboard' && <DashboardView />}
        {activeSection === 'products' && <ProductsView />}
        {/* ... autres sections ... */}
        
        {activeSection === 'advertising' && (
          <div className="p-6">
            <SellerAdvertisingManagement />
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## 2️⃣ INTÉGRATION DANS AdminDashboard

### Étape 1: Importer le composant

Ajoutez cet import en haut de votre fichier Admin Dashboard:

```tsx
import { AdminCampaignApprovals } from "./admin/AdminCampaignApprovals";
```

### Étape 2: Ajouter l'icône CheckCircle si nécessaire

```tsx
import {
  // ... autres icônes existantes
  CheckCircle,  // ← AJOUTER si pas déjà là
} from "lucide-react";
```

### Étape 3: Ajouter state pour le compteur de campagnes en attente (optionnel)

```tsx
const [pendingCampaignsCount, setPendingCampaignsCount] = useState(0);

// Charger le compteur au montage
useEffect(() => {
  const loadPendingCount = async () => {
    try {
      const response = await api.get('/ad-campaigns/pending');
      setPendingCampaignsCount(response.data.campaigns?.length || 0);
    } catch (error) {
      console.error('Erreur chargement campagnes:', error);
    }
  };
  loadPendingCount();
}, []);
```

### Étape 4: Ajouter dans le menu de navigation

```tsx
<button
  onClick={() => setActiveTab('campaign-approvals')}
  className={`flex items-center px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg ${
    activeTab === 'campaign-approvals' ? 'bg-somba-accent text-white' : ''
  }`}
>
  <CheckCircle className="h-5 w-5 mr-3" />
  <span>Approbations Pub</span>
  {pendingCampaignsCount > 0 && (
    <Badge className="ml-2 bg-yellow-500 text-white">
      {pendingCampaignsCount}
    </Badge>
  )}
</button>
```

### Étape 5: Ajouter le composant dans le rendu

```tsx
{activeTab === 'campaign-approvals' && (
  <div className="p-6">
    <AdminCampaignApprovals />
  </div>
)}
```

**Exemple complet:**

```tsx
// ... imports
import { AdminCampaignApprovals } from "./admin/AdminCampaignApprovals";
import { CheckCircle, Badge } from "lucide-react";

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [pendingCampaignsCount, setPendingCampaignsCount] = useState(0);

  useEffect(() => {
    loadPendingCount();
  }, []);

  const loadPendingCount = async () => {
    try {
      const response = await api.get('/ad-campaigns/pending');
      setPendingCampaignsCount(response.data.campaigns?.length || 0);
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r">
        {/* ... autres boutons ... */}
        
        <button
          onClick={() => setActiveTab('campaign-approvals')}
          className={`flex items-center px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg ${
            activeTab === 'campaign-approvals' ? 'bg-somba-accent text-white' : ''
          }`}
        >
          <CheckCircle className="h-5 w-5 mr-3" />
          <span>Approbations Pub</span>
          {pendingCampaignsCount > 0 && (
            <span className="ml-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded-full">
              {pendingCampaignsCount}
            </span>
          )}
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'users' && <UsersView />}
        {/* ... autres tabs ... */}
        
        {activeTab === 'campaign-approvals' && (
          <div className="p-6">
            <AdminCampaignApprovals />
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## 3️⃣ VÉRIFICATION DES IMPORTS

### Dans SellerDashboard.tsx

Assurez-vous que ces imports sont présents:

```tsx
import { toast } from "sonner";  // Pour les notifications
import { api } from "../services/api";  // Pour les appels API
```

### Dans Admin Dashboard

Assurez-vous que ces imports sont présents:

```tsx
import { toast } from "sonner";
import { api } from "../services/api";
```

---

## 4️⃣ STRUCTURE RECOMMANDÉE DES FICHIERS

```
frontend/src/components/
├── SellerDashboard.tsx                    ← À MODIFIER
├── SellerAdvertisingManagement.tsx        ← NOUVEAU (déjà créé)
├── admin/
│   ├── AdminDashboard.tsx                 ← À MODIFIER
│   └── AdminCampaignApprovals.tsx         ← NOUVEAU (déjà créé)
├── VerticalSlider.tsx                     ← DÉJÀ MODIFIÉ
└── ...
```

---

## 5️⃣ STYLES NÉCESSAIRES

Les composants utilisent TailwindCSS et les composants UI existants:
- `Button`
- `Card`, `CardContent`, `CardHeader`, `CardTitle`
- `Badge`
- `Input`, `Label`, `Textarea`
- `Dialog`, `DialogContent`, etc.

Tous ces composants doivent déjà exister dans votre projet (dans `./ui/`).

---

## 6️⃣ ORDRE DES OPÉRATIONS

Pour éviter les erreurs, suivez cet ordre:

1. ✅ Vérifier que les fichiers nouveaux sont bien créés:
   - `SellerAdvertisingManagement.tsx`
   - `AdminCampaignApprovals.tsx`

2. ✅ Modifier `SellerDashboard.tsx`:
   - Ajouter l'import
   - Ajouter le bouton menu
   - Ajouter le rendu conditionnel

3. ✅ Modifier Admin Dashboard:
   - Ajouter l'import
   - Ajouter le bouton menu
   - Ajouter le rendu conditionnel

4. ✅ Tester l'accès:
   - Connectez-vous en tant que vendeur → Cliquez "Publicités"
   - Connectez-vous en tant qu'admin → Cliquez "Approbations Pub"

5. ✅ Vérifier dans la console (F12) qu'il n'y a pas d'erreurs

---

## 7️⃣ DÉPANNAGE RAPIDE

### Erreur: "Cannot find module 'SellerAdvertisingManagement'"

**Solution:** Vérifiez le chemin d'import. Si le fichier est au même niveau:
```tsx
import { SellerAdvertisingManagement } from "./SellerAdvertisingManagement";
```

### Erreur: "api is not defined"

**Solution:** Ajoutez l'import:
```tsx
import { api } from "../services/api";
```

### Le bouton n'apparaît pas dans le menu

**Solution:** Vérifiez que vous avez bien ajouté le bouton dans la section de navigation. Regardez les autres boutons existants pour voir où les ajouter.

### Erreur TypeScript sur les props

**Solution:** Si vous avez des erreurs TypeScript, assurez-vous que les types sont correctement définis. Les composants n'ont pas besoin de props, donc:
```tsx
<SellerAdvertisingManagement />  // ← Aucune prop nécessaire
<AdminCampaignApprovals />       // ← Aucune prop nécessaire
```

### Le style ne s'applique pas

**Solution:** Assurez-vous que TailwindCSS est bien configuré dans votre projet. Les classes utilisées sont standard:
- `bg-somba-accent` (devrait être défini dans votre config Tailwind)
- Autres classes: `flex`, `items-center`, `px-4`, etc.

---

## 8️⃣ CHECKLIST D'INTÉGRATION

### Pour SellerDashboard.tsx

- [ ] Import du composant ajouté
- [ ] Import de l'icône `Megaphone` ajouté
- [ ] Bouton "Publicités" ajouté dans le menu
- [ ] Condition de rendu `{activeSection === 'advertising' && ...}` ajoutée
- [ ] Page compile sans erreurs
- [ ] Le bouton est cliquable et affiche le composant

### Pour Admin Dashboard

- [ ] Import du composant ajouté
- [ ] Import de l'icône `CheckCircle` ajouté
- [ ] Bouton "Approbations Pub" ajouté dans le menu
- [ ] Badge avec compteur ajouté (optionnel)
- [ ] Condition de rendu `{activeTab === 'campaign-approvals' && ...}` ajoutée
- [ ] Page compile sans erreurs
- [ ] Le bouton est cliquable et affiche le composant

---

## 9️⃣ EXEMPLE DE STRUCTURE MENU COMPLÈTE

### Pour Vendeur

```tsx
<nav className="space-y-2">
  <button onClick={() => setActiveSection('dashboard')}>
    <BarChart3 className="h-5 w-5 mr-3" />
    Tableau de bord
  </button>
  
  <button onClick={() => setActiveSection('products')}>
    <Package className="h-5 w-5 mr-3" />
    Produits
  </button>
  
  <button onClick={() => setActiveSection('orders')}>
    <ShoppingCart className="h-5 w-5 mr-3" />
    Commandes
  </button>
  
  <button onClick={() => setActiveSection('advertising')}>
    <Megaphone className="h-5 w-5 mr-3" />
    Publicités
  </button>
  
  <button onClick={() => setActiveSection('settings')}>
    <Settings className="h-5 w-5 mr-3" />
    Paramètres
  </button>
</nav>
```

### Pour Admin

```tsx
<nav className="space-y-2">
  <button onClick={() => setActiveTab('dashboard')}>
    <BarChart3 className="h-5 w-5 mr-3" />
    Tableau de bord
  </button>
  
  <button onClick={() => setActiveTab('users')}>
    <Users className="h-5 w-5 mr-3" />
    Utilisateurs
  </button>
  
  <button onClick={() => setActiveTab('shops')}>
    <Store className="h-5 w-5 mr-3" />
    Boutiques
  </button>
  
  <button onClick={() => setActiveTab('orders')}>
    <ShoppingCart className="h-5 w-5 mr-3" />
    Commandes
  </button>
  
  <button onClick={() => setActiveTab('campaign-approvals')}>
    <CheckCircle className="h-5 w-5 mr-3" />
    Approbations Pub
    {pendingCount > 0 && <Badge>{pendingCount}</Badge>}
  </button>
</nav>
```

---

## 🎉 RÉSULTAT ATTENDU

Après l'intégration:

1. **Vendeur** clique sur "Publicités" → Voit le formulaire de création de campagne
2. **Admin** clique sur "Approbations Pub" → Voit la liste des campagnes en attente
3. Les deux interfaces sont fonctionnelles et réactives
4. Aucune erreur dans la console

---

**Date de création:** 2024-11-20  
**Pour toute question:** Consultez [ADVERTISING_SYSTEM_GUIDE.md](./ADVERTISING_SYSTEM_GUIDE.md)
