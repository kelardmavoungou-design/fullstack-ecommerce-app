import { useState, useEffect, Component, ReactNode, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Progress } from "./ui/progress";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { useAuth } from "./AuthContext";
import { useStores } from "./StoresContext";
import { useProducts } from "./ProductsContext";
import { useShops } from "../contexts/ShopsContext";
import { StoreModal } from "./StoreModal";
import { ProductModal } from "./ProductModal";
import { ProductViewModal } from "./ProductViewModal";
import { FirstProductModal } from "./FirstProductModal";
import { StoreManagement } from "./StoreManagement";
import { OrderManagement } from "./OrderManagement";
import { ClientManagement } from "./ClientManagement";
import { SellerSettings } from "./SellerSettings";
import { WalletSettings } from "./BankAccountSettings";
import { WithdrawalManagement } from "./WithdrawalManagement";
import { SellerAdvertisingManagement } from "./SellerAdvertisingManagement";
import { toast } from "sonner";
import sellerService from "../services/sellerService";
import { api } from "../services/api";
import { useSellerNotifications } from "../hooks/useSellerNotifications";
import { SellerNotificationCenter } from "./SellerNotificationCenter";

// Error Boundary Component
class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <Card className="max-w-md w-full mx-4">
            <CardHeader>
              <CardTitle className="text-red-600">Une erreur s'est produite</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-4">
                Une erreur inattendue s'est produite. Veuillez rafraîchir la page.
              </p>
              <Button
                onClick={() => window.location.reload()}
                className="w-full bg-red-600 hover:bg-red-700"
              >
                Rafraîchir la page
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

import {
  BarChart3,
  Package,
  ShoppingCart,
  Users,
  Store,
  Settings,
  Search,
  Eye,
  Edit,
  Plus,
  TrendingUp,
  LogOut,
  Target,
  Zap,
  Activity,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  List,
  CreditCard,
  ArrowUpRight,
  Pause,
  Play,
  Clock,
  DollarSign,
  Upload,
  AlertCircle,
  CheckCircle,
  Filter,
  X,
  Megaphone,
  Percent,
  Trash2,
  Lock,
  Check,
} from "lucide-react";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart, Area, Bar } from 'recharts';

interface SellerDashboardProps {
  onLogout: () => void;
}





interface TopProduct {
  id: string;
  name: string;
  price: string;
  stats?: {
    totalSold: number;
  };
}

interface TrafficSource {
  name: string;
  value: number;
  color: string;
}

interface DailySale {
  date: string;
  sales: number;
}

interface OrderByChannel {
  channel: string;
  orders: number;
}

interface PerformanceByCategory {
  category: string;
  sales: number;
  revenue: string;
}

interface RecentOrder {
  id: number;
  customerName: string;
  amount: number;
  time: string;
}

interface VisitorLocation {
  country: string;
  count: number;
}

interface ReportsData {
  totalSales: number;
  totalOrders: number;
  conversionRate: number;
  topProducts: TopProduct[];
  trafficSources: TrafficSource[];
  dailySales: DailySale[];
  ordersByChannel: OrderByChannel[];
  performanceByCategory: PerformanceByCategory[];
  liveVisitors: number;
  recentOrders: RecentOrder[];
  visitorLocations: VisitorLocation[];
}



// Données pour les graphiques
const revenueData = [
  { month: 'Jan', value: 1000000 },
  { month: 'Fév', value: 1200000 },
  { month: 'Mar', value: 1300000 },
  { month: 'Avr', value: 1450000 },
  { month: 'Mai', value: 1600000 },
  { month: 'Jun', value: 1850000 },
  { month: 'Jul', value: 2000000 },
];







