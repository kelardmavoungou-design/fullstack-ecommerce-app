# 💻 Exemples de code - Export PDF

## 📋 Exemples prêts à copier-coller

### 1. Export simple de commandes

```tsx
import { exportOrdersPdf } from "../utils/exportPdf";
import { Button } from "./ui/button";
import { Download } from "lucide-react";
import { toast } from "sonner";

function MyComponent() {
  const orders = [/* vos commandes */];

  const handleExport = () => {
    try {
      exportOrdersPdf(orders, "commandes-sombango.pdf");
      toast.success("Export réussi !");
    } catch (error) {
      toast.error("Erreur lors de l'export");
    }
  };

  return (
    <Button onClick={handleExport}>
      <Download className="h-4 w-4 mr-2" />
      Exporter PDF
    </Button>
  );
}
```

### 2. Export avec informations personnalisées

```tsx
import { exportOrdersPdf, type PlatformInfo } from "../utils/exportPdf";
import { PLATFORM_CONFIG } from "../config/platformConfig";

function MyComponent() {
  const orders = [/* vos commandes */];

  const handleExport = () => {
    exportOrdersPdf(orders, "commandes.pdf", PLATFORM_CONFIG);
  };

  return <Button onClick={handleExport}>Exporter</Button>;
}
```

### 3. Export avec gestion d'état

```tsx
import { useState } from "react";
import { exportOrdersPdf } from "../utils/exportPdf";
import { Button } from "./ui/button";
import { Loader2, Download } from "lucide-react";
import { toast } from "sonner";

function MyComponent() {
  const [isExporting, setIsExporting] = useState(false);
  const orders = [/* vos commandes */];

  const handleExport = async () => {
    if (orders.length === 0) {
      toast.error("Aucune commande à exporter");
      return;
    }

    setIsExporting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 100)); // Petit délai
      exportOrdersPdf(orders, "commandes-sombango.pdf");
      toast.success("Export PDF réussi !");
    } catch (error) {
      console.error("Erreur:", error);
      toast.error("Erreur lors de l'export");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button onClick={handleExport} disabled={isExporting || orders.length === 0}>
      {isExporting ? (
        <>
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          Export en cours...
        </>
      ) : (
        <>
          <Download className="h-4 w-4 mr-2" />
          Exporter PDF
        </>
      )}
    </Button>
  );
}
```

### 4. Export de facture individuelle

```tsx
import { exportInvoicePdf } from "../utils/exportPdf";
import { Button } from "./ui/button";
import { FileText } from "lucide-react";

function OrderDetails({ order }) {
  const handleExportInvoice = () => {
    exportInvoicePdf(order, `facture-${order.id}.pdf`);
  };

  return (
    <Button onClick={handleExportInvoice} variant="outline">
      <FileText className="h-4 w-4 mr-2" />
      Télécharger la facture
    </Button>
  );
}
```

### 5. Export de notifications

```tsx
import { exportNotificationsPdf } from "../utils/exportPdf";
import { Button } from "./ui/button";
import { Bell } from "lucide-react";

function NotificationHistory() {
  const notifications = [/* vos notifications */];

  const handleExport = () => {
    exportNotificationsPdf(
      notifications,
      "notifications-sombango.pdf"
    );
  };

  return (
    <Button onClick={handleExport}>
      <Bell className="h-4 w-4 mr-2" />
      Exporter l'historique
    </Button>
  );
}
```

### 6. Export personnalisé avec résumé

```tsx
import { exportCustomReportPdf } from "../utils/exportPdf";
import { Button } from "./ui/button";
import { FileText } from "lucide-react";

function SalesReport() {
  const handleExport = () => {
    exportCustomReportPdf(
      "Rapport mensuel des ventes - Novembre 2024",
      {
        headers: ["Date", "Boutique", "Commandes", "Montant"],
        rows: [
          ["01/11/2024", "Boutique Tech Plus", "25", "1,250,000 F CFA"],
          ["02/11/2024", "Mode & Style", "30", "1,500,000 F CFA"],
          ["03/11/2024", "Électronique Pro", "20", "2,000,000 F CFA"]
        ],
        columnWidths: [30, 60, 30, 40]
      },
      [
        { label: "Total des commandes", value: "75" },
        { label: "Montant total", value: "4,750,000 F CFA" },
        { label: "Moyenne par commande", value: "63,333 F CFA" }
      ],
      "rapport-mensuel.pdf"
    );
  };

  return (
    <Button onClick={handleExport}>
      <FileText className="h-4 w-4 mr-2" />
      Exporter le rapport
    </Button>
  );
}
```

