# Guide de Dépannage - Interface Livreur

## Problème: L'interface livreur n'affiche plus de données

### Solutions Appliquées

#### 1. Correction Backend - getAssignedDeliveries

**Problème identifié:**
- La requête pour récupérer les statuts d'approbation depuis `delivery_product_collections` pouvait échouer si la table était vide
- Cela bloquait le retour de toutes les données de livraison

**Solution appliquée:**
```javascript
// Ajout d'un try-catch autour de la requête collections
try {
  const [collectionsResult] = await pool.query(...);
  collections = collectionsResult;
} catch (error) {
  console.warn('⚠️ Erreur lors de la récupération des collections:', error.message);
  // Continuer sans les collections
}
```

**Fichier modifié:** `backend/controllers/deliveryController.js` (lignes 32-66)

#### 2. Correction Frontend - Dependencies useCallback

**Problème potentiel:**
- Dépendances manquantes dans `useCallback` de `handleRequestShopApproval`

**Solution appliquée:**
```javascript
// Ajout de handleNotificationClick dans les dépendances
}, [addNotification, refetchOrders, handleNotificationClick]);
```

**Fichier modifié:** `frontend/src/components/DeliveryDashboard.tsx` (ligne 308)

### Étapes de Vérification

#### 1. Vérifier que les serveurs sont démarrés

**Backend:**
```bash
cd backend
npm run dev
```

Attendez de voir: `✅ Serveur démarré sur le port 4000`

**Frontend:**
```bash
cd frontend
npm run dev
```

Attendez de voir: `➜ Local: http://localhost:5173/`

#### 2. Vérifier les logs de la console navigateur

1. Ouvrir l'interface livreur dans le navigateur
2. Appuyer sur `F12` pour ouvrir les DevTools
3. Aller dans l'onglet **Console**
4. Rechercher les erreurs en rouge

**Erreurs courantes et solutions:**

**Erreur:** `Failed to fetch`
- **Solution:** Vérifier que le backend est bien démarré sur le port 4000

**Erreur:** `Unauthorized` ou `401`
- **Solution:** Se reconnecter, le token a probablement expiré

**Erreur:** `Cannot read properties of undefined`
- **Solution:** Vérifier que les données retournées par l'API sont bien formatées

#### 3. Vérifier les requêtes réseau

1. Dans DevTools, aller dans l'onglet **Network**
2. Rafraîchir la page
3. Chercher la requête `GET /api/delivery/assigned`
4. Cliquer dessus et vérifier:
   - **Status:** Doit être `200 OK`
   - **Response:** Doit contenir un tableau `deliveries`

**Si Status est 500 (Internal Server Error):**
- Aller voir les logs du terminal backend
- L'erreur SQL sera affichée dans les logs

**Si Response est vide `{ deliveries: [] }`:**
- C'est normal si aucune livraison n'est assignée au livreur
- Assigner une livraison depuis l'interface admin

#### 4. Vérifier la base de données

**Vérifier qu'il y a des livraisons assignées:**
```sql
SELECT d.id, d.status, d.delivery_person_id, o.id as order_id
FROM deliveries d
JOIN orders o ON d.order_id = o.id
WHERE d.delivery_person_id = [ID_DU_LIVREUR];
```

**Vérifier la table delivery_product_collections:**
```sql
-- Vérifier que la table existe
SHOW TABLES LIKE 'delivery_product_collections';

-- Si elle n'existe pas, la créer:
CREATE TABLE delivery_product_collections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  delivery_id INT NOT NULL,
  product_id INT NOT NULL,
  shop_id INT NOT NULL,
  collected_at DATETIME NULL,
  collected_by INT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  notes TEXT NULL,
  seller_approval_required BOOLEAN DEFAULT TRUE,
  seller_approved_at DATETIME NULL,
  seller_approved_by INT NULL,
  seller_rejection_reason TEXT NULL,
  INDEX idx_delivery_id (delivery_id),
  INDEX idx_product_id (product_id),
  INDEX idx_shop_id (shop_id),
  INDEX idx_status (status)
);
```

#### 5. Vérifier les données retournées

Ouvrir la console du navigateur et taper:
```javascript
// Récupérer manuellement les données
const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
fetch('http://localhost:4000/api/delivery/assigned', {
  headers: { 'Authorization': `Bearer ${token}` }
})
  .then(r => r.json())
  .then(data => console.log('✅ Données:', data))
  .catch(e => console.error('❌ Erreur:', e));
```

**Structure attendue:**
```json
{
  "deliveries": [
    {
      "id": 1,
      "status": "en_attente",
      "order": {
        "id": 123,
        "items": [...],
        "shops": {
          "42": {
            "id": 42,
            "name": "Boutique Mode",
            "seller_name": "Jean Vendeur",
            "products": [...],
            "approvalStatus": "en_attente"
          }
        }
      }
    }
  ]
}
```

### Solutions Complémentaires

#### Réinitialiser React Query Cache

Si les données semblent bloquées:
```javascript
// Dans la console du navigateur
localStorage.clear();
sessionStorage.clear();
location.reload();
```

#### Vérifier les imports

**Dans DeliveryDashboard.tsx:**
```typescript
import { useDeliveryOrders } from '../hooks/useDeliveryOrders';
import { VirtualizedOrderList } from './VirtualizedOrderList';
import { DeliveryOrderCard } from './DeliveryOrderCard';
```

**Dans DeliveryOrderCard.tsx:**
```typescript
import { ShopProductsSection } from './ShopProductsSection';
```

#### Redémarrer complètement

1. Arrêter tous les serveurs (Ctrl+C dans les terminaux)
2. Nettoyer les caches:
   ```bash
   cd frontend
   rm -rf node_modules/.vite
   ```
3. Redémarrer le backend:
   ```bash
   cd backend
   npm run dev
   ```
4. Redémarrer le frontend:
   ```bash
   cd frontend
   npm run dev
   ```

### Logs Utiles

**Backend - Voir les requêtes SQL:**
Les logs affichent maintenant:
```
⚠️ Erreur lors de la récupération des collections (table peut-être vide)
```

Si ce message apparaît, c'est normal si la table `delivery_product_collections` est vide.

**Frontend - Voir les données chargées:**
Dans `DeliveryDashboard.tsx`, ajoutez temporairement:
```typescript
useEffect(() => {
  console.log('📦 Commandes chargées:', orders);
}, [orders]);
```

### Contact et Support

Si le problème persiste après toutes ces vérifications:

1. **Copier les logs du terminal backend**
2. **Faire une capture d'écran de la console navigateur**
3. **Noter les étapes qui ont mené au problème**
4. **Vérifier les fichiers modifiés récemment avec `git status`**

### Rollback (Solution de Secours)

Si vous devez revenir à l'ancienne version:

```bash
# Voir les derniers commits
git log --oneline

# Revenir au commit précédent
git checkout [HASH_DU_COMMIT_PRECEDENT]

# Ou créer une nouvelle branche
git checkout -b backup-working-version
```

Les fichiers clés modifiés à surveiller:
- `backend/controllers/deliveryController.js`
- `frontend/src/components/DeliveryDashboard.tsx`
- `frontend/src/components/DeliveryOrderCard.tsx`
- `frontend/src/hooks/useDeliveryOrders.ts`

