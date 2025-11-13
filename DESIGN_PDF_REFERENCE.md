# 🎨 Référence de design des exports PDF

## 📐 Structure du document

```
┌─────────────────────────────────────────────────────────────┐
│  🔷 Triangle bleu                    ⚫⚫⚫                   │
│                                      ⚫⚫⚫  Coordonnées      │
│  SOMBANGO                            ⚫⚫⚫                   │
│  www.sombango.com                                           │
│                                                              │
│                                                              │
│  FACTURE / RAPPORT                                          │
│                                                              │
│  N° : RP-123456                                             │
│  Date : 07/11/2024                                          │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  📊 Résumé du rapport                                │  │
│  │  Nombre de commandes : 25                            │  │
│  │  Montant total : 1,250,000 F CFA                     │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ N° │ Client      │ Boutique    │ Statut │ Montant   │  │
│  ├────┼─────────────┼─────────────┼────────┼───────────┤  │
│  │ 1  │ Amadou D.   │ Tech Plus   │ Livrée │ 50,000    │  │
│  │ 2  │ Fatou S.    │ Mode Style  │ En cours│ 35,000   │  │
│  │ 3  │ Ousmane B.  │ Électro Pro │ Livrée │ 75,000    │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  TOTAL GÉNÉRAL              1,250,000 F CFA          │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  Informations de contact                    Page 1 / 1      │
│  Pointe-Noire, République du Congo                                            │
│  contact@sombango.com                                       │
│  ∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼  │
└─────────────────────────────────────────────────────────────┘
```

## 🎨 Palette de couleurs

### Couleurs principales
```
Bleu foncé (Primary)    : #1e3a8a  ███████  Header, titres
Orange (Secondary)      : #ff6b35  ███████  Accents, tableaux
Orange vif (Accent)     : #f97316  ███████  Décorations
Texte principal         : #1f2937  ███████  Contenu
Texte secondaire        : #6b7280  ███████  Labels
Fond                    : #ffffff  ███████  Background
Bordure                 : #e5e7eb  ███████  Séparateurs
```

### Couleurs de statut
```
Livrée                  : #10b981  ███████  Vert
En cours                : #f59e0b  ███████  Jaune/Orange
En préparation          : #3b82f6  ███████  Bleu
Expédiée                : #8b5cf6  ███████  Violet
Annulée                 : #ef4444  ███████  Rouge
En attente              : #6b7280  ███████  Gris
```

## 📏 Dimensions et espacements

### Marges
- **Haut** : 15mm
- **Droite** : 15mm
- **Bas** : 15mm
- **Gauche** : 15mm

### Zones
- **Header** : 80mm de hauteur
- **Footer** : 30mm de hauteur
- **Contenu** : Hauteur variable selon les données

### Tableaux
- **En-tête** : 8mm de hauteur
- **Ligne** : 7mm de hauteur
- **Padding cellule** : 2mm

## 🎯 Éléments décoratifs

### Triangle bleu (coin supérieur gauche)
```
Position : (0, 0)
Taille : 60mm x 60mm
Couleur : #1e3a8a
Type : Triangle rectangle
```

### Grille de points (coin supérieur droit)
```
Position : Haut droite (25mm du bord)
Grille : 3x3 points
Espacement : 5mm entre points
Rayon : 1.5mm
Couleur : #ff6b35
```

### Motif zigzag (footer)
```
Position : Bas de page (5mm du bord)
Nombre : 15 segments
Espacement : 12mm entre segments
Longueur : 8mm par segment
Épaisseur : 2mm
Couleur : #ff6b35
```

## 📄 Types de documents

### 1. Rapport de commandes

