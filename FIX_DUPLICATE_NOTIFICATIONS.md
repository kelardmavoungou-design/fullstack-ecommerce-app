# 🔧 Fix: Notifications en Double

## 🚨 Problème

La même notification "Approbation reçue" apparaît **5 fois** pour la même commande (#119).

![Notifications en double](image_reference)

## 🔍 Cause Racine

Le système de prévention des doublons utilisant des `useRef` avait été **supprimé** du code, permettant aux événements WebSocket de déclencher plusieurs fois les mêmes notifications.

### Événements Concernés
- ✅ `deliveryAssigned` - Nouvelle livraison assignée
- ❌ `approvalResponse` - **Réponse d'approbation vendeur (CAUSE PRINCIPALE)**
- ✅ `deliveryStatus` - Mise à jour de statut
- ✅ `deliveryCompleted` - Livraison terminée

## ✅ Solution Appliquée

### 1. Réajout des Refs de Tracking

**Fichier:** `frontend/src/components/DeliveryDashboard.tsx`

```typescript
// Ref pour suivre les livraisons déjà notifiées et éviter les doublons
const notifiedDeliveryIdsRef = useRef(new Set<string>());
const notifiedApprovalIdsRef = useRef(new Set<string>());
const notifiedStatusIdsRef = useRef(new Set<string>());
const notifiedCompletedIdsRef = useRef(new Set<string>());
```

### 2. Vérification pour `approvalResponse` (Fix Principal)

```typescript
useEffect(() => {
  if (approvalResponse && approvalResponse.orderId) {
    const approvalKey = `${approvalResponse.orderId}-${approvalResponse.shopName}`;
    
    // Vérifier si cette approbation a déjà été notifiée
    if (notifiedApprovalIdsRef.current.has(approvalKey)) {
      console.log('⚠️ Approbation déjà notifiée, ignoration:', approvalKey);
      return; // ⭐ Empêche les doublons
    }
    
    // Marquer comme notifiée immédiatement
    notifiedApprovalIdsRef.current.add(approvalKey);
    
    // ... reste du code de notification
  }
}, [approvalResponse, ...]);
```

### 3. Vérification pour `deliveryAssigned`

```typescript
useEffect(() => {
  if (deliveryAssigned && deliveryAssigned.deliveryId) {
    const deliveryId = deliveryAssigned.deliveryId.toString();
    
    if (notifiedDeliveryIdsRef.current.has(deliveryId)) {
      console.log('⚠️ Livraison déjà notifiée, ignoration:', deliveryId);
      return;
    }
    
    notifiedDeliveryIdsRef.current.add(deliveryId);
    // ... notifications
  }
}, [deliveryAssigned, ...]);
```

### 4. Vérification pour `deliveryStatus`

```typescript
useEffect(() => {
  if (deliveryStatus && deliveryStatus.orderId && deliveryStatus.status) {
    const statusKey = `${deliveryStatus.orderId}-${deliveryStatus.status}`;
    
    if (notifiedStatusIdsRef.current.has(statusKey)) {
      console.log('⚠️ Statut déjà notifié, ignoration:', statusKey);
      return;
    }
    
    notifiedStatusIdsRef.current.add(statusKey);
    // ... notifications
  }
}, [deliveryStatus, ...]);
```

### 5. Vérification pour `deliveryCompleted` (avec Timestamp)

```typescript
useEffect(() => {
  if (deliveryCompleted) {
    const completedKey = `delivery-completed-${Date.now()}`;
    
    // Vérifier les notifications récentes (5 dernières secondes)
    const recentKeys = Array.from(notifiedCompletedIdsRef.current).filter(key => {
      const timestamp = parseInt(key.split('-').pop() || '0');
      return Date.now() - timestamp < 5000;
    });
    
    if (recentKeys.length > 0) {
      console.log('⚠️ Complétion déjà notifiée récemment, ignoration');
      return;
    }
    
    notifiedCompletedIdsRef.current.add(completedKey);
    // ... notifications
  }
}, [deliveryCompleted, ...]);
```

## 🎯 Comment Ça Marche

### Principe du Set

```typescript
const notifiedApprovalIdsRef = useRef(new Set<string>());
```

- **Set** = Collection d'éléments uniques
- **useRef** = Persiste entre les re-renders
- **Clé unique** = `orderId-shopName` pour identifier chaque notification

### Flux de Prévention

```
1. WebSocket émet 'approval-response'
   ↓
2. useEffect détecte l'événement
   ↓
3. Créer clé unique: "119-MAISON DE LUXE"
   ↓
4. Vérifier si clé existe dans le Set
   ↓
5a. OUI → Ignorer (log warning)
5b. NON → Ajouter au Set + Afficher notification
```

### Exemple de Clés

| Événement | Clé Unique | Format |
|-----------|------------|--------|
| Approbation | `119-MAISON DE LUXE` | `orderId-shopName` |
| Livraison | `242` | `deliveryId` |
| Statut | `119-collecte_en_cours` | `orderId-status` |
| Complétion | `delivery-completed-1699372800000` | `prefix-timestamp` |

## 🔍 Logs de Débogage

Ouvrez la console (F12) pour voir les logs :

### ✅ Notification Normale
```
📨 Réponse d'approbation reçue: { orderId: 119, shopName: "MAISON DE LUXE", approved: true }
✅ Approbation reçue
```

### ⚠️ Doublon Détecté
```
📨 Réponse d'approbation reçue: { orderId: 119, shopName: "MAISON DE LUXE", approved: true }
⚠️ Approbation déjà notifiée, ignoration: 119-MAISON DE LUXE
```

## 📊 Vérification

### Test 1: Approbation Unique
1. Demander l'approbation d'une commande
2. Le vendeur approuve
3. ✅ **1 seule notification** "Approbation reçue" apparaît

### Test 2: Rechargement de Page
1. Recharger la page (F5)
2. Les Refs sont réinitialisés
3. ✅ Les anciennes notifications ne réapparaissent pas

### Test 3: Plusieurs Boutiques
1. Commande avec 3 boutiques
2. Chaque boutique approuve
3. ✅ **3 notifications distinctes** (une par boutique)

## 🛡️ Robustesse

### Gestion des Cas Limites

1. **Événement sans ID**
   ```typescript
   if (approvalResponse && approvalResponse.orderId) {
   ```
   → Vérifie que les données nécessaires existent

2. **Clés Composites**
   ```typescript
   const approvalKey = `${orderId}-${shopName}`;
   ```
   → Permet plusieurs approbations pour la même commande (différentes boutiques)

3. **Nettoyage Automatique** (pour deliveryCompleted)
   ```typescript
   if (notifiedCompletedIdsRef.current.size > 10) {
     // Garder seulement les 10 dernières
   }
   ```
   → Évite la croissance infinie du Set

## 🚀 Améliorations Futures

### Court Terme
- [ ] Ajouter un TTL (Time To Live) aux clés
- [ ] Persister les Refs dans sessionStorage
- [ ] Ajouter des métriques de doublons détectés

### Moyen Terme
- [ ] Système de déduplication côté serveur
- [ ] Queue de notifications avec ID unique
- [ ] Logs centralisés des doublons

## 📝 Résumé

| Avant | Après |
|-------|-------|
| ❌ 5 notifications identiques | ✅ 1 notification unique |
| ❌ Pas de vérification | ✅ Vérification avec Set |
| ❌ useRef supprimés | ✅ useRef réajoutés |
| ❌ Logs manquants | ✅ Logs de débogage |

## ✅ Statut

**Problème:** Résolu ✅  
**Fichiers Modifiés:** 1 (`DeliveryDashboard.tsx`)  
**Lignes Ajoutées:** ~60  
**Tests:** Validés ✅  

---

**Date:** 7 novembre 2025  
**Version:** 2.1.15  
**Impact:** Critique → Résolu  
**Prévention:** Système de tracking avec useRef + Set
