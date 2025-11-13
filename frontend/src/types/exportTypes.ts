/**
 * Types pour le système d'export PDF
 * 
 * Ce fichier contient tous les types TypeScript utilisés
 * pour les exports PDF de la plateforme SOMBANGO
 */

/**
 * Article d'une commande exportable
 */
export interface ExportableOrderItem {
  /** Identifiant unique de l'article */
  id: number | string;
  
  /** Nom du produit */
  productName: string;
  
  /** Quantité commandée */
  quantity: number;
  
  /** Prix unitaire (optionnel, format: "25000 F CFA") */
  price?: string;
  
  /** Prix total pour cet article (optionnel, format: "50000 F CFA") */
  total?: string;
}

/**
 * Commande exportable
 */
export interface ExportableOrder {
  /** Identifiant unique de la commande */
  id: number | string;
  
  /** Nom complet du client */
  customerName: string;
  
  /** Email du client */
  customerEmail: string;
  
  /** Numéro de téléphone du client */
  customerPhone: string;
  
  /** Statut de la commande */
  status: OrderStatus;
  
  /** Montant total (format: "125000 F CFA") */
  totalAmount: string;
  
  /** Date de la commande (format: "15/09/2024") */
  orderDate: string;
  
  /** Adresse de livraison complète */
  deliveryAddress: string;
  
  /** Nom de la boutique */
  storeName: string;
  
  /** Liste des articles (optionnel) */
  items?: ExportableOrderItem[];
}

/**
 * Statuts possibles d'une commande
 */
export type OrderStatus = 
  | 'En attente'
  | 'Approuvée'
  | 'En cours'
  | 'Confirmée'
  | 'En préparation'
  | 'Expédiée'
  | 'Livrée'
  | 'Annulée';

/**
 * Informations de la plateforme pour les exports
 */
export interface PlatformInfo {
  /** Nom de la plateforme */
  name: string;
  
  /** Site web de la plateforme */
  website: string;
  
  /** Adresse physique */
  address: string;
  
  /** Numéro de téléphone */
  phone: string;
  
  /** Email de contact (optionnel) */
  email?: string;
  
  /** URL du logo (optionnel) */
  logo?: string;
}

/**
 * Notification exportable
 */
export interface ExportableNotification {
  /** Identifiant unique */
  id: number | string;
  
  /** Date et heure de la notification */
  date?: string;
  
  /** Date de création (alternative) */
  createdAt?: string;
  
  /** Type de notification */
  type?: string;
  
  /** Message de la notification */
  message?: string;
  
  /** Titre de la notification (alternative) */
  title?: string;
  
  /** Statut de lecture */
  read?: boolean;
}

/**
 * Configuration d'un tableau personnalisé
 */
export interface CustomTableConfig {
  /** En-têtes des colonnes */
  headers: string[];
  
  /** Lignes de données */
  rows: (string | number)[][];
  
  /** Largeurs personnalisées des colonnes (optionnel) */
  columnWidths?: number[];
}

/**
 * Élément de résumé pour un rapport
 */
export interface SummaryItem {
  /** Label du résumé */
  label: string;
  
  /** Valeur du résumé */
  value: string;
}

/**
 * Configuration des couleurs du PDF
 */
export interface PDFColorConfig {
  /** Couleur principale (header, titres) */
  primary: string;
  
  /** Couleur secondaire (accents, boutons) */
  secondary: string;
  
  /** Couleur d'accent (décorations) */
  accent: string;
  
  /** Couleur du texte principal */
  text: string;
  
  /** Couleur du texte secondaire */
  textLight: string;
  
  /** Couleur de fond */
  background: string;
  
  /** Couleur des bordures */
  border: string;
  
  /** Couleur de l'en-tête de tableau */
  tableHeader: string;
}

/**
 * Configuration de la mise en page du PDF
 */
export interface PDFLayoutConfig {
  /** Marges du document */
  margins: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  
  /** Hauteur du header */
  headerHeight: number;
  
  /** Hauteur du footer */
  footerHeight: number;
  
  /** Hauteur d'une ligne de tableau */
  tableRowHeight: number;
  
  /** Hauteur de l'en-tête de tableau */
  tableHeaderHeight: number;
}

/**
 * Options pour l'export de commandes
 */
export interface ExportOrdersOptions {
  /** Nom du fichier (avec extension .pdf) */
  filename?: string;
  
