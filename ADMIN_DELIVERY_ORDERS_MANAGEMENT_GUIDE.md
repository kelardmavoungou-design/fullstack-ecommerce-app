# Guide de Gestion des Commandes en Cours de Livraison

## Fonctionnalités Ajoutées

Ce guide décrit les nouvelles fonctionnalités permettant à l'administrateur de voir et gérer les commandes en cours de livraison de chaque livreur.

## Fonctionnalités Implémentées

### 1. Affichage des Commandes en Cours par Livreur

Dans la section **Gestion des Livreurs** du tableau de bord administrateur :

- **Colonne "Livraisons Actives"** : Affiche le nombre de commandes en cours pour chaque livreur
- **Colonne "Actions"** : Nouveau bouton "Voir commandes (X)" pour afficher toutes les commandes en cours

### 2. Modal de Détails des Commandes

Lorsque l'administrateur clique sur "Voir commandes", une modal s'ouvre avec :

#### Informations affichées pour chaque commande :
- **Numéro de commande** : `Commande #123`
- **Statut de livraison** : Badge coloré indiquant l'état (En route, Collecte en cours, Assigné)
- **Informations client** :
  - Nom complet
  - Numéro de téléphone
- **Adresse de livraison** : Adresse complète de destination
- **Dates importantes** :
  - Date et heure d'assignation
  - Date et heure de récupération (si applicable)

#### Actions disponibles :
- **Bouton de suppression** : Icône de poubelle (rouge) pour supprimer une commande

### 3. Suppression de Commandes en Cours

L'administrateur peut supprimer une commande en cours de livraison en cliquant sur l'icône de poubelle. Le système :
1. Affiche une confirmation avant suppression
2. Supprime la livraison via l'API : `DELETE /api/admin/deliveries/{deliveryId}`
3. Recharge automatiquement les données des livreurs
4. Ferme la modal si aucune commande ne reste pour ce livreur

## Comment Tester

### Test 1 : Visualisation des Commandes en Cours

1. Connectez-vous en tant qu'administrateur
2. Accédez à l'onglet **"Gestion des Livreurs"**
3. Dans le tableau, repérez la colonne **"Livraisons Actives"**
4. Pour un livreur avec des commandes en cours (nombre > 0) :
   - Cliquez sur le bouton **"Voir commandes (X)"** dans la colonne Actions
5. Vérifiez que la modal s'ouvre et affiche :
   - Le nom du livreur dans le titre
   - Le nombre total de commandes en cours
   - La liste détaillée de toutes les commandes

### Test 2 : Détails d'une Commande

Dans la modal des commandes :
1. Vérifiez que chaque commande affiche :
   - ✅ Numéro de commande
   - ✅ Badge de statut avec couleur appropriée
   - ✅ Nom du client
   - ✅ Téléphone du client (si disponible)
   - ✅ Adresse de livraison complète
   - ✅ Date et heure d'assignation
   - ✅ Date de récupération (si la commande a été récupérée)

### Test 3 : Suppression d'une Commande

1. Dans la modal des commandes, cliquez sur l'icône de **poubelle rouge** d'une commande
2. Vérifiez qu'une confirmation s'affiche
3. Confirmez la suppression
4. Vérifiez que :
   - ✅ Un message de succès s'affiche
   - ✅ La commande disparaît de la liste
   - ✅ Le compteur de commandes en cours est mis à jour
   - ✅ La modal se ferme si c'était la dernière commande
   - ✅ Le tableau des livreurs est mis à jour

### Test 4 : Livreur Sans Commandes

1. Dans le tableau des livreurs, trouvez un livreur avec 0 livraisons actives
2. Vérifiez que le bouton **"Voir commandes (0)"** est désactivé (grisé)

### Test 5 : Actualisation des Données

1. Cliquez sur le bouton **"Actualiser"** en haut du tableau
2. Vérifiez que :
   - ✅ L'icône de rafraîchissement tourne pendant le chargement
   - ✅ Les données sont rechargées depuis l'API
   - ✅ Les compteurs de commandes en cours sont mis à jour

## États des Commandes

Les badges de statut affichent différentes couleurs selon l'état :

| Statut | Couleur | Description |
|--------|---------|-------------|
| **En route** | Bleu | Le livreur est en route vers le client |
| **Collecte en cours** | Jaune | Le livreur a récupéré le colis |
| **Assigné** | Violet | La commande est assignée mais pas encore récupérée |

## API Endpoints Utilisés

### Récupération des Données
- `GET /api/admin/delivery-personnel` - Liste des livreurs
- `GET /api/admin/orders` - Liste des commandes (contient les infos de livraison)

### Suppression
- `DELETE /api/admin/orders/{orderId}` - Suppression d'une commande en cours de livraison

**Note importante** : L'implémentation utilise directement les données de la table `orders` qui contient le champ `delivery_person_id`. L'endpoint `/api/admin/deliveries` n'est plus nécessaire car toutes les informations de livraison sont extraites des commandes.

## Structure des Données

### DeliveryOrder Interface
```typescript
interface DeliveryOrder {
  id: number;
  order_id: number;
  delivery_person_id: number;
  status: string;
  delivery_address: string;
  assigned_at: string;
  picked_up_at?: string;
  delivered_at?: string;
  order: {
    id: number;
    buyer: {
      full_name: string;
      phone_number: string;
    };
    shipping_address: string;
  };
}
```

## Notes Importantes

1. **Filtrage des Commandes** : Seules les commandes avec les statuts suivants sont considérées comme "en cours" :
   - `en_route`
   - `collecte_en_cours`
   - `assigné`
   - `en_cours`

2. **Permissions** : Cette fonctionnalité est réservée aux administrateurs (role: superadmin)

3. **Rechargement Automatique** : Après chaque suppression, les données sont automatiquement rechargées pour refléter les changements

4. **Confirmation de Suppression** : Une confirmation est toujours demandée avant de supprimer une commande

5. **Gestion d'Erreurs** : 
   - Messages d'erreur affichés en cas d'échec
   - Vérification de l'authentification
   - Gestion des erreurs réseau

## Améliorations Futures Possibles

- Filtrage et recherche dans la liste des commandes
- Export des commandes en cours en CSV/Excel
- Réassignation d'une commande à un autre livreur
- Historique des modifications de commandes
- Notifications en temps réel des changements
- Statistiques détaillées par livreur

