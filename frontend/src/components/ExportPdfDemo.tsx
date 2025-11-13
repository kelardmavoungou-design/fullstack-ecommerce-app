import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { FileText, Download, Package, Bell } from "lucide-react";
import { toast } from "sonner";
import { 
  exportOrdersPdf, 
  exportInvoicePdf, 
  exportNotificationsPdf,
  exportCustomReportPdf,
  type ExportableOrder,
  type PlatformInfo 
} from "../utils/exportPdf";

// Données de démonstration
const demoOrders: ExportableOrder[] = [
  {
    id: 1001,
    customerName: "Amadou Diallo",
    customerEmail: "amadou.diallo@example.com",
    customerPhone: "+221 77 123 45 67",
    status: "Livrée",
    totalAmount: "125000 F CFA",
    orderDate: "15/09/2024",
    deliveryAddress: "Exemple, Pointe-Noire",
    storeName: "Boutique Tech Plus",
    items: [
      { id: 1, productName: "Smartphone Samsung Galaxy", quantity: 1, price: "75000 F CFA", total: "75000 F CFA" },
      { id: 2, productName: "Écouteurs Bluetooth", quantity: 2, price: "25000 F CFA", total: "50000 F CFA" }
    ]
  },
  {
    id: 1002,
    customerName: "Fatou Sall",
    customerEmail: "fatou.sall@example.com",
    customerPhone: "+242 06 987 65 43",
    status: "En cours",
    totalAmount: "85000 F CFA",
    orderDate: "16/09/2024",
    deliveryAddress: "Ngoyo, Pointe-Noire",
    storeName: "Mode & Style",
    items: [
      { id: 3, productName: "Robe traditionnelle", quantity: 1, price: "45000 F CFA", total: "45000 F CFA" },
      { id: 4, productName: "Sac à main", quantity: 1, price: "40000 F CFA", total: "40000 F CFA" }
    ]
  },
  {
    id: 1003,
    customerName: "Ousmane Ba",
    customerEmail: "ousmane.ba@example.com",
    customerPhone: "+242 05 555 44 33",
    status: "En attente",
    totalAmount: "200000 F CFA",
    orderDate: "17/09/2024",
    deliveryAddress: "MPAKA, Pointe-Noire",
    storeName: "Électronique Pro",
    items: [
      { id: 5, productName: "Ordinateur portable HP", quantity: 1, price: "200000 F CFA", total: "200000 F CFA" }
    ]
  }
];

const demoNotifications = [
  {
    id: 1,
    date: "07/11/2024 14:30",
    type: "Nouvelle commande",
    message: "Nouvelle commande #1001 reçue",
    read: true
  },
  {
    id: 2,
    date: "07/11/2024 15:45",
    type: "Livraison",
    message: "Commande #1001 livrée avec succès",
    read: false
  },
  {
    id: 3,
    date: "07/11/2024 16:20",
    type: "Paiement",
    message: "Paiement reçu pour la commande #1002",
    read: false
  }
];

const platformInfo: PlatformInfo = {
  name: 'SOMBANGO',
  website: 'www.sombango.com',
  address: 'Pointe-Noire, République du Congo',
  phone: '+242 04 XXX XX XX',
  email: 'contact@sombango.com'
};

