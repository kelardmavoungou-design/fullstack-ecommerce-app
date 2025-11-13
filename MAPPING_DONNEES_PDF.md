# 📍 Mapping des données dans le PDF

## 🎯 Vue d'ensemble

Ce document montre **exactement** où chaque information est insérée dans le PDF généré.

---

## 📄 Structure complète du PDF avec numéros de ligne

```
┌─────────────────────────────────────────────────────────────┐
│  🔷 Triangle bleu (ligne 75-76)                             │
│  SOMBANGO (ligne 90)          ⚫⚫⚫ Points oranges (79-84)  │
│  www.sombango.com             Pointe-Noire, République du Congo (ligne 96)    │
│                               +221 XX XXX XX XX (ligne 97)  │
│                                                              │
│  RAPPORT (ligne 103)                                        │
│                                                              │
│  Rapport N° : RP-123456 (ligne 114)                        │
│  Date : 07/11/2024 (ligne 115)                             │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐  │
│  │  📊 Résumé du rapport (ligne 254)                    │  │
│  │  Nombre de commandes : 25 (ligne 258)               │  │
│  │  Montant total : 1,250,000 F CFA (ligne 259)        │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ N° │ Client │ Boutique │ Statut │ Date │ Montant    │  │
│  │    │        │          │        │      │ (263-264)  │  │
│  ├────┼────────┼──────────┼────────┼──────┼────────────┤  │
│  │ 1  │ Amadou │ Tech+    │ Livrée │ 15/09│ 50,000     │  │
│  │    │ (268)  │ (269)    │ (270)  │ (271)│ (272)      │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  TOTAL GÉNÉRAL (284)    1,250,000 F CFA (286)       │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  Informations de contact (ligne 134)      Page 1 / 1 (145) │
│  Pointe-Noire, République du Congo (ligne 139)                                │
│  contact@sombango.com (ligne 140)                          │
│  ∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼∼ (ligne 148-152)  │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔍 Détail par section

### 1️⃣ HEADER (Lignes 65-118)

#### Configuration de la plateforme (lignes 35-41)
```typescript
const DEFAULT_PLATFORM_INFO: PlatformInfo = {
  name: 'SOMBANGO',           // ← Affiché ligne 90
  website: 'www.sombango.com', // ← Non affiché dans header
  address: 'Pointe-Noire, République du Congo',   // ← Affiché ligne 96
  phone: '+221 XX XXX XX XX',  // ← Affiché ligne 97
  email: 'contact@sombango.com' // ← Affiché dans footer
};
```

#### Éléments décoratifs
```typescript
// Triangle bleu (ligne 75-76)
doc.setFillColor(COLORS.primary);  // #1e3a8a
doc.triangle(0, 0, 60, 0, 0, 60, 'F');

// Points oranges 3x3 (lignes 79-84)
for (let i = 0; i < 3; i++) {
  for (let j = 0; j < 3; j++) {
    doc.setFillColor(COLORS.secondary);  // #ff6b35
    doc.circle(pageWidth - 25 + (i * 5), 20 + (j * 5), 1.5, 'F');
  }
}
```

#### Nom de la plateforme (ligne 90)
```typescript
doc.text(platformInfo.name.toUpperCase(), 15, 20);
// Affiche: "SOMBANGO"
```

#### Coordonnées (lignes 96-97)
```typescript
doc.text(platformInfo.address, pageWidth - 15, 15, { align: 'right' });
// Affiche: "Pointe-Noire, République du Congo"

doc.text(platformInfo.phone, pageWidth - 15, 20, { align: 'right' });
// Affiche: "+221 XX XXX XX XX"
```

#### Titre du document (ligne 103)
```typescript
doc.text(documentType.toUpperCase(), 15, 50);
// Affiche: "RAPPORT" ou "FACTURE"
```

#### Numéro et date (lignes 114-115)
```typescript
doc.text(documentNumber, 50, infoStartY);
// Affiche: "RP-123456"

