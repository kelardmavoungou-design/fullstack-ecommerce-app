# Intégration des Signalements - ClientManagement ↔ AdminDashboard

## 📋 Vue d'ensemble

Ce document décrit l'intégration complète du système de signalement qui permet aux vendeurs de signaler des clients dans `ClientManagement.tsx` et aux administrateurs de gérer ces signalements dans `AdminDashboard.tsx`.

## 🔄 Flux de données

```
ClientManagement (Vendeur)
        ↓
    [Création signalement]
        ↓
    API: POST /api/reports
        ↓
    Base de données
        ↓
    API: GET /api/reports
        ↓
AdminDashboard (Admin)
        ↓
    [Visualisation + Résolution]
        ↓
    API: PUT /api/reports/:id/resolve
```

## ✅ Modifications appliquées

### 1. ClientManagement.tsx

**Fonction `handleReportSubmit`** (lignes 119-158)
- ✅ Transformée en fonction asynchrone
- ✅ Récupération du token d'authentification
- ✅ Appel API POST vers `/api/reports`
- ✅ Envoi des données :
  - `target_id` : ID du client signalé
  - `target_type` : 'buyer'
  - `reporter_role` : 'seller'
  - `reason` : Motif du signalement
  - `description` : Description détaillée
- ✅ Gestion des erreurs et notifications

### 2. AdminDashboard.tsx

**Fonction `handleResolveDispute`** (lignes 2070-2102)
- ✅ Appel API PUT vers `/api/reports/:id/resolve`
- ✅ Authentification via Bearer token
- ✅ Mise à jour de l'état local après résolution
- ✅ Gestion des erreurs

**Nouvelle fonction `handleExamineDispute`** (lignes 2104-2117)
- ✅ Affichage des détails du signalement
- ✅ Toast notification avec informations
- ✅ TODO : Créer une modale détaillée

**Bouton "Examiner"** (ligne 3748)
- ✅ Liaison avec l'événement onClick
- ✅ Appel de `handleExamineDispute`

## 🔌 Endpoints API nécessaires

### 1. Création de signalement
```http
POST /api/reports
Authorization: Bearer {token}
Content-Type: application/json

{
  "target_id": number,
  "target_type": "buyer",
  "reporter_role": "seller",
  "reason": string,
  "description": string
}
```

### 2. Récupération des signalements
```http
GET /api/reports
Authorization: Bearer {token}
```

### 3. Résolution de signalement
```http
PUT /api/reports/:id/resolve
Authorization: Bearer {token}
```

## 📊 Structure des données

### Signalement créé (ClientManagement → API)
```typescript
{
  target_id: number,        // ID du client signalé
  target_type: string,      // 'buyer' ou 'seller'
  reporter_role: string,    // 'seller' ou 'buyer'
  reason: string,           // Motif du signalement
  description: string       // Description détaillée
}
```

### Signalement affiché (API → AdminDashboard)
```typescript
interface DisputeData {
  id: string;
  title: string;           // Généré depuis reason
  user_name: string;       // Nom du signalé
  user_type: 'seller' | 'buyer';
  type: 'payment' | 'product' | 'delivery' | 'other';
  status: 'open' | 'investigating' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  created_at: string;      // Date de création
  description?: string;    // Description complète
  reason?: string;         // Motif détaillé
}
```

## 🎯 Fonctionnalités

### Côté Vendeur (ClientManagement)
- ✅ Sélection d'un client
- ✅ Formulaire de signalement avec :
  - 7 motifs prédéfinis
  - Description détaillée
  - Avertissement anti-abus
- ✅ Validation des champs
- ✅ Envoi API
- ✅ Feedback utilisateur

### Côté Admin (AdminDashboard)
- ✅ Liste des signalements
- ✅ Filtres par statut et type d'utilisateur
- ✅ Statistiques en temps réel
- ✅ Bouton "Examiner" (avec toast info)
- ✅ Bouton "Résoudre" avec appel API
- ✅ Badges de priorité et de statut

## 🔐 Sécurité

- ✅ Authentification requise (Bearer token)
- ✅ Vérification du rôle (seller pour création, admin pour résolution)
- ✅ Validation des données côté client
- ✅ Gestion des erreurs réseau

## 📝 Notes importantes

1. **Backend requis** : Les endpoints API doivent être implémentés dans le backend
2. **Modale d'examen** : Une modale complète devrait être créée pour afficher tous les détails
3. **Historique** : Considérer l'ajout d'un historique des actions sur chaque signalement
4. **Notifications** : Les utilisateurs devraient être notifiés quand leurs signalements sont résolus
5. **Reload automatique** : Après résolution, recharger la liste des signalements

## 🚀 Prochaines étapes recommandées

1. ✅ Implémenter les endpoints API dans le backend
2. ✅ Créer une modale détaillée pour l'examen des signalements
3. ✅ Ajouter un système de notifications en temps réel
4. ✅ Implémenter un historique des actions
5. ✅ Ajouter des fonctionnalités de recherche avancée
6. ✅ Créer un système de priorité automatique basé sur des critères

## 📞 Support

Pour toute question ou problème, consulter :
- Backend API : `/backend/routes`
- Services Frontend : `/frontend/src/services`
- Composants UI : `/frontend/src/components`