export function ExportPdfDemo() {
  const handleExportOrders = () => {
    try {
      exportOrdersPdf(demoOrders, "demo-commandes-sombango.pdf", platformInfo);
      toast.success("Rapport de commandes exporté !");
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'export");
    }
  };

  const handleExportInvoice = () => {
    try {
      exportInvoicePdf(demoOrders[0], "demo-facture-1001.pdf", platformInfo);
      toast.success("Facture exportée !");
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'export");
    }
  };

  const handleExportNotifications = () => {
    try {
      exportNotificationsPdf(demoNotifications, "demo-notifications.pdf", platformInfo);
      toast.success("Rapport de notifications exporté !");
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'export");
    }
  };

  const handleExportCustomReport = () => {
    try {
      exportCustomReportPdf(
        "Rapport mensuel des ventes - Novembre 2024",
        {
          headers: ["Date", "Boutique", "Commandes", "Montant"],
          rows: [
            ["01/11/2024", "Boutique Tech Plus", "25", "1,250,000 F CFA"],
            ["02/11/2024", "Mode & Style", "30", "1,500,000 F CFA"],
            ["03/11/2024", "Électronique Pro", "20", "2,000,000 F CFA"],
            ["04/11/2024", "Boutique Tech Plus", "28", "1,400,000 F CFA"],
            ["05/11/2024", "Mode & Style", "35", "1,750,000 F CFA"]
          ],
          columnWidths: [30, 60, 30, 40]
        },
        [
          { label: "Total des commandes", value: "138" },
          { label: "Montant total", value: "7,900,000 F CFA" },
          { label: "Moyenne par commande", value: "57,246 F CFA" }
        ],
        "demo-rapport-mensuel.pdf",
        platformInfo
      );
      toast.success("Rapport personnalisé exporté !");
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'export");
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Démonstration des exports PDF</h1>
        <p className="text-muted-foreground">
          Testez les différents types d'exports PDF avec des données de démonstration
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Export de commandes */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              <CardTitle>Rapport de commandes</CardTitle>
            </div>
            <CardDescription>
              Export d'un rapport complet avec {demoOrders.length} commandes
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm space-y-2">
              <p><strong>Contenu :</strong></p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>Header avec logo et informations</li>
                <li>Résumé avec total des commandes</li>
                <li>Tableau détaillé des commandes</li>
                <li>Total général</li>
                <li>Footer avec pagination</li>
              </ul>
            </div>
            <Button onClick={handleExportOrders} className="w-full gap-2">
              <Download className="h-4 w-4" />
              Exporter le rapport
            </Button>
          </CardContent>
        </Card>

        {/* Export de facture */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <CardTitle>Facture individuelle</CardTitle>
            </div>
            <CardDescription>
              Export d'une facture détaillée pour la commande #1001
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm space-y-2">
              <p><strong>Contenu :</strong></p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>Informations client complètes</li>
                <li>Adresse de livraison</li>
                <li>Liste détaillée des articles</li>
                <li>Total avec badge de statut</li>
                <li>Design professionnel</li>
              </ul>
            </div>
            <Button onClick={handleExportInvoice} className="w-full gap-2">
              <Download className="h-4 w-4" />
              Exporter la facture
            </Button>
          </CardContent>
        </Card>

        {/* Export de notifications */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              <CardTitle>Rapport de notifications</CardTitle>
            </div>
            <CardDescription>
              Export de l'historique des notifications
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm space-y-2">
              <p><strong>Contenu :</strong></p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>Historique complet</li>
                <li>Date et heure de chaque notification</li>
                <li>Type et message</li>
                <li>Statut (lu/non lu)</li>
                <li>Format tableau lisible</li>
              </ul>
            </div>
            <Button onClick={handleExportNotifications} className="w-full gap-2">
              <Download className="h-4 w-4" />
              Exporter les notifications
            </Button>
          </CardContent>
        </Card>

        {/* Export personnalisé */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <CardTitle>Rapport personnalisé</CardTitle>
            </div>
            <CardDescription>
              Export d'un rapport avec structure personnalisée
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm space-y-2">
              <p><strong>Contenu :</strong></p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>Titre personnalisé</li>
                <li>Résumé avec métriques clés</li>
                <li>Tableau avec colonnes personnalisées</li>
                <li>Largeurs de colonnes ajustables</li>
                <li>Totalement flexible</li>
              </ul>
            </div>
            <Button onClick={handleExportCustomReport} className="w-full gap-2">
              <Download className="h-4 w-4" />
              Exporter le rapport
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Informations supplémentaires */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-lg">Caractéristiques du design</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h4 className="font-semibold mb-2">🎨 Design moderne</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Formes géométriques décoratives</li>
                <li>• Couleurs de marque personnalisées</li>
                <li>• Tableaux avec alternance de couleurs</li>
                <li>• Badges de statut colorés</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">📄 Professionnel</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Header avec logo et coordonnées</li>
                <li>• Footer avec informations de contact</li>
                <li>• Pagination automatique</li>
                <li>• Optimisé pour l'impression</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">⚡ Performance</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Génération côté client</li>
                <li>• Pas de dépendance serveur</li>
                <li>• Téléchargement instantané</li>
                <li>• Compatible tous navigateurs</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">🔧 Personnalisable</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Informations de plateforme</li>
                <li>• Couleurs personnalisables</li>
                <li>• Structure flexible</li>
                <li>• Types de documents variés</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
