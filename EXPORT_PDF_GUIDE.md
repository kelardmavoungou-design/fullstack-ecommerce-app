# Guide d'utilisation des exports PDF professionnels

## 📋 Vue d'ensemble

Le nouveau système d'export PDF remplace les exports CSV par des documents professionnels avec un design moderne inspiré de factures commerciales.

## 🎨 Caractéristiques du design

- **Header professionnel** avec logo et informations de la plateforme
- **Design moderne** avec formes géométriques décoratives
- **Tableaux stylisés** avec alternance de couleurs
- **Footer informatif** avec pagination
- **Couleurs de marque** personnalisables
- **Mise en page optimisée** pour l'impression

## 📦 Installation

Les dépendances nécessaires sont déjà installées :
```bash
npm install jspdf html2canvas
```

## 🚀 Utilisation

### 1. Export simple de commandes

```tsx
import { exportOrdersPdf } from "../utils/exportPdf";

// Dans votre composant
const handleExport = () => {
  exportOrdersPdf(orders, "commandes-sombango.pdf");
};
```

### 2. Export avec informations personnalisées de la plateforme

```tsx
import { exportOrdersPdf, type PlatformInfo } from "../utils/exportPdf";

const platformInfo: PlatformInfo = {
  name: 'SOMBANGO',
  website: 'www.sombango.com',
  address: 'Pointe-Noire, République du Congo',
  phone: '+242 XX XXX XX XX',
  email: 'contact@sombango.com'
};

const handleExport = () => {
  exportOrdersPdf(orders, "commandes-sombango.pdf", platformInfo);
};
```

### 3. Export d'une facture individuelle

```tsx
import { exportInvoicePdf } from "../utils/exportPdf";

const handleExportInvoice = (order) => {
  exportInvoicePdf(order, `facture-${order.id}.pdf`);
};
```

### 4. Export de notifications

```tsx
import { exportNotificationsPdf } from "../utils/exportPdf";

const handleExportNotifications = () => {
  exportNotificationsPdf(notifications, "notifications-sombango.pdf");
};
```

### 5. Export personnalisé avec le composant ExportMenu

```tsx
import { ExportMenu } from "../components/ExportMenu";

// Dans votre JSX
<ExportMenu
  data={filteredOrders}
  type="orders"
  filename="commandes-sombango.pdf"
  disabled={isLoading}
/>
```

### 6. Bouton d'export rapide

```tsx
import { QuickExportButton } from "../components/ExportMenu";

// Dans votre JSX
<QuickExportButton
  data={orders}
  type="orders"
  filename="rapport-commandes.pdf"
  variant="outline"
  size="sm"
/>
```

### 7. Export de rapport personnalisé

```tsx
import { exportCustomReportPdf } from "../utils/exportPdf";

const handleCustomExport = () => {
  exportCustomReportPdf(
    "Rapport mensuel des ventes",
    {
      headers: ["Date", "Boutique", "Ventes", "Montant"],
      rows: [
        ["01/11/2024", "Boutique A", "25", "125000 F CFA"],
        ["02/11/2024", "Boutique B", "30", "150000 F CFA"],
      ],
      columnWidths: [30, 60, 30, 40]
    },
    [
      { label: "Total des ventes", value: "55" },
      { label: "Montant total", value: "275000 F CFA" }
    ],
    "rapport-mensuel.pdf"
  );
};
```

## 🎨 Personnalisation des couleurs

Les couleurs peuvent être modifiées dans `exportPdf.ts` :

```typescript
const COLORS = {
  primary: '#1e3a8a',      // Bleu foncé (header, titres)
  secondary: '#ff6b35',    // Orange (accents, boutons)
  accent: '#f97316',       // Orange vif
  text: '#1f2937',         // Texte principal
  textLight: '#6b7280',    // Texte secondaire
  background: '#ffffff',   // Fond
  border: '#e5e7eb',       // Bordures
  tableHeader: '#ff6b35'   // En-tête de tableau
};
```

## 📊 Types de documents disponibles

### 1. Rapport de commandes
- Liste complète des commandes
- Résumé avec nombre total et montant
- Tableau détaillé avec toutes les informations

### 2. Facture individuelle
- Informations client
- Détails de livraison
- Liste des articles
- Total avec badge de statut

### 3. Rapport de notifications
- Historique des notifications
- Date, type, message et statut
- Format tableau lisible

### 4. Rapport personnalisé
- Structure flexible
- Résumé optionnel
- Colonnes personnalisables

## 🔧 Intégration dans les composants existants

### OrderManagement.tsx

Le composant `OrderManagement` a déjà été mis à jour pour utiliser l'export PDF :

