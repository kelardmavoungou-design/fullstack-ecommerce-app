import { useState, useEffect, useMemo } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { toast } from "sonner";
import sellerService from "../services/sellerService";
import {
  Search,
  ShoppingCart,
  Eye,
  Filter,
  Package,
  CheckCircle,
  XCircle,
  Clock,
  MapPin,
  Download,
  RefreshCw,
  ChevronDown,
  AlertTriangle,
  TrendingUp,
  DollarSign,
  FileText,
  Edit,
  FilterX,
  Truck,
  User,
  Phone,
  X
} from "lucide-react";
import { exportOrdersPdf } from "../utils/exportPdf";

interface Order {
  id: number;
  uniqueKey?: string; // Clé unique pour éviter les doublons React
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: 'En attente' | 'Approuvée' | 'En cours' | 'Confirmée' | 'En préparation' | 'Expédiée' | 'Livrée' | 'Annulée';
  totalAmount: string;
  orderDate: string;
  deliveryAddress: string;
  storeName: string;
  items: OrderItem[];
}

interface DeliveryApprovalRequest {
  id: number;
  deliveryId: number;
  orderId: number;
  shopId: number;
  shopName: string;
  deliveryPersonName: string;
  deliveryPersonPhone: string;
  orderTotal: string;
  customerName: string;
  deliveryAddress: string;
  requestedAt: string;
  productCount: number;
  status: 'pending' | 'approved' | 'rejected';
}

interface OrderItem {
  id: number;
  productName: string;
  quantity: number;
  price: string;
  total: string;
}

// Utilitaire local pour parser les dates fr "dd/mm/yyyy"
function parseFRDate(dateStr: string | undefined | null): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split("/");
  if (parts.length !== 3) return null;
  const [d, m, y] = parts.map(Number);
  if (!d || !m || !y) return null;
  const dt = new Date(y, m - 1, d);
  return isNaN(dt.getTime()) ? null : dt;
}

