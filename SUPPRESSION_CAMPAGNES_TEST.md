# Suppression des Campagnes de Test

## Problème Identifié

Les publicités affichées sur la page d'accueil provenaient du script de test [`create-test-active-campaign.js`](file://c:\Users\BEN\Desktop\last_presentation_v2.1.6\backend\create-test-active-campaign.js) qui créait des données de test:

```javascript
// Publicités de test (SUPPRIMÉES)
const ads = [
  {
    title: '🔥 Promotion Flash - 50% de réduction !',
    content: 'Ne manquez pas cette opportunité exceptionnelle...',
    image: 'https://via.placeholder.com/1200x600/FF6347/FFFFFF?text=50%25+DE+REDUCTION',
    placement: 'home'
  },
  {
    title: '🎁 Livraison Gratuite - Offre Spéciale',
    content: 'Profitez de la livraison gratuite...',
    image: 'https://via.placeholder.com/1200x600/4169E1/FFFFFF?text=LIVRAISON+GRATUITE',
    placement: 'home'
  },
  {
    title: '⭐ Nouveaux Arrivages - Découvrez-les maintenant',
    content: 'De nouveaux produits viennent d\'arriver !...',
    image: 'https://via.placeholder.com/1200x600/32CD32/FFFFFF?text=NOUVEAUTES',
    placement: 'home'
  }
];
```

## Solution Appliquée

### Script de Suppression Créé: `delete-test-campaigns.js`

```javascript
const testTitles = [
  'Promotion Flash - Test Publicité Active',
  'Grande Promotion - Test',
  'Test Campaign',
  'Campagne de test'
];

// Trouve et supprime toutes les campagnes avec:
// - Titre contenant "Test" ou "test"
// - Titre dans la liste des titres de test
```

### Résultats de la Suppression

```
🗑️  Suppression des campagnes et publicités de test...

📊 Campagnes de test trouvées: 1

❌ Campagne à supprimer:
   ID: 2
   Titre: "Promotion Flash - Test Publicité Active"
   Shop: DELICE
   Status: active
   Publicités: 3

✅ Résultats:
   - 1 campagne de test supprimée
   - 3 publicités supprimées
   - 29 impressions supprimées
   - 1 clic supprimé
```

## État Actuel de la Base de Données

### Campagnes Restantes (Toutes Approuvées Manuellement)