```tsx
// L'import a été changé
import { exportOrdersPdf } from "../utils/exportPdf";

// La fonction handleExport utilise maintenant le PDF
const handleExport = () => {
  if (!filteredOrders || filteredOrders.length === 0) {
    toast.error("Aucune commande à exporter");
    return;
  }
  
  try {
    exportOrdersPdf(filteredOrders as any, "commandes-sombango.pdf");
    toast.success("Export PDF réussi !");
  } catch (error) {
    console.error("Erreur lors de l'export PDF:", error);
    toast.error("Erreur lors de l'export PDF");
  }
};
```

### Autres composants à mettre à jour

Pour mettre à jour d'autres composants :

1. **DeliveryNotificationHistory.tsx**
```tsx
import { exportNotificationsPdf } from "../utils/exportPdf";

const handleExport = () => {
  exportNotificationsPdf(notifications, "notifications-livraison.pdf");
};
```

2. **SellerNotificationCenter.tsx**
```tsx
import { exportNotificationsPdf } from "../utils/exportPdf";

const handleExport = () => {
  exportNotificationsPdf(notifications, "notifications-vendeur.pdf");
};
```

3. **AdminDashboard.tsx**
```tsx
import { exportCustomReportPdf } from "../utils/exportPdf";

const handleExportStats = () => {
  exportCustomReportPdf(
    "Statistiques de la plateforme",
    {
      headers: ["Métrique", "Valeur"],
      rows: [
        ["Commandes totales", totalOrders.toString()],
        ["Revenu total", `${totalRevenue} F CFA`],
        ["Boutiques actives", activeShops.toString()]
      ]
    },
    undefined,
    "stats-plateforme.pdf"
  );
};
```

## 📱 Exemple complet d'utilisation

Voici un exemple complet dans un composant React :

```tsx
import { useState } from "react";
import { Button } from "./ui/button";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { exportOrdersPdf, type PlatformInfo } from "../utils/exportPdf";

export function MyComponent() {
  const [orders, setOrders] = useState([]);
  const [isExporting, setIsExporting] = useState(false);

  const platformInfo: PlatformInfo = {
    name: 'SOMBANGO',
    website: 'www.sombango.com',
    address: 'Pointe-Noire, République du Congo',
    phone: '+221 XX XXX XX XX',
    email: 'contact@sombango.com'
  };

  const handleExport = async () => {
    if (orders.length === 0) {
      toast.error("Aucune commande à exporter");
      return;
    }

    setIsExporting(true);
    try {
      exportOrdersPdf(orders, "commandes-sombango.pdf", platformInfo);
      toast.success("Export PDF réussi !");
    } catch (error) {
      console.error("Erreur lors de l'export:", error);
      toast.error("Erreur lors de l'export PDF");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      onClick={handleExport}
      disabled={isExporting || orders.length === 0}
      className="gap-2"
    >
      <Download className="h-4 w-4" />
      {isExporting ? "Export en cours..." : "Exporter en PDF"}
    </Button>
  );
}
```

## 🎯 Avantages par rapport au CSV

1. **Design professionnel** : Documents prêts à être partagés avec des clients
2. **Branding** : Logo et couleurs de la plateforme
3. **Lisibilité** : Mise en page optimisée et tableaux stylisés
4. **Informations complètes** : Header, footer, résumés et détails
5. **Format universel** : PDF lisible partout sans logiciel spécifique
6. **Impression optimisée** : Mise en page adaptée pour l'impression

## 🔄 Migration depuis CSV

Pour migrer un composant utilisant l'export CSV :

1. Remplacer l'import :
```tsx
// Avant
import { exportOrdersCsv } from "../utils/exportCsv";

// Après
import { exportOrdersPdf } from "../utils/exportPdf";
```

2. Mettre à jour l'appel de fonction :
```tsx
// Avant
exportOrdersCsv(orders, "commandes.csv");

// Après
exportOrdersPdf(orders, "commandes.pdf");
```

3. Changer l'extension du fichier dans le nom :
```tsx
// Avant
const filename = "commandes-filtrees.csv";

// Après
const filename = "commandes-filtrees.pdf";
```

## 📝 Notes importantes

- Les PDFs sont générés côté client (navigateur)
- Aucune dépendance serveur requise
- Les fichiers sont téléchargés directement
- Compatible avec tous les navigateurs modernes
- Optimisé pour les performances

## 🐛 Dépannage

### Le PDF ne se télécharge pas
- Vérifier que les données ne sont pas vides
- Vérifier la console pour les erreurs
- S'assurer que le navigateur autorise les téléchargements

### Le design ne s'affiche pas correctement
- Vérifier que jsPDF est bien installé
- Vérifier les couleurs dans COLORS
- Tester avec des données simples d'abord

### Erreur de type TypeScript
- S'assurer que les types sont bien importés
- Vérifier que les données correspondent aux types ExportableOrder

## 📞 Support

Pour toute question ou problème, consultez :
- Le code source dans `frontend/src/utils/exportPdf.ts`
- Les exemples dans `frontend/src/components/ExportMenu.tsx`
- Ce guide de documentation