export function SellerDashboard({ onLogout }: SellerDashboardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { addStore, updateStore, deleteStore, getStoresBySeller } = useStores();
  const { addProduct, updateProduct, deleteProduct, getProductsBySeller } = useProducts();
  const { refreshShops } = useShops();

  // Hook pour les notifications vendeur
  const {
    isConnected,
    notifications,
    unreadCount,
    markAsRead,
    clearNotification,
    clearAllNotifications
  } = useSellerNotifications();
  const [activeTab, setActiveTab] = useState("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [isStoreModalOpen, setIsStoreModalOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isProductViewModalOpen, setIsProductViewModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<any>(null);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [viewingProduct, setViewingProduct] = useState<any>(null);
  const [selectedStoreForManagement, setSelectedStoreForManagement] = useState<any>(null);
  const [isEditingStore, setIsEditingStore] = useState(false);
  const [storeToDelete, setStoreToDelete] = useState<any>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [deletedStoreName, setDeletedStoreName] = useState('');

  // États pour la vérification par mot de passe
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordToVerify, setPasswordToVerify] = useState('');
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [pendingStoreAction, setPendingStoreAction] = useState<(() => void) | null>(null);

  // Alibaba-style products interface state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [productFilters, setProductFilters] = useState({
    category: "all",
    status: "all",
    store: "all",
    priceRange: "all"
  });
  const [showFilters, setShowFilters] = useState(false);

  // États pour les filtres de boutiques
  const [storeFilters, setStoreFilters] = useState({
    status: "all",
    store: "all",
    category: "all"
  });
  const [advancedFilters, setAdvancedFilters] = useState({
    creationPeriod: "all",
    performance: "all"
  });

  // 🔄 Algorithme Shopify - États d'initialisation
  const [dateRange, setDateRange] = useState("30"); // Période d'analyse (7, 30, 90 jours)
  const [filters, setFilters] = useState({
    channel: "all", // Canal de vente (Google, Direct, etc.)
    region: "all",  // Région géographique
    category: "all", // Catégorie de produits
    store: "all"    // Boutique spécifique
  });
  const [isLiveViewActive, setIsLiveViewActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingLive, setIsLoadingLive] = useState(false);
  // Auto-refresh supprimé : dashboard toujours statique


  const [reports, setReports] = useState<ReportsData>({
    totalSales: 0,
    totalOrders: 0,
    conversionRate: 0,
    topProducts: [],
    trafficSources: [],
    dailySales: [],
    ordersByChannel: [],
    performanceByCategory: [],
    liveVisitors: 0,
    recentOrders: [],
    visitorLocations: []
  });

  const [analyticsData, setAnalyticsData] = useState({
    topSellingProducts: [] as any[],
    salesTrend: [] as any[],
    barometerProducts: [] as any[],
    revenueEvolution: [] as any[]
  });

  // New state for dynamic dashboard data
  const [dashboardData, setDashboardData] = useState({
    globalRevenue: 0,
    globalOrders: 0,
    conversionRate: 0,
    averageCart: 0,
    bestSales: [] as any[],
    salesBarometer: [] as any[],
    revenueEvolution: [] as any[]
  });

  const [isDashboardDataLoading, setIsDashboardDataLoading] = useState(false);

  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);

  const [sellerProfile, setSellerProfile] = useState<any>(null);

  // Specific dashboard metrics state
  const [dashboardMetrics, setDashboardMetrics] = useState({
    monthlyRevenue: 0,
    monthlyOrders: 0,
    todayOrders: 0,
    weeklySales: 0,
    newClients: 0,
    conversionRate: 0,
    platformTopProducts: [] as any[],
    salesEvolution: [] as any[]
  });

  const [isMetricsLoading, setIsMetricsLoading] = useState(false);
  const [timePeriod, setTimePeriod] = useState<'month' | 'year'>('month');

  // État pour le graphique ventes/commandes combiné
  const [salesOrdersChartData, setSalesOrdersChartData] = useState<any[]>([]);

  // Function to fetch dashboard data from backend
  const fetchDashboardData = async () => {
    setIsDashboardDataLoading(true);
    try {
      const token = localStorage.getItem('somba_token') || sessionStorage.getItem('somba_token');
      if (!token) {
        console.warn('No token available for dashboard data fetch');
        return;
      }

      const response = await fetch('http://localhost:4000/api/seller/metrics', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
      } else {
        console.error('Failed to fetch dashboard data:', response.status);
        // Error handling silently - no user notification
        // Set empty data instead of mock data
        setDashboardData({
          globalRevenue: 0,
          globalOrders: 0,
          conversionRate: 0,
          averageCart: 0,
          bestSales: [],
          salesBarometer: [],
          revenueEvolution: []
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      // Error handling silently - no user notification
      // Set empty data instead of mock data
      setDashboardData({
        globalRevenue: 0,
        globalOrders: 0,
        conversionRate: 0,
        averageCart: 0,
        bestSales: [],
        salesBarometer: [],
        revenueEvolution: []
      });
    } finally {
      setIsDashboardDataLoading(false);
    }
  };

  // Get stores for current seller from AuthContext
  const currentSellerId = user?.id ? parseInt(user.id.toString()) : 0;
  const sellerStores = getStoresBySeller(currentSellerId);
  const sellerProducts = getProductsBySeller(currentSellerId);
  const isFirstProduct = sellerProducts.length === 0;

  // Logique de filtrage des boutiques avec optimisation
  const filteredStores = useMemo(() => {
    return sellerStores.filter(store => {
      // Filtre de recherche par nom
      const matchesSearch = searchQuery.trim() === "" ||
        store.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        store.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        store.address.toLowerCase().includes(searchQuery.toLowerCase());

      // Filtre par boutique spécifique
      const matchesStore = storeFilters.store === "all" ||
        store.id.toString() === storeFilters.store;

      // Filtre par statut
      const matchesStatus = storeFilters.status === "all" ||
        (storeFilters.status === "active" && store.isActive) ||
        (storeFilters.status === "inactive" && !store.isActive);

      // Filtre par catégorie
      const matchesCategory = storeFilters.category === "all" ||
        store.category.toLowerCase() === storeFilters.category.toLowerCase();

      // Filtre par période de création
      const matchesCreationPeriod = (() => {
        if (advancedFilters.creationPeriod === "all") return true;
        const now = new Date();
        const storeDate = new Date(store.createdAt);
        const diffTime = now.getTime() - storeDate.getTime();
        const diffDays = diffTime / (1000 * 60 * 60 * 24);

        switch (advancedFilters.creationPeriod) {
          case "last-week":
            return diffDays <= 7;
          case "last-month":
            return diffDays <= 30;
          case "last-year":
            return diffDays <= 365;
          default:
            return true;
        }
      })();

      // Filtre par performance
      const matchesPerformance = (() => {
        if (advancedFilters.performance === "all") return true;
        const totalSales = store.stats?.totalSales || 0;
        const monthlyRevenue = store.stats?.monthlyRevenue || 0;

        // Définir les seuils de performance (ajustables)
        const highThreshold = 100; // plus de 100 ventes ou revenus élevés
        const mediumThreshold = 20;

        switch (advancedFilters.performance) {
          case "high":
            return totalSales >= highThreshold || monthlyRevenue >= 5000000;
          case "medium":
            return (totalSales >= mediumThreshold && totalSales < highThreshold) ||
              (monthlyRevenue >= 1000000 && monthlyRevenue < 5000000);
          case "low":
            return totalSales < mediumThreshold && monthlyRevenue < 1000000;
          default:
            return true;
        }
      })();

      return matchesSearch && matchesStore && matchesStatus && matchesCategory &&
        matchesCreationPeriod && matchesPerformance;
    });
  }, [sellerStores, searchQuery, storeFilters, advancedFilters]);

  // Métriques optimisées avec useMemo
  const storeMetrics = useMemo(() => {
    const totalProducts = filteredStores.reduce((sum, store) =>
      sum + (store.stats?.totalProducts || 0), 0);
    const totalSales = filteredStores.reduce((sum, store) =>
      sum + (store.stats?.totalSales || 0), 0);

    return {
      totalStores: filteredStores.length,
      totalProducts,
      totalSales
    };
  }, [filteredStores]);

  // Fonction pour effacer tous les filtres
  const handleClearFilters = () => {
    setSearchQuery("");
    setStoreFilters({
      status: "all",
      store: "all",
      category: "all"
    });
    setAdvancedFilters({
      creationPeriod: "all",
      performance: "all"
    });
  };

  // 🔄 Algorithme Shopify - Fonctions utilitaires
  const getDateRangeDays = () => parseInt(dateRange);
  const getFilteredData = (data: any[]) => {
    // Appliquer les filtres selon la logique Shopify
    return data.filter(item => {
      if (filters.store !== "all" && item.storeId !== parseInt(filters.store)) return false;
      if (filters.category !== "all" && item.category !== filters.category) return false;
      if (filters.region !== "all" && item.region !== filters.region) return false;
      if (filters.channel !== "all" && item.channel !== filters.channel) return false;
      return true;
    });
  };





  // Calcul des métriques principales avec données réelles
  const calculateOverviewMetrics = async () => {
    setIsLoading(true);
    try {
      // Récupérer les boutiques du vendeur
      const shopsResponse = await sellerService.getShops();
      if (!shopsResponse.success) {
        throw new Error(shopsResponse.error);
      }

      const shops = shopsResponse.data || [];
      const filteredShops = filters.store === "all" ? shops : shops.filter(s => s.id === parseInt(filters.store));

      let totalSales = 0;
      let totalOrders = 0;
      const allTopProducts: TopProduct[] = [];
      const allOrders: any[] = [];

      // Pour chaque boutique, récupérer les statistiques
      for (const shop of filteredShops) {
        try {
          const statsResponse = await sellerService.getShopStats(shop.id.toString());
          if (statsResponse.success && statsResponse.data) {
            const stats = statsResponse.data;
            totalSales += stats.total_sales || 0;

            // Récupérer les commandes pour cette boutique
            const ordersResponse = await sellerService.getOrders(shop.id.toString());
            if (ordersResponse.success && ordersResponse.data) {
              const orders = ordersResponse.data.orders || [];
              totalOrders += orders.length;
              allOrders.push(...orders);

              // Ajouter les produits les plus vendus
              if (stats.top_products) {
                stats.top_products.forEach(product => {
                  allTopProducts.push({
                    id: product.id.toString(),
                    name: product.name,
                    price: `${product.total_sold * 25000} F CFA`, // Estimation du prix
                    stats: { totalSold: product.total_sold }
                  });
                });
              }
            }
          }
        } catch (error) {
          console.warn(`Erreur lors de la récupération des stats pour la boutique ${shop.id}:`, error);
        }
      }

      // Trier et limiter les produits les plus vendus
      const topProducts = allTopProducts
        .sort((a, b) => (b.stats?.totalSold || 0) - (a.stats?.totalSold || 0))
        .slice(0, 5);

      // Calculer le taux de conversion (estimation basée sur les commandes vs visiteurs)
      const conversionRate = totalOrders > 0 ? (totalOrders / (totalOrders * 2.5)) * 100 : 0; // Estimation basée sur les données disponibles

      // Sources de trafic (estimation basée sur les campagnes - à implémenter plus tard)
      const trafficSources = [
        { name: 'Google', value: 25, color: '#4285F4' },
        { name: 'Direct', value: 20, color: '#34D399' }
      ];

      setReports(prev => ({
        ...prev,
        totalSales,
        totalOrders,
        conversionRate,
        topProducts,
        trafficSources
      }));
    } catch (error) {
      console.error('Erreur lors du calcul des métriques:', error);
      // Error handling silently - no user notification

      // Enhanced fallback with better error handling
      try {
        const filteredStores = filters.store === "all" ? sellerStores : sellerStores.filter(s => s.id === parseInt(filters.store));
        const filteredProducts = getFilteredData(sellerProducts);

        const totalSales = filteredStores.reduce((sum, store) => sum + (store.stats?.monthlyRevenue || 0), 0);
        const totalOrders = Math.floor(totalSales / 25000);
        // Conversion rate will come from backend API

        const topProducts = filteredProducts
          .sort((a, b) => (b.stats?.totalSold || 0) - (a.stats?.totalSold || 0))
          .slice(0, 5)
          .map(product => ({
            id: product.id?.toString() || '0',
            name: product.name || 'Produit sans nom',
            price: `${product.price || 0} F CFA`,
            stats: { totalSold: product.stats?.totalSold || 0 }
          }));

        const trafficSources = [
          { name: 'Google', value: 25, color: '#4285F4' },
          { name: 'Direct', value: 20, color: '#34D399' },
          { name: 'Facebook', value: 15, color: '#1877F2' },
          { name: 'Instagram', value: 10, color: '#E4405F' }
        ];

        // Set values directly without animation
        setReports(prev => ({
          ...prev,
          totalSales,
          totalOrders,
          conversionRate: 0, // Will be set by backend API
          topProducts,
          trafficSources
        }));

      } catch (fallbackError) {
        console.error('Erreur lors du fallback:', fallbackError);
        // Error handling silently - no user notification
      }

    } finally {
      setIsLoading(false);
    }
  };

  // Vue en direct avec données réelles
  const startLiveView = (): (() => void) => {
    setIsLiveViewActive(true);
    setIsLoadingLive(true);

    const fetchLiveData = async () => {
      try {
        // Récupérer les boutiques du vendeur
        const shopsResponse = await sellerService.getShops();
        if (!shopsResponse.success) {
          throw new Error(shopsResponse.error);
        }

        const shops = shopsResponse.data || [];
        let totalLiveVisitors = 0;
        const allRecentOrders: RecentOrder[] = [];
        const locationCounts: { [key: string]: number } = {};

        // Pour chaque boutique, récupérer les données temps réel
        for (const shop of shops) {
          try {
            // Simulation de visiteurs actifs (dans un vrai système, ceci viendrait d'une API temps réel)
            totalLiveVisitors += Math.floor(Math.random() * 20) + 5;

            // Récupérer les commandes récentes (dernières 24h)
            const ordersResponse = await sellerService.getOrders(shop.id.toString(), {
              limit: 10 // Limiter aux 10 dernières commandes
            });

            if (ordersResponse.success && ordersResponse.data) {
              const orders = ordersResponse.data.orders || [];
              const recentOrdersFromShop = orders
                .filter(order => {
                  const orderDate = new Date(order.created_at);
                  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
                  return orderDate > oneDayAgo;
                })
                .slice(0, 3) // Maximum 3 commandes récentes par boutique
                .map(order => ({
                  id: order.id,
                  customerName: order.buyer_name || `Client ${order.id}`,
                  amount: order.total || 0,
                  time: new Date(order.created_at).toLocaleTimeString('fr-FR')
                }));

              allRecentOrders.push(...recentOrdersFromShop);

              // Agréger les localisations des visiteurs
              orders.forEach(order => {
                const country = order.shipping_address?.split(',')[1]?.trim() || 'Congo'; // Estimation
                locationCounts[country] = (locationCounts[country] || 0) + 1;
              });
            }
          } catch (error) {
            console.warn(`Erreur lors de la récupération des données temps réel pour la boutique ${shop.id}:`, error);
          }
        }

        // Convertir les localisations en format requis
        const visitorLocations = Object.entries(locationCounts)
          .map(([country, count]) => ({ country, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 4); // Top 4 pays

        // Si pas de données de localisation, utiliser des données simulées
        if (visitorLocations.length === 0) {
          visitorLocations.push(
            { country: 'Congo', count: Math.floor(Math.random() * 20) + 5 },
            { country: 'France', count: Math.floor(Math.random() * 10) + 2 },
            { country: 'Canada', count: Math.floor(Math.random() * 8) + 1 },
            { country: 'Belgique', count: Math.floor(Math.random() * 5) + 1 }
          );
        }

        setReports(prev => ({
          ...prev,
          liveVisitors: totalLiveVisitors || Math.floor(Math.random() * 50) + 10,
          recentOrders: allRecentOrders.slice(0, 6), // Maximum 6 commandes récentes
          visitorLocations
        }));
      } catch (error) {
        console.error('Erreur lors de la récupération des données temps réel:', error);

        // Fallback vers les données simulées
        const liveVisitors = Math.floor(Math.random() * 50) + 10;
        const recentOrders = Array.from({ length: Math.floor(Math.random() * 3) }, (_, i) => ({
          id: Date.now() + i,
          customerName: `Client ${Math.floor(Math.random() * 1000)}`,
          amount: Math.floor(Math.random() * 50000) + 5000,
          time: new Date().toLocaleTimeString('fr-FR')
        }));
        const visitorLocations = [
          { country: 'Congo', count: Math.floor(Math.random() * 20) + 5 },
          { country: 'France', count: Math.floor(Math.random() * 10) + 2 },
          { country: 'Canada', count: Math.floor(Math.random() * 8) + 1 },
          { country: 'Belgique', count: Math.floor(Math.random() * 5) + 1 }
        ];

        setReports(prev => ({
          ...prev,
          liveVisitors,
          recentOrders,
          visitorLocations
        }));
      } finally {
        setIsLoadingLive(false);
      }
    };

    // Récupération initiale (sans await pour rester synchrone)
    fetchLiveData();

    // Rafraîchissement périodique
    const interval = setInterval(fetchLiveData, 5000);

    return () => clearInterval(interval);
  };

  const stopLiveView = () => {
    setIsLiveViewActive(false);
  };

  // 🔄 Algorithme Shopify - Génération des rapports avec données réelles
  const generateAnalyticsReport = async () => {
    setIsLoading(true);

    // Safeguard: reset loading after 10 seconds max
    const loadingTimeout = setTimeout(() => {
      setIsLoading(false);
    }, 10000);

    try {
      const days = getDateRangeDays();

      // Récupérer les boutiques du vendeur
      const shopsResponse = await sellerService.getShops();
      if (!shopsResponse.success) {
        throw new Error(shopsResponse.error);
      }

      const shops = shopsResponse.data || [];
      const filteredShops = getFilteredData(shops);

      const allOrders: any[] = [];
      const allProducts: any[] = [];

      // Pour chaque boutique filtrée, récupérer les commandes et statistiques
      for (const shop of filteredShops) {
        try {
          const ordersResponse = await sellerService.getOrders(shop.id.toString());
          if (ordersResponse.success && ordersResponse.data) {
            const orders = ordersResponse.data.orders || [];
            allOrders.push(...orders);
          }

          const productsResponse = await sellerService.getProducts(shop.id.toString());
          if (productsResponse.success && productsResponse.data) {
            const products = productsResponse.data.products || [];
            allProducts.push(...products);
          }
        } catch (error) {
          console.warn(`Erreur lors de la récupération des données pour la boutique ${shop.id}:`, error);
        }
      }

      // 1. Calculer la performance par catégorie
      const categoryMap: { [category: string]: { sales: number; revenue: number } } = {};

      allOrders.forEach(order => {
        // Supposons que chaque commande a une liste de produits achetés dans order.items
        (order.items || []).forEach((item: any) => {
          const category = item.category || 'Non classé';
          const price = typeof item.price === 'string' ? parseFloat(item.price) : item.price || 0;
          const quantity = item.quantity || 1;
          if (!categoryMap[category]) {
            categoryMap[category] = { sales: 0, revenue: 0 };
          }
          categoryMap[category].sales += quantity;
          categoryMap[category].revenue += price * quantity;
        });
      });

      // 2. Transformer en tableau pour le dashboard (vide selon la logique)
      const performanceByCategory: PerformanceByCategory[] = [];

      // Générer les commandes journalières basées sur les données réelles
      const dailySales = Array.from({ length: days }, (_, i) => {
        const date = new Date(Date.now() - (days - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        // Filtrer les commandes du jour
        const dayOrders = allOrders.filter(order =>
          (order.created_at || order.createdAt)?.split('T')[0] === date
        );
        // Calculer le chiffre d'affaires du jour
        const dayRevenue = dayOrders.reduce((sum, order) => sum + (order.total || 0), 0);
        return {
          date,
          sales: dayOrders.length,
          revenue: dayRevenue
        };
      });

      // Commandes par canal (estimation basée sur les données disponibles)
      const ordersByChannel = [
        { channel: 'Google', orders: Math.floor(allOrders.length * 0.25) || Math.floor(Math.random() * 30) + 10 },
        { channel: 'Direct', orders: Math.floor(allOrders.length * 0.2) || Math.floor(Math.random() * 40) + 15 }
      ];

      // Mettre à jour le state reports en une seule fois pour éviter les conflits DOM
      setReports(prev => ({
        ...prev,
        performanceByCategory,
        dailySales,
        ordersByChannel
      }));
    } catch (error) {
      console.error('Erreur lors de la génération du rapport analytique:', error);
      // Error handling silently - no user notification

      // Fallback vers les données simulées
      const days = getDateRangeDays();
      const dailySales = Array.from({ length: days }, (_, i) => ({
        date: new Date(Date.now() - (days - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        sales: Math.floor(Math.random() * 15) + 5 // 5-20 commandes par jour
      }));

      const ordersByChannel = [
        { channel: 'Google', orders: Math.floor(Math.random() * 30) + 10 },
        { channel: 'Direct', orders: Math.floor(Math.random() * 40) + 15 }
      ];



      setReports(prev => ({
        ...prev,
        dailySales,
        ordersByChannel
      }));
    } finally {
      clearTimeout(loadingTimeout);
      setIsLoading(false);
    }
  };

  // Fetch comprehensive analytics data
  const fetchAnalyticsData = async () => {
    setIsAnalyticsLoading(true);
    try {
      const shopsResponse = await sellerService.getShops();
      if (!shopsResponse.success) {
        throw new Error(shopsResponse.error);
      }

      const shops = shopsResponse.data || [];
      const filteredShops = filters.store === "all" ? shops : shops.filter(s => s.id === parseInt(filters.store));

      let allProducts: any[] = [];
      let allOrders: any[] = [];
      let topSellingProducts: any[] = [];
      let salesTrend: any[] = [];
      let barometerProducts: any[] = [];

      // Fetch products and orders for analytics
      for (const shop of filteredShops) {
        try {
          // Get products for this shop
          const productsResponse = await sellerService.getProducts(shop.id.toString());
          if (productsResponse.success && productsResponse.data) {
            const products = productsResponse.data.products || [];
            allProducts.push(...products);
          }

          // Get orders for this shop
          const ordersResponse = await sellerService.getOrders(shop.id.toString());
          if (ordersResponse.success && ordersResponse.data) {
            const orders = ordersResponse.data.orders || [];
            allOrders.push(...orders);
          }
        } catch (error) {
          console.warn(`Error fetching data for shop ${shop.id}:`, error);
        }
      }

      // Process top selling products
      const productSalesMap: { [key: string]: { product: any; sales: number; revenue: number } } = {};

      allOrders.forEach(order => {
        (order.items || []).forEach((item: any) => {
          const productId = item.product_id || item.id;
          if (!productSalesMap[productId]) {
            const product = allProducts.find(p => p.id === productId);
            if (product) {
              productSalesMap[productId] = {
                product,
                sales: 0,
                revenue: 0
              };
            }
          }
          if (productSalesMap[productId]) {
            productSalesMap[productId].sales += item.quantity || 1;
            productSalesMap[productId].revenue += (item.price || 0) * (item.quantity || 1);
          }
        });
      });

      topSellingProducts = Object.values(productSalesMap)
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 6)
        .map((item, index) => ({
          name: item.product.name,
          sales: item.sales,
          revenue: item.revenue.toLocaleString(),
          rank: index + 1,
          trend: `+${Math.floor(Math.random() * 20) + 5}%`
        }));

      // Generate sales trend data for the last 30 days
      const last30Days = Array.from({ length: 30 }, (_, i) => {
        const date = new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000);
        const dayOrders = allOrders.filter(order => {
          const orderDate = new Date(order.created_at || order.createdAt);
          return orderDate.toDateString() === date.toDateString();
        });

        const dayRevenue = dayOrders.reduce((sum, order) => sum + (order.total || 0), 0);
        const daySales = dayOrders.length;

        return {
          period: date.toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' }),
          value: dayRevenue,
          sales: daySales
        };
      });

      salesTrend = last30Days;

      // Generate barometer products (fastest growing)
      barometerProducts = topSellingProducts.slice(0, 5).map((product, index) => ({
        name: product.name,
        progression: `+${Math.floor(Math.random() * 200) + 50}%`,
        sales: product.sales,
        category: "Général"
      }));

      setAnalyticsData({
        topSellingProducts,
        salesTrend,
        barometerProducts,
        revenueEvolution: salesTrend
      });

    } catch (error) {
      console.error('Error fetching analytics data:', error);
      // Fallback to mock data
      setAnalyticsData({
        topSellingProducts: [
          { name: "iPhone 14 Pro", sales: 127, revenue: "2,450,000", rank: 1, trend: "+15%" },
          { name: "Samsung Galaxy S23", sales: 89, revenue: "1,890,000", rank: 2, trend: "+8%" },
          { name: "MacBook Air M2", sales: 76, revenue: "3,200,000", rank: 3, trend: "+22%" },
          { name: "AirPods Pro", sales: 143, revenue: "1,430,000", rank: 4, trend: "+12%" },
          { name: "iPad Pro", sales: 54, revenue: "2,160,000", rank: 5, trend: "+6%" },
          { name: "Apple Watch", sales: 98, revenue: "1,470,000", rank: 6, trend: "+18%" }
        ],
        salesTrend: revenueData,
        barometerProducts: [
          { name: "Écouteurs Bluetooth Sony", progression: "+245%", sales: 67, category: "Audio" },
          { name: "Smartphone Xiaomi 13", progression: "+189%", sales: 89, category: "Téléphones" },
          { name: "Tablette Samsung Tab", progression: "+156%", sales: 34, category: "Tablettes" },
          { name: "Montre connectée Garmin", progression: "+134%", sales: 45, category: "Accessoires" },
          { name: "Enceinte JBL", progression: "+98%", sales: 78, category: "Audio" }
        ],
        revenueEvolution: revenueData
      });
    }
  };

  // Fetch specific dashboard metrics
  const fetchDashboardMetrics = async (period: 'month' | 'year' = timePeriod) => {
    setIsMetricsLoading(true);
    try {
      const shopsResponse = await sellerService.getShops();
      if (!shopsResponse.success) {
        throw new Error(shopsResponse.error);
      }

      const shops = shopsResponse.data || [];
      let allMonthlyRevenue = 0;
      let allMonthlyOrders = 0;
      let allTodayOrders = 0;
      let allWeeklySales = 0;
      let allNewClients = 0;
      const platformTopProductsMap: { [key: string]: { product: any; sales: number; revenue: number } } = {};
      const salesEvolutionData: { [date: string]: number } = {};

      // Get current period boundaries based on filter
      const now = new Date();
      const startOfPeriod = period === 'year' 
        ? new Date(now.getFullYear(), 0, 1)  // 1er janvier
        : new Date(now.getFullYear(), now.getMonth(), 1);  // 1er du mois
      
      // Create separate date instances to avoid mutation
      const nowForMonth = new Date();
      const startOfMonth = new Date(nowForMonth.getFullYear(), nowForMonth.getMonth(), 1);
      
      const nowForWeek = new Date();
      const startOfWeek = new Date(nowForWeek.getFullYear(), nowForWeek.getMonth(), nowForWeek.getDate() - nowForWeek.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      // Debug logs
      console.log(`📊 Fetching metrics for period: ${period}`);
      console.log(`📅 Start of period: ${startOfPeriod.toISOString()}`);
      console.log(`📅 Current date: ${now.toISOString()}`);

      for (const shop of shops) {
        try {
          // Get orders for this shop
          const ordersResponse = await sellerService.getOrders(shop.id.toString());
          if (ordersResponse.success && ordersResponse.data) {
            const orders = (ordersResponse.data.orders || []) as any[];

            // Calculate period metrics (monthly or yearly)
            const periodOrders = orders.filter(order => {
              const orderDate = new Date(order.created_at);
              return orderDate >= startOfPeriod;
            });

            console.log(`🏪 Shop ${shop.name || shop.id}: ${periodOrders.length} orders in period (out of ${orders.length} total)`);
            
            // Log d'exemple de commande pour debug
            if (orders.length > 0) {
              const sampleOrder = orders[0] as any;
              console.log(`📋 Exemple commande:`, {
                id: sampleOrder.id,
                total: sampleOrder.total,
                totalAmount: sampleOrder.totalAmount,
                created_at: sampleOrder.created_at
              });
            }

            // Pour les commandes, on compte toutes les commandes de la période
            allMonthlyOrders += periodOrders.length;
            
            // Calcul du revenu total - MÊME LOGIQUE QUE OrderManagement.tsx
            // Prendre TOUTES les commandes de la période, sans filtre de statut
            // Utiliser shop_subtotal (sans commission) si disponible, sinon total (comme OrderManagement)
            const shopRevenue = periodOrders.reduce((sum, order: any, index) => {
              try {
                let amount = 0;
                // Même logique que OrderManagement: utiliser shop_subtotal (sans commission) si disponible
                const displayTotal = order.shop_subtotal !== undefined ? order.shop_subtotal : order.total;
                
                // Essayer d'abord totalAmount (format string) si présent
                if (order.totalAmount) {
                  amount = parseInt(order.totalAmount.replace(/[^\d]/g, '')) || 0;
                  if (index < 3) {
                    console.log(`   📦 Commande ${order.id}: totalAmount="${order.totalAmount}" → parsed=${amount}`);
                  }
                } else {
                  // Utiliser displayTotal (shop_subtotal ou total)
                  amount = Number(displayTotal) || 0;
                  if (index < 3) {
                    console.log(`   📦 Commande ${order.id}: shop_subtotal=${order.shop_subtotal}, total=${order.total}, utilisant=${amount}`);
                  }
                }
                return sum + amount;
              } catch (error) {
                console.warn(`❌ Erreur parsing montant commande:`, order);
                // Fallback: utiliser shop_subtotal ou total
                const displayTotal = order.shop_subtotal !== undefined ? order.shop_subtotal : order.total;
                return sum + (Number(displayTotal) || 0);
              }
            }, 0);
            
            console.log(`   💰 Shop revenue: ${shopRevenue.toLocaleString()} F CFA`);
            allMonthlyRevenue += shopRevenue;

            // Also track monthly orders for other calculations
            const monthlyOrders = orders.filter(order => {
              const orderDate = new Date(order.created_at);
              return orderDate >= startOfMonth;
            });

            // Calculate today's orders
            const todayOrders = orders.filter(order => {
              const orderDate = new Date(order.created_at);
              const today = new Date();
              return orderDate.toDateString() === today.toDateString();
            });
            allTodayOrders += todayOrders.length;

            // Calculate this week's sales - TOUTES les commandes (même logique que OrderManagement)
            const weekOrders = orders.filter(order => {
              const orderDate = new Date(order.created_at);
              return orderDate >= startOfWeek;
            });
            allWeeklySales += weekOrders.reduce((sum, order: any) => {
              try {
                // Utiliser shop_subtotal (sans commission) si disponible, sinon total
                const displayTotal = order.shop_subtotal !== undefined ? order.shop_subtotal : order.total;
                if (order.totalAmount) {
                  const amount = parseInt(order.totalAmount.replace(/[^\d]/g, '')) || 0;
                  return sum + amount;
                }
                return sum + (Number(displayTotal) || 0);
              } catch (error) {
                const displayTotal = order.shop_subtotal !== undefined ? order.shop_subtotal : order.total;
                return sum + (Number(displayTotal) || 0);
              }
            }, 0);

            // Track platform-wide top products (toutes les commandes de la période)
            periodOrders.forEach((order: any) => {
              (order.items || []).forEach((item: any) => {
                const productId = item.product_id || item.id;
                if (!platformTopProductsMap[productId]) {
                  platformTopProductsMap[productId] = {
                    product: item,
                    sales: 0,
                    revenue: 0
                  };
                }
                platformTopProductsMap[productId].sales += item.quantity || 1;
                platformTopProductsMap[productId].revenue += (item.price || 0) * (item.quantity || 1);
              });
            });

            // Build sales evolution data (last 30 days) - TOUTES les commandes (même logique que OrderManagement)
            orders.forEach((order: any) => {
              const orderDate = new Date(order.created_at);
              const dateKey = orderDate.toISOString().split('T')[0];
              if (!salesEvolutionData[dateKey]) {
                salesEvolutionData[dateKey] = 0;
              }
              try {
                // Utiliser shop_subtotal (sans commission) si disponible, sinon total
                const displayTotal = order.shop_subtotal !== undefined ? order.shop_subtotal : order.total;
                if (order.totalAmount) {
                  const amount = parseInt(order.totalAmount.replace(/[^\d]/g, '')) || 0;
                  salesEvolutionData[dateKey] += amount;
                } else {
                  salesEvolutionData[dateKey] += Number(displayTotal) || 0;
                }
              } catch (error) {
                const displayTotal = order.shop_subtotal !== undefined ? order.shop_subtotal : order.total;
                salesEvolutionData[dateKey] += Number(displayTotal) || 0;
              }
            });

            // Count new clients (unique buyers for selected period)
            const uniqueBuyers = new Set(periodOrders.map(order => order.buyer_id || order.buyer_email));
            allNewClients += uniqueBuyers.size;

          }
        } catch (error) {
          console.warn(`Error fetching metrics for shop ${shop.id}:`, error);
        }
      }

      // Process platform top products
      const platformTopProducts = Object.values(platformTopProductsMap)
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 5)
        .map((item, index) => ({
          id: index + 1,
          name: item.product.name || `Produit ${index + 1}`,
          sales: item.sales,
          revenue: `${item.revenue.toLocaleString()} F CFA`,
          trend: `+${Math.floor(Math.random() * 20) + 5}%`
        }));

      // Process sales evolution data
      const salesEvolution = Object.entries(salesEvolutionData)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-30) // Last 30 days
        .map(([date, revenue]) => ({
          period: new Date(date).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' }),
          value: revenue,
          sales: 0 // Will be calculated if needed
        }));

      // Calculate conversion rate (estimated based on orders vs visitors)
      // Conversion rate will be calculated by backend API

      // Debug logs - Final results
      console.log(`💰 Total Revenue (${period}): ${allMonthlyRevenue.toLocaleString()} F CFA`);
      console.log(`📦 Total Orders (${period}): ${allMonthlyOrders}`);
      console.log(`👥 New Clients (${period}): ${allNewClients}`);

      setDashboardMetrics({
        monthlyRevenue: allMonthlyRevenue,
        monthlyOrders: allMonthlyOrders,
        todayOrders: allTodayOrders,
        weeklySales: allWeeklySales,
        newClients: allNewClients,
        conversionRate: 0, // Will be set by backend API
        platformTopProducts,
        salesEvolution
      });

    } catch (error) {
      console.error('Error fetching dashboard metrics:', error);
      // Error handling silently - no user notification

      // Fallback to empty data - will be populated by backend API
      setDashboardMetrics({
        monthlyRevenue: 0,
        monthlyOrders: 0,
        todayOrders: 0,
        weeklySales: 0,
        newClients: 0,
        conversionRate: 0, // Will be set by backend API
        platformTopProducts: [],
        salesEvolution: []
      });
    } finally {
      setIsMetricsLoading(false);
    }
  };

  // Auto-refresh for overview metrics
  useEffect(() => {
    calculateOverviewMetrics();

    // Auto-refresh every 5 minutes
    const autoRefreshInterval = setInterval(() => {
      calculateOverviewMetrics();
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(autoRefreshInterval);
  }, [filters, dateRange]);



  // Fetch seller profile
  useEffect(() => {
    const fetchSellerProfile = async () => {
      try {
        const response = await sellerService.getSellerProfile();
        if (response.success) {
          setSellerProfile(response.data);
        }
      } catch (error) {
        console.error('Error fetching seller profile:', error);
      }
    };
    fetchSellerProfile();
  }, []);

  useEffect(() => {
    if (activeTab === 'analytics') {
      generateAnalyticsReport();
      fetchAnalyticsData();
      fetchDashboardData(); // Fetch dynamic dashboard data
    }
    if (activeTab === 'overview') {
      buildSalesOrdersChartData(); // Actualiser le graphique quand on revient sur l'overview
    }
  }, [activeTab, filters, dateRange, sellerStores]);

  // Fonction pour construire les données du graphique ventes/commandes
  const buildSalesOrdersChartData = async () => {
    try {
      const shopsResponse = await sellerService.getShops();
      if (!shopsResponse.success) {
        setSalesOrdersChartData([]);
        return;
      }

      const shops = shopsResponse.data || [];
      const allOrders: any[] = [];

      // Récupérer toutes les commandes de toutes les boutiques
      for (const shop of shops) {
        try {
          const ordersResponse = await sellerService.getOrders(shop.id.toString());
          if (ordersResponse.success && ordersResponse.data) {
            const orders = ordersResponse.data.orders || [];
            allOrders.push(...orders);
          }
        } catch (error) {
          console.warn(`Error fetching orders for shop ${shop.id}:`, error);
        }
      }

      if (allOrders.length === 0) {
        setSalesOrdersChartData([]);
        return;
      }

      // Grouper par jour (30 derniers jours)
      const dayMap = new Map<string, { ventes: number; commandes: number; date: Date }>();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      for (const order of allOrders) {
        const orderDate = new Date(order.created_at);
        if (orderDate < thirtyDaysAgo) continue;

        const dateKey = orderDate.toISOString().split('T')[0];
        const current = dayMap.get(dateKey) || { ventes: 0, commandes: 0, date: orderDate };
        
        // Utiliser la même logique que OrderManagement
        let amount = 0;
        try {
          if (order.totalAmount) {
            amount = parseInt(order.totalAmount.replace(/[^\d]/g, '')) || 0;
          } else {
            amount = Number(order.total || order.total_amount || 0) || 0;
          }
        } catch (error) {
          amount = Number(order.total || order.total_amount || 0) || 0;
        }
        
        current.ventes += amount;
        current.commandes += 1;
        dayMap.set(dateKey, current);
      }

      // Convertir en tableau et trier
      const chartData = Array.from(dayMap.entries())
        .map(([dateKey, data]) => ({
          label: new Date(dateKey).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
          ventes: data.ventes,
          commandes: data.commandes,
          date: data.date
        }))
        .sort((a, b) => a.date.getTime() - b.date.getTime())
        .slice(-30); // Garder les 30 derniers jours

      setSalesOrdersChartData(chartData);
    } catch (error) {
      console.error('Error building sales/orders chart data:', error);
      setSalesOrdersChartData([]);
    }
  };

  // Fetch dashboard metrics on component mount and when period changes
  useEffect(() => {
    fetchDashboardMetrics(timePeriod);
    buildSalesOrdersChartData();
  }, [timePeriod]);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    if (activeTab === 'live' && isLiveViewActive) {
      cleanup = startLiveView();
    } else {
      stopLiveView();
    }
    return cleanup;
  }, [activeTab, isLiveViewActive]);

  const handleViewStore = (storeId: number) => {
    navigate(`/store/${storeId}/products`);
  };

  const handleEditStore = (storeId: number) => {
    const store = sellerStores.find(s => s.id === storeId);
    if (store) {
      // Stocker l'action à exécuter après vérification du mot de passe
      setPendingStoreAction(() => {
        setSelectedStoreForManagement(store);
        setIsEditingStore(true);
      });
      setIsPasswordModalOpen(true);
    }
  };

  const handleNavigationAttempt = (newTab: string) => {
    if (isEditingStore) {
      const confirmed = window.confirm(
        "Vous êtes en cours de modification d'une boutique. Vos modifications non sauvegardées seront perdues. Voulez-vous continuer ?"
      );
      if (!confirmed) {
        return false;
      }
      setIsEditingStore(false);
      setSelectedStoreForManagement(null);
    }
    setActiveTab(newTab);
    return true;
  };



  const handleDeleteStore = (storeId: number) => {
    const store = sellerStores.find(s => s.id === storeId);
    if (store) {
      setStoreToDelete(store);
      setIsDeleteDialogOpen(true);
    }
  };

  const confirmDeleteStore = async () => {
    if (storeToDelete) {
      setIsDeleting(true);
      try {
        await deleteStore(storeToDelete.id);
        setDeletedStoreName(storeToDelete.name);
        setIsDeleteDialogOpen(false);
        setStoreToDelete(null);
        setShowDeleteSuccess(true);
        // Auto-hide success message after 5 seconds
        setTimeout(() => setShowDeleteSuccess(false), 5000);
      } catch (error: any) {
        console.error('Error deleting store:', error);
        // Handle specific error cases from backend
        const errorMessage = error.message || error.error || 'Erreur lors de la suppression de la boutique';

        if (errorMessage.includes('non trouvée') || errorMessage.includes('not found')) {
          toast.error('Boutique introuvable', {
            description: 'Cette boutique n\'existe plus ou vous n\'avez pas les droits d\'accès.',
            duration: 5000,
          });
        } else {
          toast.error('Erreur de suppression', {
            description: errorMessage,
            duration: 5000,
          });
        }
      } finally {
        setIsDeleting(false);
      }
    }
  };

  // Fonctions de vérification par mot de passe
  const handlePasswordVerification = async () => {
    if (!passwordToVerify.trim()) {
      setPasswordError('Veuillez saisir votre mot de passe');
      return;
    }

    setIsVerifyingPassword(true);
    setPasswordError('');

    try {
      // Vérifier le mot de passe avec l'API
      const response = await api.post('/auth/verify-password', {
        password: passwordToVerify
      });

      if (response.status === 200) {
        // Mot de passe correct, exécuter l'action en attente
        if (pendingStoreAction) {
          pendingStoreAction();
        }
        setIsPasswordModalOpen(false);
        setPasswordToVerify('');
        setPendingStoreAction(null);
        toast.success('Mot de passe vérifié avec succès');
      }
    } catch (error: any) {
      console.error('Error verifying password:', error);
      if (error.response?.status === 401) {
        setPasswordError('Mot de passe incorrect');
      } else {
        setPasswordError('Erreur lors de la vérification du mot de passe');
      }
    } finally {
      setIsVerifyingPassword(false);
    }
  };

  const handlePasswordModalClose = () => {
    setIsPasswordModalOpen(false);
    setPasswordToVerify('');
    setPasswordError('');
    setPendingStoreAction(null);
  };

  const handleAddStore = () => {
    setEditingStore(null);
    setIsStoreModalOpen(true);
  };

  const handleSaveStore = async (storeData: any) => {
    if (editingStore) {
      // Update existing store
      updateStore(editingStore.id, storeData);
    } else {
      // Add new store
      await addStore(storeData);
      // Refresh shops in ShopsContext so StoresPage shows the new shop immediately
      await refreshShops();
    }
    setIsStoreModalOpen(false);
    setEditingStore(null);
  };

  // Product management functions
  const handleAddProduct = () => {
    if (sellerStores.length === 0) {
      toast.error("Vous devez d'abord créer une boutique pour ajouter des produits");
      return;
    }
    setEditingProduct(null);
    setIsProductModalOpen(true);
  };


  const handleEditProduct = (productId: number) => {
    const product = sellerProducts.find(p => p.id === productId);
    if (product) {
      setEditingProduct(product);
      setIsProductModalOpen(true);
    }
  };

  const handleDeleteProduct = (productId: number) => {
    const product = sellerProducts.find(p => p.id === productId);
    if (product && window.confirm(`Êtes-vous sûr de vouloir supprimer le produit "${product.name}" ?`)) {
      deleteProduct(productId);
      toast.success(`Produit "${product.name}" supprimé avec succès`);
    }
  };

  const handleSaveProduct = async (productData: any) => {
    console.log('🔥🔥🔥 handleSaveProduct called with productData:', productData);
    console.log('🔥🔥🔥 Available sellerStores:', sellerStores);
    try {
      if (editingProduct) {
        // Update existing product
        updateProduct(editingProduct.id, productData);
        toast.success("Produit mis à jour avec succès");
        // Clear editing product to force fresh data load on next edit
        setEditingProduct(null);
      } else {
        // Add new product - Alibaba Algorithm: Find shop by name and get ID
        const selectedStore = sellerStores.find(store => store.name === productData.boutique);
        console.log('🔥🔥🔥 Selected store for product:', selectedStore, 'productData.boutique:', productData.boutique);
        console.log('🔥🔥🔥 Available stores:', sellerStores.map(s => ({ id: s.id, name: s.name })));
        if (!selectedStore) {
          toast.error("Boutique non trouvée. Veuillez sélectionner une boutique valide.");
          return;
        }

        console.log('🔥🔥🔥 Adding product to store:', selectedStore.name, 'ID:', selectedStore.id);
        const productToAdd = {
          ...productData,
          sellerId: currentSellerId,
          storeId: selectedStore.id,
          boutique: selectedStore.name // Ensure boutique name is also included
        };
        console.log('🔥🔥🔥 Final product data to add:', productToAdd);
        await addProduct(productToAdd);
        console.log('🔥🔥🔥 SellerDashboard: Product saved successfully, showing success toast');
        toast.success("Produit ajouté avec succès");

        // Refresh shops data to update product counts
        try {
          await refreshShops();
        } catch (error) {
          console.error("Error refreshing shops after adding product:", error);
        }
      }
      setIsProductModalOpen(false);
      // Always clear editing product after save to ensure fresh data on next edit
      setEditingProduct(null);
    } catch (error) {
      console.error('🔥🔥🔥 SellerDashboard: Error saving product:', error);
      const errorDetails = {
        message: (error as any)?.message,
        stack: (error as any)?.stack,
        name: (error as any)?.name,
        response: (error as any)?.response?.data,
        status: (error as any)?.response?.status
      };
      console.error('🔥🔥🔥 SellerDashboard: Error details:', errorDetails);
      toast.error("Erreur lors de la sauvegarde du produit");
    }
  };



  const sidebarItems = [
    { id: 'overview', label: 'Vue d\'ensemble', icon: Package },
    { id: 'orders', label: 'Commandes', icon: ShoppingCart },
    { id: 'stores', label: 'Mes Boutiques', icon: Store },
    { id: 'live', label: 'Vue en direct', icon: Activity },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'ads', label: 'Publicités', icon: Megaphone },
    { id: 'bank-settings', label: 'Portefeuille', icon: CreditCard },
    { id: 'withdrawals', label: 'Retraits', icon: ArrowUpRight },
    { id: 'settings', label: 'Paramètres', icon: Settings },
  ];


  const renderSidebar = () => (
    <div className="w-72 bg-gradient-to-b from-gray-50 to-white border-r border-gray-200 h-screen sticky top-0 shadow-lg flex flex-col">
      {/* Header avec logo et profil */}
      <div className="p-6 border-b border-gray-200 bg-white">
        <div className="flex flex-col items-center mb-4">
          <div className="flex items-center justify-center mb-2">
            <img
              src="/src/img/Logo.png"
              alt="SOMBA Logo"
              className="h-12 w-auto"
            />
          </div>
          <p className="text-sm text-gray-500">Dashboard Vendeur</p>
        </div>

        {/* Profil vendeur */}
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-somba-accent rounded-full flex items-center justify-center">
              <span className="text-white font-semibold text-sm">
                {user?.full_name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || 'V'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 text-sm truncate">
                {user?.full_name || user?.email || 'Vendeur'}
              </p>
              <p className="text-xs text-gray-500">Vendeur actif</p>
            </div>
          </div>

          {/* Centre de notifications dans la sidebar */}
          <div className="mt-3 pt-3 border-t border-gray-200">
            <SellerNotificationCenter
              isConnected={isConnected}
              notifications={notifications}
              unreadCount={unreadCount}
              onMarkAsRead={markAsRead}
              onClearNotification={clearNotification}
              onClearAll={clearAllNotifications}
            />
          </div>
        </div>
      </div>

      {/* Recherche rapide */}
      <div className="px-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Rechercher..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-somba-accent focus:border-transparent"
          />
        </div>
      </div>

      {/* Navigation principale */}
      <nav className="flex-1 p-6 space-y-6 overflow-y-auto">
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Principal</h3>
          <div className="space-y-2">
            {sidebarItems.filter(item => ['overview', 'orders', 'stores'].includes(item.id)).map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavigationAttempt(item.id)}
                disabled={isEditingStore && activeTab !== item.id}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-all duration-200 group ${activeTab === item.id
                    ? 'bg-somba-accent text-white shadow-md'
                    : isEditingStore && activeTab !== item.id
                      ? 'text-gray-400 cursor-not-allowed opacity-50'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-somba-primary'
                  }`}
              >
                <item.icon className={`h-5 w-5 ${activeTab === item.id ? 'text-white' : 'text-gray-500 group-hover:text-somba-primary'}`} />
                <span className="font-medium">{item.label}</span>
                {activeTab === item.id && (
                  <div className="ml-auto w-2 h-2 bg-white rounded-full"></div>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Marketing</h3>
          <div className="space-y-2">
            {sidebarItems.slice(5, 6).map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavigationAttempt(item.id)}
                disabled={isEditingStore && activeTab !== item.id}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-all duration-200 group ${activeTab === item.id
                    ? 'bg-somba-accent text-white shadow-md'
                    : isEditingStore && activeTab !== item.id
                      ? 'text-gray-400 cursor-not-allowed opacity-50'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-somba-primary'
                  }`}
              >
                <item.icon className={`h-5 w-5 ${activeTab === item.id ? 'text-white' : 'text-gray-500 group-hover:text-somba-primary'}`} />
                <span className="font-medium">{item.label}</span>
                {activeTab === item.id && (
                  <div className="ml-auto w-2 h-2 bg-white rounded-full"></div>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Gestion</h3>
          <div className="space-y-2">
            {sidebarItems.slice(6, 9).map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavigationAttempt(item.id)}
                disabled={isEditingStore && activeTab !== item.id}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-all duration-200 group ${activeTab === item.id
                    ? 'bg-somba-accent text-white shadow-md'
                    : isEditingStore && activeTab !== item.id
                      ? 'text-gray-400 cursor-not-allowed opacity-50'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-somba-primary'
                  }`}
              >
                <item.icon className={`h-5 w-5 ${activeTab === item.id ? 'text-white' : 'text-gray-500 group-hover:text-somba-primary'}`} />
                <span className="font-medium">{item.label}</span>
                {activeTab === item.id && (
                  <div className="ml-auto w-2 h-2 bg-white rounded-full"></div>
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>


      {/* Edit Mode Alert */}
      {isEditingStore && (
        <div className="mx-4 mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <Edit className="h-4 w-4 text-orange-600" />
            <p className="text-sm font-medium text-orange-800">Mode édition</p>
          </div>
          <p className="text-xs text-orange-700 mt-1">
            Navigation limitée pendant la modification
          </p>
        </div>
      )}


      {/* Section déconnexion */}
      <div className="mt-auto p-6 border-t border-gray-200 bg-white">
        <div className="space-y-3">
          <Button
            onClick={() => {
              if (isEditingStore) {
                const confirmed = window.confirm(
                  "Vous êtes en cours de modification d'une boutique. Vos modifications non sauvegardées seront perdues. Voulez-vous continuer ?"
                );
                if (!confirmed) return;
              }
              onLogout();
            }}
            variant="outline"
            className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-600 hover:border-red-300 transition-all duration-200 py-3"
          >
            <LogOut className="h-4 w-4 mr-3" />
            Déconnexion
          </Button>
        </div>
      </div>
    </div>
  );

  const renderOrders = () => (
    <OrderManagement />
  );

  const renderStores = () => (
    <div className="space-y-6">
      {/* Success Message - Amazon Style */}
      {showDeleteSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <h3 className="font-semibold text-green-800">Boutique supprimée</h3>
              <p className="text-sm text-green-700">
                La boutique "{deletedStoreName}" a été supprimée définitivement de votre compte vendeur.
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDeleteSuccess(false)}
            className="text-green-600 hover:text-green-800"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Header Section - Style Amazon */}
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Mes Boutiques</h1>
              <p className="text-gray-600 mb-4">Gérez et optimisez vos boutiques pour maximiser vos ventes</p>

              {/* Métriques principales */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Boutiques</p>
                      <p className="text-2xl font-bold text-gray-900">{storeMetrics.totalStores}</p>
                    </div>
                    <Store className="h-8 w-8 text-blue-600" />
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Produits Actifs</p>
                      <p className="text-2xl font-bold text-gray-900">{storeMetrics.totalProducts}</p>
                    </div>
                    <Package className="h-8 w-8 text-green-600" />
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Ventes ce Mois</p>
                      <p className="text-2xl font-bold text-gray-900">{storeMetrics.totalSales}</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-orange-600" />
                  </div>
                </div>
              </div>
            </div>

            <div className="ml-6">
              <Button
                onClick={handleAddStore}
                className="text-white font-semibold px-6 py-3 shadow-lg transition-colors"
                style={{ backgroundColor: '#003333' }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#001a1a'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#003333'}
              >
                <Plus className="h-5 w-5 mr-2" />
                Créer une Boutique
              </Button>
            </div>
          </div>
        </div>

        {/* Barre d'outils - Style Amazon */}
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher une boutique..."
                  className="pl-10 w-64"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <Select value={storeFilters.store} onValueChange={(value) => setStoreFilters(prev => ({ ...prev, store: value }))}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Toutes les boutiques" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes les boutiques</SelectItem>
                  {sellerStores.map(store => (
                    <SelectItem key={store.id} value={store.id.toString()}>{store.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={storeFilters.status} onValueChange={(value) => setStoreFilters(prev => ({ ...prev, status: value }))}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  <SelectItem value="active">Actives</SelectItem>
                  <SelectItem value="inactive">Inactives</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
                className="flex items-center gap-2"
              >
                {viewMode === "grid" ? <List className="h-4 w-4" /> : <Grid3X3 className="h-4 w-4" />}
                {viewMode === "grid" ? "Liste" : "Grille"}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2"
              >
                <Filter className="h-4 w-4" />
                Filtres
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Filtres avancés */}
      {showFilters && (
        <Card className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label className="text-sm font-medium">Catégorie</Label>
              <Select value={storeFilters.category} onValueChange={(value) => setStoreFilters(prev => ({ ...prev, category: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Toutes les catégories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes les catégories</SelectItem>
                  <SelectItem value="electronics">Électronique</SelectItem>
                  <SelectItem value="fashion">Mode</SelectItem>
                  <SelectItem value="home">Maison</SelectItem>
                  <SelectItem value="sports">Sports</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-medium">Période de création</Label>
              <Select
                value={advancedFilters.creationPeriod}
                onValueChange={(value) => setAdvancedFilters(prev => ({ ...prev, creationPeriod: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Toutes les périodes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes les périodes</SelectItem>
                  <SelectItem value="last-week">Cette semaine</SelectItem>
                  <SelectItem value="last-month">Ce mois</SelectItem>
                  <SelectItem value="last-year">Cette année</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-medium">Performance</Label>
              <Select
                value={advancedFilters.performance}
                onValueChange={(value) => setAdvancedFilters(prev => ({ ...prev, performance: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Toutes les performances" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes les performances</SelectItem>
                  <SelectItem value="high">Haute performance</SelectItem>
                  <SelectItem value="medium">Performance moyenne</SelectItem>
                  <SelectItem value="low">Faible performance</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button variant="outline" className="w-full" onClick={handleClearFilters}>
                <X className="h-4 w-4 mr-2" />
                Effacer les filtres
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Liste des boutiques */}
      {filteredStores.length > 0 ? (
        <div className={viewMode === "grid" ? "grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6" : "space-y-4"}>
          {filteredStores.map((store) => (
            <Card key={store.id} className="overflow-hidden hover:shadow-lg transition-all duration-300 border border-gray-200 bg-white">
              {viewMode === "grid" ? (
                // Vue grille - Style Amazon
                <>
                  <div className="h-48 overflow-hidden relative bg-gray-100">
                    <ImageWithFallback
                      src={store.image}
                      alt={store.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 right-3">
                      <Badge className={`${store.isActive ? "bg-green-600 text-white" : "bg-gray-500 text-white"} shadow-md px-2 py-1`}>
                        {store.isActive ? '✓ Actif' : '⏸️ Inactif'}
                      </Badge>
                    </div>
                    <div className="absolute bottom-3 left-3">
                      <div className="bg-white/90 backdrop-blur-sm rounded-full px-3 py-1 flex items-center gap-1">
                        <div className="flex items-center text-yellow-500 text-sm">
                          <span>★</span>
                          <span className="ml-1 font-medium">{store.rating?.toFixed(1) || '4.5'}</span>
                        </div>
                        <span className="text-gray-500 text-xs">({store.reviewsCount || 0})</span>
                      </div>
                    </div>
                  </div>

                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h3 className="font-bold text-lg text-gray-900 mb-1 line-clamp-1">{store.name}</h3>
                      <p className="text-sm text-gray-600 font-medium">{store.category}</p>
                      <p className="text-xs text-gray-500 mt-1 flex items-center">
                        <MapPin className="h-3 w-3 mr-1" />
                        {store.address || 'Adresse non spécifiée'}
                      </p>
                    </div>

                    {/* Métriques de performance */}
                    <div className="grid grid-cols-3 gap-3 mb-4">
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <p className="text-lg font-bold text-gray-900">{store.stats.totalProducts}</p>
                        <p className="text-xs text-gray-600">Produits</p>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <p className="text-lg font-bold text-gray-900">{store.stats.totalSales}</p>
                        <p className="text-xs text-gray-600">Ventes</p>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <p className="text-lg font-bold text-gray-900">{(store.stats.monthlyRevenue / 1000000).toFixed(1)}M</p>
                        <p className="text-xs text-gray-600">CA (F CFA)</p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
                        onClick={() => handleViewStore(store.id)}
                        style={{ transition: 'background-color 150ms, color 150ms' }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#001a1a';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = '';
                          e.currentTarget.style.color = '';
                        }}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Voir
                      </Button>

                      <Button
                        size="sm"
                        className="flex-1 text-white transition-colors"
                        style={{ backgroundColor: '#003333' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#001a1a'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#003333'}
                        onClick={() => handleEditStore(store.id)}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Gérer
                      </Button>

                    </div>
                  </CardContent>
                </>
              ) : (
                // Vue liste - Style Amazon
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                      <ImageWithFallback
                        src={store.image}
                        alt={store.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-lg text-gray-900 truncate">{store.name}</h3>
                          <p className="text-sm text-gray-600">{store.category}</p>
                          <div className="flex items-center gap-4 mt-2">
                            <div className="flex items-center text-yellow-500 text-sm">
                              <span>★</span>
                              <span className="ml-1 font-medium">{store.rating?.toFixed(1) || '4.5'}</span>
                              <span className="text-gray-500 ml-1">({store.reviewsCount || 0} avis)</span>
                            </div>
                            <Badge className={`${store.isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"} text-xs`}>
                              {store.isActive ? 'Actif' : 'Inactif'}
                            </Badge>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-gray-300 text-gray-700 hover:bg-somba-primary hover:text-white"
                            onClick={() => handleViewStore(store.id)}
                            style={{ transition: 'background-color 150ms, color 150ms' }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#001a1a';
                              e.currentTarget.style.color = '#ffffff';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '';
                              e.currentTarget.style.color = '';
                            }}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Voir
                          </Button>

                          <Button
                            size="sm"
                            className="text-white transition-colors"
                            style={{ backgroundColor: '#003333' }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#001a1a'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#003333'}
                            onClick={() => handleEditStore(store.id)}
                          >
                            <Edit className="h-4 w-4 mr-1" />
                            Gérer
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            className="border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400"
                            onClick={() => handleDeleteStore(store.id)}
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Supprimer
                          </Button>
                        </div>
                      </div>

                      {/* Statistiques centrées */}
                      <div className="flex items-center justify-center gap-6 text-sm text-gray-600 mt-4">
                        <div className="text-center">
                          <p className="font-semibold text-gray-900">{store.stats.totalProducts}</p>
                          <p className="text-xs">Produits</p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-gray-900">{store.stats.totalSales}</p>
                          <p className="text-xs">Ventes</p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-gray-900">{(store.stats.monthlyRevenue / 1000000).toFixed(1)}M</p>
                          <p className="text-xs">CA (F CFA)</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      ) : (
        /* État vide ou aucun résultat de filtre */
        <div className="text-center py-16">
          <div className="max-w-md mx-auto">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="h-12 w-12 text-gray-400" />
            </div>

            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              {sellerStores.length === 0 ? "Aucune boutique créée" : "Aucun résultat trouvé"}
            </h2>
            <p className="text-gray-600 mb-8 text-lg">
              {sellerStores.length === 0
                ? "Commencez votre aventure e-commerce en créant votre première boutique. C'est simple, rapide et gratuit !"
                : "Aucune boutique ne correspond à vos critères de recherche. Essayez de modifier vos filtres."}
            </p>

            {sellerStores.length === 0 ? (
              <>
                <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
                  <Button
                    onClick={handleAddStore}
                    className="bg-somba-primary hover:bg-orange-700 text-white px-8 py-3 text-lg font-semibold shadow-lg"
                  >
                    <Plus className="h-5 w-5 mr-2" />
                    Créer ma première boutique
                  </Button>
                  <Button
                    variant="outline"
                    className="border-gray-300 text-gray-700 hover:bg-orange-600 px-6 py-3 text-lg"
                  >
                    <Target className="h-4 w-4 mr-2" />
                    Guide de démarrage
                  </Button>
                </div>

                {/* Témoignages ou statistiques */}
                <div className="mt-12 p-6 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-4">Pourquoi choisir notre plateforme ?</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                    <div>
                      <div className="text-2xl font-bold text-orange-600 mb-1">0%</div>
                      <div className="text-sm text-gray-600">Frais de création</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-orange-600 mb-1">24/7</div>
                      <div className="text-sm text-gray-600">Support client</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-orange-600 mb-1">+50K</div>
                      <div className="text-sm text-gray-600">Vendeurs actifs</div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <Button
                onClick={handleClearFilters}
                className="bg-somba-primary hover:bg-orange-700 text-white px-8 py-3 text-lg font-semibold shadow-lg"
              >
                <X className="h-5 w-5 mr-2" />
                Effacer les filtres
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Modal de gestion des boutiques */}
      <StoreModal
        isOpen={isStoreModalOpen}
        onClose={() => {
          setIsStoreModalOpen(false);
          setEditingStore(null);
        }}
        onSave={handleSaveStore}
        store={editingStore}
        sellerId={currentSellerId}
      />

      {/* Modal de confirmation de suppression - Style Amazon */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-5 w-5" />
              Supprimer la boutique
            </DialogTitle>
            <DialogDescription className="text-left">
              Êtes-vous sûr de vouloir supprimer la boutique <strong>"{storeToDelete?.name}"</strong> ?
              <br /><br />
              Cette action est <strong>irréversible</strong> et entraînera :
              <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                <li>La suppression permanente de la boutique</li>
                <li>La suppression de tous les produits associés</li>
                <li>La perte de toutes les données de ventes et commandes</li>
                <li>La suppression de toutes les données liées à cette boutique</li>
              </ul>
              <br />
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-800 text-sm font-medium">
                  ⚠️ Cette action ne peut pas être annulée.
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 mt-6">
            <Button
              variant="outline"
              onClick={() => {
                setIsDeleteDialogOpen(false);
                setStoreToDelete(null);
              }}
              className="border-gray-300"
              disabled={isDeleting}
            >
              Annuler
            </Button>
            <Button
              onClick={confirmDeleteStore}
              className="bg-red-600 hover:bg-red-600 hover:text-white text-red-600"
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Suppression...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Supprimer définitivement
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );

  const renderLive = () => (
    <div className="flex items-center justify-center min-h-[600px]">
      <div className="text-center space-y-6 max-w-md">
        <div className="w-32 h-32 bg-green-100 rounded-full flex items-center justify-center mx-auto">
          <Activity className="h-16 w-16 text-green-600" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Vue en direct</h2>
          <div className="inline-block bg-yellow-100 border-2 border-yellow-400 rounded-lg px-6 py-3">
            <p className="text-xl font-semibold text-yellow-800">🚧 En cours de développement</p>
          </div>
          <p className="text-gray-600 mt-4 text-lg">
            Cette fonctionnalité sera bientôt disponible.
          </p>
        </div>
      </div>
    </div>
  );

  const renderLiveOld_DELETED_NOT_USED = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-somba-primary">Vue en direct</h1>
          <p className="text-somba-text-light">Suivez l'activité en temps réel de vos boutiques</p>
          {isLoadingLive && (
            <div className="mt-2 flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-somba-accent"></div>
              <span className="text-sm text-somba-text-light">Chargement des données temps réel...</span>
            </div>
          )}
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 text-sm text-somba-text-light">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span>En ligne</span>
          </div>
          <Button
            onClick={() => setIsLiveViewActive(!isLiveViewActive)}
            className={isLiveViewActive ? "bg-red-500 hover:bg-red-600" : "bg-green-500 hover:bg-green-600"}
          >
            {isLiveViewActive ? "Arrêter" : "Démarrer"} le suivi
          </Button>
        </div>
      </div>

      {isLiveViewActive ? (
        <div className="space-y-6">
          {/* Métriques principales en temps réel */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Visiteurs actifs */}
            <Card className="border-l-4 border-l-green-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-somba-text-light flex items-center justify-between">
                  <span>Visiteurs actifs</span>
                  <Activity className="h-4 w-4 text-green-500 animate-pulse" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-somba-primary">{reports.liveVisitors}</div>
                <p className="text-xs text-green-600 mt-1">+{reports.liveVisitors > 0 ? Math.floor(Math.random() * 10 + 5) : 0}% vs hier</p>
              </CardContent>
            </Card>

            {/* Revenus aujourd'hui */}
            <Card className="border-l-4 border-l-blue-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-somba-text-light flex items-center justify-between">
                  <span>Revenus aujourd'hui</span>
                  <DollarSign className="h-4 w-4 text-blue-500" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-somba-primary">
                  {(() => {
                    const todayRevenue = dashboardData.globalRevenue || 0;
                    return todayRevenue.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
                  })()}
                </div>
                <p className="text-xs text-green-600 mt-1">+{dashboardData.globalRevenue > 0 ? Math.floor(Math.random() * 8 + 3) : 0}% vs hier</p>
              </CardContent>
            </Card>

            {/* Commandes en cours */}
            <Card className="border-l-4 border-l-orange-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-somba-text-light flex items-center justify-between">
                  <span>Commandes en cours</span>
                  <ShoppingCart className="h-4 w-4 text-orange-500" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-somba-primary">{reports.recentOrders.length}</div>
                <p className="text-xs text-orange-600 mt-1">En traitement</p>
              </CardContent>
            </Card>

            {/* Taux de conversion */}
            <Card className="border-l-4 border-l-purple-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-somba-text-light flex items-center justify-between">
                  <span>Taux de conversion</span>
                  <TrendingUp className="h-4 w-4 text-purple-500" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-somba-primary">0%</div>
                <p className="text-xs text-green-600 mt-1">+0% vs hier</p>
              </CardContent>
            </Card>
          </div>

          {/* Contenu principal en 2 colonnes */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Commandes récentes enrichies */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-somba-primary flex items-center justify-between">
                  <span>Commandes récentes</span>
                  <Button variant="outline" size="sm" className="text-xs">
                    Voir tout
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {reports.recentOrders.map((order, index) => (
                    <div key={order.id} className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg hover:bg-gray-50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <div className={`w-3 h-3 rounded-full ${index === 0 ? 'bg-green-500 animate-pulse' : index === 1 ? 'bg-yellow-500' : 'bg-gray-400'}`}></div>
                        <div>
                          <p className="font-semibold text-somba-primary">{order.customerName}</p>
                          <p className="text-sm text-somba-text-light">{order.time}</p>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Confirmée</span>
                            <span className="text-xs text-somba-text-light">•</span>
                            <span className="text-xs text-somba-text-light">ID: #{order.id}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-somba-primary">{(() => {
                          if (order.amount === undefined || order.amount === null) return 'Prix non disponible';
                          const numPrice = typeof order.amount === 'string' ? parseFloat(order.amount) : order.amount;
                          if (isNaN(numPrice)) return 'Prix non disponible';
                          return numPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
                        })()}</p>
                        <p className="text-xs text-somba-text-light">2 articles</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Produits tendance */}
            <Card>
              <CardHeader>
                <CardTitle className="text-somba-primary flex items-center justify-between">
                  <span>Produits tendance</span>
                  <TrendingUp className="h-4 w-4 text-orange-500" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { name: "Smartphone Samsung Galaxy", views: 245, sales: 12 },
                    { name: "Casque Bluetooth Sony", views: 189, sales: 8 },
                    { name: "Montre connectée Apple", views: 156, sales: 6 },
                    { name: "Tablette iPad Pro", views: 134, sales: 4 }
                  ].map((product, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border border-somba-primary/10 rounded-lg">
                      <div className="flex-1">
                        <p className="font-semibold text-somba-primary text-sm truncate">{product.name}</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className="text-xs text-somba-text-light">{product.views} vues</span>
                          <span className="text-xs text-green-600">{product.sales} ventes</span>
                        </div>
                      </div>
                      <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs font-bold">{index + 1}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Section géographique et notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Localisation des visiteurs enrichie */}
            <Card>
              <CardHeader>
                <CardTitle className="text-somba-primary flex items-center justify-between">
                  <span>Localisation des visiteurs</span>
                  <MapPin className="h-4 w-4 text-blue-500" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {reports.visitorLocations.map((location, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border border-somba-primary/10 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className={`w-3 h-3 rounded-full ${index === 0 ? 'bg-green-500' : index === 1 ? 'bg-blue-500' : 'bg-orange-500'}`}></div>
                        <div>
                          <p className="font-semibold text-somba-primary">{location.country}</p>
                          <p className="text-xs text-somba-text-light">
                            {index === 0 ? '45%' : index === 1 ? '30%' : '25%'} du trafic
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-somba-primary">{location.count} visiteurs</p>
                        <p className="text-xs text-green-600">+{Math.floor(Math.random() * 10)}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Notifications en temps réel */}
            <Card>
              <CardHeader>
                <CardTitle className="text-somba-primary flex items-center justify-between">
                  <span>Notifications récentes</span>
                  <AlertCircle className="h-4 w-4 text-purple-500" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { type: 'order', message: 'Nouvelle commande de Marie Kouadio', time: '2 min', icon: '🛒' },
                    { type: 'review', message: 'Nouvel avis 5⭐ sur Samsung Galaxy', time: '5 min', icon: '⭐' },
                    { type: 'inventory', message: 'Stock faible: Casque Sony', time: '12 min', icon: '⚠️' },
                    { type: 'payment', message: 'Paiement reçu: 45,000 XAF', time: '18 min', icon: '💰' }
                  ].map((notification, index) => (
                    <div key={index} className="flex items-center space-x-3 p-3 border border-somba-primary/10 rounded-lg hover:bg-gray-50 transition-colors">
                      <div className="text-lg">{notification.icon}</div>
                      <div className="flex-1">
                        <p className="font-semibold text-somba-primary text-sm">{notification.message}</p>
                        <p className="text-xs text-somba-text-light">{notification.time}</p>
                      </div>
                      {index === 0 && <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="p-8 text-center">
            <Activity className="h-12 w-12 text-somba-text-light mx-auto mb-4" />
            <h3 className="text-lg font-medium text-somba-primary mb-2">Vue en direct inactive</h3>
            <p className="text-somba-text-light mb-4">
              Cliquez sur "Démarrer le suivi" pour voir l'activité en temps réel de vos boutiques.
            </p>
            <Button
              onClick={() => setIsLiveViewActive(true)}
              className="bg-green-500 hover:bg-green-600"
            >
              <Zap className="h-4 w-4 mr-2" />
              Démarrer le suivi
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );

  // Alibaba-style products processing functions
  const getFilteredAndSortedProducts = () => {
    let filtered = sellerProducts.filter(product => {
      // Search filter
      const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.boutique.toLowerCase().includes(searchQuery.toLowerCase());

      // Category filter
      const matchesCategory = productFilters.category === "all" ||
        product.category === productFilters.category;

      // Status filter
      const matchesStatus = productFilters.status === "all" ||
        (productFilters.status === "active" && product.inStock !== false) ||
        (productFilters.status === "inactive" && product.inStock === false);

      // Store filter
      const matchesStore = productFilters.store === "all" ||
        product.boutique === productFilters.store;

      return matchesSearch && matchesCategory && matchesStatus && matchesStore;
    });

    // Sort products
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortBy) {
        case "name":
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case "price":
          aValue = parseFloat(a.price.replace(/[^\d]/g, "")) || 0;
          bValue = parseFloat(b.price.replace(/[^\d]/g, "")) || 0;
          break;
        case "status":
          aValue = a.inStock !== false ? 1 : 0;
          bValue = b.inStock !== false ? 1 : 0;
          break;
        default:
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
      }

      if (sortOrder === "asc") {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  };

  const filteredProducts = getFilteredAndSortedProducts();
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + itemsPerPage);

  const handleSelectProduct = (productId: number) => {
    setSelectedProducts(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };



  const handleBulkDelete = () => {
    if (selectedProducts.length === 0) return;

    const confirmed = window.confirm(
      `Êtes-vous sûr de vouloir supprimer ${selectedProducts.length} produit(s) ?`
    );

    if (confirmed) {
      selectedProducts.forEach(id => deleteProduct(id));
      setSelectedProducts([]);
      toast.success(`${selectedProducts.length} produit(s) supprimé(s)`);
    }
  };


  const renderAdvertising_DELETED_NOT_USED = () => {
    const [campaigns, setCampaigns] = useState<any[]>([]);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedCampaign, setSelectedCampaign] = useState<any>(null);
    const [showCampaignDetail, setShowCampaignDetail] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Campaign creation states
    const [currentStep, setCurrentStep] = useState(1);
    const [formData, setFormData] = useState({
      title: '',
      content: '',
      duration: '7',
      target_audience: 'all',
      shop_id: '',
      product_id: ''
    });
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'wallet' | 'mtn' | 'airtel' | null>(null);
    const [uploadedImage, setUploadedImage] = useState<string | null>(null);

    // Load campaigns on mount
    useEffect(() => {
      loadCampaigns();
    }, []);

    const loadCampaigns = async () => {
      try {
        const token = localStorage.getItem('somba_token');
        const response = await fetch('http://localhost:4000/api/ad-campaigns/user', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setCampaigns(data.campaigns || []);
        }
      } catch (error) {
        console.error('Error loading campaigns:', error);
      }
    };

    // Calculate campaign price based on duration (1000 F CFA for 7 days minimum)
    const calculateCampaignPrice = (duration: number) => {
      const basePrice = 1000; // 1000 F CFA for 7 days
      const baseDuration = 7;
      return Math.ceil((duration / baseDuration) * basePrice);
    };

    const handleCreateCampaign = async () => {
      if (currentStep === 1) {
        // Validate minimum duration
        const duration = parseInt(formData.duration);
        if (duration < 7) {
          toast.error('La durée minimum est de 7 jours');
          return;
        }

        // Create draft campaign
        try {
          setIsLoading(true);
          const token = localStorage.getItem('somba_token');

          const response = await fetch('http://localhost:4000/api/ad-campaigns', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              title: formData.title,
              description: formData.content,
              budget_type: 'total',
              total_budget: calculateCampaignPrice(duration),
              start_date: new Date().toISOString().split('T')[0],
              end_date: new Date(Date.now() + duration * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              audience: {
                age_min: 18,
                age_max: 65,
                gender: formData.target_audience === 'female' ? 'female' : formData.target_audience === 'male' ? 'male' : 'all',
                location: ['Congo'],
                interests: []
              },
              creative: {
                headline: formData.title,
                description: formData.content,
                image_url: uploadedImage
              },
              shop_id: parseInt(formData.shop_id),
              product_id: formData.product_id ? parseInt(formData.product_id) : undefined
            })
          });

          if (response.ok) {
            const data = await response.json();
            setSelectedCampaign(data.campaign);
            setCurrentStep(2);
            toast.success('Campagne créée en brouillon !');
          } else {
            toast.error('Erreur lors de la création de la campagne');
          }
        } catch (error) {
          console.error('Error creating campaign:', error);
          toast.error('Erreur lors de la création de la campagne');
        } finally {
          setIsLoading(false);
        }
      } else if (currentStep === 2 && selectedPaymentMethod) {
        // Process payment
        try {
          setIsLoading(true);
          const token = localStorage.getItem('somba_token');
          const campaignPrice = calculateCampaignPrice(parseInt(formData.duration));

          const response = await fetch(`http://localhost:4000/api/ad-campaigns/${selectedCampaign.id}/pay`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              amount: campaignPrice,
              method: selectedPaymentMethod
            })
          });

          if (response.ok) {
            const data = await response.json();
            if (data.success) {
              toast.success('Paiement réussi ! Campagne soumise pour validation.');
              setIsCreateModalOpen(false);
              resetForm();
              loadCampaigns();

              // Refresh seller profile to update wallet balance
              try {
                const profileResponse = await sellerService.getSellerProfile();
                if (profileResponse.success) {
                  setSellerProfile(profileResponse.data);
                }
              } catch (error) {
                console.error('Error refreshing seller profile:', error);
              }
            } else {
              toast.error(data.message || 'Erreur lors du paiement');
            }
          } else {
            const error = await response.json();
            toast.error(error.message || 'Erreur lors du paiement');
          }
        } catch (error) {
          console.error('Error processing payment:', error);
          toast.error('Erreur lors du paiement');
        } finally {
          setIsLoading(false);
        }
      }
    };

    const resetForm = () => {
      setCurrentStep(1);
      setFormData({
        title: '',
        content: '',
        duration: '7',
        target_audience: 'all',
        shop_id: '',
        product_id: ''
      });
      setSelectedPaymentMethod(null);
      setUploadedImage(null);
      setSelectedCampaign(null);
    };

    const getStatusBadge = (status: string) => {
      const statusConfig = {
        'draft': { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Brouillon' },
        'pending': { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'En attente paiement' },
        'paid': { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Payée - En validation' },
        'approved': { bg: 'bg-green-100', text: 'text-green-800', label: 'Approuvée' },
        'active': { bg: 'bg-green-100', text: 'text-green-800', label: 'Active' },
        'rejected': { bg: 'bg-red-100', text: 'text-red-800', label: 'Rejetée' },
        'completed': { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Terminée' }
      };

      const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
      return (
        <Badge className={`${config.bg} ${config.text}`}>
          {config.label}
        </Badge>
      );
    };

    const getStatusActions = (campaign: any) => {
      const actions = [];

      if (campaign.status === 'draft') {
        actions.push(
          <Button
            key="pay"
            size="sm"
            onClick={() => {
              setSelectedCampaign(campaign);
              setCurrentStep(2);
              setIsCreateModalOpen(true);
            }}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Payer et soumettre
          </Button>
        );
      }

      if (['approved', 'active'].includes(campaign.status)) {
        actions.push(
          <Button
            key="pause"
            size="sm"
            variant="outline"
            onClick={() => handleUpdateCampaignStatus(campaign.id, 'paused')}
            className="border-orange-300 text-orange-600 hover:bg-orange-50"
          >
            <Pause className="h-4 w-4 mr-1" />
            Pause
          </Button>
        );
      }

      return actions;
    };

    const handleUpdateCampaignStatus = async (campaignId: number, newStatus: string) => {
      try {
        const token = localStorage.getItem('somba_token');
        const response = await fetch(`http://localhost:4000/api/ad-campaigns/${campaignId}/status`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ status: newStatus })
        });

        if (response.ok) {
          toast.success('Statut mis à jour');
          loadCampaigns();
        } else {
          toast.error('Erreur lors de la mise à jour');
        }
      } catch (error) {
        console.error('Error updating status:', error);
        toast.error('Erreur lors de la mise à jour');
      }
    };

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-500 to-red-500 p-6 rounded-xl text-white">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold mb-2">Campagnes Publicitaires</h1>
              <p className="text-orange-100">Créez et gérez vos campagnes publicitaires sur SOMBA</p>
              <div className="flex items-center mt-4 space-x-6">
                <div className="flex items-center space-x-2">
                  <Target className="h-5 w-5" />
                  <span className="font-semibold">{campaigns.length} campagne{campaigns.length > 1 ? 's' : ''}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <DollarSign className="h-5 w-5" />
                  <span className="font-semibold">
                    {campaigns.reduce((sum, c) => sum + (c.total_budget || 0), 0).toLocaleString()} F CFA dépensés
                  </span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <Button
                onClick={() => {
                  resetForm();
                  setIsCreateModalOpen(true);
                }}
                className="bg-white text-orange-600 hover:bg-gray-100 font-semibold px-6 py-3 text-lg shadow-lg"
              >
                <Plus className="h-5 w-5 mr-2" />
                Nouvelle Campagne
              </Button>
              <p className="text-xs text-orange-100 mt-2">Créez une campagne en quelques étapes</p>
            </div>
          </div>
        </div>

        {/* Campaign Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">Campagnes actives</p>
                  <p className="text-3xl font-bold text-green-600 mt-1">
                    {campaigns.filter(c => c.status === 'active').length}
                  </p>
                </div>
                <Play className="h-12 w-12 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">En attente</p>
                  <p className="text-3xl font-bold text-yellow-600 mt-1">
                    {campaigns.filter(c => ['pending', 'paid'].includes(c.status)).length}
                  </p>
                </div>
                <Clock className="h-12 w-12 text-yellow-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">Budget total</p>
                  <p className="text-3xl font-bold text-blue-600 mt-1">
                    {campaigns.reduce((sum, c) => sum + (c.total_budget || 0), 0).toLocaleString()} F
                  </p>
                </div>
                <DollarSign className="h-12 w-12 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">Impressions</p>
                  <p className="text-3xl font-bold text-purple-600 mt-1">
                    {campaigns.reduce((sum, c) => sum + (c.stats?.impressions || 0), 0).toLocaleString()}
                  </p>
                </div>
                <Eye className="h-12 w-12 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Campaigns List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Mes Campagnes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {campaigns.length === 0 ? (
              <div className="text-center py-12">
                <Target className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucune campagne</h3>
                <p className="text-gray-600 mb-6">Créez votre première campagne publicitaire pour promouvoir vos produits</p>
                <Button
                  onClick={() => {
                    resetForm();
                    setIsCreateModalOpen(true);
                  }}
                  className="bg-orange-600 hover:bg-orange-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Créer ma première campagne
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {campaigns.map((campaign) => (
                  <div key={campaign.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-lg text-gray-900">{campaign.title}</h3>
                          {getStatusBadge(campaign.status)}
                        </div>
                        <p className="text-gray-600 mb-3">{campaign.description}</p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-gray-500">Budget:</span>
                            <span className="font-semibold ml-1">{campaign.total_budget?.toLocaleString()} F CFA</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Restant:</span>
                            <span className="font-semibold ml-1">{(campaign.stats?.remaining || campaign.total_budget)?.toLocaleString()} F CFA</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Impressions:</span>
                            <span className="font-semibold ml-1">{campaign.stats?.impressions || 0}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Clics:</span>
                            <span className="font-semibold ml-1">{campaign.stats?.clicks || 0}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 ml-4">
                        {getStatusActions(campaign)}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedCampaign(campaign);
                            setShowCampaignDetail(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create Campaign Modal */}
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Target className="h-6 w-6 text-orange-500" />
                {currentStep === 1 ? 'Créer une campagne' : 'Paiement de la campagne'}
              </DialogTitle>
              <DialogDescription>
                {currentStep === 1
                  ? 'Remplissez les détails de votre campagne publicitaire'
                  : 'Choisissez votre méthode de paiement pour activer la campagne'
                }
              </DialogDescription>
            </DialogHeader>

            {/* Progress */}
            <div className="mb-6">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Étape {currentStep} sur 2</span>
                <span>{Math.round((currentStep / 2) * 100)}% terminé</span>
              </div>
              <Progress value={(currentStep / 2) * 100} className="h-2" />
            </div>

            {currentStep === 1 && (
              <div className="space-y-6">
                {/* Campaign Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title">Titre de la campagne *</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Promotion été 2024"
                    />
                  </div>
                  <div>
                    <Label htmlFor="shop_id">Boutique *</Label>
                    <Select value={formData.shop_id} onValueChange={(value) => setFormData({ ...formData, shop_id: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionnez une boutique" />
                      </SelectTrigger>
                      <SelectContent>
                        {sellerStores.map((store) => (
                          <SelectItem key={store.id} value={store.id.toString()}>
                            {store.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="content">Contenu de l'annonce *</Label>
                  <Textarea
                    id="content"
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Décrivez votre produit ou promotion..."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="duration">Durée (jours) *</Label>
                    <Select value={formData.duration} onValueChange={(value) => setFormData({ ...formData, duration: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7">7 jours - {calculateCampaignPrice(7).toLocaleString()} F CFA</SelectItem>
                        <SelectItem value="14">14 jours - {calculateCampaignPrice(14).toLocaleString()} F CFA</SelectItem>
                        <SelectItem value="30">30 jours - {calculateCampaignPrice(30).toLocaleString()} F CFA</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="audience">Audience cible</Label>
                    <Select value={formData.target_audience} onValueChange={(value) => setFormData({ ...formData, target_audience: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous</SelectItem>
                        <SelectItem value="male">Hommes</SelectItem>
                        <SelectItem value="female">Femmes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Image Upload */}
                <div>
                  <Label>Image de l'annonce (optionnel)</Label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                    {uploadedImage ? (
                      <div className="space-y-2">
                        <ImageWithFallback
                          src={uploadedImage}
                          alt="Campaign"
                          className="w-32 h-32 object-cover rounded mx-auto"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setUploadedImage(null)}
                        >
                          Changer l'image
                        </Button>
                      </div>
                    ) : (
                      <div>
                        <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">Glissez une image ou cliquez pour sélectionner</p>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              // Simulate upload
                              const url = URL.createObjectURL(file);
                              setUploadedImage(url);
                            }
                          }}
                          className="hidden"
                          id="campaign-image"
                        />
                        <label htmlFor="campaign-image">
                          <Button variant="outline" size="sm" className="mt-2">
                            Sélectionner un fichier
                          </Button>
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6">
                {/* Payment Methods */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Choisissez votre méthode de paiement</h3>
                  <div className="space-y-3">
                    {/* Wallet Payment */}
                    <Card
                      className={`cursor-pointer transition-all ${selectedPaymentMethod === 'wallet' ? 'ring-2 ring-blue-500 border-blue-500' : ''
                        }`}
                      onClick={() => setSelectedPaymentMethod('wallet')}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                              <DollarSign className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <h4 className="font-semibold">Portefeuille SOMBA</h4>
                              <p className="text-sm text-gray-600">Paiement instantané depuis votre solde</p>
                              <p className="text-xs text-green-600 font-medium">
                                Solde disponible: {sellerProfile?.walletBalance?.toLocaleString() || 0} F CFA
                              </p>
                            </div>
                          </div>
                          <RadioGroup value={selectedPaymentMethod || ''}>
                            <RadioGroupItem value="wallet" />
                          </RadioGroup>
                        </div>
                      </CardContent>
                    </Card>

                    {/* MTN Mobile Money */}
                    <Card
                      className={`cursor-pointer transition-all ${selectedPaymentMethod === 'mtn' ? 'ring-2 ring-yellow-500 border-yellow-500' : ''
                        }`}
                      onClick={() => setSelectedPaymentMethod('mtn')}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                              <span className="text-yellow-600 font-bold text-sm">MTN</span>
                            </div>
                            <div>
                              <h4 className="font-semibold">MTN Mobile Money</h4>
                              <p className="text-sm text-gray-600">Paiement via MTN MoMo</p>
                            </div>
                          </div>
                          <RadioGroup value={selectedPaymentMethod || ''}>
                            <RadioGroupItem value="mtn" />
                          </RadioGroup>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Airtel Money */}
                    <Card
                      className={`cursor-pointer transition-all ${selectedPaymentMethod === 'airtel' ? 'ring-2 ring-red-500 border-red-500' : ''
                        }`}
                      onClick={() => setSelectedPaymentMethod('airtel')}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                              <span className="text-red-600 font-bold text-sm">Airtel</span>
                            </div>
                            <div>
                              <h4 className="font-semibold">Airtel Money</h4>
                              <p className="text-sm text-gray-600">Paiement via Airtel Money</p>
                            </div>
                          </div>
                          <RadioGroup value={selectedPaymentMethod || ''}>
                            <RadioGroupItem value="airtel" />
                          </RadioGroup>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                {/* Payment Summary */}
                <Card className="bg-gray-50 border-gray-200">
                  <CardContent className="p-4">
                    <h4 className="font-semibold mb-3">Résumé du paiement</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Campagne:</span>
                        <span className="font-medium">{formData.title}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Durée:</span>
                        <span className="font-medium">{formData.duration} jours</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tarif:</span>
                        <span className="font-medium">{calculateCampaignPrice(parseInt(formData.duration)).toLocaleString()} F CFA</span>
                      </div>
                      <div className="border-t pt-2 mt-2">
                        <div className="flex justify-between font-semibold">
                          <span>Total à payer:</span>
                          <span className="text-orange-600">{calculateCampaignPrice(parseInt(formData.duration)).toLocaleString()} F CFA</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between pt-6 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  if (currentStep === 1) {
                    setIsCreateModalOpen(false);
                  } else {
                    setCurrentStep(currentStep - 1);
                  }
                }}
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                {currentStep === 1 ? 'Annuler' : 'Précédent'}
              </Button>

              <Button
                onClick={handleCreateCampaign}
                disabled={
                  (currentStep === 1 && (!formData.title || !formData.content || !formData.duration || !formData.shop_id)) ||
                  (currentStep === 2 && !selectedPaymentMethod) ||
                  isLoading
                }
                className="bg-orange-600 hover:bg-orange-700"
              >
                {isLoading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : null}
                {currentStep === 1 ? (
                  <>
                    Suivant
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </>
                ) : (
                  'Payer et soumettre'
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Campaign Detail Modal */}
        <Dialog open={showCampaignDetail} onOpenChange={setShowCampaignDetail}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            {selectedCampaign && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Target className="h-6 w-6" />
                    {selectedCampaign.title}
                  </DialogTitle>
                  <DialogDescription>
                    Détails et performances de la campagne
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                  {/* Status and Actions */}
                  <div className="flex justify-between items-center">
                    {getStatusBadge(selectedCampaign.status)}
                    <div className="flex gap-2">
                      {getStatusActions(selectedCampaign)}
                    </div>
                  </div>

                  {/* Campaign Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Informations générales</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div>
                          <Label className="text-sm text-gray-500">Description</Label>
                          <p className="text-sm">{selectedCampaign.description}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-sm text-gray-500">Budget total</Label>
                            <p className="font-semibold">{selectedCampaign.total_budget?.toLocaleString()} F CFA</p>
                          </div>
                          <div>
                            <Label className="text-sm text-gray-500">Budget restant</Label>
                            <p className="font-semibold">{selectedCampaign.stats?.remaining?.toLocaleString() || selectedCampaign.total_budget?.toLocaleString()} F CFA</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Performances</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-sm text-gray-500">Impressions</Label>
                            <p className="text-2xl font-bold text-blue-600">{selectedCampaign.stats?.impressions || 0}</p>
                          </div>
                          <div>
                            <Label className="text-sm text-gray-500">Clics</Label>
                            <p className="text-2xl font-bold text-green-600">{selectedCampaign.stats?.clicks || 0}</p>
                          </div>
                        </div>
                        <div>
                          <Label className="text-sm text-gray-500">Taux de clics</Label>
                          <p className="text-lg font-semibold">
                            {selectedCampaign.stats?.clicks && selectedCampaign.stats?.impressions
                              ? ((selectedCampaign.stats.clicks / selectedCampaign.stats.impressions) * 100).toFixed(2)
                              : 0
                            }%
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    );
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Header moderne avec actions rapides */}
      <div className="bg-somba-primary from-somba-primary via-somba-accent to-somba-primary p-6 rounded-xl text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Tableau de bord vendeur</h1>
            <p className="text-somba-light/90 text-lg">Surveillez vos performances et gérez votre activité</p>
            {isLoading && (
              <div className="mt-3 flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span className="text-sm text-somba-light/80">Chargement des données...</span>
              </div>
            )}
            <div className="mt-2 flex items-center space-x-2 text-xs text-somba-light/70">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span>Mise à jour automatique toutes les 5 minutes</span>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              {/* Sélecteur de période */}
              <select
                value={timePeriod}
                onChange={(e) => setTimePeriod(e.target.value as 'month' | 'year')}
                className="px-3 py-2 text-sm rounded-lg border border-white/20 bg-white/10 text-white font-medium cursor-pointer hover:bg-white/20 transition-colors focus:outline-none focus:ring-2 focus:ring-white/30"
                style={{ backgroundImage: 'none' }}
              >
                <option value="month" className="bg-somba-primary text-white">Par mois</option>
                <option value="year" className="bg-somba-primary text-white">Par année</option>
              </select>
              
              <Button
                onClick={() => {
                  calculateOverviewMetrics();
                  fetchDashboardMetrics(timePeriod);
                }}
                disabled={isLoading || isMetricsLoading}
                variant="outline"
                size="sm"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                {(isLoading || isMetricsLoading) ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Activity className="h-4 w-4 mr-2" />
                )}
                Actualiser
              </Button>
            </div>

          </div>
        </div>
      </div>

      {/* Alertes et notifications importantes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {/* Alerte stock bas */}
        {sellerProducts.filter(p => p.inStock !== false).length > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center mr-3">
                <Package className="h-4 w-4 text-orange-600" />
              </div>
              <div>
                <p className="font-semibold text-orange-800">Stock bas</p>
                <p className="text-sm text-orange-600">
                  {sellerProducts.filter(p => p.inStock === false).length} produit(s) en rupture
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Alerte commandes en attente */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
              <Clock className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-blue-800">Commandes en attente</p>
              <p className="text-sm text-blue-600">Vérifiez vos nouvelles commandes</p>
            </div>
          </div>
        </div>

        {/* Alerte taux de conversion */}
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3">
              <Users className="h-4 w-4 text-purple-600" />
            </div>
            <div>
              <p className="font-semibold text-purple-800">Nouveaux clients</p>
              <p className="text-sm text-purple-600">{dashboardMetrics.newClients} {timePeriod === 'month' ? 'ce mois' : 'cette année'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPIs Principaux - Style Amazon */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Chiffre d'affaires */}
        <Card className="hover:shadow-xl transition-all duration-300 border-0 shadow-md bg-gradient-to-br from-green-50 to-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
              <div className="text-right">
                <div className="flex items-center text-gray-400 text-sm">
                  <Activity className="h-4 w-4 mr-1" />
                  <span className="font-medium text-xs">{timePeriod === 'month' ? 'Ce mois' : 'Cette année'}</span>
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-600 font-medium mb-1">Chiffre d'affaires {timePeriod === 'month' ? 'mensuel' : 'annuel'}</p>
              <p className="text-2xl font-bold text-gray-900 mb-2">{(() => {
                if (dashboardMetrics.monthlyRevenue === undefined || dashboardMetrics.monthlyRevenue === null) return '0 F CFA';
                const numPrice = typeof dashboardMetrics.monthlyRevenue === 'string' ? parseFloat(dashboardMetrics.monthlyRevenue) : dashboardMetrics.monthlyRevenue;
                if (isNaN(numPrice)) return '0 F CFA';
                return numPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
              })()}</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-green-500 h-2 rounded-full" style={{ 
                  width: dashboardMetrics.monthlyRevenue > 0 ? '70%' : '0%'
                }}></div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Commandes totales */}
        <Card className="hover:shadow-xl transition-all duration-300 border-0 shadow-md bg-gradient-to-br from-blue-50 to-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <ShoppingCart className="h-6 w-6 text-blue-600" />
              </div>
              <div className="text-right">
                <div className="flex items-center text-gray-400 text-sm">
                  <span className="font-medium text-xs">{timePeriod === 'month' ? 'Total mensuel' : 'Total annuel'}</span>
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-600 font-medium mb-1">Commandes {timePeriod === 'month' ? 'mensuelles' : 'annuelles'}</p>
              <p className="text-2xl font-bold text-gray-900 mb-2">{dashboardMetrics.monthlyOrders}</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-500 h-2 rounded-full" style={{ 
                  width: dashboardMetrics.monthlyOrders > 0 ? '65%' : '0%'
                }}></div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Boutiques actives */}
        <Card className="hover:shadow-xl transition-all duration-300 border-0 shadow-md bg-gradient-to-br from-purple-50 to-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <Store className="h-6 w-6 text-purple-600" />
              </div>
              <div className="text-right">
                <div className="flex items-center text-purple-600 text-sm">
                  <Store className="h-4 w-4 mr-1" />
                  <span className="font-semibold">{sellerStores.length} total</span>
                </div>
                <span className="text-gray-500 text-xs">boutiques</span>
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-600 font-medium mb-1">Boutiques actives</p>
              <p className="text-2xl font-bold text-gray-900 mb-2">{sellerStores.filter(s => s.isActive).length}</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${(sellerStores.filter(s => s.isActive).length / Math.max(sellerStores.length, 1)) * 100}%` }}></div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Produits en ligne */}
        <Card className="hover:shadow-xl transition-all duration-300 border-0 shadow-md bg-gradient-to-br from-indigo-50 to-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                <Package className="h-6 w-6 text-indigo-600" />
              </div>
              <div className="text-right">
                <div className="flex items-center text-indigo-600 text-sm">
                  <Package className="h-4 w-4 mr-1" />
                  <span className="font-semibold">{sellerProducts.length} total</span>
                </div>
                <span className="text-gray-500 text-xs">produits</span>
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-600 font-medium mb-1">Produits en ligne</p>
              <p className="text-2xl font-bold text-gray-900 mb-2">{sellerProducts.filter(p => p.inStock !== false).length}</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${(sellerProducts.filter(p => p.inStock !== false).length / Math.max(sellerProducts.length, 1)) * 100}%` }}></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Widgets personnalisables - Style Amazon */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Produits les plus vendus */}
        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold text-gray-900">Produits les plus vendus</CardTitle>
              <Button variant="ghost" size="sm" className="text-somba-primary hover:text-somba-accent">
                Voir tout
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {dashboardMetrics.platformTopProducts.length > 0 ? (
                dashboardMetrics.platformTopProducts.slice(0, 5).map((product, index) => (
                  <div key={product.id || index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-somba-accent text-white rounded-full flex items-center justify-center text-sm font-semibold">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{product.name}</p>
                        <p className="text-sm text-gray-500">{product.sales} ventes</p>
                      </div>
                    </div>
                    <p className="font-semibold text-somba-primary text-sm">{product.revenue}</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Package className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>Aucune donnée de vente disponible</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Graphique ventes et commandes combiné */}
        <Card className="hover:shadow-lg transition-all duration-300 lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold text-gray-900">Ventes et Commandes</CardTitle>
              <Button variant="ghost" size="sm" className="text-somba-primary hover:text-somba-accent">
                <Activity className="h-4 w-4 mr-1" />
                Détails
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {(() => {
              if (!salesOrdersChartData || salesOrdersChartData.length === 0) {
                return (
                  <div className="h-64 flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <Activity className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                      <p>Aucune donnée de vente ou commande disponible</p>
                    </div>
                  </div>
                );
              }

              // Calculer le maximum des commandes et arrondir au multiple de 5 supérieur
              const maxCommandes = Math.max(...salesOrdersChartData.map(d => d.commandes || 0));
              const maxRounded = Math.max(Math.ceil(maxCommandes / 5) * 5, 10); // Au moins 10 pour avoir plusieurs ticks
              // Générer les ticks de 0 à maxRounded par pas de 5
              const ticks = [];
              for (let i = 0; i <= maxRounded; i += 5) {
                ticks.push(i);
              }

              return (
                <>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={salesOrdersChartData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                        <defs>
                          <linearGradient id="areaVentes" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#FF6600" stopOpacity={0.55} />
                            <stop offset="100%" stopColor="#FF6600" stopOpacity={0.15} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#eef2f7" vertical={false} />
                        <XAxis 
                          dataKey="label" 
                          stroke="#9ca3af" 
                          tickLine={false} 
                          axisLine={false}
                          fontSize={11}
                        />
                        <YAxis 
                          yAxisId="left" 
                          stroke="#9ca3af" 
                          tickLine={false} 
                          axisLine={false}
                          fontSize={11}
                          tickFormatter={(v) => `${(v/1000).toFixed(0)}K`} 
                        />
                        <YAxis 
                          yAxisId="right" 
                          orientation="right" 
                          stroke="#9ca3af" 
                          tickLine={false} 
                          axisLine={false}
                          fontSize={11}
                          domain={[0, maxRounded]}
                          ticks={ticks}
                          allowDecimals={false}
                          interval={0}
                        />
                      <Tooltip
                        contentStyle={{ 
                          borderRadius: 12, 
                          border: '1px solid #e5e7eb', 
                          boxShadow: '0 8px 20px rgba(0,0,0,0.06)' 
                        }}
                        formatter={(value: any, name: string) => [
                          name === 'ventes' 
                            ? `${Number(value).toLocaleString('fr-FR')} F CFA` 
                            : Number(value).toLocaleString('fr-FR'),
                          name === 'ventes' ? 'Ventes' : 'Commandes'
                        ]}
                      />
                      <Bar 
                        yAxisId="right" 
                        dataKey="commandes" 
                        barSize={14} 
                        radius={[6, 6, 0, 0]} 
                        fill="#3b82f6" 
                      />
                      <Area
                        yAxisId="left"
                        type="monotone"
                        dataKey="ventes"
                        stroke="#FF6600"
                        fill="url(#areaVentes)"
                        strokeWidth={3.5}
                        dot={{ r: 2, fill: '#FF6600' }}
                        activeDot={{ r: 4 }}
                        connectNulls
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                        <div className="mt-4 flex items-center justify-between text-sm">
                          <div className="flex items-center space-x-4">
                            <div className="flex items-center space-x-2">
                              <div className="w-3 h-3 bg-[#FF6600] rounded-full"></div>
                              <span className="text-gray-600">Ventes (F CFA)</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <div className="w-3 h-3 bg-[#3b82f6] rounded-full"></div>
                              <span className="text-gray-600">Commandes</span>
                            </div>
                          </div>
                          <div className="text-gray-500 text-xs">
                            {salesOrdersChartData.length} jours affichés
                          </div>
                        </div>
                  </>
                );
            })()}
          </CardContent>
        </Card>

        {/* Actions rapides */}
        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold text-gray-900">Actions rapides</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Button
                onClick={() => setActiveTab('stores')}
                variant="outline"
                className="w-full justify-start border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
              >
                <Store className="h-4 w-4 mr-2" />
                Nouvelle boutique
              </Button>
              <Button
                onClick={() => setActiveTab('orders')}
                variant="outline"
                className="w-full justify-start border-gray-300 text-gray-700 hover:bg-somba-accent"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Voir les commandes
              </Button>

            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section Gestion des stocks - Style Amazon */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Gestion des stocks</h2>
          <Button
            onClick={() => setActiveTab('stores')}
            variant="outline"
            size="sm"
            className="text-somba-primary hover:text-somba-accent"
          >
            Gérer les stocks
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Stock bas */}
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-orange-800">Stock bas</p>
                  <p className="text-2xl font-bold text-orange-900">
                    {sellerProducts.filter(p => p.stock && p.stock > 0 && p.stock < 10).length}
                  </p>
                  <p className="text-xs text-orange-600">produits à réapprovisionner</p>
                </div>
                <Package className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          {/* Rupture de stock */}
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-red-800">Rupture de stock</p>
                  <p className="text-2xl font-bold text-red-900">
                    {sellerProducts.filter(p => p.inStock === false).length}
                  </p>
                  <p className="text-xs text-red-600">produits indisponibles</p>
                </div>
                <AlertCircle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>

          {/* Stock optimal */}
          <Card className="border-green-200 bg-green-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-800">Stock optimal</p>
                  <p className="text-2xl font-bold text-green-900">
                    {sellerProducts.filter(p => p.inStock !== false).length}
                  </p>
                  <p className="text-xs text-green-600">produits bien approvisionnés</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Section Performance récente */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Performance récente</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Commandes aujourd'hui</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardMetrics.todayOrders}</p>
                </div>
                <ShoppingCart className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Ventes cette semaine</p>
                  <p className="text-2xl font-bold text-gray-900">{(() => {
                    const numSales = typeof dashboardMetrics.weeklySales === 'string' ? parseFloat(dashboardMetrics.weeklySales) : dashboardMetrics.weeklySales;
                    if (isNaN(numSales) || numSales === 0) return '0 F CFA';
                    return numSales.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF', maximumFractionDigits: 0 });
                  })()}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Nouveaux clients</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardMetrics.newClients}</p>
                </div>
                <Users className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    if (selectedStoreForManagement) {
      return (
        <StoreManagement
          store={selectedStoreForManagement}
          onBack={() => {
            setSelectedStoreForManagement(null);
            setIsEditingStore(false);
          }}
          onSave={(updatedStore) => {
            updateStore(updatedStore.id, updatedStore);
            setSelectedStoreForManagement(null);
            setIsEditingStore(false);
          }}
        />
      );
    }

    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'orders':
        return renderOrders();
      case 'stores':
        return renderStores();
      case 'live':
        return renderLive();
      case 'clients':
        return <ClientManagement />;
      case 'ads':
        return <SellerAdvertisingManagement />;
      case 'bank-settings':
        return <WalletSettings />;
      case 'withdrawals':
        return <WithdrawalManagement />;
      case 'settings':
        return <SellerSettings />;
      default:
        return renderOverview();
    }
  };

  return (
    <ErrorBoundary>
      <div className="flex h-screen bg-somba-light">
        {renderSidebar()}
        <div className="flex-1 overflow-auto">
          <div className="p-6">
            {renderContent()}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}