# ⚡ Guide de démarrage rapide - Exports PDF

## 🎯 En 3 étapes

### 1️⃣ Import
```tsx
import { exportOrdersPdf } from "../utils/exportPdf";
```

### 2️⃣ Utilisation
```tsx
const handleExport = () => {
  exportOrdersPdf(orders, "commandes.pdf");
};
```

### 3️⃣ Bouton
```tsx
<Button onClick={handleExport}>
  <Download className="h-4 w-4" />
  Exporter PDF
</Button>
```

## 🚀 C'est déjà fait !

Le composant `OrderManagement` utilise déjà l'export PDF.  
Cliquez simplement sur **"Exporter"** dans la page de gestion des commandes.

## 📦 Fonctions disponibles

### Export de commandes
```tsx
exportOrdersPdf(orders, "commandes.pdf");
```

### Export de facture
```tsx
exportInvoicePdf(order, "facture-1001.pdf");
```

### Export de notifications
```tsx
exportNotificationsPdf(notifications, "notifications.pdf");
```

### Export personnalisé
```tsx
exportCustomReportPdf(
  "Mon Rapport",
  {
    headers: ["Col1", "Col2"],
    rows: [["A", "B"], ["C", "D"]]
  },
  undefined,
  "rapport.pdf"
);
```

## 🎨 Personnalisation

### Changer les infos de la plateforme
Modifier `frontend/src/config/platformConfig.ts` :

```typescript
export const PLATFORM_CONFIG = {
  name: 'SOMBANGO',
  website: 'www.sombango.com',
  address: 'Pointe-Noire, République du Congo',
  phone: '+221 33 XXX XX XX',
  email: 'contact@sombango.com'
};
```

### Changer les couleurs
Dans le même fichier :

```typescript
export const PDF_COLORS = {
  primary: '#1e3a8a',      // Bleu foncé
  secondary: '#ff6b35',    // Orange
  // ...
};
```

## 🧪 Test rapide

1. Démarrer l'app : `npm run dev`
2. Aller sur la page des commandes
3. Cliquer sur "Exporter"
4. Le PDF se télécharge automatiquement !

## 📚 Documentation complète

- **Guide complet** : `EXPORT_PDF_GUIDE.md`
- **Tests** : `TEST_EXPORT_PDF.md`
- **Design** : `DESIGN_PDF_REFERENCE.md`
- **Implémentation** : `EXPORT_PDF_IMPLEMENTATION.md`

## 💡 Exemples rapides

### Avec composant ExportMenu
```tsx
import { ExportMenu } from "../components/ExportMenu";

<ExportMenu
  data={orders}
  type="orders"
  filename="commandes.pdf"
/>
```

### Avec bouton simple
```tsx
import { QuickExportButton } from "../components/ExportMenu";

<QuickExportButton
  data={orders}
  type="orders"
  variant="outline"
/>
```

## ✅ Avantages

- ✨ Design professionnel
- 🎨 Branding personnalisé
- 📄 Format universel (PDF)
- ⚡ Génération instantanée
- 🔧 Facile à personnaliser
- 📱 Compatible tous navigateurs

## 🎉 Prêt à l'emploi !

Le système est déjà intégré dans `OrderManagement.tsx`.  
Utilisez-le dès maintenant ou adaptez-le à vos besoins !

---

**Version** : 1.0.0  
**Statut** : ✅ Opérationnel