**Structure** :
```
┌─ HEADER ─────────────────────────────────────┐
│  Logo + Coordonnées + Décorations            │
│  RAPPORT                                      │
│  N° : RP-XXXXXX                              │
│  Date : JJ/MM/AAAA                           │
└──────────────────────────────────────────────┘

┌─ RÉSUMÉ ─────────────────────────────────────┐
│  📊 Résumé du rapport                        │
│  Nombre de commandes : XX                    │
│  Montant total : XXX,XXX F CFA              │
└──────────────────────────────────────────────┘

┌─ TABLEAU ────────────────────────────────────┐
│  N° | Client | Boutique | Statut | Montant  │
│  ───┼────────┼──────────┼────────┼──────── │
│  Données des commandes...                    │
└──────────────────────────────────────────────┘

┌─ TOTAL ──────────────────────────────────────┐
│  TOTAL GÉNÉRAL          XXX,XXX F CFA        │
└──────────────────────────────────────────────┘

┌─ FOOTER ─────────────────────────────────────┐
│  Contact + Pagination + Motif zigzag         │
└──────────────────────────────────────────────┘
```

### 2. Facture individuelle

**Structure** :
```
┌─ HEADER ─────────────────────────────────────┐
│  Logo + Coordonnées + Décorations            │
│  FACTURE                                      │
│  #1001                                        │
│  Date : JJ/MM/AAAA                           │
└──────────────────────────────────────────────┘

┌─ INFORMATIONS ───────────────────────────────┐
│  Adresse de livraison:        Facturé à:     │
│  Rue, Ville                   Nom Client     │
│  Pays                         Email          │
│                               Téléphone      │
│  Boutique : Nom de la boutique              │
└──────────────────────────────────────────────┘

┌─ ARTICLES ───────────────────────────────────┐
│  Description | QTÉ | Prix | Total           │
│  ────────────┼─────┼──────┼─────────────── │
│  Produit 1   │  2  │ 25k  │ 50k            │
│  Produit 2   │  1  │ 30k  │ 30k            │
└──────────────────────────────────────────────┘

┌─ TOTAL ──────────────────────────────────────┐
│  TOTAL                      80,000 F CFA     │
└──────────────────────────────────────────────┘

┌─ STATUT ─────────────────────────────────────┐
│  Statut de la commande : [Livrée]           │
└──────────────────────────────────────────────┘

┌─ FOOTER ─────────────────────────────────────┐
│  Contact + Pagination + Motif zigzag         │
└──────────────────────────────────────────────┘
```

### 3. Rapport de notifications

**Structure** :
```
┌─ HEADER ─────────────────────────────────────┐
│  Logo + Coordonnées + Décorations            │
│  RAPPORT                                      │
│  N° : NT-XXXXXX                              │
│  Date : JJ/MM/AAAA                           │
└──────────────────────────────────────────────┘

┌─ TITRE ──────────────────────────────────────┐
│  Historique des notifications                │
└──────────────────────────────────────────────┘

┌─ TABLEAU ────────────────────────────────────┐
│  Date | Type | Message | Statut             │
│  ─────┼──────┼─────────┼────────────────── │
│  07/11│ Cmd  │ Nouvelle│ Lu                 │
│  07/11│ Livr │ Livrée  │ Non lu             │
└──────────────────────────────────────────────┘

┌─ FOOTER ─────────────────────────────────────┐
│  Contact + Pagination + Motif zigzag         │
└──────────────────────────────────────────────┘
```

## 🖼️ Comparaison avec l'image de référence

### Éléments repris de l'image

✅ **Triangle décoratif bleu** - Coin supérieur gauche  
✅ **Grille de points oranges** - Coin supérieur droit  
✅ **Logo/Nom en haut** - SOMBANGO au lieu de INSANI  
✅ **Coordonnées** - Adresse et téléphone en haut à droite  
✅ **Titre en grand** - FACTURE/RAPPORT en gros caractères  
✅ **Numéro et date** - Format similaire  
✅ **Tableau stylisé** - En-tête orange, lignes alternées  
✅ **Total en grand** - Barre bleue avec montant en blanc  
✅ **Footer informatif** - Contact + pagination  
✅ **Motif zigzag** - Décoration en bas de page  

### Adaptations pour SOMBANGO