| ID | Titre | Shop | Status | Ads | Active Ads | Affichée? |
|----|-------|------|--------|-----|------------|-----------|
| 1 | "Grande promotion ?? seriosly ?" | PORTAS | active | 3 | 3 ✅ | **OUI** |
| 3 | "PROMOOOO" | LOWATA | approved | 3 | 0 | Non (date future) |
| 4 | "LAST TRY" | PORTAS | approved | 3 | 0 | Non (date future) |
| 5 | "PROMOTIOOOOONNNNN" | PORTAS | active | 0 | 0 | Non (pas d'ads) |

### Publicités Affichées sur la Page d'Accueil

**Uniquement les 3 publicités de la Campagne #1:**

1. **Ad #1**: "Smartphone Samsung -50%"
   - Status: active ✅
   - Active: true ✅
   - Placement: home ✅
   - Image: https://images.unsplash.com/photo-1511707171634-5f897ff02aa9

2. **Ad #2**: "Électroménager LG -30%"
   - Status: active ✅
   - Active: true ✅
   - Placement: sidebar ✅
   - Image: https://images.unsplash.com/photo-1626806787461-102c1bfaaea1

3. **Ad #3**: "Gaming - PlayStation 5"
   - Status: active ✅
   - Active: true ✅
   - Placement: home ✅
   - Image: https://images.unsplash.com/photo-1606813907291-d86efa9b94db

## Vérification

### Requête de Sélection des Publicités

```javascript
// Requête utilisée par adService.js
const ads = await prisma.ad.findMany({
  where: {
    placement: 'home',
    is_active: true,
    campaign: {
      status: 'active',
      start_date: { lte: now },
      end_date: { gte: now }
    }
  }
});
```

**Résultat:** 2 publicités trouvées (Ad #1 et Ad #3) car elles ont `placement: 'home'`

### Test de l'API

```bash
curl "http://localhost:4000/api/ad-campaigns/serve/multiple?placement=home&limit=5"
```

**Réponse attendue:**
```json
{
  "ads": [
    {
      "id": 1,
      "campaign_id": 1,
      "title": "Smartphone Samsung -50%",
      "content": "Découvrez le nouveau Samsung Galaxy S24...",
      "image": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9",
      "target_url": "http://localhost:5173/product/1",
      "placement": "home"
    },
    {
      "id": 3,
      "campaign_id": 1,
      "title": "Gaming - PlayStation 5",
      "content": "La console de nouvelle génération est arrivée !...",
      "image": "https://images.unsplash.com/photo-1606813907291-d86efa9b94db",
      "target_url": "http://localhost:5173/product/8",
      "placement": "home"
    }
  ]
}
```

## Différences Avant/Après

### AVANT (Avec les campagnes de test)

**Page d'accueil affichait:**
- 🔥 Promotion Flash - 50% de réduction ! (TEST)
- 🎁 Livraison Gratuite - Offre Spéciale (TEST)
- ⭐ Nouveaux Arrivages - Découvrez-les maintenant (TEST)

**Source:** Script `create-test-active-campaign.js` avec des images placeholder

### APRÈS (Uniquement campagnes approuvées manuellement)

**Page d'accueil affiche:**
- 📱 Smartphone Samsung -50% (APPROUVÉE)
- 🎮 Gaming - PlayStation 5 (APPROUVÉE)

**Source:** Campagne #1 "Grande promotion ?? seriosly ?" approuvée par l'admin

## Pourquoi les Autres Campagnes Ne S'affichent Pas?

### Campagne #3 "PROMOOOO" (approved)
❌ **Raison:** Start date = **Nov 25, 2025** (dans le futur)
- Status: approved (pas encore active)
- Ads: is_active = false
- **Solution:** S'activera automatiquement le 25 novembre

### Campagne #4 "LAST TRY" (approved)
❌ **Raison:** Start date = **Oct 24, 2025** (devrait s'activer)
- Status: approved (pas encore active)
- Ads: is_active = false
- **Solution:** Lancer `activate-ready-campaigns.js` pour activer manuellement

### Campagne #5 "PROMOTIOOOOONNNNN" (active)
❌ **Raison:** **Aucune publicité créée** (0 ads)
- Status: active ✅
- Date: OK ✅
- Ads: 0 ❌
- **Solution:** Créer des publicités avec `create-ads-for-campaigns.js`

## Scripts Utiles

### Vérifier l'état des campagnes
```bash
node check-approved-campaigns.js
```

### Supprimer les campagnes de test
```bash
node delete-test-campaigns.js
```

### Créer des publicités pour les campagnes sans ads
```bash
node create-ads-for-campaigns.js
```

### Activer les campagnes dont la date est arrivée
```bash
node activate-ready-campaigns.js
```

### Déboguer la sélection des publicités
```bash
node debug-ad-selection.js
```

## Recommandations

### 1. Ne Plus Utiliser les Scripts de Test

**À éviter:**
- ❌ `create-test-active-campaign.js` - Crée des données polluantes
- ❌ Scripts avec des titres contenant "Test"

**À utiliser:**
- ✅ Interface seller pour créer des campagnes
- ✅ Interface admin pour approuver
- ✅ Scripts utilitaires pour la maintenance

### 2. Workflow Recommandé

```mermaid
graph TD
    A[Vendeur crée campagne] --> B[Vendeur paie]
    B --> C[Status: pending]
    C --> D[Admin approuve]
    D --> E[Status: approved]
    E --> F{Date de début?}
    F -->|Aujourd'hui| G[Status: active]
    F -->|Future| H[Attendre]
    H --> I[Auto-activation]
    I --> G
    G --> J[Publicités visibles]
```

### 3. Créer des Publicités Automatiquement

Actuellement, les publicités doivent être créées manuellement ou via script. **Recommandation:** Modifier le processus d'approbation pour créer automatiquement des publicités par défaut.

**Dans `adCampaignController.js` → `approveCampaign()`:**
```javascript
// Après approbation, créer des publicités par défaut si aucune
if (updatedCampaign.status === 'active') {
  const adsCount = await prisma.ad.count({
    where: { campaign_id: parseInt(id) }
  });
  
  if (adsCount === 0) {
    // Créer une publicité par défaut
    await prisma.ad.create({
      data: {
        campaign_id: parseInt(id),
        title: campaign.title,
        content: campaign.description || 'Découvrez notre offre !',
        image: campaign.image,
        target_url: campaign.target_url,
        placement: 'home',
        status: 'active',
        is_active: true
      }
    });
  }
}
```

## Résumé

✅ **Campagnes de test supprimées** (1 campagne, 3 publicités)
✅ **Page d'accueil nettoyée** - Plus de données de test
✅ **Affichage uniquement des campagnes approuvées manuellement**
✅ **2 publicités réelles affichées** de la campagne #1

**État Final:**
- Campagnes actives: 2
- Campagnes approuvées: 2
- Publicités visibles sur homepage: 2
- Publicités de test: 0 ✨

**Prochaine étape:** Rafraîchir la page d'accueil (http://localhost:5173) pour voir uniquement les publicités approuvées manuellement!
