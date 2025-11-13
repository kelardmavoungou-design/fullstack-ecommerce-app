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
  totalAmount: string; // ex: "125000 F CFA"
  orderDate: string;   // ex: "15/09/2024"
  deliveryAddress: string;
  storeName: string;
  items?: ExportableOrderItem[];
};

function toNumericAmount(value: string): number {
  try {
    return parseInt(value.replace(/[^\d]/g, ""), 10) || 0;
  } catch {
    return 0;
  }
}

function escapeCsv(val: unknown): string {
  const s = String(val ?? "");
  // Escape quotes, wrap with quotes if needed
  if (/[",\n;]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsv(rows: (string | number)[][], delimiter = ","): string {
  return rows.map(r => r.map(c => escapeCsv(c)).join(delimiter)).join("\n");
}

function download(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportOrdersCsv(orders: ExportableOrder[], filename = "commandes.csv") {
  const headers = [
    "ID",
    "Client",
    "Email",
    "Téléphone",
    "Statut",
    "Montant (numérique)",
    "Montant (affiché)",
    "Date",
    "Boutique",
    "Adresse",
    "Articles",
  ];

  const rows: (string | number)[][] = [headers];

  orders.forEach(o => {
    const itemsStr = (o.items ?? [])
      .map(it => `${it.productName} x${it.quantity}`)
      .join(" | ");

    rows.push([
      o.id,
      o.customerName,
      o.customerEmail,
      o.customerPhone,
      o.status,
      toNumericAmount(o.totalAmount),
      o.totalAmount,
      o.orderDate,
      o.storeName,
      o.deliveryAddress,
      itemsStr,
    ]);
  });

  const content = toCsv(rows, ",");
  download(filename, content);
}