🔄 **Branding** - Logo et nom SOMBANGO  
🔄 **Couleurs** - Palette adaptée (bleu #1e3a8a, orange #ff6b35)  
🔄 **Informations** - Coordonnées de Pointe-Noire, République du Congo  
🔄 **Langue** - Tout en français  
🔄 **Devise** - Montants en F CFA  
🔄 **Badges de statut** - Statuts de commandes localisés  

## 📱 Responsive et impression

### Format de page
- **Format** : A4 (210mm x 297mm)
- **Orientation** : Portrait
- **Résolution** : 72 DPI (écran) / 300 DPI (impression)

### Optimisations
- Marges suffisantes pour l'impression
- Texte lisible (minimum 8pt)
- Contraste élevé pour la lisibilité
- Pas d'éléments coupés aux bords

## 🎯 Checklist de conformité au design

### Header
- [ ] Triangle bleu dans le coin supérieur gauche
- [ ] Grille 3x3 de points oranges en haut à droite
- [ ] Logo/Nom SOMBANGO visible
- [ ] Coordonnées (adresse, téléphone) affichées
- [ ] Titre du document en grand
- [ ] Numéro et date du document

### Contenu
- [ ] Encadrés avec fond gris clair (#f5f7fa)
- [ ] Tableaux avec en-tête orange (#ff6b35)
- [ ] Alternance de couleurs dans les lignes
- [ ] Texte lisible et bien espacé
- [ ] Bordures subtiles (#e5e7eb)

### Total
- [ ] Barre bleue foncée (#1e3a8a)
- [ ] Texte blanc pour le contraste
- [ ] Montant bien visible et aligné à droite
- [ ] Label "TOTAL GÉNÉRAL" ou "TOTAL"

### Footer
- [ ] Ligne de séparation
- [ ] Informations de contact à gauche
- [ ] Pagination à droite (Page X / Y)
- [ ] Motif zigzag orange en bas

### Badges de statut
- [ ] Couleurs appropriées selon le statut
- [ ] Coins arrondis
- [ ] Texte blanc pour la lisibilité
- [ ] Taille adaptée

## 💡 Conseils de personnalisation

### Pour changer les couleurs
Modifier dans `frontend/src/config/platformConfig.ts` :
```typescript
export const PDF_COLORS = {
  primary: '#VOTRE_COULEUR',    // Bleu foncé
  secondary: '#VOTRE_COULEUR',  // Orange
  // ...
};
```

### Pour changer le logo
Modifier dans `frontend/src/config/platformConfig.ts` :
```typescript
export const PLATFORM_CONFIG = {
  name: 'VOTRE_NOM',
  logo: 'URL_DE_VOTRE_LOGO', // Optionnel
  // ...
};
```

### Pour ajouter des éléments décoratifs
Modifier les fonctions dans `frontend/src/utils/exportPdf.ts` :
- `drawHeader()` - Pour le header
- `drawFooter()` - Pour le footer
- `drawTable()` - Pour les tableaux

## 🎨 Exemples de variations

### Variation 1 : Style minimaliste
- Retirer les éléments décoratifs
- Garder uniquement les informations essentielles
- Utiliser une palette monochrome

### Variation 2 : Style coloré
- Ajouter plus de couleurs
- Utiliser des dégradés
- Augmenter les éléments décoratifs

### Variation 3 : Style corporate
- Design sobre et professionnel
- Couleurs neutres
- Mise en page stricte

## 📚 Ressources

### Polices utilisées
- **Helvetica** - Police par défaut de jsPDF
- **Bold** - Pour les titres et labels
- **Normal** - Pour le contenu

### Librairies
- **jsPDF** - Génération de PDF
- **html2canvas** - Capture d'écran (optionnel)

### Documentation
- [jsPDF Documentation](https://github.com/parallax/jsPDF)
- [Guide d'utilisation complet](./EXPORT_PDF_GUIDE.md)
- [Tests et validation](./TEST_EXPORT_PDF.md)

---

**Version** : 1.0.0  
**Date** : 07/11/2024  
**Design inspiré de** : Facture moderne professionnelle