### 7. Utilisation du composant ExportMenu

```tsx
import { ExportMenu } from "../components/ExportMenu";

function OrdersPage() {
  const orders = [/* vos commandes */];

  return (
    <div className="flex justify-between items-center">
      <h1>Gestion des commandes</h1>
      <ExportMenu
        data={orders}
        type="orders"
        filename="commandes-sombango.pdf"
        disabled={orders.length === 0}
      />
    </div>
  );
}
```

### 8. Utilisation du QuickExportButton

```tsx
import { QuickExportButton } from "../components/ExportMenu";

function NotificationsPage() {
  const notifications = [/* vos notifications */];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <QuickExportButton
          data={notifications}
          type="notifications"
          filename="notifications-sombango.pdf"
          variant="outline"
          size="sm"
        />
      </div>
      {/* Reste du contenu */}
    </div>
  );
}
```

### 9. Export avec filtrage

```tsx
import { useState } from "react";
import { exportOrdersPdf } from "../utils/exportPdf";
import { Button } from "./ui/button";
import { Select } from "./ui/select";

function FilteredExport() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredOrders = statusFilter === "all"
    ? orders
    : orders.filter(order => order.status === statusFilter);

  const handleExport = () => {
    exportOrdersPdf(
      filteredOrders,
      `commandes-${statusFilter}-sombango.pdf`
    );
  };

  return (
    <div className="flex gap-2">
      <Select value={statusFilter} onValueChange={setStatusFilter}>
        <option value="all">Toutes</option>
        <option value="Livrée">Livrées</option>
        <option value="En cours">En cours</option>
      </Select>
      <Button onClick={handleExport} disabled={filteredOrders.length === 0}>
        Exporter ({filteredOrders.length})
      </Button>
    </div>
  );
}
```

### 10. Export avec confirmation

```tsx
import { useState } from "react";
import { exportOrdersPdf } from "../utils/exportPdf";
import { Button } from "./ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./ui/alert-dialog";
import { Download } from "lucide-react";

function ExportWithConfirmation() {
  const orders = [/* vos commandes */];

  const handleExport = () => {
    exportOrdersPdf(orders, "commandes-sombango.pdf");
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button>
          <Download className="h-4 w-4 mr-2" />
          Exporter PDF
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirmer l'export</AlertDialogTitle>
          <AlertDialogDescription>
            Vous allez exporter {orders.length} commande(s) en PDF.
            Voulez-vous continuer ?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction onClick={handleExport}>
            Exporter
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

### 11. Export multiple avec menu dropdown

```tsx
import { exportOrdersPdf, exportInvoicePdf } from "../utils/exportPdf";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Download, FileText, Package } from "lucide-react";

