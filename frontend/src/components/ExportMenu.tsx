import { useState } from "react";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Download, FileText, FileSpreadsheet, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { 
  exportOrdersPdf, 
  exportInvoicePdf, 
  exportNotificationsPdf,
  exportCustomReportPdf,
  type ExportableOrder,
  type PlatformInfo 
} from "../utils/exportPdf";

interface ExportMenuProps {
  data: any[];
  type: 'orders' | 'notifications' | 'custom';
  filename?: string;
  disabled?: boolean;
  platformInfo?: PlatformInfo;
  customConfig?: {
    title: string;
    headers: string[];
    rows: (string | number)[][];
    columnWidths?: number[];
    summary?: { label: string; value: string }[];
  };
}

export function ExportMenu({ 
  data, 
  type, 
  filename, 
  disabled = false,
  platformInfo,
  customConfig 
}: ExportMenuProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExportPdf = async () => {
    if (!data || data.length === 0) {
      toast.error("Aucune donnée à exporter");
      return;
    }

    setIsExporting(true);
    try {
      switch (type) {
        case 'orders':
          exportOrdersPdf(
            data as ExportableOrder[], 
            filename || 'commandes-sombango.pdf',
            platformInfo
          );
          break;
        case 'notifications':
          exportNotificationsPdf(
            data,
            filename || 'notifications-sombango.pdf',
            platformInfo
          );
          break;
        case 'custom':
          if (customConfig) {
            exportCustomReportPdf(
              customConfig.title,
              {
                headers: customConfig.headers,
                rows: customConfig.rows,
                columnWidths: customConfig.columnWidths
              },
              customConfig.summary,
              filename || 'rapport-sombango.pdf',
              platformInfo
            );
          }
          break;
      }
      toast.success("Export PDF réussi !");
    } catch (error) {
      console.error("Erreur lors de l'export PDF:", error);
      toast.error("Erreur lors de l'export PDF");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportSingleInvoice = async (order: ExportableOrder) => {
    setIsExporting(true);
    try {
      exportInvoicePdf(order, undefined, platformInfo);
      toast.success("Facture PDF générée !");
    } catch (error) {
      console.error("Erreur lors de la génération de la facture:", error);
      toast.error("Erreur lors de la génération de la facture");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled || isExporting || data.length === 0}
          className="gap-2"
        >
          {isExporting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Export en cours...</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              <span>Exporter</span>
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Format d'export</DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        <DropdownMenuItem onClick={handleExportPdf} className="gap-2">
          <FileText className="h-4 w-4" />
          <div className="flex flex-col">
            <span>Export PDF</span>
            <span className="text-xs text-muted-foreground">
              Document professionnel
            </span>
          </div>
        </DropdownMenuItem>

        {type === 'orders' && data.length === 1 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => handleExportSingleInvoice(data[0] as ExportableOrder)}
              className="gap-2"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <div className="flex flex-col">
                <span>Facture individuelle</span>
                <span className="text-xs text-muted-foreground">
                  Détails de la commande
                </span>
              </div>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Composant simplifié pour un export direct sans menu
interface QuickExportButtonProps {
  data: any[];
  type: 'orders' | 'notifications' | 'custom';
  filename?: string;
  disabled?: boolean;
  platformInfo?: PlatformInfo;
  customConfig?: {
    title: string;
    headers: string[];
    rows: (string | number)[][];
    columnWidths?: number[];
    summary?: { label: string; value: string }[];
  };
  variant?: "default" | "outline" | "ghost" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
  children?: React.ReactNode;
}

export function QuickExportButton({ 
  data, 
  type, 
  filename, 
  disabled = false,
  platformInfo,
  customConfig,
  variant = "outline",
  size = "default",
  children
}: QuickExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (!data || data.length === 0) {
      toast.error("Aucune donnée à exporter");
      return;
    }

    setIsExporting(true);
    try {
      switch (type) {
        case 'orders':
          exportOrdersPdf(
            data as ExportableOrder[], 
            filename || 'commandes-sombango.pdf',
            platformInfo
          );
          break;
        case 'notifications':
          exportNotificationsPdf(
            data,
            filename || 'notifications-sombango.pdf',
            platformInfo
          );
          break;
        case 'custom':
          if (customConfig) {
            exportCustomReportPdf(
              customConfig.title,
              {
                headers: customConfig.headers,
                rows: customConfig.rows,
                columnWidths: customConfig.columnWidths
              },
              customConfig.summary,
              filename || 'rapport-sombango.pdf',
              platformInfo
            );
          }
          break;
      }
      toast.success("Export PDF réussi !");
    } catch (error) {
      console.error("Erreur lors de l'export PDF:", error);
      toast.error("Erreur lors de l'export PDF");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleExport}
      disabled={disabled || isExporting || data.length === 0}
      className="gap-2"
    >
      {isExporting ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Export...</span>
        </>
      ) : (
        <>
          {children || (
            <>
              <Download className="h-4 w-4" />
              <span>Exporter PDF</span>
            </>
          )}
        </>
      )}
    </Button>
  );
}