doc.text(documentDate, 50, infoStartY + 6);
// Affiche: "07/11/2024"
```

---

### 2️⃣ RÉSUMÉ (Lignes 247-259)

```typescript
// Encadré gris (ligne 248-249)
doc.setFillColor(245, 247, 250);
doc.roundedRect(15, contentStartY, pageWidth - 30, 25, 3, 3, 'F');

// Titre (ligne 254)
doc.text('Résumé du rapport', 20, contentStartY + 8);

// Nombre de commandes (ligne 258)
doc.text(`Nombre de commandes : ${orders.length}`, 20, contentStartY + 15);
// Affiche: "Nombre de commandes : 25"

// Montant total (ligne 259)
doc.text(`Montant total : ${totalGeneral.toLocaleString('fr-FR')} F CFA`, 20, contentStartY + 21);
// Affiche: "Montant total : 1,250,000 F CFA"
```

**D'où viennent ces données ?**
```typescript
// orders.length vient du tableau passé en paramètre
exportOrdersPdf(orders, "commandes.pdf");

// totalGeneral est calculé (lignes 234-236)
const totalGeneral = orders.reduce((sum, order) => {
  return sum + toNumericAmount(order.totalAmount);
}, 0);
```

---

### 3️⃣ TABLEAU DES COMMANDES (Lignes 261-275)

#### En-têtes du tableau (lignes 263-264)
```typescript
const headers = ['N°', 'Client', 'Boutique', 'Statut', 'Date', 'Montant'];
const columnWidths = [15, 40, 40, 30, 25, 30];
```

#### Données du tableau (lignes 266-273)
```typescript
const rows = orders.map(order => [
  order.id,              // ← Colonne "N°"
  order.customerName,    // ← Colonne "Client"
  order.storeName,       // ← Colonne "Boutique"
  order.status,          // ← Colonne "Statut"
  order.orderDate,       // ← Colonne "Date"
  order.totalAmount      // ← Colonne "Montant"
]);
```

**Exemple de données d'une commande :**
```typescript
{
  id: 1001,
  customerName: "Amadou Diallo",      // ← Affiché dans colonne "Client"
  customerEmail: "amadou@example.com", // ← Non affiché dans tableau
  customerPhone: "+221 77 123 45 67",  // ← Non affiché dans tableau
  status: "Livrée",                    // ← Affiché dans colonne "Statut"
  totalAmount: "125000 F CFA",         // ← Affiché dans colonne "Montant"
  orderDate: "15/09/2024",             // ← Affiché dans colonne "Date"
  deliveryAddress: "Parcelles...",     // ← Non affiché dans tableau
  storeName: "Boutique Tech Plus",     // ← Affiché dans colonne "Boutique"
  items: [...]                         // ← Non affiché dans rapport
}
```

---

### 4️⃣ TOTAL GÉNÉRAL (Lignes 277-290)

```typescript
// Barre bleue (ligne 278-279)
doc.setFillColor(COLORS.primary);  // #1e3a8a
doc.rect(15, afterTableY, pageWidth - 30, 10, 'F');

// Label "TOTAL GÉNÉRAL" (ligne 284)
doc.setTextColor(255, 255, 255);  // Blanc
doc.text('TOTAL GÉNÉRAL', 20, afterTableY + 7);

// Montant total (lignes 285-290)
doc.text(
  `${totalGeneral.toLocaleString('fr-FR')} F CFA`,
  pageWidth - 20,
  afterTableY + 7,
  { align: 'right' }
);
// Affiche: "1,250,000 F CFA"
```

---

### 5️⃣ FOOTER (Lignes 121-153)

```typescript
// Titre (ligne 134)
doc.text('Informations de contact', 15, pageHeight - 18);

// Adresse (ligne 139)
doc.text(platformInfo.address, 15, pageHeight - 13);
// Affiche: "Pointe-Noire, République du Congo"

// Email ou website (ligne 140)
doc.text(platformInfo.email || platformInfo.website, 15, pageHeight - 9);
// Affiche: "contact@sombango.com"

