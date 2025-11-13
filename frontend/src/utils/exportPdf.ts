import jsPDF from 'jspdf';

// Types pour les exports
export type ExportableOrderItem = {
  id: number | string;
  productName: string;
  quantity: number;
  price?: string;
  total?: string;
};

export type ExportableOrder = {
  id: number | string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: string;
  totalAmount: string;
  orderDate: string;
  deliveryAddress: string;
  storeName: string;
  items?: ExportableOrderItem[];
};

export type PlatformInfo = {
  name: string;
  website: string;
  address: string;
  phone: string;
  email?: string;
  logo?: string;
};

// Configuration de la plateforme par défaut
const DEFAULT_PLATFORM_INFO: PlatformInfo = {
  name: 'SOMBANGO',
  website: 'www.sombango.com',
  address: 'Pointe-Noire, Républque du Congo',
  phone: '+242 06 XXX XX XX',
  email: 'contact@sombango.com'
};

// Couleurs du thème
const COLORS = {
  primary: '#1e3a8a', // Bleu foncé
  secondary: '#ff6b35', // Orange
  accent: '#f97316',
  text: '#1f2937',
  textLight: '#6b7280',
  background: '#ffffff',
  border: '#e5e7eb',
  tableHeader: '#ff6b35'
};

// Fonction utilitaire pour convertir un montant en nombre
function toNumericAmount(value: string | number): number {
  try {
    if (typeof value === 'number') return value;
    const sanitized = value
      .replace(/\u202F|\u00A0/g, ' ')
      .replace(/[^0-9,.-\s]/g, '')
      .replace(/\s+/g, '');

    const normalized = sanitized.replace(/,/g, '.');
    const parsed = parseFloat(normalized);

    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

// Fonction pour formater un montant pour l'affichage
function formatAmount(value: string | number): string {
  const numericValue = toNumericAmount(value);
  const formatted = numericValue.toLocaleString('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  const safeFormatted = formatted.replace(/\u202F|\u00A0/g, ' ');

  return `${safeFormatted} F CFA`;
}

// Fonction pour dessiner le header avec design moderne
function drawHeader(
  doc: jsPDF,
  platformInfo: PlatformInfo,
  documentType: string,
  documentNumber: string,
  documentDate: string
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Forme géométrique décorative (triangle bleu)
  doc.setFillColor(COLORS.primary);
  doc.triangle(0, 0, 60, 0, 0, 60, 'F');
  
  // Lignes décoratives oranges
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      doc.setFillColor(COLORS.secondary);
      doc.circle(pageWidth - 25 + (i * 5), 20 + (j * 5), 1.5, 'F');
    }
  }
  
  // Nom de la plateforme et logo
  doc.setFontSize(10);
  doc.setTextColor(COLORS.primary);
  doc.setFont('helvetica', 'bold');
  doc.text(platformInfo.name.toUpperCase(), 15, 20);
  
  // Informations de contact (en haut à droite)
  doc.setFontSize(8);
  doc.setTextColor(COLORS.textLight);
  doc.setFont('helvetica', 'normal');
  doc.text(platformInfo.address, pageWidth - 15, 15, { align: 'right' });
  doc.text(platformInfo.phone, pageWidth - 15, 20, { align: 'right' });
  
  // Titre du document (INVOICE/RAPPORT/etc.)
  doc.setFontSize(32);
  doc.setTextColor(COLORS.primary);
  doc.setFont('helvetica', 'bold');
  doc.text(documentType.toUpperCase(), 15, 50);
  
  // Informations du document
  const infoStartY = 70;
  doc.setFontSize(9);
  doc.setTextColor(COLORS.text);
  doc.setFont('helvetica', 'bold');
  doc.text(`${documentType} N° :`, 15, infoStartY);
  doc.text(`Date :`, 15, infoStartY + 6);
  
  doc.setFont('helvetica', 'normal');
  doc.text(documentNumber, 50, infoStartY);
  doc.text(documentDate, 50, infoStartY + 6);
  
  return infoStartY + 15;
}

// Fonction pour dessiner le footer
function drawFooter(doc: jsPDF, platformInfo: PlatformInfo, pageNumber: number, totalPages: number) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  
  // Ligne de séparation
  doc.setDrawColor(COLORS.border);
  doc.setLineWidth(0.5);
  doc.line(15, pageHeight - 25, pageWidth - 15, pageHeight - 25);
  
  // Informations de paiement (gauche)
  doc.setFontSize(8);
  doc.setTextColor(COLORS.text);
  doc.setFont('helvetica', 'bold');
  doc.text('Informations de contact', 15, pageHeight - 18);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(COLORS.textLight);
  doc.text(platformInfo.address, 15, pageHeight - 13);
  doc.text(platformInfo.email || platformInfo.website, 15, pageHeight - 9);
  
  // Numéro de page (droite)
  doc.setFontSize(8);
  doc.setTextColor(COLORS.textLight);
  doc.text(`Page ${pageNumber} / ${totalPages}`, pageWidth - 15, pageHeight - 10, { align: 'right' });
  
  // Motif décoratif en bas
  doc.setDrawColor(COLORS.secondary);
  doc.setLineWidth(2);
  for (let i = 0; i < 15; i++) {
    const x = 15 + (i * 12);
    doc.line(x, pageHeight - 5, x + 8, pageHeight - 5);
  }
}

