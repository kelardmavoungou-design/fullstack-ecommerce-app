import type { PlatformInfo } from '../utils/exportPdf';

/**
 * Configuration de la plateforme pour les exports PDF
 * 
 * Modifiez ces informations pour personnaliser les documents PDF générés
 */
export const PLATFORM_CONFIG: PlatformInfo = {
  name: 'SOMBANGO',
  website: 'www.sombango.com',
  address: 'Pointe-Noire, République du Congo',
  phone: '+242 06 XXX XX XX',
  email: 'contact@sombango.com'
};

/**
 * Configuration des couleurs pour les exports PDF
 * 
 * Ces couleurs sont utilisées dans les documents PDF pour maintenir
 * l'identité visuelle de la plateforme
 */
export const PDF_COLORS = {
  primary: '#1e3a8a',      // Bleu foncé - Header, titres principaux
  secondary: '#ff6b35',    // Orange - Accents, boutons, en-têtes de tableau
  accent: '#f97316',       // Orange vif - Éléments décoratifs
  text: '#1f2937',         // Texte principal
  textLight: '#6b7280',    // Texte secondaire
  background: '#ffffff',   // Fond
  border: '#e5e7eb',       // Bordures
  tableHeader: '#ff6b35'   // En-tête de tableau
};

/**
 * Configuration des badges de statut
 * 
 * Définit les couleurs pour chaque statut de commande dans les PDFs
 */
export const STATUS_COLORS: Record<string, string> = {
  'Livrée': '#10b981',        // Vert
  'En cours': '#f59e0b',      // Jaune/Orange
  'En préparation': '#3b82f6', // Bleu
  'Expédiée': '#8b5cf6',      // Violet
  'Annulée': '#ef4444',       // Rouge
  'En attente': '#6b7280',    // Gris
  'Approuvée': '#10b981',     // Vert
  'Confirmée': '#3b82f6'      // Bleu
};

/**
 * Configuration des noms de fichiers par défaut
 */
export const DEFAULT_FILENAMES = {
  orders: 'commandes-sombango.pdf',
  invoice: 'facture-sombango.pdf',
  notifications: 'notifications-sombango.pdf',
  customReport: 'rapport-sombango.pdf'
};

/**
 * Configuration des textes pour les exports
 */
export const PDF_TEXTS = {
  fr: {
    // Titres de documents
    invoice: 'FACTURE',
    report: 'RAPPORT',
    
    // Labels
    invoiceNumber: 'Facture N°',
    reportNumber: 'Rapport N°',
    date: 'Date',
    billedTo: 'Facturé à',
    deliveryAddress: 'Adresse de livraison',
    shop: 'Boutique',
    orderStatus: 'Statut de la commande',
    
    // Tableau
    description: 'Description',
    quantity: 'QTÉ',
    price: 'Prix',
    total: 'Total',
    grandTotal: 'TOTAL GÉNÉRAL',
    
    // Résumé
    summary: 'Résumé du rapport',
    orderCount: 'Nombre de commandes',
    totalAmount: 'Montant total',
    
    // Footer
    contactInfo: 'Informations de contact',
    page: 'Page',
    
    // Notifications
    notificationHistory: 'Historique des notifications',
    notificationType: 'Type',
    message: 'Message',
    status: 'Statut',
    read: 'Lu',
    unread: 'Non lu'
  }
};

/**
 * Configuration des marges et dimensions
 */
export const PDF_LAYOUT = {
  margins: {
    top: 15,
    right: 15,
    bottom: 15,
    left: 15
  },
  headerHeight: 80,
  footerHeight: 30,
  tableRowHeight: 7,
  tableHeaderHeight: 8
};

/**
 * Fonction helper pour obtenir la configuration complète
 */
export function getPlatformConfig(): PlatformInfo {
  return PLATFORM_CONFIG;
}

/**
 * Fonction helper pour obtenir un nom de fichier avec timestamp
 */
export function getTimestampedFilename(baseFilename: string): string {
  const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const [name, ext] = baseFilename.split('.');
  return `${name}-${timestamp}.${ext}`;
}

/**
 * Fonction helper pour formater une date en français
 */
export function formatDateFR(date: Date = new Date()): string {
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

/**
 * Fonction helper pour formater un montant
 */
export function formatAmount(amount: number | string): string {
  const numAmount = typeof amount === 'string' 
    ? parseInt(amount.replace(/[^\d]/g, ''), 10) 
    : amount;
  
  return `${numAmount.toLocaleString('fr-FR')} F CFA`;
}