function MultiExportMenu({ orders, selectedOrder }) {
  const handleExportAll = () => {
    exportOrdersPdf(orders, "toutes-commandes.pdf");
  };

  const handleExportSingle = () => {
    if (selectedOrder) {
      exportInvoicePdf(selectedOrder, `facture-${selectedOrder.id}.pdf`);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>
          <Download className="h-4 w-4 mr-2" />
          Exporter
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={handleExportAll}>
          <Package className="h-4 w-4 mr-2" />
          Toutes les commandes
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={handleExportSingle}
          disabled={!selectedOrder}
        >
          <FileText className="h-4 w-4 mr-2" />
          Facture sélectionnée
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

### 12. Export avec hook personnalisé

```tsx
import { useState, useCallback } from "react";
import { exportOrdersPdf } from "../utils/exportPdf";
import { toast } from "sonner";

// Hook personnalisé
function useExport() {
  const [isExporting, setIsExporting] = useState(false);

  const exportOrders = useCallback(async (orders, filename) => {
    if (orders.length === 0) {
      toast.error("Aucune donnée à exporter");
      return;
    }

    setIsExporting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 100));
      exportOrdersPdf(orders, filename);
      toast.success("Export réussi !");
      return true;
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'export");
      return false;
    } finally {
      setIsExporting(false);
    }
  }, []);

  return { exportOrders, isExporting };
}

// Utilisation
function MyComponent() {
  const { exportOrders, isExporting } = useExport();
  const orders = [/* vos commandes */];

  return (
    <Button 
      onClick={() => exportOrders(orders, "commandes.pdf")}
      disabled={isExporting}
    >
      {isExporting ? "Export..." : "Exporter"}
    </Button>
  );
}
```

### 13. Export avec date dans le nom de fichier

```tsx
import { exportOrdersPdf } from "../utils/exportPdf";
import { getTimestampedFilename } from "../config/platformConfig";
import { Button } from "./ui/button";

function ExportWithTimestamp() {
  const orders = [/* vos commandes */];

  const handleExport = () => {
    const filename = getTimestampedFilename("commandes-sombango.pdf");
    // Résultat: commandes-sombango-20241107.pdf
    exportOrdersPdf(orders, filename);
  };

  return <Button onClick={handleExport}>Exporter</Button>;
}
```

### 14. Export avec statistiques

```tsx
import { exportCustomReportPdf } from "../utils/exportPdf";
import { useMemo } from "react";

function StatsExport({ orders }) {
  const stats = useMemo(() => {
    const total = orders.reduce((sum, order) => {
      const amount = parseInt(order.totalAmount.replace(/[^\d]/g, ''), 10);
      return sum + amount;
    }, 0);

    const delivered = orders.filter(o => o.status === 'Livrée').length;

    return {
      total: orders.length,
      delivered,
      totalAmount: total,
      average: Math.round(total / orders.length)
    };
  }, [orders]);

  const handleExport = () => {
    exportCustomReportPdf(
      "Statistiques des commandes",
      {
        headers: ["Métrique", "Valeur"],
        rows: [
          ["Total commandes", stats.total.toString()],
          ["Commandes livrées", stats.delivered.toString()],
          ["Montant total", `${stats.totalAmount.toLocaleString()} F CFA`],
          ["Montant moyen", `${stats.average.toLocaleString()} F CFA`]
        ]
      },
      [
        { label: "Période", value: "Novembre 2024" },
        { label: "Taux de livraison", value: `${Math.round(stats.delivered / stats.total * 100)}%` }
      ],
      "statistiques-commandes.pdf"
    );
  };

  return <Button onClick={handleExport}>Exporter les stats</Button>;
}
```

### 15. Export avec personnalisation complète

```tsx
import { exportOrdersPdf, type PlatformInfo } from "../utils/exportPdf";
import { Button } from "./ui/button";

function CustomExport() {
  const orders = [/* vos commandes */];

  const customPlatformInfo: PlatformInfo = {
    name: 'SOMBANGO',
    website: 'www.sombango.com',
    address: 'Pointe-Noire, République du Congo',
    phone: '+221 33 XXX XX XX',
    email: 'contact@sombango.com'
  };

  const handleExport = () => {
    exportOrdersPdf(
      orders,
      "commandes-personnalisees.pdf",
      customPlatformInfo
    );
  };

  return <Button onClick={handleExport}>Exporter</Button>;
}
```

## 🎯 Cas d'usage courants

### Dashboard admin
```tsx
import { QuickExportButton } from "../components/ExportMenu";

function AdminDashboard() {
  const orders = [/* commandes */];
  
  return (
    <div className="dashboard">
      <div className="header">
        <h1>Dashboard</h1>
        <QuickExportButton 
          data={orders} 
          type="orders"
          variant="outline"
        />
      </div>
      {/* Contenu */}
    </div>
  );
}
```

### Page de commandes vendeur
```tsx
import { ExportMenu } from "../components/ExportMenu";

function SellerOrders() {
  const orders = [/* commandes du vendeur */];
  
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between">
          <CardTitle>Mes commandes</CardTitle>
          <ExportMenu data={orders} type="orders" />
        </div>
      </CardHeader>
      <CardContent>{/* Liste des commandes */}</CardContent>
    </Card>
  );
}
```

### Historique de notifications
```tsx
import { exportNotificationsPdf } from "../utils/exportPdf";

function NotificationHistory() {
  const notifications = [/* notifications */];
  
  const handleExport = () => {
    exportNotificationsPdf(notifications, "historique-notifications.pdf");
  };
  
  return (
    <div>
      <Button onClick={handleExport}>Exporter l'historique</Button>
      {/* Liste des notifications */}
    </div>
  );
}
```

---

## 💡 Conseils

1. **Toujours gérer les erreurs** avec try/catch
2. **Vérifier les données vides** avant l'export
3. **Afficher un feedback** à l'utilisateur (toast)
4. **Désactiver le bouton** pendant l'export
5. **Utiliser des noms de fichiers descriptifs**

## 📚 Ressources

- Guide complet : `EXPORT_PDF_GUIDE.md`
- Documentation API : `frontend/src/utils/exportPdf.ts`
- Types TypeScript : `frontend/src/types/exportTypes.ts`
- Configuration : `frontend/src/config/platformConfig.ts`

---

**Tous ces exemples sont prêts à être copiés et utilisés dans votre application !**