// Fonction pour dessiner un tableau avec style moderne
function drawTable(
  doc: jsPDF,
  headers: string[],
  rows: (string | number)[][],
  startY: number,
  columnWidths?: number[]
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const tableWidth = pageWidth - 30;
  const defaultColumnWidth = tableWidth / headers.length;
  const colWidths = columnWidths || headers.map(() => defaultColumnWidth);
  
  let currentY = startY;
  
  // Header du tableau
  doc.setFillColor(COLORS.tableHeader);
  doc.rect(15, currentY, tableWidth, 8, 'F');
  
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  
  let currentX = 15;
  headers.forEach((header, i) => {
    doc.text(header, currentX + 2, currentY + 5.5);
    currentX += colWidths[i];
  });
  
  currentY += 8;
  
  // Lignes du tableau
  doc.setTextColor(COLORS.text);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  
  rows.forEach((row, rowIndex) => {
    // Alternance de couleur de fond
    if (rowIndex % 2 === 0) {
      doc.setFillColor(249, 250, 251);
      doc.rect(15, currentY, tableWidth, 7, 'F');
    }
    
    currentX = 15;
    row.forEach((cell, colIndex) => {
      let text = String(cell);
      
      // Tronquer le texte si trop long pour éviter les débordements
      const maxWidth = colWidths[colIndex] - 4;
      const textWidth = doc.getTextWidth(text);
      
      if (textWidth > maxWidth) {
        // Réduire progressivement le texte jusqu'à ce qu'il rentre
        while (doc.getTextWidth(text + '...') > maxWidth && text.length > 0) {
          text = text.slice(0, -1);
        }
        text = text + '...';
      }
      
      doc.text(text, currentX + 2, currentY + 5);
      currentX += colWidths[colIndex];
    });
    
    currentY += 7;
    
    // Vérifier si on doit créer une nouvelle page
    if (currentY > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
      currentY = 20;
    }
  });
  
  // Bordure du tableau
  doc.setDrawColor(COLORS.border);
  doc.setLineWidth(0.3);
  doc.rect(15, startY, tableWidth, currentY - startY);
  
  return currentY + 10;
}