// Hook de debounce générique
function useDebouncedValue<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function OrderManagement() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState("orders");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("Tous les statuts");
  const [selectedStore, setSelectedStore] = useState("all");
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [dateRange, setDateRange] = useState("all");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [approvalRequests, setApprovalRequests] = useState<DeliveryApprovalRequest[]>([]);
  const [loadingApprovals, setLoadingApprovals] = useState(false);
  const [processingApprovalId, setProcessingApprovalId] = useState<number | null>(null);
  
  // États pour la confirmation et la saisie du mot de passe
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [password, setPassword] = useState("");
  const [pendingApproval, setPendingApproval] = useState<{
    deliveryId: number;
    shopId: number;
    shopName: string;
  } | null>(null);

  // Fonction helper pour formater les montants sans ".00" pour les entiers
  const formatAmountHelper = (amount: number) => {
    const formatted = amount % 1 === 0 
      ? amount.toLocaleString('fr-FR', { maximumFractionDigits: 0 })
      : amount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return formatted + ' F CFA';
  };

  // Debounce de la recherche
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  useEffect(() => {
    if (debouncedSearch !== searchQuery) {
      setSearchQuery(debouncedSearch);
    }
  }, [debouncedSearch, searchQuery]);

  // Boutiques uniques dérivées des commandes (pour alimenter le filtre boutique)
  const uniqueStores = useMemo(() => {
    const names = new Set<string>();
    orders.forEach(o => { if (o.storeName) names.add(o.storeName); });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [orders]);

  // Fetch orders when component mounts
  useEffect(() => {
    fetchOrders();
  }, []);

  // Fetch orders from backend
  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      // Get all shops for the current seller
      const shopsResponse = await sellerService.getShops();
      if (!shopsResponse.success) {
        throw new Error(shopsResponse.error);
      }

      const shops = shopsResponse.data || [];
      const allOrders: Order[] = [];

      // Fetch orders from all shops
      for (const shop of shops) {
        try {
          const ordersResponse = await sellerService.getOrders(shop.id.toString());
          if (ordersResponse.success && ordersResponse.data) {
            const orders = ordersResponse.data.orders || [];

            // Transform backend orders to frontend format
            const transformedOrders = await Promise.all(orders.map(async (order: any) => {
              console.log(`🔄 Transformation de la commande ${order.id}:`, {
                hasItems: !!order.items,
                itemsCount: order.items?.length || 0,
                items: order.items || 'AUCUN ITEM'
              });

              let orderItems = order.items || [];
              
              // Si les items manquent, essayer de les récupérer via l'API
              if (!order.items || order.items.length === 0) {
                console.log(`⚠️ Aucun item trouvé pour la commande ${order.id}, tentative de récupération...`);
                try {
                  // Utiliser l'orderService pour récupérer les détails complets
                  const orderService = (await import('../services/orderService')).default;
                  const orderDetails = await orderService.getOrderById(order.id.toString());
                  
                  if (orderDetails.success && orderDetails.data?.items) {
                    orderItems = orderDetails.data.items;
                    console.log(`✅ Items récupérés pour la commande ${order.id}:`, orderItems);
                  } else {
                    console.log(`❌ Impossible de récupérer les items pour la commande ${order.id}`);
                    // Créer un item factice pour éviter une liste vide
                    orderItems = [{
                      id: 1,
                      name: `Produit de la commande ${order.id}`,
                      quantity: 1,
                      price: order.total || 0,
                      product_id: 0
                    }];
                  }
                } catch (error) {
                  console.error(`❌ Erreur lors de la récupération des items pour la commande ${order.id}:`, error);
                  // Créer un item factice en cas d'erreur
                  orderItems = [{
                    id: 1,
                    name: `Produit de la commande ${order.id}`,
                    quantity: 1,
                    price: order.total || 0,
                    product_id: 0
                  }];
                }
              }

              // ✅ Utiliser shop_subtotal pour afficher UNIQUEMENT le prix des produits (sans commission)
              const displayTotal = order.shop_subtotal !== undefined ? order.shop_subtotal : order.total;
              
              // Log pour debug
              if (order.is_multi_shop) {
                console.log(`📦 Commande #${order.id} (multi-boutiques):`, {
                  totalOriginal: order.total,
                  shopTotal: order.shop_total,
                  shopSubtotal: order.shop_subtotal,
                  displayTotal: displayTotal,
                  note: 'Affichage du sous-total SANS commission'
                });
              }
              
              return {
                id: order.id,
                uniqueKey: `${shop.id}-${order.id}`, // Clé unique combinant shop_id et order_id
                customerName: order.buyer_name || `Client ${order.id}`,
                customerEmail: order.buyer_email || 'email@nonfourni.com',
                customerPhone: order.buyer_phone || '+225 01 02 03 04 05',
                status: mapStatusToFrench(order.status || 'pending') as Order['status'],
                totalAmount: formatAmountHelper(Number(displayTotal) || 0), // ✅ Prix des produits uniquement (sans commission)
                orderDate: new Date(order.created_at || order.createdAt).toLocaleDateString('fr-FR'),
                deliveryAddress: order.shipping_address || 'Adresse non spécifiée',
                storeName: shop.name || `Boutique ${shop.id}`,
                items: orderItems.map((item: any, index: number) => ({
                  id: item.id || index + 1,
                  productName: item.name || `Produit ${index + 1}`,
                  quantity: item.quantity || 1,
                  price: formatAmountHelper(Number(item.price) || 0),
                  total: formatAmountHelper((Number(item.price) || 0) * (item.quantity || 1)),
                  image: item.image || '/img/produits/default.jpg' // Ajouter une image par défaut
                }))
              };
            }));

            allOrders.push(...transformedOrders);
          }
        } catch (error) {
          console.warn(`Error fetching orders for shop ${shop.id}:`, error);
        }
      }

      setOrders(allOrders);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Erreur lors du chargement des commandes');

      // Fallback to mock data if API fails
      const mockOrders: Order[] = [
        {
          id: 1,
          customerName: "Marie Kouadio",
          customerEmail: "marie.kouadio@email.com",
          customerPhone: "+225 01 02 03 04 05",
          status: "Livrée",
          totalAmount: "125000 F CFA",
          orderDate: "15/09/2024",
          deliveryAddress: "Pointe-Noire, Loandjili",
          storeName: "Zoo Market",
          items: [
            {
              id: 1,
              productName: "iPhone 14 Pro",
              quantity: 1,
              price: "750000 F CFA",
              total: "750000 F CFA"
            }
          ]
        },
        {
          id: 2,
          customerName: "Jean-Baptiste",
          customerEmail: "jean.baptiste@email.com",
          customerPhone: "+225 05 06 07 08 09",
          status: "En attente",
          totalAmount: "89000 F CFA",
          orderDate: "16/09/2024",
          deliveryAddress: "Pointe-Noire, Centre-ville",
          storeName: "SuperSonic",
          items: [
            {
              id: 1,
              productName: "Casque Bluetooth",
              quantity: 2,
              price: "44500 F CFA",
              total: "89000 F CFA"
            }
          ]
        }
      ];
      setOrders(mockOrders);
    } finally {
      setIsLoading(false);
    }
  };

  // Charger les demandes d'approbation en attente
  const fetchApprovalRequests = async () => {
    setLoadingApprovals(true);
    try {
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      console.log('📤 Chargement des demandes d\'approbation...');
      console.log('🔑 Token:', token ? 'Présent' : 'Absent');
      
      const response = await fetch('http://localhost:4000/api/seller/approvals/approval-requests', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('📡 Réponse API:', response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Erreur API:', errorText);
        throw new Error(`Erreur ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Demandes reçues:', data);
      setApprovalRequests(data.requests || []);
    } catch (error) {
      console.error('Erreur lors du chargement des demandes d\'approbation:', error);
      toast.error('Impossible de charger les demandes d\'approbation', {
        description: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    } finally {
      setLoadingApprovals(false);
    }
  };

  // Afficher la boîte de dialogue de confirmation
  const handleApproveRequest = (deliveryId: number, shopId: number, shopName: string) => {
    setPendingApproval({ deliveryId, shopId, shopName });
    setShowConfirmDialog(true);
  };

  // Gérer la confirmation Oui/Non
  const handleConfirmApproval = (confirmed: boolean) => {
    setShowConfirmDialog(false);
    if (confirmed) {
      // Ouvrir la boîte de dialogue pour le mot de passe
      setShowPasswordDialog(true);
    } else {
      // Annuler
      setPendingApproval(null);
    }
  };

  // Vérifier le mot de passe et approuver
  const handlePasswordSubmit = async () => {
    if (!password.trim()) {
      toast.error('Mot de passe requis', {
        description: 'Veuillez entrer votre mot de passe pour continuer.'
      });
      return;
    }

    if (!pendingApproval) return;

    setProcessingApprovalId(pendingApproval.deliveryId);
    try {
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      
      // Vérifier le mot de passe
      const verifyResponse = await fetch('http://localhost:4000/api/seller/verify-password', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password })
      });

      if (!verifyResponse.ok) {
        const errorData = await verifyResponse.json();
        throw new Error(errorData.message || 'Mot de passe incorrect');
      }

      // Mot de passe correct, procéder à l'approbation
      console.log(`✅ Approbation de la récupération - Livraison: ${pendingApproval.deliveryId}, Boutique: ${pendingApproval.shopId}`);
      
      const response = await fetch('http://localhost:4000/api/seller/approvals/approve-pickup', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          deliveryId: pendingApproval.deliveryId, 
          shopId: pendingApproval.shopId 
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur lors de l\'approbation');
      }

      const data = await response.json();
      console.log('✅ Approbation réussie:', data);
      
      toast.success('Demande approuvée !', {
        description: `Le livreur peut maintenant récupérer les produits de votre boutique "${pendingApproval.shopName}".`
      });

      // Fermer la boîte de dialogue et réinitialiser
      setShowPasswordDialog(false);
      setPassword("");
      setPendingApproval(null);

      // Recharger les demandes
      await fetchApprovalRequests();
    } catch (error: any) {
      console.error('❌ Erreur:', error);
      toast.error('Erreur', {
        description: error.message || 'Impossible d\'approuver la demande'
      });
    } finally {
      setProcessingApprovalId(null);
    }
  };

  // Rejeter une demande de récupération
  const handleRejectRequest = async (deliveryId: number, shopId: number, shopName: string) => {
    setProcessingApprovalId(deliveryId);
    try {
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      console.log(`❌ Refus de la récupération - Livraison: ${deliveryId}, Boutique: ${shopId}`);
      
      const response = await fetch('http://localhost:4000/api/seller/approvals/reject-pickup', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ deliveryId, shopId, reason: 'Produits non disponibles' })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur lors du rejet');
      }

      console.log('✅ Refus enregistré');
      
      toast.success('Demande rejetée', {
        description: `Le livreur a été notifié du refus pour votre boutique "${shopName}".`
      });

      // Recharger les demandes
      await fetchApprovalRequests();
    } catch (error: any) {
      console.error('❌ Erreur lors du rejet:', error);
      toast.error('Erreur', {
        description: error.message || 'Impossible de rejeter la demande'
      });
    } finally {
      setProcessingApprovalId(null);
    }
  };

  // Charger les demandes quand on passe sur l'onglet Analytics
  useEffect(() => {
    if (activeTab === 'analytics') {
      fetchApprovalRequests();
    }
  }, [activeTab]);

  // Map backend status to French
  const mapStatusToFrench = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return 'En attente';
      case 'approved':
        return 'Approuvée';
      case 'in_progress':
        return 'En cours';
      case 'confirmed':
        return 'Confirmée';
      case 'preparing':
      case 'preparation':
        return 'En préparation';
      case 'shipped':
      case 'sent':
        return 'Expédiée';
      case 'delivered':
        return 'Livrée';
      case 'cancelled':
        return 'Annulée';
      default:
        return 'En attente';
    }
  };

  const handleOrderAction = (orderId: number, action: 'view' | 'update' | 'cancel') => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    switch (action) {
      case 'view':
        toast.info(`Consultation de la commande #${order.id}`);
        break;
      case 'update':
        toast.info(`Mise à jour du statut de la commande #${order.id}`);
        break;
      case 'cancel':
        if (window.confirm(`Êtes-vous sûr de vouloir annuler la commande #${order.id} ?`)) {
          toast.success(`Commande #${order.id} annulée`);
        }
        break;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'En attente':
        return (
          <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
            <Clock className="h-3 w-3 mr-1" />
            En attente
          </Badge>
        );
      case 'Approuvée':
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
            <CheckCircle className="h-3 w-3 mr-1" />
            Approuvée
          </Badge>
        );
      case 'En cours':
        return (
          <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
            <Clock className="h-3 w-3 mr-1" />
            En cours
          </Badge>
        );
      case 'Confirmée':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Confirmée</Badge>;
      case 'En préparation':
        return <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-100">En préparation</Badge>;
      case 'Expédiée':
        return <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100">Expédiée</Badge>;
      case 'Livrée':
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
            <CheckCircle className="h-3 w-3 mr-1" />
            Livrée
          </Badge>
        );
      case 'Annulée':
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
            <XCircle className="h-3 w-3 mr-1" />
            Annulée
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const filteredOrders = useMemo(() => {
    const base = orders.filter(order => {
      const matchesSearch = order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            order.customerEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            order.id.toString().includes(searchQuery);
      const matchesStatus = selectedStatus === "Tous les statuts" || order.status === selectedStatus;
      const matchesStore = selectedStore === "all" || order.storeName === selectedStore;
      const matchesDate = (() => {
        if (dateRange === 'all') return true;
        const dt = parseFRDate(order.orderDate);
        if (!dt) return false;
        const now = new Date();
        const oneDay = 24 * 60 * 60 * 1000;
        if (dateRange === 'today') return dt.toDateString() === now.toDateString();
        if (dateRange === 'week') return now.getTime() - dt.getTime() <= 7 * oneDay;
        if (dateRange === 'month') return now.getTime() - dt.getTime() <= 30 * oneDay;
        if (dateRange === 'quarter') return now.getTime() - dt.getTime() <= 90 * oneDay;
        return true;
      })();

      return matchesSearch && matchesStatus && matchesStore && matchesDate;
    });

    const sorted = [...base].sort((a, b) => {
      let aVal: number | string = '';
      let bVal: number | string = '';

      if (sortBy === 'date') {
        aVal = parseFRDate(a.orderDate)?.getTime() || 0;
        bVal = parseFRDate(b.orderDate)?.getTime() || 0;
      } else if (sortBy === 'amount') {
        const parse = (s: string) => parseInt(String(s).replace(/[^\d]/g, ''), 10) || 0;
        aVal = parse(a.totalAmount);
        bVal = parse(b.totalAmount);
      } else if (sortBy === 'status') {
        aVal = a.status;
        bVal = b.status;
      } else if (sortBy === 'customer') {
        aVal = a.customerName.toLowerCase();
        bVal = b.customerName.toLowerCase();
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [orders, searchQuery, selectedStatus, selectedStore, dateRange, sortBy, sortOrder]);

  // KPI stables: croissance vs 30 derniers jours par rapport aux 30 jours précédents
  const { ordersGrowthPct, revenueGrowthPct } = useMemo(() => {
    const now = new Date();
    const msDay = 24 * 60 * 60 * 1000;
    const startCurrent = new Date(now.getTime() - 30 * msDay);
    const startPrevious = new Date(now.getTime() - 60 * msDay);

    const inRange = (dt: Date | null, from: Date, to?: Date) =>
      dt ? dt.getTime() >= from.getTime() && (!to || dt.getTime() < to.getTime()) : false;

    // Compter commandes par période
    let currentCount = 0;
    let previousCount = 0;
    let currentRevenue = 0;
    let previousRevenue = 0;

    orders.forEach((o: any) => {
      const dt = parseFRDate(o.orderDate);
      const amount = (() => {
        try {
          return parseInt(String(o.totalAmount).replace(/[^\d]/g, ""), 10) || 0;
        } catch {
          return 0;
        }
      })();

      if (inRange(dt, startCurrent)) {
        currentCount += 1;
        currentRevenue += amount;
      } else if (inRange(dt, startPrevious, startCurrent)) {
        previousCount += 1;
        previousRevenue += amount;
      }
    });

    const growth = (curr: number, prev: number) => {
      if (prev <= 0) return curr > 0 ? 100 : 0;
      return Math.round(((curr - prev) / prev) * 100);
    };

    return {
      ordersGrowthPct: growth(currentCount, previousCount),
      revenueGrowthPct: growth(currentRevenue, previousRevenue),
    };
  }, [orders]);

  // Export PDF des commandes filtrées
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

  // Calcul des métriques avec données réelles
  const totalOrders = useMemo(() => orders.length, [orders]);
  const deliveredOrders = useMemo(() => orders.filter(order => order.status === 'Livrée').length, [orders]);

  // Calcul sécurisé du revenu total
  const totalRevenue = useMemo(() => orders.reduce((sum, order) => {
    try {
      const amount = parseInt(order.totalAmount.replace(/[^\d]/g, '')) || 0;
      return sum + amount;
    } catch (error) {
      console.warn(`Erreur de parsing du montant: ${order.totalAmount}`);
      return sum;
    }
  }, 0), [orders]);

  // Métriques par statut avec données réelles
  const pendingOrders = useMemo(() => orders.filter(order => order.status === 'En attente').length, [orders]);
  const shippedOrders = useMemo(() => orders.filter(order => order.status === 'Expédiée').length, [orders]);
  const deliveredOrdersCount = useMemo(() => orders.filter(order => order.status === 'Livrée').length, [orders]);
  const preparingOrders = useMemo(() => orders.filter(order => order.status === 'En préparation').length, [orders]);
  const cancelledOrders = useMemo(() => orders.filter(order => order.status === 'Annulée').length, [orders]);

  // Taux de livraison réel
  const deliveryRate = useMemo(() => totalOrders > 0 ? Math.round((deliveredOrders / totalOrders) * 100) : 0, [deliveredOrders, totalOrders]);

  // Compteur de filtres actifs
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim()) count += 1;
    if (selectedStatus !== 'Tous les statuts') count += 1;
    if (selectedStore !== 'all') count += 1;
    if (dateRange !== 'all') count += 1;
    return count;
  }, [searchQuery, selectedStatus, selectedStore, dateRange]);

  // Formatage des montants
  const formatAmount = (amount: number) => {
    // Supprimer les décimales si c'est un nombre entier
    const formatted = amount % 1 === 0 
      ? amount.toLocaleString('fr-FR', { maximumFractionDigits: 0 })
      : amount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return formatted + ' F CFA';
  };

  const renderOrdersList = () => {
    if (viewMode === "cards") {
      return (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <Card key={order.uniqueKey || order.id} className="bg-white border border-gray-200 hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <ShoppingCart className="h-5 w-5 text-orange-500" />
                      <span className="font-semibold text-gray-900">#{order.id}</span>
                    </div>
                    {getStatusBadge(order.status)}
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-gray-900">{order.totalAmount}</p>
                    <p className="text-sm text-gray-500">{order.orderDate}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-gray-500">Client</p>
                    <p className="font-medium text-gray-900">{order.customerName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-medium text-gray-900">{order.customerEmail}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Téléphone</p>
                    <p className="font-medium text-gray-900">Numéro masqué</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Boutique</p>
                    <p className="font-medium text-gray-900">{order.storeName}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <MapPin className="h-4 w-4" />
                    <span>{order.deliveryAddress}</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-gray-300 text-gray-700 hover:bg-gray-50"
                      onClick={() => {
                        setSelectedOrder(order);
                        setShowOrderDetails(true);
                      }}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      Voir
                    </Button>
                    {order.status !== 'Annulée' && order.status !== 'Livrée' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-orange-300 text-orange-600 hover:bg-orange-50"
                        onClick={() => handleOrderAction(order.id, 'cancel')}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Annuler
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      );
    }

    return (
      <Card className="bg-white border border-gray-200">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold text-gray-900">Commande</TableHead>
                <TableHead className="font-semibold text-gray-900">Client</TableHead>
                <TableHead className="font-semibold text-gray-900">Montant</TableHead>
                <TableHead className="font-semibold text-gray-900">Statut</TableHead>
                <TableHead className="font-semibold text-gray-900">Date</TableHead>
                <TableHead className="font-semibold text-gray-900">Boutique</TableHead>
                <TableHead className="font-semibold text-gray-900 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrders.map((order) => (
                <TableRow key={order.uniqueKey || order.id} className="hover:bg-gray-50">
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <ShoppingCart className="h-4 w-4 text-orange-500" />
                      <span className="font-medium text-gray-900">#{order.id}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium text-gray-900">{order.customerName}</p>
                      <p className="text-sm text-gray-500">{order.customerEmail}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-semibold text-gray-900">{order.totalAmount}</span>
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(order.status)}
                  </TableCell>
                  <TableCell>
                    <span className="text-gray-900">{order.orderDate}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-gray-900">{order.storeName}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-gray-300 text-gray-700 hover:bg-gray-50"
                        onClick={() => {
                          setSelectedOrder(order);
                          setShowOrderDetails(true);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {order.status !== 'Annulée' && order.status !== 'Livrée' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-orange-300 text-orange-600 hover:bg-orange-50"
                          onClick={() => handleOrderAction(order.id, 'cancel')}
                        >
                          <X className="h-4 w-4" />
                          Annuler
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  };

  const renderAnalytics = () => {
    // Calcul sécurisé des statistiques par statut
    const calculateRevenue = (statusFilter: (order: Order) => boolean) => {
      return orders
        .filter(statusFilter)
        .reduce((sum, order) => {
          try {
            const amount = parseInt(order.totalAmount.replace(/[^\d]/g, '')) || 0;
            return sum + amount;
          } catch (error) {
            console.warn(`Erreur de parsing du montant: ${order.totalAmount}`);
            return sum;
          }
        }, 0);
    };

    const deliveredRevenue = calculateRevenue(order => order.status === 'Livrée');
    const inProgressRevenue = calculateRevenue(order =>
      order.status === 'En préparation' || order.status === 'Expédiée'
    );
    const cancelledRevenue = calculateRevenue(order => order.status === 'Annulée');

    const inProgressCount = preparingOrders + shippedOrders;
    const cancelledCount = cancelledOrders;

    return null;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header moderne style Amazon */}
      <div className="bg-white border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Gestion des commandes</h1>
              <p className="text-sm text-gray-600 mt-1">Suivez et gérez toutes vos commandes clients</p>
              {isRefreshing && (
                <div className="mt-2 flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-500"></div>
                  <span className="text-sm text-orange-600">Actualisation des données...</span>
                </div>
              )}
            </div>
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
                onClick={() => {
                  setIsRefreshing(true);
                  fetchOrders().finally(() => setIsRefreshing(false));
                }}
                disabled={isLoading || isRefreshing}
              >
                {(isLoading || isRefreshing) ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-500"></div>
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                <span>{isRefreshing ? 'Actualisation...' : 'Actualiser'}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
                onClick={handleExport}
                disabled={isLoading || isRefreshing || filteredOrders.length === 0}
              >
                <Download className="h-4 w-4" />
                <span>Exporter</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Contenu principal */}
      <div className="px-6 py-6">
        {/* Métriques principales style Amazon */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="bg-white border border-gray-200 hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total commandes</p>
                  <p className="text-3xl font-bold text-gray-900">{totalOrders}</p>
                  <div className="flex items-center mt-1">
                    <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                    <span className="text-sm text-green-600 font-medium">+{ordersGrowthPct}%</span>
                  </div>
                </div>
                <div className="h-12 w-12 bg-blue-50 rounded-lg flex items-center justify-center">
                  <ShoppingCart className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border border-gray-200 hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Revenus total</p>
                  <p className="text-3xl font-bold text-gray-900">{formatAmount(totalRevenue)}</p>
                  <div className="flex items-center mt-1">
                    <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                    <span className="text-sm text-green-600 font-medium">+{revenueGrowthPct}%</span>
                  </div>
                </div>
                <div className="h-12 w-12 bg-green-50 rounded-lg flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border border-gray-200 hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Taux de livraison</p>
                  <p className="text-3xl font-bold text-gray-900">{deliveryRate}%</p>
                  <div className="flex items-center mt-1">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-1" />
                    <span className="text-sm text-green-600 font-medium">{deliveredOrders}</span>
                    <span className="text-sm text-gray-500 ml-1">livrées</span>
                  </div>
                </div>
                <div className="h-12 w-12 bg-green-50 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border border-gray-200 hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">En attente</p>
                  <p className="text-3xl font-bold text-gray-900">{pendingOrders}</p>
                  <div className="flex items-center mt-1">
                    <AlertTriangle className="h-4 w-4 text-yellow-500 mr-1" />
                    <span className="text-sm text-yellow-600 font-medium">À traiter</span>
                  </div>
                </div>
                <div className="h-12 w-12 bg-yellow-50 rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Barre de filtres et recherche style Amazon */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
              {/* Recherche */}
              <div className="flex-1 max-w-md">
                <div className="relative">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Rechercher par ID, client, email..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="pl-10 bg-white border-gray-300 focus:border-orange-500 focus:ring-orange-500"
                  />
                </div>
              </div>

              {/* Filtres */}
              <div className="flex items-center space-x-3">
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="w-48 bg-white border-gray-300">
                    <SelectValue placeholder="Statut" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Tous les statuts">Tous les statuts</SelectItem>
                    <SelectItem value="En attente">En attente</SelectItem>
                    <SelectItem value="Approuvée">Approuvée</SelectItem>
                    <SelectItem value="En cours">En cours</SelectItem>
                    <SelectItem value="Confirmée">Confirmée</SelectItem>
                    <SelectItem value="En préparation">En préparation</SelectItem>
                    <SelectItem value="Expédiée">Expédiée</SelectItem>
                    <SelectItem value="Livrée">Livrée</SelectItem>
                    <SelectItem value="Annulée">Annulée</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={selectedStore} onValueChange={setSelectedStore}>
                  <SelectTrigger className="w-48 bg-white border-gray-300">
                    <SelectValue placeholder="Boutique" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les boutiques</SelectItem>
                    {uniqueStores.map(name => (
                      <SelectItem key={name} value={name}>{name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="w-40 bg-white border-gray-300">
                    <SelectValue placeholder="Période" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les périodes</SelectItem>
                    <SelectItem value="today">Aujourd'hui</SelectItem>
                    <SelectItem value="week">Cette semaine</SelectItem>
                    <SelectItem value="month">Ce mois</SelectItem>
                    <SelectItem value="quarter">Ce trimestre</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="flex items-center space-x-2"
                >
                  <Filter className="h-4 w-4" />
                  <span>Filtres</span>
                  <ChevronDown className="h-4 w-4" />
                </Button>

                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setViewMode(viewMode === "table" ? "cards" : "table")}
                    className="flex items-center space-x-2"
                  >
                    {viewMode === "table" ? <Package className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                    <span>{viewMode === "table" ? "Cartes" : "Tableau"}</span>
                  </Button>
                {activeFiltersCount > 0 && (
                  <Badge className="bg-orange-100 text-orange-700">
                    {activeFiltersCount} filtre{activeFiltersCount > 1 ? 's' : ''} actif{activeFiltersCount > 1 ? 's' : ''}
                  </Badge>
                )}
                </div>
              </div>
            </div>

            {/* Filtres avancés */}
            {showFilters && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">Trier par</label>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="bg-white border-gray-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="date">Date de commande</SelectItem>
                        <SelectItem value="amount">Montant</SelectItem>
                        <SelectItem value="status">Statut</SelectItem>
                        <SelectItem value="customer">Client</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">Ordre</label>
                    <Select value={sortOrder} onValueChange={(value: "asc" | "desc") => setSortOrder(value)}>
                      <SelectTrigger className="bg-white border-gray-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="desc">Décroissant</SelectItem>
                        <SelectItem value="asc">Croissant</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearchQuery("");
                        setSearchInput("");
                        setSelectedStatus("Tous les statuts");
                        setSelectedStore("all");
                        setDateRange("all");
                      }}
                      className="flex items-center space-x-2"
                    >
                      <FilterX className="h-4 w-4" />
                      <span>Effacer les filtres</span>
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Onglets */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white p-1 border border-gray-200">
            <TabsTrigger
              value="orders"
              className="data-[state=active]:bg-somba-accent data-[state=active]:text-white"
            >
              Liste des commandes
            </TabsTrigger>
            <TabsTrigger
              value="analytics"
              className="data-[state=active]:bg-somba-accent data-[state=active]:text-white"
            >
              Récupération des colis
            </TabsTrigger>
          </TabsList>

          <TabsContent value="orders" className="space-y-6">
            {isLoading ? (
              <Card className="bg-white border border-gray-200">
                <CardContent className="p-12 text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Chargement des commandes...</h3>
                  <p className="text-gray-500">Veuillez patienter pendant que nous récupérons vos commandes.</p>
                </CardContent>
              </Card>
            ) : (
              renderOrdersList()
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            {/* Section des demandes d'approbation */}
            <Card className="bg-white border border-gray-200">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Truck className="h-6 w-6 text-orange-500" />
                    <div>
                      <CardTitle className="text-xl">Demandes de récupération</CardTitle>
                      <p className="text-sm text-gray-500 mt-1">
                        Approuvez les demandes des livreurs pour récupérer les commandes
                      </p>
                    </div>
                  </div>
                  <Button
                    onClick={fetchApprovalRequests}
                    variant="outline"
                    size="sm"
                    disabled={loadingApprovals}
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${loadingApprovals ? 'animate-spin' : ''}`} />
                    Actualiser
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loadingApprovals ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
                    <p className="text-gray-500">Chargement des demandes...</p>
                  </div>
                ) : approvalRequests.length === 0 ? (
                  <div className="text-center py-12">
                    <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune demande en attente</h3>
                    <p className="text-gray-500">
                      Les demandes de récupération des livreurs apparaîtront ici
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {approvalRequests.map((request) => (
                      <Card key={request.id} className="border border-gray-200 hover:shadow-md transition-shadow">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex-1 space-y-3">
                              {/* En-tête de la demande */}
                              <div className="flex items-center space-x-3">
                                <div className="bg-orange-100 p-2 rounded-lg">
                                  <Truck className="h-5 w-5 text-orange-600" />
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center space-x-2">
                                    <h4 className="font-semibold text-gray-900">
                                      Commande #{request.orderId}
                                    </h4>
                                    <Badge className="bg-blue-100 text-blue-700">
                                      {request.shopName}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-gray-500 mt-1">
                                    {request.productCount} produit{request.productCount > 1 ? 's' : ''} • Demandée le {new Date(request.requestedAt).toLocaleDateString('fr-FR', {
                                      day: '2-digit',
                                      month: 'long',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </p>
                                </div>
                              </div>

                              {/* Informations du livreur */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                                <div className="flex items-center space-x-2">
                                  <User className="h-4 w-4 text-gray-400" />
                                  <div>
                                    <p className="text-xs text-gray-500">Livreur</p>
                                    <p className="font-medium text-gray-900">{request.deliveryPersonName}</p>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <Phone className="h-4 w-4 text-gray-400" />
                                  <div>
                                    <p className="text-xs text-gray-500">Téléphone</p>
                                    <p className="font-medium text-gray-900">{request.deliveryPersonPhone}</p>
                                  </div>
                                </div>
                              </div>

                              {/* Informations de la commande */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex items-start space-x-2">
                                  <ShoppingCart className="h-4 w-4 text-gray-400 mt-1" />
                                  <div>
                                    <p className="text-xs text-gray-500">Client</p>
                                    <p className="font-medium text-gray-900">{request.customerName}</p>
                                  </div>
                                </div>
                                <div className="flex items-start space-x-2">
                                  <DollarSign className="h-4 w-4 text-gray-400 mt-1" />
                                  <div>
                                    <p className="text-xs text-gray-500">Montant</p>
                                    <p className="font-medium text-gray-900">{request.orderTotal}</p>
                                  </div>
                                </div>
                              </div>

                              {/* Adresse de livraison */}
                              <div className="flex items-start space-x-2">
                                <MapPin className="h-4 w-4 text-gray-400 mt-1" />
                                <div>
                                  <p className="text-xs text-gray-500">Adresse de livraison</p>
                                  <p className="text-sm text-gray-700">{request.deliveryAddress}</p>
                                </div>
                              </div>
                            </div>

                            {/* Boutons d'action */}
                            <div className="flex flex-col space-y-2 ml-4">
                              <Button
                                onClick={() => handleApproveRequest(request.deliveryId, request.shopId, request.shopName)}
                                disabled={processingApprovalId === request.deliveryId}
                                className="bg-green-500 hover:bg-green-600 text-white"
                              >
                                {processingApprovalId === request.deliveryId ? (
                                  <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                    Traitement...
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Approuver
                                  </>
                                )}
                              </Button>
                              <Button
                                onClick={() => handleRejectRequest(request.deliveryId, request.shopId, request.shopName)}
                                disabled={processingApprovalId === request.deliveryId}
                                variant="outline"
                                className="border-red-300 text-red-600 hover:bg-red-50"
                              >
                                <XCircle className="h-4 w-4 mr-2" />
                                Rejeter
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Analytics originales */}
            {renderAnalytics()}
          </TabsContent>
        </Tabs>

        {/* État vide */}
        {filteredOrders.length === 0 && (
          <Card className="bg-white border border-gray-200">
            <CardContent className="p-12 text-center">
              <ShoppingCart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune commande trouvée</h3>
              <p className="text-gray-500 mb-6">
                Aucune commande ne correspond aux critères de recherche.
              </p>
              <Button
                onClick={() => {
                  setSearchQuery("");
                  setSearchInput("");
                  setSelectedStatus("Tous les statuts");
                  setSelectedStore("all");
                  setDateRange("all");
                }}
                className="bg-orange-500 hover:bg-orange-600 text-white"
              >
                <FilterX className="h-4 w-4 mr-2" />
                Effacer les filtres
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Dialogue de détails de commande */}
      <Dialog open={showOrderDetails} onOpenChange={setShowOrderDetails}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <ShoppingCart className="h-5 w-5 text-orange-500" />
              <span>Détails de la commande #{selectedOrder?.id}</span>
            </DialogTitle>
            <DialogDescription>
              Informations complètes sur cette commande
            </DialogDescription>
          </DialogHeader>
          
          {selectedOrder && (
            <div className="space-y-6">
              {/* Informations générales */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Informations client</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-500">Nom</p>
                      <p className="font-medium">{selectedOrder.customerName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Email</p>
                      <p className="font-medium">{selectedOrder.customerEmail}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Téléphone</p>
                      <p className="font-medium">Numéro masqué</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Informations commande</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-500">Statut</p>
                      {getStatusBadge(selectedOrder.status)}
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Montant total</p>
                      <p className="font-medium text-lg">{selectedOrder.totalAmount}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Date de commande</p>
                      <p className="font-medium">{selectedOrder.orderDate}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Boutique</p>
                      <p className="font-medium">{selectedOrder.storeName}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Adresse de livraison */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <MapPin className="h-5 w-5" />
                    <span>Adresse de livraison</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-900">{selectedOrder.deliveryAddress}</p>
                </CardContent>
              </Card>

              {/* Articles de la commande */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Articles commandés</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {selectedOrder.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                        <div>
                          <p className="font-medium">{item.productName}</p>
                          <p className="text-sm text-gray-500">Quantité: {item.quantity}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">{item.price}</p>
                          <p className="text-sm text-gray-500">Total: {item.total}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  onClick={() => setShowOrderDetails(false)}
                >
                  Fermer
                </Button>
                
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialogue de confirmation Oui/Non */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              <span>Confirmer l'approbation</span>
            </DialogTitle>
            <DialogDescription>
              Voulez-vous vraiment approuver cette demande de récupération ?
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <p className="text-sm text-gray-700">
              En approuvant cette demande, vous autorisez le livreur à récupérer les produits de cette commande dans votre boutique.
            </p>
          </div>

          <div className="flex items-center justify-end space-x-3">
            <Button
              variant="outline"
              onClick={() => handleConfirmApproval(false)}
            >
              Non
            </Button>
            <Button
              className="bg-green-500 hover:bg-green-600 text-white"
              onClick={() => handleConfirmApproval(true)}
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Oui
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialogue de saisie du mot de passe */}
      <Dialog open={showPasswordDialog} onOpenChange={(open) => {
        setShowPasswordDialog(open);
        if (!open) {
          setPassword("");
          setPendingApproval(null);
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span>Vérification d'identité</span>
            </DialogTitle>
            <DialogDescription>
              Veuillez entrer votre mot de passe pour confirmer votre identité
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Mot de passe
              </label>
              <Input
                id="password"
                type="password"
                placeholder="Entrez votre mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handlePasswordSubmit();
                  }
                }}
                className="w-full"
                autoFocus
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowPasswordDialog(false);
                setPassword("");
                setPendingApproval(null);
              }}
              disabled={processingApprovalId !== null}
            >
              Annuler
            </Button>
            <Button
              className="bg-green-500 hover:bg-green-600 text-white"
              onClick={handlePasswordSubmit}
              disabled={processingApprovalId !== null || !password.trim()}
            >
              {processingApprovalId !== null ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Vérification...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Confirmer
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}