// Pagination (ligne 145)
doc.text(`Page ${pageNumber} / ${totalPages}`, pageWidth - 15, pageHeight - 10);
// Affiche: "Page 1 / 1"

// Motif zigzag (lignes 148-152)
for (let i = 0; i < 15; i++) {
  const x = 15 + (i * 12);
  doc.line(x, pageHeight - 5, x + 8, pageHeight - 5);
}
```

---

## 📊 Mapping complet des données

### Type `ExportableOrder`

| Propriété | Utilisé dans | Ligne | Affiché comme |
|-----------|--------------|-------|---------------|
| `id` | Tableau | 267 | Colonne "N°" |
| `customerName` | Tableau | 268 | Colonne "Client" |
| `customerEmail` | ❌ Non utilisé | - | - |
| `customerPhone` | ❌ Non utilisé | - | - |
| `status` | Tableau | 270 | Colonne "Statut" |
| `totalAmount` | Tableau + Total | 272, 235 | Colonne "Montant" + Total |
| `orderDate` | Tableau | 271 | Colonne "Date" |
| `deliveryAddress` | ❌ Non utilisé | - | - |
| `storeName` | Tableau | 269 | Colonne "Boutique" |
| `items` | ❌ Non utilisé | - | - |

### Type `PlatformInfo`

| Propriété | Utilisé dans | Ligne | Affiché comme |
|-----------|--------------|-------|---------------|
| `name` | Header | 90 | "SOMBANGO" |
| `website` | Footer (si pas d'email) | 140 | "www.sombango.com" |
| `address` | Header + Footer | 96, 139 | "Pointe-Noire, République du Congo" |
| `phone` | Header | 97 | "+221 XX XXX XX XX" |
| `email` | Footer | 140 | "contact@sombango.com" |
| `logo` | ❌ Non utilisé | - | - |

---

## 🎨 Couleurs utilisées

```typescript
// Ligne 44-53
const COLORS = {
  primary: '#1e3a8a',      // Triangle, titre, total
  secondary: '#ff6b35',    // Points, en-tête tableau, zigzag
  accent: '#f97316',       // Non utilisé actuellement
  text: '#1f2937',         // Texte principal
  textLight: '#6b7280',    // Texte secondaire
  background: '#ffffff',   // Fond
  border: '#e5e7eb',       // Bordures
  tableHeader: '#ff6b35'   // En-tête de tableau
};
```

---

## 🔄 Flux de données

### 1. Appel de la fonction
```typescript
// Dans OrderManagement.tsx (ligne 689)
exportOrdersPdf(filteredOrders, "commandes-sombango.pdf");
```

### 2. Réception des données
```typescript
// exportPdf.ts ligne 226
export function exportOrdersPdf(
  orders: ExportableOrder[],  // ← Vos commandes arrivent ici
  filename = 'commandes.pdf',
  platformInfo: PlatformInfo = DEFAULT_PLATFORM_INFO
)
```

### 3. Traitement des données
```typescript
// Calcul du total (ligne 234-236)
const totalGeneral = orders.reduce((sum, order) => {
  return sum + toNumericAmount(order.totalAmount);
}, 0);

// Création des lignes du tableau (ligne 266-273)
const rows = orders.map(order => [
  order.id,
  order.customerName,
  order.storeName,
  order.status,
  order.orderDate,
  order.totalAmount
]);
```

### 4. Insertion dans le PDF
```typescript
// Header (ligne 239-245)
drawHeader(doc, platformInfo, 'RAPPORT', `RP-${Date.now()}`, new Date());

// Résumé (ligne 258-259)
doc.text(`Nombre de commandes : ${orders.length}`);
doc.text(`Montant total : ${totalGeneral.toLocaleString('fr-FR')} F CFA`);

// Tableau (ligne 275)
drawTable(doc, headers, rows, tableStartY, columnWidths);

// Total (ligne 284-290)
doc.text('TOTAL GÉNÉRAL');
doc.text(`${totalGeneral.toLocaleString('fr-FR')} F CFA`);