// Export des commandes en PDF
export function exportOrdersPdf(
  orders: ExportableOrder[],
  filename = 'commandes.pdf',
  platformInfo: PlatformInfo = DEFAULT_PLATFORM_INFO
) {
  const doc = new jsPDF();
  
  // Calculer le total général
  const totalGeneral = orders.reduce((sum, order) => {
    return sum + toNumericAmount(order.totalAmount);
  }, 0);
  
  // Header
  const contentStartY = drawHeader(
    doc,
    platformInfo,
    'RAPPORT',
    `RP-${Date.now().toString().slice(-6)}`,
    new Date().toLocaleDateString('fr-FR')
  );
  
  // Informations récapitulatives
  doc.setFillColor(245, 247, 250);
  doc.roundedRect(15, contentStartY, doc.internal.pageSize.getWidth() - 30, 25, 3, 3, 'F');
  
  doc.setFontSize(10);
  doc.setTextColor(COLORS.text);
  doc.setFont('helvetica', 'bold');
  doc.text('Résumé du rapport', 20, contentStartY + 8);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Nombre de commandes : ${orders.length}`, 20, contentStartY + 15);
  doc.text(`Montant total : ${formatAmount(totalGeneral)}`, 20, contentStartY + 21);
  
  // Tableau des commandes
  const tableStartY = contentStartY + 35;
  const headers = ['N°', 'Client', 'Boutique', 'Statut', 'Date', 'Montant'];
  const columnWidths = [15, 35, 35, 25, 25, 45];
  
  const rows = orders.map(order => [
    order.id,
    order.customerName,
    order.storeName,
    order.status,
    order.orderDate,
    formatAmount(order.totalAmount)
  ]);
  
  const afterTableY = drawTable(doc, headers, rows, tableStartY, columnWidths);
  
  // Total
  doc.setFillColor(COLORS.primary);
  doc.rect(15, afterTableY, doc.internal.pageSize.getWidth() - 30, 10, 'F');
  
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL GÉNÉRAL', 20, afterTableY + 7);
  doc.text(
    formatAmount(totalGeneral),
    doc.internal.pageSize.getWidth() - 20,
    afterTableY + 7,
    { align: 'right' }
  );
  
  // Footer
  drawFooter(doc, platformInfo, 1, 1);
  
  // Télécharger le PDF
  doc.save(filename);
}

// Export d'une facture individuelle
export function exportInvoicePdf(
  order: ExportableOrder,
  filename?: string,
  platformInfo: PlatformInfo = DEFAULT_PLATFORM_INFO
) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Header
  const contentStartY = drawHeader(
    doc,
    platformInfo,
    'FACTURE',
    `#${order.id}`,
    order.orderDate
  );
  
  // Informations client (encadré)
  doc.setFillColor(245, 247, 250);
  doc.roundedRect(pageWidth - 80, contentStartY, 65, 30, 3, 3, 'F');
  
  doc.setFontSize(9);
  doc.setTextColor(COLORS.text);
  doc.setFont('helvetica', 'bold');
  doc.text('Facturé à :', pageWidth - 75, contentStartY + 8);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(order.customerName, pageWidth - 75, contentStartY + 14);
  doc.text(order.customerEmail, pageWidth - 75, contentStartY + 19);
  doc.text(order.customerPhone, pageWidth - 75, contentStartY + 24);
  
  // Informations de livraison
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Adresse de livraison :', 15, contentStartY + 8);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const addressLines = doc.splitTextToSize(order.deliveryAddress, 80);
  doc.text(addressLines, 15, contentStartY + 14);
  
  // Boutique
  doc.setFont('helvetica', 'bold');
  doc.text('Boutique :', 15, contentStartY + 24);
  doc.setFont('helvetica', 'normal');
  doc.text(order.storeName, 35, contentStartY + 24);
  
  // Tableau des articles
  const tableStartY = contentStartY + 40;
  const headers = ['Description', 'QTÉ', 'Prix', 'Total'];
  const columnWidths = [100, 25, 30, 25];
  
  const rows = (order.items || []).map(item => [
    item.productName,
    item.quantity,
    item.price ? formatAmount(item.price) : '-',
    item.total ? formatAmount(item.total) : '-'
  ]);
  
  const afterTableY = drawTable(doc, headers, rows, tableStartY, columnWidths);
  
  // Total
  doc.setFillColor(COLORS.primary);
  doc.rect(15, afterTableY, pageWidth - 30, 12, 'F');
  
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL', 20, afterTableY + 8);
  doc.text(formatAmount(order.totalAmount), pageWidth - 20, afterTableY + 8, { align: 'right' });
  
  // Statut de la commande
  const statusY = afterTableY + 20;
  doc.setFontSize(9);
  doc.setTextColor(COLORS.text);
  doc.setFont('helvetica', 'bold');
  doc.text('Statut de la commande :', 15, statusY);
  
  // Badge de statut
  const statusColors: Record<string, string> = {
    'Livrée': '#10b981',
    'En cours': '#f59e0b',
    'Annulée': '#ef4444',
    'En attente': '#6b7280'
  };
  
  const statusColor = statusColors[order.status] || '#6b7280';
  doc.setFillColor(statusColor);
  doc.roundedRect(65, statusY - 5, 35, 8, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(order.status, 82.5, statusY + 1, { align: 'center' });
  
  // Footer
  drawFooter(doc, platformInfo, 1, 1);
  
  // Télécharger le PDF
  const pdfFilename = filename || `facture-${order.id}.pdf`;
  doc.save(pdfFilename);
}