  /** Informations de la plateforme */
  platformInfo?: PlatformInfo;
  
  /** Configuration des couleurs */
  colorConfig?: PDFColorConfig;
  
  /** Inclure les articles détaillés */
  includeItems?: boolean;
}

/**
 * Options pour l'export de facture
 */
export interface ExportInvoiceOptions {
  /** Nom du fichier (avec extension .pdf) */
  filename?: string;
  
  /** Informations de la plateforme */
  platformInfo?: PlatformInfo;
  
  /** Configuration des couleurs */
  colorConfig?: PDFColorConfig;
  
  /** Afficher le badge de statut */
  showStatusBadge?: boolean;
}

/**
 * Options pour l'export de notifications
 */
export interface ExportNotificationsOptions {
  /** Nom du fichier (avec extension .pdf) */
  filename?: string;
  
  /** Informations de la plateforme */
  platformInfo?: PlatformInfo;
  
  /** Configuration des couleurs */
  colorConfig?: PDFColorConfig;
  
  /** Filtrer par statut de lecture */
  filterByRead?: boolean | null;
}

/**
 * Options pour l'export personnalisé
 */
export interface ExportCustomReportOptions {
  /** Titre du rapport */
  title: string;
  
  /** Configuration du tableau */
  tableConfig: CustomTableConfig;
  
  /** Éléments de résumé (optionnel) */
  summary?: SummaryItem[];
  
  /** Nom du fichier (avec extension .pdf) */
  filename?: string;
  
  /** Informations de la plateforme */
  platformInfo?: PlatformInfo;
  
  /** Configuration des couleurs */
  colorConfig?: PDFColorConfig;
}

/**
 * Type pour les fonctions d'export
 */
export type ExportFunction = (
  data: any[],
  filename?: string,
  platformInfo?: PlatformInfo
) => void;

/**
 * Types de documents exportables
 */
export type DocumentType = 
  | 'orders'
  | 'invoice'
  | 'notifications'
  | 'custom';

/**
 * Configuration complète d'un export
 */
export interface ExportConfig {
  /** Type de document */
  type: DocumentType;
  
  /** Données à exporter */
  data: any[];
  
  /** Nom du fichier */
  filename?: string;
  
  /** Informations de la plateforme */
  platformInfo?: PlatformInfo;
  
  /** Configuration personnalisée (pour type 'custom') */
  customConfig?: {
    title: string;
    headers: string[];
    rows: (string | number)[][];
    columnWidths?: number[];
    summary?: SummaryItem[];
  };
}

/**
 * Résultat d'un export
 */
export interface ExportResult {
  /** Succès de l'export */
  success: boolean;
  
  /** Message de résultat */
  message: string;
  
  /** Nom du fichier généré */
  filename?: string;
  
  /** Erreur éventuelle */
  error?: Error;
}

/**
 * Props du composant ExportMenu
 */
export interface ExportMenuProps {
  /** Données à exporter */
  data: any[];
  
  /** Type d'export */
  type: 'orders' | 'notifications' | 'custom';
  
  /** Nom du fichier (optionnel) */
  filename?: string;
  
  /** Désactiver le bouton */
  disabled?: boolean;
  
  /** Informations de la plateforme */
  platformInfo?: PlatformInfo;
  
  /** Configuration personnalisée */
  customConfig?: {
    title: string;
    headers: string[];
    rows: (string | number)[][];
    columnWidths?: number[];
    summary?: SummaryItem[];
  };
}

/**
 * Props du composant QuickExportButton
 */
export interface QuickExportButtonProps extends ExportMenuProps {
  /** Variante du bouton */
  variant?: "default" | "outline" | "ghost" | "secondary";
  
  /** Taille du bouton */
  size?: "default" | "sm" | "lg" | "icon";
  
  /** Contenu personnalisé du bouton */
  children?: React.ReactNode;
}

/**
 * État du processus d'export
 */
export interface ExportState {
  /** Export en cours */
  isExporting: boolean;
  
  /** Progression (0-100) */
  progress?: number;
  
  /** Message de statut */
  statusMessage?: string;
  
  /** Erreur éventuelle */
  error?: string;
}

/**
 * Hook personnalisé pour les exports
 */
export interface UseExportReturn {
  /** État de l'export */
  state: ExportState;
  
  /** Fonction d'export */
  exportData: (config: ExportConfig) => Promise<ExportResult>;
  
  /** Réinitialiser l'état */
  reset: () => void;
}