// Footer (ligne 293)
drawFooter(doc, platformInfo, 1, 1);
```

---

## 📝 Exemple concret

### Données en entrée
```typescript
const orders = [
  {
    id: 1001,
    customerName: "Amadou Diallo",
    customerEmail: "amadou@example.com",
    customerPhone: "+221 77 123 45 67",
    status: "Livrée",
    totalAmount: "125000 F CFA",
    orderDate: "15/09/2024",
    deliveryAddress: "OCH, Pointe-Noire",
    storeName: "Boutique Tech Plus",
    items: [...]
  }
];
```

### Résultat dans le PDF

**Header :**
- Ligne 90 : "SOMBANGO"
- Ligne 96 : "Pointe-Noire, République du Congo"
- Ligne 97 : "+221 XX XXX XX XX"
- Ligne 103 : "RAPPORT"
- Ligne 114 : "RP-123456"
- Ligne 115 : "07/11/2024"

**Résumé :**
- Ligne 258 : "Nombre de commandes : 1"
- Ligne 259 : "Montant total : 125,000 F CFA"

**Tableau :**
```
N° | Client        | Boutique         | Statut | Date     | Montant
1001| Amadou Diallo| Boutique Tech+   | Livrée | 15/09/24 | 125000 F CFA
```

**Total :**
- Ligne 284 : "TOTAL GÉNÉRAL"
- Ligne 286 : "125,000 F CFA"

**Footer :**
- Ligne 139 : "Pointe-Noire, République du Congo"
- Ligne 140 : "contact@sombango.com"
- Ligne 145 : "Page 1 / 1"

---

## 🎯 Pour personnaliser les informations

### Changer les infos de la plateforme
```typescript
// Modifier frontend/src/config/platformConfig.ts
export const PLATFORM_CONFIG = {
  name: 'VOTRE_NOM',           // ← Change ligne 90
  website: 'www.votre-site.com',
  address: 'Votre adresse',     // ← Change lignes 96 et 139
  phone: 'Votre téléphone',     // ← Change ligne 97
  email: 'votre@email.com'      // ← Change ligne 140
};
```

### Changer les couleurs
```typescript
// Modifier dans exportPdf.ts ligne 44-53
const COLORS = {
  primary: '#VOTRE_COULEUR',    // ← Triangle, titre, total
  secondary: '#VOTRE_COULEUR',  // ← Points, tableau, zigzag
  // ...
};
```

### Changer les colonnes du tableau
```typescript
// Modifier lignes 263-264
const headers = ['N°', 'Client', 'Email', 'Statut', 'Montant'];
const columnWidths = [15, 40, 50, 30, 30];

// Modifier lignes 266-273
const rows = orders.map(order => [
  order.id,
  order.customerName,
  order.customerEmail,  // ← Nouvelle colonne
  order.status,
  order.totalAmount
]);
```

---

## 🔍 Résumé visuel

```
DONNÉES EN ENTRÉE                    AFFICHAGE DANS LE PDF
─────────────────                    ─────────────────────

platformInfo.name         ──────────> Ligne 90: "SOMBANGO"
platformInfo.address      ──────────> Lignes 96, 139: "Pointe-Noire, République du Congo"
platformInfo.phone        ──────────> Ligne 97: "+221 XX XXX XX XX"
platformInfo.email        ──────────> Ligne 140: "contact@sombango.com"

orders.length             ──────────> Ligne 258: "Nombre de commandes : 25"
totalGeneral              ──────────> Lignes 259, 286: "1,250,000 F CFA"

order.id                  ──────────> Tableau colonne 1
order.customerName        ──────────> Tableau colonne 2
order.storeName           ──────────> Tableau colonne 3
order.status              ──────────> Tableau colonne 4
order.orderDate           ──────────> Tableau colonne 5
order.totalAmount         ──────────> Tableau colonne 6

COLORS.primary            ──────────> Triangle, titre, total
COLORS.secondary          ──────────> Points, tableau, zigzag
```

---

**Maintenant vous savez exactement où chaque information est insérée dans le PDF !** 🎉