// Export d'un rapport de notifications
export function exportNotificationsPdf(
  notifications: any[],
  filename = 'notifications.pdf',
  platformInfo: PlatformInfo = DEFAULT_PLATFORM_INFO
) {
  const doc = new jsPDF();
  
  // Header
  const contentStartY = drawHeader(
    doc,
    platformInfo,
    'RAPPORT',
    `NT-${Date.now().toString().slice(-6)}`,
    new Date().toLocaleDateString('fr-FR')
  );
  
  // Titre de section
  doc.setFontSize(12);
  doc.setTextColor(COLORS.primary);
  doc.setFont('helvetica', 'bold');
  doc.text('Historique des notifications', 15, contentStartY);
  
  // Tableau des notifications
  const tableStartY = contentStartY + 10;
  const headers = ['Date', 'Type', 'Message', 'Statut'];
  const columnWidths = [30, 35, 85, 30];
  
  const rows = notifications.map(notif => [
    notif.date || notif.createdAt || '-',
    notif.type || '-',
    notif.message || notif.title || '-',
    notif.read ? 'Lu' : 'Non lu'
  ]);
  
  drawTable(doc, headers, rows, tableStartY, columnWidths);
  
  // Footer
  drawFooter(doc, platformInfo, 1, 1);
  
  // Télécharger le PDF
  doc.save(filename);
}

// Export d'un rapport personnalisé
export function exportCustomReportPdf(
  title: string,
  data: { headers: string[]; rows: (string | number)[][]; columnWidths?: number[] },
  summary?: { label: string; value: string }[],
  filename = 'rapport.pdf',
  platformInfo: PlatformInfo = DEFAULT_PLATFORM_INFO
) {
  const doc = new jsPDF();
  
  // Header
  const contentStartY = drawHeader(
    doc,
    platformInfo,
    'RAPPORT',
    `RP-${Date.now().toString().slice(-6)}`,
    new Date().toLocaleDateString('fr-FR')
  );
  
  // Titre personnalisé
  doc.setFontSize(12);
  doc.setTextColor(COLORS.primary);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 15, contentStartY);
  
  let currentY = contentStartY + 10;
  
  // Résumé si fourni
  if (summary && summary.length > 0) {
    doc.setFillColor(245, 247, 250);
    const summaryHeight = 10 + (summary.length * 6);
    doc.roundedRect(15, currentY, doc.internal.pageSize.getWidth() - 30, summaryHeight, 3, 3, 'F');
    
    doc.setFontSize(9);
    doc.setTextColor(COLORS.text);
    doc.setFont('helvetica', 'normal');
    
    summary.forEach((item, index) => {
      doc.setFont('helvetica', 'bold');
      doc.text(`${item.label} :`, 20, currentY + 8 + (index * 6));
      doc.setFont('helvetica', 'normal');
      doc.text(item.value, 80, currentY + 8 + (index * 6));
    });
    
    currentY += summaryHeight + 10;
  }
  
  // Tableau
  drawTable(doc, data.headers, data.rows, currentY, data.columnWidths);
  
  // Footer
  drawFooter(doc, platformInfo, 1, 1);
  
  // Télécharger le PDF
  doc.save(filename);
}
