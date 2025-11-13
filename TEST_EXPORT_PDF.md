# 🧪 Test des exports PDF - Guide rapide

## ✅ Vérification de l'installation

### 1. Vérifier les dépendances
```bash
cd frontend
npm list jspdf html2canvas
```

**Résultat attendu** :
```
├── jspdf@2.x.x
└── html2canvas@1.x.x
```

## 🚀 Tests rapides

### Test 1 : Export depuis OrderManagement

1. Démarrer l'application :
```bash
npm run dev
```

2. Naviguer vers la page de gestion des commandes
3. Cliquer sur le bouton "Exporter"
4. Vérifier que le fichier `commandes-sombango.pdf` se télécharge
5. Ouvrir le PDF et vérifier :
   - ✅ Header avec logo SOMBANGO
   - ✅ Triangle bleu décoratif
   - ✅ Points oranges en haut à droite
   - ✅ Tableau avec en-tête orange
   - ✅ Footer avec pagination

### Test 2 : Page de démonstration

1. Ajouter la route dans votre router (optionnel) :
```tsx
import { ExportPdfDemo } from './components/ExportPdfDemo';

// Dans vos routes
<Route path="/demo-export" element={<ExportPdfDemo />} />
```

2. Accéder à `/demo-export`
3. Tester chaque type d'export :
   - ✅ Rapport de commandes
   - ✅ Facture individuelle
   - ✅ Rapport de notifications
   - ✅ Rapport personnalisé

### Test 3 : Export programmatique

Créer un fichier de test temporaire :

```tsx
// test-export.tsx
import { exportOrdersPdf } from './utils/exportPdf';
import { PLATFORM_CONFIG } from './config/platformConfig';

const testOrders = [
  {
    id: 1,
    customerName: "Test Client",
    customerEmail: "test@example.com",
    customerPhone: "+221 77 123 45 67",
    status: "Livrée",
    totalAmount: "50000 F CFA",
    orderDate: "07/11/2024",
    deliveryAddress: "Pointe-Noire, République du Congo",
    storeName: "Boutique Test",
    items: [
      {
        id: 1,
        productName: "Produit Test",
        quantity: 2,
        price: "25000 F CFA",
        total: "50000 F CFA"
      }
    ]
  }
];

// Tester l'export
exportOrdersPdf(testOrders, "test-export.pdf", PLATFORM_CONFIG);
```

## 🔍 Checklist de vérification du PDF

### Design général
- [ ] Le PDF s'ouvre sans erreur
- [ ] Les polices sont lisibles
- [ ] Les couleurs correspondent au design (bleu #1e3a8a, orange #ff6b35)
- [ ] La mise en page est professionnelle

### Header
- [ ] Logo/Nom "SOMBANGO" visible en haut à gauche
- [ ] Triangle bleu décoratif dans le coin supérieur gauche
- [ ] Grille de points oranges (3x3) en haut à droite
- [ ] Coordonnées de la plateforme (adresse, téléphone)
- [ ] Titre du document en grand (FACTURE/RAPPORT)
- [ ] Numéro et date du document

### Contenu
- [ ] Encadré gris clair pour les informations importantes
- [ ] Tableau avec en-tête orange
- [ ] Alternance de couleurs dans les lignes du tableau
- [ ] Texte lisible et bien aligné
- [ ] Données correctement affichées

### Total
- [ ] Barre bleue foncée pour le total
- [ ] Montant en blanc, bien visible
- [ ] Label "TOTAL GÉNÉRAL" ou "TOTAL"

### Footer
- [ ] Ligne de séparation
- [ ] Informations de contact à gauche
- [ ] Numéro de page à droite (Page X / Y)
- [ ] Motif décoratif en zigzag orange

### Facture individuelle (spécifique)
- [ ] Informations client dans un encadré
- [ ] Adresse de livraison affichée
- [ ] Liste des articles avec quantités et prix
- [ ] Badge de statut coloré
- [ ] Total bien visible

## 🐛 Dépannage

### Le PDF ne se télécharge pas

**Problème** : Rien ne se passe au clic sur "Exporter"

**Solutions** :
1. Vérifier la console du navigateur pour les erreurs
2. Vérifier que les données ne sont pas vides
3. Tester avec des données de démonstration
4. Vérifier que jsPDF est bien installé

```bash
npm install jspdf --save
```

### Le PDF est vide ou mal formaté

**Problème** : Le PDF se télécharge mais est vide ou cassé

**Solutions** :
1. Vérifier que les données ont le bon format
2. Vérifier les types TypeScript
3. Tester avec l'exemple de données fourni
4. Vérifier les logs dans la console

### Erreur TypeScript

**Problème** : Erreurs de type lors de la compilation

**Solutions** :
1. Installer les types si nécessaire :
```bash
npm install --save-dev @types/jspdf
```

2. Vérifier que les imports sont corrects :
```tsx
import jsPDF from 'jspdf';
import type { PlatformInfo } from '../utils/exportPdf';
```

### Les couleurs ne s'affichent pas

**Problème** : Le PDF est en noir et blanc ou les couleurs sont incorrectes

**Solutions** :
1. Vérifier la configuration des couleurs dans `platformConfig.ts`
2. Vérifier que les valeurs hexadécimales sont correctes
3. Tester avec les couleurs par défaut

### Le texte est coupé

**Problème** : Le texte dépasse des cellules ou est tronqué

**Solutions** :
1. Ajuster les largeurs de colonnes dans l'appel de fonction
2. Utiliser des textes plus courts
3. Augmenter la taille des colonnes dans `columnWidths`

## 📊 Tests de performance

### Test de volume
Tester avec différentes quantités de données :

- [ ] 10 commandes
- [ ] 50 commandes
- [ ] 100 commandes
- [ ] 500 commandes

**Résultat attendu** : Le PDF doit se générer en moins de 3 secondes pour 100 commandes.

### Test de compatibilité navigateur

Tester sur différents navigateurs :

- [ ] Chrome/Edge
- [ ] Firefox
- [ ] Safari
- [ ] Opera

**Résultat attendu** : Le PDF doit se télécharger et s'afficher correctement sur tous les navigateurs.

## ✅ Validation finale

Une fois tous les tests passés :

1. [ ] Le design correspond à l'image de référence
2. [ ] Tous les types d'exports fonctionnent
3. [ ] Les données sont correctement affichées
4. [ ] Le PDF est professionnel et prêt à être partagé
5. [ ] Pas d'erreurs dans la console
6. [ ] Performance acceptable (< 3s pour 100 items)
7. [ ] Compatible avec tous les navigateurs principaux

## 📝 Notes de test

Date du test : _______________

Testeur : _______________

Résultats :
- [ ] Tous les tests passent
- [ ] Quelques ajustements nécessaires
- [ ] Problèmes majeurs détectés

Commentaires :
_______________________________________
_______________________________________
_______________________________________

## 🎉 Prochaines étapes

Une fois les tests validés :

1. Déployer en production
2. Former les utilisateurs
3. Collecter les retours
4. Itérer sur le design si nécessaire
5. Ajouter de nouveaux types de rapports selon les besoins

---

**Version** : 1.0.0  
**Date** : 07/11/2024  
**Statut** : Prêt pour les tests
