import { useState, useEffect, useRef, useMemo } from "react";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { useAuth } from "./AuthContext";
import { toast } from "sonner";
import io from "socket.io-client";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from "recharts";
import {
  Users,
  Store,
  DollarSign,
  TrendingUp,
  Eye,
  UserCheck,
  UserX,
  CheckCircle,
  Clock,
  Activity,
  AlertTriangle,
  CreditCard,
  Wallet,
  BarChart3,
  Package,
  ChevronRight,
  Plus,
  Bell,
  Download,
  Search,
  Building2,
  Megaphone,
  AlertCircle,
  RefreshCw,
  Filter,
  Ban,
  Check,
  X,
  Flag,
  Gavel,
  Banknote,
  Crown,
  ShieldCheck,
  Power,
  ChevronLeft,
  Edit,
  MessageSquare,
  MoreHorizontal,
  Truck,
  User as UserIcon,
  Mail,
  Phone,
  Shield,
  MapPin,
  Hash,
  History,
  Trash2,
  ChevronDown,
  ChevronUp,
  Navigation,
  Calendar,
  Zap
} from "lucide-react";
import { AdminOrderManagement } from './AdminOrderManagement';
import { Logo } from './Logo';
import { adminService, AdminOrder } from '../services/adminService';
import { AdminCampaignApprovals } from './admin/AdminCampaignApprovals';
import { NotificationProvider } from '../contexts/NotificationContext';
import { FeaturedDealsManagement } from './admin/FeaturedDealsManagement';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { getImageUrl } from '../services/api';

interface AdminDashboardProps {
  onLogout: () => void;
}

interface UserData {
  id: string;
  name: string;
  email: string;
  role: 'buyer' | 'seller' | 'superadmin' | 'admin' | 'moderator' | 'support' | 'guest' | string;
  joinDate: string;
  status: 'Actif' | 'Inactif';
  lastLogin: string;
  wallet_balance?: number;
  total_sales?: number;
  shop_count?: number;
  order_count?: number;
}

interface ShopData {
  id: string;
  name: string;
  seller_id: string;
  seller_name: string;
  status: 'active' | 'inactive' | 'pending';
  product_count: number;
  total_sales: number;
  created_at: string;
  category?: string;
  categories?: string[]; // Support pour catégories multiples
  is_certified?: boolean;
  logo?: string; // Logo de la boutique
}

interface CampaignData {
  id: string;
  title: string;
  seller_name: string;
  status: 'pending' | 'approved' | 'rejected' | 'active';
  budget: number;
  impressions: number;
  clicks: number;
  created_at: string;
}

interface DisputeData {
  id: string;
  title: string;
  user_name: string;
  user_type: 'seller' | 'buyer';
  type: 'payment' | 'product' | 'delivery' | 'other';
  status: 'open' | 'investigating' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  created_at: string;
  order_id?: number; // ID de la commande signalée
  target?: {
    id: number;
    full_name?: string;
    email?: string;
    phone_number?: string;
    name?: string; // for shops
    seller_name?: string; // for shops
  };
  target_type?: string;
  target_name?: string; // Nom simplifié de la cible signalée
}

interface PlatformStats {
  total_users: number;
  active_users: number;
  total_sellers: number;
  total_buyers: number;
  total_shops: number;
  active_shops: number;
  total_orders: number;
  total_sales: number;
  platform_wallet: number;
  pending_withdrawals: number;
  pending_campaigns: number;
  open_disputes: number;
}

interface AdminWalletTransaction {
  id: string;
  type: 'commission_livraison' | 'revenu_pub' | 'paiement_vendeur';
  amount: number;
  date: string;
  seller_id?: string;
  seller_name?: string;
  status: 'success' | 'pending' | 'failed';
  order_id?: string;
  buyer_name?: string;
}

interface AdminWalletStats {
  balance: number;
  total_commission_livraison: number;
  total_revenu_pub: number;
  total_retraits_vendeurs: number;
  total_transactions: number;
  recent_transactions: AdminWalletTransaction[];
  seller_wallet_summary?: {
    total_balance: number;
    total_available: number;
    total_pending: number;
  };
}

interface SellerWalletInfo {
  id: string;
  name: string;
  email: string;
  phone: string;
  wallet_balance: number;
  available_balance: number;
  pending_balance: number;
  shop_count: number;
  order_count: number;
  total_sales: number;
  last_payment?: string;
  created_at: string;
}

interface DeliveryPerson {
  id: number;
  full_name: string;
  email: string;
  phone_number: string;
  delivery_index: string;
  address: string;
  vehicle_type: string;
  availability: 'available' | 'busy' | 'offline';
  active_deliveries: number;
  current_location?: {
    lat: number;
    lng: number;
  };
  current_destination?: string;
  last_seen?: string;
  current_delivery_status?: string;
  current_delivery_details?: {
    order_id?: number;
    buyer_name?: string;
    delivery_address?: string;
    status?: string;
    estimated_time?: string;
  };
}

interface DeliveryOrder {
  id: number;
  order_id: number;
  delivery_person_id: number;
  status: string;
  delivery_address: string;
  assigned_at: string;
  picked_up_at?: string;
  delivered_at?: string;
  order: {
    id: number;
    buyer: {
      full_name: string;
      phone_number: string;
    };
    shipping_address: string;
  };
}


// ===== UTILITAIRES DE GESTION DES NOTIFICATIONS =====
const MAX_NOTIFICATIONS = 100;
const MAX_NOTIFICATION_AGE_DAYS = 30;

interface Notification {
  id: number;
  type: string;
  [key: string]: any;
  timestamp: string;
  isRead: boolean;
}

// Fonction pour gérer l'ajout de notifications avec vérification de doublons
const addNotificationSafely = (
  notifications: Notification[],
  newNotification: Notification
): Notification[] => {
  // Vérifier si la notification existe déjà
  const exists = notifications.some(n => n.id === newNotification.id);
  
  if (exists) {
    console.log('Notification déjà existante, ignorée:', newNotification.id);
    return notifications;
  }
  
  // Ajouter la nouvelle notification au début
  const updated = [newNotification, ...notifications];
  
  // Nettoyer les notifications trop anciennes (plus de 30 jours)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - MAX_NOTIFICATION_AGE_DAYS);
  
  const cleaned = updated.filter(notif => {
    const notifDate = new Date(notif.timestamp);
    return notifDate > thirtyDaysAgo;
  });
  
  // Limiter à MAX_NOTIFICATIONS
  const limited = cleaned.slice(0, MAX_NOTIFICATIONS);
  
  return limited;
};

// Fonction pour nettoyer automatiquement les anciennes notifications
const cleanupOldNotifications = (notifications: Notification[]): Notification[] => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - MAX_NOTIFICATION_AGE_DAYS);
  
  return notifications.filter(notif => {
    const notifDate = new Date(notif.timestamp);
    return notifDate > thirtyDaysAgo;
  }).slice(0, MAX_NOTIFICATIONS);
};

// Composant interne pour utiliser les notifications
function AdminDashboardContent({ onLogout }: AdminDashboardProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  // ===== ALGORITHME Admin_Dashboard_Complet - ÉTATS =====
  const [platformStats, setPlatformStats] = useState<PlatformStats>({
    total_users: 0,
    active_users: 0,
    total_sellers: 0,
    total_buyers: 0,
    total_shops: 0,
    active_shops: 0,
    total_orders: 0,
    total_sales: 0,
    platform_wallet: 0,
    pending_withdrawals: 0,
    pending_campaigns: 0,
    open_disputes: 0
  });
  const [platformStatsLoading, setPlatformStatsLoading] = useState(true);

  const [userData, setUserData] = useState<UserData[]>([]);
  const [shopData, setShopData] = useState<ShopData[]>([]);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [disputeData, setDisputeData] = useState<DisputeData[]>([]);
  const [selectedDispute, setSelectedDispute] = useState<DisputeData | null>(null);
  const [showDisputeDetailsModal, setShowDisputeDetailsModal] = useState(false);
  const [showWarningForm, setShowWarningForm] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [isSendingWarning, setIsSendingWarning] = useState(false);
  const [isUpdatingPriority, setIsUpdatingPriority] = useState(false);
  const [adminOrders, setAdminOrders] = useState<AdminOrder[]>([]);
  const [adminOrdersLoading, setAdminOrdersLoading] = useState(false);
  const [orderDetailsForDispute, setOrderDetailsForDispute] = useState<any>(null);

  // États pour les livreurs
  const [deliveryPersons, setDeliveryPersons] = useState<DeliveryPerson[]>([]);
  const [deliveryPersonsLoading, setDeliveryPersonsLoading] = useState(false);

  // États pour les filtres et recherche
  const [searchQuery, setSearchQuery] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [shopFilter, setShopFilter] = useState("all");
  const [disputeFilter, setDisputeFilter] = useState("all");
  const [userTypeFilter, setUserTypeFilter] = useState("all");

  const filterRole = (userFilter || 'all').toLowerCase();
  const query = (searchQuery || '').trim().toLowerCase();
  const filteredUsers = (userData || []).filter((user) => {
    const role = (user.role || '').toLowerCase();
    const matchesRole = filterRole === 'all' || role === filterRole;
    if (query === '') return matchesRole;
    const name = (user.name || '').toLowerCase();
    const email = (user.email || '').toLowerCase();
    const idStr = String(user.id || '').toLowerCase();
    return matchesRole && (name.includes(query) || email.includes(query) || idStr.includes(query));
  });

  // États pour les animations et chargements
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true); // Enabled for real-time updates
  const [lastUpdateTime, setLastUpdateTime] = useState(new Date());
  
  // États pour l'édition des boutiques
  const [editingShop, setEditingShop] = useState<ShopData | null>(null);
  const [editShopModalOpen, setEditShopModalOpen] = useState(false);
  const [shopEditForm, setShopEditForm] = useState({
    name: '',
    category: '',
    description: ''
  });
  
  // États pour les notifications en temps réel
  const [newOrderNotifications, setNewOrderNotifications] = useState<any[]>(() => {
    // Charger les notifications depuis localStorage au démarrage et nettoyer
    try {
      const saved = localStorage.getItem('admin_notifications');
      const notifications = saved ? JSON.parse(saved) : [];
      return cleanupOldNotifications(notifications);
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
      return [];
    }
  });
  const [unreadNotifications, setUnreadNotifications] = useState(() => {
    // Ne pas charger depuis localStorage, calculer à partir des notifications réelles
    try {
      const saved = localStorage.getItem('admin_notifications');
      const notifications = saved ? JSON.parse(saved) : [];
      const actualUnreadCount = notifications.filter((n: any) => !n.isRead).length;
      return actualUnreadCount;
    } catch (error) {
      console.error('Erreur lors du chargement du compteur:', error);
      return 0;
    }
  });
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const [showNotificationHistory, setShowNotificationHistory] = useState(false);
  const [notificationFilter, setNotificationFilter] = useState('all'); // 'all', 'unread', 'orders', 'shops', 'campaigns', 'users'
  const [notificationSearch, setNotificationSearch] = useState('');
  const [showNotificationHistoryModal, setShowNotificationHistoryModal] = useState(false);
  const [notificationDateFilter, setNotificationDateFilter] = useState('all'); // 'all', 'today', 'week', 'month'
  const [notificationSortBy, setNotificationSortBy] = useState('newest'); // 'newest', 'oldest', 'type'
  const [showNotificationDetailsModal, setShowNotificationDetailsModal] = useState(false);
  const [selectedNotificationForDetails, setSelectedNotificationForDetails] = useState<any>(null);
  const [showUserDetailsModal, setShowUserDetailsModal] = useState(false);
  const [selectedUserForDetails, setSelectedUserForDetails] = useState<UserData | null>(null);
  const [showNavigationDropdown, setShowNavigationDropdown] = useState(false);
  const [scrollPosition, setScrollPosition] = useState(0);
  const [showScrollButtons, setShowScrollButtons] = useState(false);
  const socketRef = useRef<any>(null);
  
  // Wrapper pour ajouter des notifications de manière sécurisée
  const addNotification = (newNotification: any) => {
    setNewOrderNotifications((prev: any[]) => {
      return addNotificationSafely(prev, newNotification);
    });
    setUnreadNotifications((prev: number) => prev + 1);
  };
  
  // Sauvegarder les notifications dans localStorage
  useEffect(() => {
    try {
      localStorage.setItem('admin_notifications', JSON.stringify(newOrderNotifications));
      // Ne plus sauvegarder le compteur séparément
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des notifications:', error);
    }
  }, [newOrderNotifications]);
  

  // Nettoyer le cache au démarrage
  useEffect(() => {
    localStorage.removeItem('admin_unread_count');
  }, []);

  // Synchroniser automatiquement le compteur de notifications non lues
  useEffect(() => {
    const actualUnreadCount = newOrderNotifications.filter(n => !n.isRead).length;
    if (actualUnreadCount !== unreadNotifications) {
      setUnreadNotifications(actualUnreadCount);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newOrderNotifications]);
  
  // Logs de débogage pour les notifications
  useEffect(() => {
    console.log('🔔 État des notifications:', {
      total: newOrderNotifications.length,
      unread: unreadNotifications,
      actualUnreadCount: newOrderNotifications.filter(n => !n.isRead).length
    });
  }, [newOrderNotifications, unreadNotifications]);
  
  // État pour le nombre réel de commandes
  const [realOrdersCount, setRealOrdersCount] = useState(0);

  // États pour la création de livreur
  const [showCreateDeliveryForm, setShowCreateDeliveryForm] = useState(false);
  const [deliveryFormData, setDeliveryFormData] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    password: '',
    delivery_index: '',
    address: '',
    vehicle_type: 'moto',
    notes: ''
  });
  const [isCreatingDelivery, setIsCreatingDelivery] = useState(false);

  // États pour la gestion des commandes par livreur
  const [showDeliveryOrdersModal, setShowDeliveryOrdersModal] = useState(false);
  const [selectedDeliveryPerson, setSelectedDeliveryPerson] = useState<DeliveryPerson | null>(null);
  const [deliveryPersonOrders, setDeliveryPersonOrders] = useState<Map<number, DeliveryOrder[]>>(new Map());

  // États pour le portefeuille admin
  const [adminWalletStats, setAdminWalletStats] = useState<AdminWalletStats>({
    balance: 0,
    total_commission_livraison: 0,
    total_revenu_pub: 0,
    total_retraits_vendeurs: 0,
    total_transactions: 0,
    recent_transactions: []
  });
  const [adminWalletLoading, setAdminWalletLoading] = useState(false);

  // États pour les filtres et export de l'historique publicitaire
  const [transactionFilter, setTransactionFilter] = useState('all');

  // États pour les portefeuilles vendeurs
  const [sellerWallets, setSellerWallets] = useState<SellerWalletInfo[]>([]);
  const [sellerWalletsLoading, setSellerWalletsLoading] = useState(false);
  const [showPaySellerModal, setShowPaySellerModal] = useState(false);
  const [selectedSellerForPayment, setSelectedSellerForPayment] = useState<SellerWalletInfo | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentReason, setPaymentReason] = useState('');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // États pour les données des graphiques
  const [salesChartData, setSalesChartData] = useState<any[]>([]);
  const [categoryChartData, setCategoryChartData] = useState<any[]>([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [salesGranularity, setSalesGranularity] = useState<'month' | 'week' | 'day'>('day');

  const handleSalesGranularityChange = (g: 'day' | 'week' | 'month') => {
    setSalesGranularity(g);
    try { localStorage.setItem('admin_sales_granularity', g); } catch {}
  };

  // Forcer la granularité par défaut à "Jour" au montage
  useEffect(() => {
    handleSalesGranularityChange('day');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recalculer les données du graphique des ventes selon la granularité (jour/semaine). Pour "mois", on laisse la source API.
  useEffect(() => {
    try {
      if (salesGranularity === 'month') {
        // Utiliser la source mensuelle chargée via loadChartData (API)
        // Recharger pour revenir aux données mensuelles si on change depuis jour/semaine
        // eslint-disable-next-line @typescript-eslint/no-use-before-define
        if (typeof loadChartData === 'function') {
          // Best effort: recharger silencieusement
          // @ts-ignore
          loadChartData();
        }
        return;
      }

      const orders = Array.isArray(adminOrders) ? adminOrders : [];
      if (orders.length === 0) return;

      if (salesGranularity === 'week') {
        const weekMap = new Map<string, { ventes: number; commandes: number; start: Date; end: Date }>();

        const getWeekRangeKey = (date: Date) => {
          const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
          const day = d.getUTCDay() || 7; // 1..7, 1 = lundi
          const monday = new Date(d);
          monday.setUTCDate(d.getUTCDate() - (day - 1));
          const sunday = new Date(monday);
          sunday.setUTCDate(monday.getUTCDate() + 6);
          const key = `${monday.getUTCFullYear()}-${String(monday.getUTCMonth()+1).padStart(2,'0')}-${String(monday.getUTCDate()).padStart(2,'0')}`;
          return { key, monday, sunday };
        };

        for (const order of orders) {
          const o: any = order as any;
          const createdAtStr = o.created_at || o.createdAt || o.date || o.timestamp;
          if (!createdAtStr) continue;
          const createdAt = new Date(createdAtStr);
          if (isNaN(createdAt.getTime())) continue;
          const { key, monday, sunday } = getWeekRangeKey(createdAt);
          const current = weekMap.get(key) || { ventes: 0, commandes: 0, start: monday, end: sunday };
          const amount = Number(o.total || o.total_amount || o.amount || 0) || 0;
          current.ventes += amount;
          current.commandes += 1;
          weekMap.set(key, current);
        }

        const rows = Array.from(weekMap.values())
          .sort((a, b) => a.start.getTime() - b.start.getTime())
          .map(w => ({
            label: `${w.start.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })} – ${w.end.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}`,
            ventes: w.ventes,
            commandes: w.commandes
          }));
        setSalesChartData(rows);
      } else if (salesGranularity === 'day') {
        const dayMap = new Map<string, { ventes: number; commandes: number; d: Date }>();
        for (const order of orders) {
          const o: any = order as any;
          const createdAtStr = o.created_at || o.createdAt || o.date || o.timestamp;
          if (!createdAtStr) continue;
          const createdAt = new Date(createdAtStr);
          if (isNaN(createdAt.getTime())) continue;
          const key = `${createdAt.getFullYear()}-${String(createdAt.getMonth()+1).padStart(2,'0')}-${String(createdAt.getDate()).padStart(2,'0')}`;
          const current = dayMap.get(key) || { ventes: 0, commandes: 0, d: createdAt };
          const amount = Number(o.total || o.total_amount || o.amount || 0) || 0;
          current.ventes += amount;
          current.commandes += 1;
          dayMap.set(key, current);
        }
        // Garder les 30 derniers jours
        const rows = Array.from(dayMap.values())
          .sort((a, b) => a.d.getTime() - b.d.getTime())
          .slice(-30)
          .map(v => ({
            label: v.d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
            ventes: v.ventes,
            commandes: v.commandes
          }));
        setSalesChartData(rows);
      }
    } catch (e) {
      // fallback silencieux
    }
  }, [adminOrders, salesGranularity]);

  // ===== INITIALISATION DES DONNÉES =====
  useEffect(() => {
    // Load data on component mount
    loadDashboardData();
    
    // Initialiser la connexion WebSocket pour les notifications
    initializeWebSocketConnection();
  }, []);

  // Load data when user changes
  useEffect(() => {
    if (user) {
      loadDashboardData();
      initializeWebSocketConnection();
    }
  }, [user]);
  
  // Nettoyer la connexion WebSocket lors du démontage
  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);
  
  // Charger les notifications depuis l'API
  const loadNotificationsFromAPI = async () => {
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      if (!token) {
        console.warn('No token available, skipping notifications load');
        return;
      }

      console.log('📱 Chargement des notifications depuis l\'API...');

      const response = await fetch('http://localhost:4000/api/admin/notifications?limit=50', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Notifications chargées depuis l\'API:', data);
        
        if (data.notifications && Array.isArray(data.notifications)) {
          // Transformer les notifications de l'API au format frontend
          const transformedNotifications = data.notifications.map((notif: any) => {
            const notifData = notif.data;
            return {
              id: notif.id,
              type: notif.type,
              orderId: notifData.orderId,
              shopId: notifData.shopId,
              userId: notifData.userId,
              campaignId: notifData.campaignId,
              disputeId: notifData.disputeId,
              buyerName: notifData.buyerName,
              shopName: notifData.shopName || notifData.name,
              sellerName: notifData.sellerName,
              userName: notifData.userName,
              userEmail: notifData.userEmail,
              userRole: notifData.userRole,
              title: notifData.title,
              category: notifData.category,
              description: notifData.description,
              total: notifData.total,
              subtotal: notifData.subtotal,
              deliveryCommission: notifData.deliveryCommission,
              paymentMethod: notifData.paymentMethod,
              budget: notifData.budget,
              disputeType: notifData.disputeType,
              // Campaign notification specific fields
              adminName: notifData.adminName,
              status: notifData.status,
              reason: notifData.reason,
              refundAmount: notifData.refundAmount,
              adsCount: notifData.adsCount,
              timestamp: notifData.timestamp || notif.createdAt,
              isRead: notif.isRead,
              message: notifData.message
            };
          });
          
          // Fusionner avec les notifications existantes en localStorage (éviter les doublons)
          const existingNotifications = newOrderNotifications;
          const existingIds = new Set(existingNotifications.map((n: any) => n.id));
          const newNotifications = transformedNotifications.filter((n: any) => !existingIds.has(n.id));
          
          // Mettre à jour l'état
          const allNotifications = [...newNotifications, ...existingNotifications];
          setNewOrderNotifications(allNotifications);
          
          // Mettre à jour le compteur de non lues
          setUnreadNotifications(data.unreadCount || 0);
          
          console.log(`✅ ${transformedNotifications.length} notifications chargées (${newNotifications.length} nouvelles)`);
        }
      } else {
        console.error('Erreur lors du chargement des notifications:', response.status);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
    }
  };
  
  // Charger les notifications au montage du composant
  useEffect(() => {
    if (user && user.role === 'superadmin') {
      loadNotificationsFromAPI();
    }
  }, [user]);

  // Fermer le dropdown de notifications quand on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const notificationButton = target.closest('[data-notification-button]');
      const notificationDropdown = target.closest('[data-notification-dropdown]');
      
      if (!notificationButton && !notificationDropdown && showNotificationDropdown) {
        setShowNotificationDropdown(false);
      }
    };

    if (showNotificationDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotificationDropdown]);

  // Auto-refresh effect - enabled for real-time updates
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (autoRefreshEnabled) {
      interval = setInterval(() => {
        loadDashboardData();
        setLastUpdateTime(new Date());
      }, 30000); // Refresh every 30 seconds
    }
    return () => clearInterval(interval);
  }, [autoRefreshEnabled]);

  // ===== FONCTIONS DE CHARGEMENT DES DONNÉES =====
  const loadDashboardData = async () => {
    try {
      // Charger toutes les données selon l'algorithme
      await Promise.all([
        loadPlatformStats(),
        loadUsers(),
        loadShops(),
        loadCampaigns(),
        loadDisputes(),
        loadTransactions(),
        loadChartData(),
        loadRealOrdersCount(),
        loadAdminOrders(),
        loadDeliveryPersons(),
        loadAdminWalletStats(),
        loadSellerWallets()
      ]);
      setLastUpdateTime(new Date());
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
      toast.error('Erreur lors du chargement des données du tableau de bord');
    }
  };
  
  // ===== INITIALISATION WEBSOCKET =====
  const initializeWebSocketConnection = () => {
    console.log('🔌 Tentative d\'initialisation WebSocket...');
    console.log('👤 Utilisateur:', user);
    console.log('🔑 Rôle utilisateur:', user?.role);
    
    if (!user) {
      console.log('❌ WebSocket non initialisé: utilisateur non connecté');
      return;
    }
    
    if (user.role !== 'superadmin') {
      console.log('❌ WebSocket non initialisé: utilisateur n\'est pas superadmin, rôle:', user.role);
      return;
    }
    
    console.log('✅ Utilisateur admin détecté, initialisation WebSocket pour:', user.id);
    
    // Fermer la connexion existante si elle existe
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
    
    // Créer une nouvelle connexion WebSocket avec fallback
    let socket;
    
    try {
      console.log('🔌 Tentative de connexion WebSocket...');
      socket = io('http://localhost:4000', {
        transports: ['polling', 'websocket'], // Commencer par polling
        timeout: 10000,
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        forceNew: true,
        upgrade: true,
        rememberUpgrade: false
      });
    } catch (error) {
      console.error('❌ Erreur lors de la création de la connexion WebSocket:', error);
      toast.error('Impossible de se connecter aux notifications');
      return;
    }
    
    socketRef.current = socket;
    
    // Authentification de l'admin
    socket.emit('authenticate', { 
      userId: user.id, 
      userType: 'superadmin' 
    });
    
    socket.on('authenticated', (data) => {
      console.log('✅ Admin WebSocket authentifié:', data);
      toast.success('Notifications en temps réel activées', {
        duration: 1000
      });
    });
    
    // Événement de connexion
    socket.on('connect', () => {
      console.log('🔌 WebSocket connecté avec succès');
      console.log('🆔 Socket ID:', socket.id);
    });
    
    // Écouter les nouvelles commandes
    socket.on('admin-new-order', (data) => {
      console.log('Nouvelle commande reçue:', data);
      
      // Ajouter la notification
      const newNotification = {
        id: Date.now(),
        type: 'new_order',
        orderId: data.orderId,
        buyerName: data.buyerName,
        shopName: data.shopName,
        total: data.total,
        timestamp: new Date().toISOString(),
        isRead: false
      };
      
      addNotification(newNotification);
      
      // Notification toast améliorée
      toast.success(`🛒 Nouvelle commande #${data.orderId}`, {
        duration: 6000,
        description: `${data.buyerName} • ${data.shopName} • ${data.total.toLocaleString('fr-FR')} FCFA`,
        action: {
          label: 'Voir',
          onClick: () => {
            // Optionnel: naviguer vers la commande
            console.log('Voir commande:', data.orderId);
          }
        }
      });
      
      // Actualiser les données du dashboard
      loadDashboardData();
    });
    
    // Écouter les notifications de campagne
    socket.on('admin-campaign-notification', (data) => {
      console.log('Notification campagne:', data);
      
      const newNotification = {
        id: Date.now(),
        type: 'new_campaign',
        campaignId: data.campaignId,
        title: data.title,
        sellerName: data.sellerName,
        shopName: data.shopName,
        budget: data.budget,
        timestamp: new Date().toISOString(),
        isRead: false
      };
      
      setNewOrderNotifications((prev: any[]) => [newNotification, ...prev]);
      setUnreadNotifications((prev: number) => prev + 1);
      
      toast.info(`📊 Nouvelle campagne publicitaire: ${data.title}`, {
        duration: 5000,
        description: `Par ${data.sellerName} • Budget: ${data.budget} F CFA`
      });
      
      loadDashboardData();
    });
    
    // Écouter les approbations de campagne
    socket.on('admin-campaign-approved', (data) => {
      console.log('Campagne approuvée:', data);
      
      const newNotification = {
        id: Date.now(),
        type: 'campaign_approved',
        campaignId: data.campaignId,
        title: data.title,
        sellerName: data.sellerName,
        shopName: data.shopName,
        status: data.status,
        adminName: data.adminName,
        timestamp: new Date().toISOString(),
        isRead: false
      };
      
      setNewOrderNotifications((prev: any[]) => [newNotification, ...prev]);
      setUnreadNotifications((prev: number) => prev + 1);
      
      toast.success(`✅ Campagne "${data.title}" approuvée`, {
        duration: 5000,
        description: `Par ${data.adminName} • Statut: ${data.status === 'active' ? 'Active' : 'Programmée'}`
      });
      
      loadDashboardData();
    });
    
    // Écouter les rejets de campagne
    socket.on('admin-campaign-rejected', (data) => {
      console.log('Campagne rejetée:', data);
      
      const newNotification = {
        id: Date.now(),
        type: 'campaign_rejected',
        campaignId: data.campaignId,
        title: data.title,
        sellerName: data.sellerName,
        shopName: data.shopName,
        reason: data.reason,
        refundAmount: data.refundAmount,
        adminName: data.adminName,
        timestamp: new Date().toISOString(),
        isRead: false
      };
      
      setNewOrderNotifications((prev: any[]) => [newNotification, ...prev]);
      setUnreadNotifications((prev: number) => prev + 1);
      
      toast.error(`❌ Campagne "${data.title}" rejetée`, {
        duration: 5000,
        description: `Par ${data.adminName} • Remboursé: ${data.refundAmount} F CFA`
      });
      
      loadDashboardData();
    });
    
    // Écouter l'activation des publicités
    socket.on('admin-campaign-ads-activated', (data) => {
      console.log('Publicités activées:', data);
      
      const newNotification = {
        id: Date.now(),
        type: 'campaign_ads_activated',
        campaignId: data.campaignId,
        title: data.title,
        sellerName: data.sellerName,
        shopName: data.shopName,
        adsCount: data.adsCount,
        adminName: data.adminName,
        timestamp: new Date().toISOString(),
        isRead: false
      };
      
      setNewOrderNotifications((prev: any[]) => [newNotification, ...prev]);
      setUnreadNotifications((prev: number) => prev + 1);
      
      toast.success(`🎯 Publicités activées pour "${data.title}"`, {
        duration: 5000,
        description: `Par ${data.adminName} • ${data.adsCount} pub(s) activée(s)`
      });
      
      loadDashboardData();
    });
    
    // Écouter les notifications de litige
    socket.on('admin-dispute-notification', (data) => {
      console.log('Notification litige:', data);
      toast.warning(`Nouveau litige signalé: ${data.title}`);
      loadDashboardData();
    });
    
    // Écouter les nouvelles boutiques créées (événement unique)
    socket.on('admin-shop-notification', (data) => {
      console.log('Nouvelle boutique créée:', data);
      
      // Ajouter la notification
      const newNotification = {
        id: Date.now(),
        type: 'new_shop',
        shopId: data.shopId,
        shopName: data.name,
        sellerName: data.sellerName,
        category: data.category,
        description: data.description,
        timestamp: new Date().toISOString(),
        isRead: false
      };
      
      setNewOrderNotifications((prev: any[]) => [newNotification, ...prev]);
      setUnreadNotifications((prev: number) => prev + 1);
      
      // Notification toast
      toast.success(`🏪 Nouvelle boutique "${data.name}" créée par ${data.sellerName}`, {
        duration: 5000,
        description: `Catégorie: ${data.category || 'Général'}`
      });
      
      // Actualiser les données du dashboard
      loadDashboardData();
    });
    
    // Écouter les nouveaux utilisateurs inscrits
    socket.on('admin-user-notification', (data) => {
      console.log('Nouvel utilisateur inscrit:', data);
      
      // Ajouter la notification
      const newNotification = {
        id: Date.now(),
        type: 'new_user',
        userId: data.userId,
        userName: data.name,
        userEmail: data.email,
        userRole: data.role,
        timestamp: new Date().toISOString(),
        isRead: false
      };
      
      setNewOrderNotifications((prev: any[]) => [newNotification, ...prev]);
      setUnreadNotifications((prev: number) => prev + 1);
      
      // Notification toast
      toast.success(`👤 Nouvel utilisateur inscrit: ${data.name}`, {
        duration: 5000,
        description: `Rôle: ${data.role} • Email: ${data.email}`
      });
      
      // Actualiser les données du dashboard
      loadDashboardData();
    });
    
    // Gestion des erreurs de connexion
    socket.on('connect_error', (error) => {
      console.error('❌ Erreur de connexion WebSocket:', error);
      console.error('Détails de l\'erreur:', error.message);
      toast.error('Connexion aux notifications interrompue');
    });
    
    socket.on('disconnect', (reason) => {
      console.log('🔌 WebSocket déconnecté:', reason);
      if (reason === 'io server disconnect') {
        // Le serveur a déconnecté le client, reconnecter manuellement
        console.log('🔄 Tentative de reconnexion...');
        socket.connect();
      }
    });
    
    // Événement d'erreur
    socket.on('error', (error) => {
      console.error('❌ Erreur WebSocket:', error);
    });
  };

  const loadPlatformStats = async () => {
    setPlatformStatsLoading(true);
    try {
      // Check both sessionStorage and localStorage for token
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      if (!token) {
        console.warn('No token available, skipping platform stats load');
        setPlatformStatsLoading(false);
        return;
      }

      // Use the API service instead of direct fetch to benefit from interceptors
      const response = await fetch('http://localhost:4000/api/admin/dashboard', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.stats) {
          // Map API response to frontend format
          const stats: PlatformStats = {
            total_users: data.stats.users?.reduce((sum: number, user: any) => sum + user.count, 0) || 0,
            active_users: data.stats.users?.find((u: any) => u.role === 'buyer')?.count || 0,
            total_sellers: data.stats.users?.find((u: any) => u.role === 'seller')?.count || 0,
            total_buyers: data.stats.users?.find((u: any) => u.role === 'buyer')?.count || 0,
            total_shops: data.stats.shops?.total_shops || 0,
            active_shops: data.stats.shops?.active_shops || 0,
            total_orders: data.stats.orders?.reduce((sum: number, order: any) => sum + (Number(order.count) || 0), 0) || 0,
            total_sales: data.stats.orders?.reduce((sum: number, order: any) => sum + (Number(order.total_amount) || 0), 0) || 0,
            platform_wallet: 0, // Will be calculated from real data
            pending_withdrawals: 0, // Will be calculated from real data
            pending_campaigns: data.stats.pending_campaigns?.length || 0,
            open_disputes: 0 // Will be calculated from real data
          };
          console.log('Platform stats loaded from API:', stats);
          setPlatformStats(stats);
        }
      } else {
        console.error('Failed to load platform stats:', response.status);
        // En cas d'échec de l'API, utiliser des données par défaut
        console.error('Impossible de charger les statistiques de la plateforme');
      }
    } catch (error) {
      console.error('Error loading platform stats:', error);
      // En cas d'erreur, garder les statistiques par défaut
      console.error('Impossible de charger les statistiques de la plateforme');
    } finally {
      setPlatformStatsLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      if (!token) {
        console.warn('No token available, skipping users load');
        return;
      }

      const response = await fetch('http://localhost:4000/api/admin/users?limit=10000', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.users) {
          // Map API response to frontend format
          const users: UserData[] = data.users.map((user: any) => ({
            id: user.id.toString(),
            name: user.full_name,
            email: user.email,
            role: user.role,
            joinDate: new Date(user.created_at).toLocaleDateString('fr-FR'),
            status: user.is_verified ? 'Actif' : 'Inactif',
            lastLogin: user.last_login ? new Date(user.last_login).toLocaleString('fr-FR') : 'Jamais',
            wallet_balance: user.wallet_balance || 0,
            total_sales: user.total_sales || 0,
            shop_count: user.shops?.length || 0,
            order_count: user.order_count || 0
          }));
          setUserData(users);
        }
      } else {
        console.error('Failed to load users:', response.status);
        // En cas d'échec, garder un tableau vide
        setUserData([]);
      }
    } catch (error) {
      console.error('Error loading users:', error);
      // En cas d'erreur, garder un tableau vide
      setUserData([]);
    }
  };

  const loadShops = async () => {
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      if (!token) {
        console.warn('No token available, skipping shops load');
        return;
      }

      const response = await fetch('http://localhost:4000/api/admin/shops', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.shops) {
          // Map API response to frontend format
          const shops: ShopData[] = data.shops.map((shop: any) => ({
            id: shop.id.toString(),
            name: shop.name,
            seller_id: shop.seller_id.toString(),
            seller_name: shop.seller_name,
            status: shop.is_active ? 'active' : 'inactive',
            product_count: shop.product_count || 0,
            total_sales: shop.total_sales || 0,
            created_at: shop.created_at, // Garder la date brute pour le formatage
            category: shop.category || undefined,
            categories: shop.categories ? (Array.isArray(shop.categories) ? shop.categories : [shop.categories]) : undefined,
            is_certified: shop.is_certified || false,
            logo: shop.logo || undefined
          }));
          setShopData(shops);
        }
      } else {
        console.error('Failed to load shops:', response.status);
        // En cas d'échec, garder un tableau vide
        setShopData([]);
      }
    } catch (error) {
      console.error('Error loading shops:', error);
      // En cas d'erreur, garder un tableau vide
      setShopData([]);
    }
  };

  const loadCampaigns = async () => {
    try {
      // Debug: Check authentication status
      console.log('🔍 Checking authentication status...');
      console.log('👤 Current user:', user);
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      console.log('🔑 Token exists:', !!token);

      const response = await adminService.getPendingCampaigns();

      if (response.success && response.campaigns) {
        // Map API response to frontend format
        const campaigns: CampaignData[] = response.campaigns.map((campaign: any) => ({
          id: campaign.id.toString(),
          title: campaign.title,
          seller_name: campaign.seller_name,
          status: campaign.status,
          budget: campaign.budget || 0,
          impressions: campaign.impressions || 0,
          clicks: campaign.clicks || 0,
          created_at: new Date(campaign.created_at).toLocaleDateString('fr-FR')
        }));
        console.log('✅ Campaigns loaded successfully:', campaigns.length);
      } else {
        console.error('❌ Failed to load campaigns:', response.message);
      }
    } catch (error) {
      console.error('💥 Error loading campaigns:', error);
    }
  };

  const loadDisputes = async () => {
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      if (!token) {
        console.warn('No token available, skipping disputes load');
        return;
      }

      const response = await fetch('http://localhost:4000/api/admin/reports', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.reports) {
          // Map API response to frontend format
          const disputes: DisputeData[] = data.reports.map((report: any) => {
            // Déterminer le nom de la cible signalée
            let targetName = 'Information non disponible';
            if (report.target) {
              if (report.target.full_name) {
                targetName = report.target.full_name;
              } else if (report.target.seller_name) {
                targetName = report.target.seller_name;
              } else if (report.target.name) {
                targetName = report.target.name;
              }
            }

            return {
              id: report.id.toString(),
              title: report.reason,
              user_name: report.reporter_name || 'Utilisateur inconnu',
              user_type: (report.reporter_role === 'seller' || report.reporter_role === 'buyer') ? report.reporter_role as 'seller' | 'buyer' : 'buyer',
              type: report.target_type === 'product' ? 'product' : report.target_type === 'shop' ? 'delivery' : 'other',
              status: report.status === 'open' ? 'open' : 'closed',
              priority: 'medium', // Default priority since not in API
              created_at: new Date(report.created_at).toLocaleDateString('fr-FR'),
              order_id: report.order_id, // Ajouter l'ID de la commande
              target: report.target,
              target_type: report.target_type,
              target_name: targetName
            };
          });
          setDisputeData(disputes);
        }
      } else {
        console.error('Failed to load disputes:', response.status);
        // En cas d'échec, garder un tableau vide
        setDisputeData([]);
      }
    } catch (error) {
      console.error('Error loading disputes:', error);
      // En cas d'erreur, garder un tableau vide
      setDisputeData([]);
    }
  };

  const loadTransactions = async () => {
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      if (!token) {
        console.warn('No token available, skipping transactions load');
        return;
      }

      const response = await fetch('http://localhost:4000/api/admin/dashboard', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.stats && data.stats.recent_orders) {
          // Map recent orders to transaction format
          data.stats.recent_orders.map((order: any) => ({
            id: order.id.toString(),
            type: 'payment',
            amount: order.total || 0,
            user_name: order.buyer_name,
            status: order.status === 'paid' ? 'completed' : order.status === 'pending' ? 'pending' : 'completed',
            created_at: new Date(order.created_at).toLocaleString('fr-FR'),
            description: `Paiement commande #${order.id} - ${order.shop_name}`
          }));
        }
      } else {
        console.error('Failed to load transactions:', response.status);
      }
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  };

  const loadChartData = async () => {
    setChartLoading(true);
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      if (!token) {
        console.warn('No token available, skipping chart data load');
        setChartLoading(false);
        return;
      }

      // Charger les données de ventes mensuelles depuis l'API existante
      const dashboardResponse = await fetch('http://localhost:4000/api/admin/dashboard', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (dashboardResponse.ok) {
        const dashboardData = await dashboardResponse.json();
        if (dashboardData.stats && dashboardData.stats.monthly_sales) {
          // Utiliser les vraies données de ventes mensuelles
          const formattedSales = dashboardData.stats.monthly_sales.map((item: any) => ({
            month: new Date(2024, item.month - 1, 1).toLocaleDateString('fr-FR', { month: 'short' }),
            ventes: item.sales || 0,
            commandes: item.orders || 0
          }));
          setSalesChartData(formattedSales);
        } else {
          // Données de démonstration si pas de données réelles
          const demoSalesData = [
            { month: 'Jan', ventes: 45000, commandes: 120 },
            { month: 'Fév', ventes: 52000, commandes: 145 },
            { month: 'Mar', ventes: 48000, commandes: 132 },
            { month: 'Avr', ventes: 61000, commandes: 168 },
            { month: 'Mai', ventes: 55000, commandes: 155 },
            { month: 'Jun', ventes: 67000, commandes: 189 }
          ];
          setSalesChartData(demoSalesData);
        }
      } else {
        // Données de démonstration en cas d'erreur API
        const demoSalesData = [
          { month: 'Jan', ventes: 35000, commandes: 95 },
          { month: 'Fév', ventes: 42000, commandes: 115 },
          { month: 'Mar', ventes: 38000, commandes: 102 },
          { month: 'Avr', ventes: 51000, commandes: 138 },
          { month: 'Mai', ventes: 45000, commandes: 125 },
          { month: 'Jun', ventes: 57000, commandes: 159 }
        ];
        setSalesChartData(demoSalesData);
      }

      // Charger les données par catégorie (toutes les catégories si dispo)
      let categoryResponse = await fetch('http://localhost:4000/api/admin/dashboard/category-chart/all', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      // Si l'endpoint "all" n'existe pas, fallback sur l'ancien
      if (!categoryResponse.ok) {
        categoryResponse = await fetch('http://localhost:4000/api/admin/dashboard/category-chart', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
      }

      if (categoryResponse.ok) {
        const categoryData = await categoryResponse.json();
        if (categoryData.success && categoryData.categories) {
          // Utiliser les vraies données de ventes par catégorie depuis la base de données
          const formattedCategories = categoryData.categories.map((item: any) => ({
            name: item.name,
            value: item.value,
            count: item.count
          }));

          if (formattedCategories.length > 0) {
            // Ne pas agréger en "Autres" : conserver l'intégralité des catégories
            setCategoryChartData(formattedCategories);
          } else {
            // Données de démonstration si pas de données réelles
            const demoCategoryData = [
              { name: 'Électronique', value: 85000, count: 45 },
              { name: 'Mode', value: 62000, count: 38 },
              { name: 'Maison', value: 48000, count: 29 },
              { name: 'Sport', value: 35000, count: 22 },
              { name: 'Alimentation', value: 28000, count: 18 }
            ];
            setCategoryChartData(demoCategoryData);
          }
        } else {
          // Données de démonstration si la réponse n'est pas valide
          const demoCategoryData = [
            { name: 'Électronique', value: 65000, count: 35 },
            { name: 'Mode', value: 52000, count: 28 },
            { name: 'Maison', value: 38000, count: 19 },
            { name: 'Sport', value: 25000, count: 15 },
            { name: 'Alimentation', value: 18000, count: 12 }
          ];
          setCategoryChartData(demoCategoryData);
        }
      } else {
        // Données de démonstration en cas d'erreur API
        const demoCategoryData = [
          { name: 'Électronique', value: 55000, count: 30 },
          { name: 'Mode', value: 42000, count: 25 },
          { name: 'Maison', value: 32000, count: 18 },
          { name: 'Sport', value: 20000, count: 12 },
          { name: 'Alimentation', value: 15000, count: 10 }
        ];
        setCategoryChartData(demoCategoryData);
      }

    } catch (error) {
      console.error('Error loading chart data:', error);
      // Données de fallback en cas d'erreur
      const fallbackSalesData = [
        { month: 'Jan', ventes: 35000, commandes: 95 },
        { month: 'Fév', ventes: 42000, commandes: 115 },
        { month: 'Mar', ventes: 38000, commandes: 102 },
        { month: 'Avr', ventes: 51000, commandes: 138 },
        { month: 'Mai', ventes: 45000, commandes: 125 },
        { month: 'Jun', ventes: 57000, commandes: 159 }
      ];
      setSalesChartData(fallbackSalesData);

      const fallbackCategoryData = [
        { name: 'Électronique', value: 65000, count: 35 },
        { name: 'Mode', value: 52000, count: 28 },
        { name: 'Maison', value: 38000, count: 19 },
        { name: 'Sport', value: 25000, count: 15 },
        { name: 'Alimentation', value: 18000, count: 12 },
        { name: 'Autres', value: 10000, count: 8 }
      ];
      setCategoryChartData(fallbackCategoryData);
    } finally {
      setChartLoading(false);
    }
  };

  // ===== FONCTIONS DE GESTION DES NOTIFICATIONS =====
  const markNotificationsAsRead = () => {
    setNewOrderNotifications((prev: any[]) => {
      const updated = prev.map(notification => ({ ...notification, isRead: true }));
      // Compter les notifications non lues réelles
      const actualUnreadCount = updated.filter(n => !n.isRead).length;
      setUnreadNotifications(actualUnreadCount);
      return updated;
    });
  };

  const clearAllNotifications = () => {
    setNewOrderNotifications([]);
    setUnreadNotifications(0);
    setShowNotificationDropdown(false);
  };


  const markNotificationAsRead = async (notificationId: string | number) => {
    // Mettre à jour l'état local immédiatement pour une meilleure UX
    setNewOrderNotifications((prev: any[]) => 
      prev.map(notification => 
        notification.id === notificationId 
          ? { ...notification, isRead: true }
          : notification
      )
    );
    setUnreadNotifications((prev: number) => Math.max(0, prev - 1));
    
    // Mettre à jour en base de données
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      if (!token) {
        console.warn('No token available');
        return;
      }

      const response = await fetch(`http://localhost:4000/api/admin/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        console.log(`✅ Notification #${notificationId} marquée comme lue en base de données`);
      } else {
        console.error('Erreur lors du marquage de la notification en base:', response.status);
      }
    } catch (error) {
      console.error('Erreur lors du marquage de la notification en base:', error);
    }
  };

  const deleteNotification = (notificationId: string) => {
    setNewOrderNotifications((prev: any[]) => {
      const notification = prev.find(n => n.id === notificationId);
      const newNotifications = prev.filter(n => n.id !== notificationId);
      
      if (notification && !notification.isRead) {
        setUnreadNotifications((prevCount: number) => Math.max(0, prevCount - 1));
      }
      
      return newNotifications;
    });
  };

  // Fonction pour ouvrir les détails d'une notification
  const openNotificationDetails = (notification: any) => {
    setSelectedNotificationForDetails(notification);
    setShowNotificationDetailsModal(true);
    // Marquer comme lu si elle ne l'était pas
    if (!notification.isRead) {
      markNotificationAsRead(notification.id);
    }
  };

  const exportNotifications = () => {
    const filteredNotifications = getFilteredNotifications();
    const exportData = filteredNotifications.map(n => ({
      id: n.id,
      type: n.type,
      title: n.title || `${n.type === 'new_order' ? 'Nouvelle commande' : 'Notification'}`,
      message: n.message || `${n.buyerName} - ${n.shopName}`,
      timestamp: n.timestamp,
      isRead: n.isRead,
      details: {
        orderId: n.orderId,
        buyerName: n.buyerName,
        sellerName: n.sellerName,
        shopName: n.shopName,
        total: n.total,
        userName: n.userName,
        userEmail: n.userEmail,
        userRole: n.userRole
      }
    }));

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `notifications_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    toast.success('Historique des notifications exporté avec succès');
  };

  // Fonctions de navigation dans le dialog
  const scrollToTop = () => {
    const container = document.querySelector('.notification-list-container');
    if (container) {
      container.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToBottom = () => {
    const container = document.querySelector('.notification-list-container');
    if (container) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    }
  };

  const scrollToUnread = () => {
    const container = document.querySelector('.notification-list-container');
    const unreadNotification = container?.querySelector('.bg-blue-50');
    if (unreadNotification) {
      unreadNotification.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const quickFilter = (filterType: string) => {
    setNotificationFilter(filterType);
    setShowNavigationDropdown(false);
    scrollToTop();
  };

  const quickSearch = (searchTerm: string) => {
    setNotificationSearch(searchTerm);
    setShowNavigationDropdown(false);
    scrollToTop();
  };

  // Fonctions pour gérer le défilement et les indicateurs
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    const scrollTop = container.scrollTop;
    const scrollHeight = container.scrollHeight - container.clientHeight;
    const position = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    
    setScrollPosition(position);
    setShowScrollButtons(scrollHeight > 100); // Afficher les boutons si le contenu dépasse 100px
  };


  // Fonction pour nettoyer les anciennes notifications
  const cleanOldNotifications = () => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    setNewOrderNotifications((prev: any[]) => {
      const cleaned = prev.filter(notification => {
        const notificationDate = new Date(notification.timestamp);
        return notificationDate > sevenDaysAgo;
      });
      
      if (cleaned.length !== prev.length) {
        console.log(`🧹 Nettoyage: ${prev.length - cleaned.length} notifications anciennes supprimées`);
      }
      
      return cleaned;
    });
  };

  // Nettoyer les anciennes notifications au chargement
  useEffect(() => {
    cleanOldNotifications();
  }, []);

  // Fermer le menu de navigation quand on clique à l'extérieur
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showNavigationDropdown) {
        const target = event.target as Element;
        if (!target.closest('.navigation-dropdown')) {
          setShowNavigationDropdown(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNavigationDropdown]);

  // Fonctions de gestion de l'historique des notifications
  const getFilteredNotifications = () => {
    // Exclure les notifications de test
    let filtered = newOrderNotifications.filter(n => n.type !== 'test');

    // Filtrer par type
    if (notificationFilter === 'unread') {
      filtered = filtered.filter(n => !n.isRead);
    } else if (notificationFilter === 'orders') {
      filtered = filtered.filter(n => n.type === 'new_order');
    } else if (notificationFilter === 'shops') {
      filtered = filtered.filter(n => n.type === 'new_shop');
    } else if (notificationFilter === 'campaigns') {
      filtered = filtered.filter(n => 
        n.type === 'new_campaign' || 
        n.type === 'campaign_approved' || 
        n.type === 'campaign_rejected' || 
        n.type === 'campaign_ads_activated'
      );
    } else if (notificationFilter === 'users') {
      filtered = filtered.filter(n => n.type === 'new_user');
    }

    // Filtrer par recherche
    if (notificationSearch) {
      const searchLower = notificationSearch.toLowerCase();
      filtered = filtered.filter(n => 
        n.buyerName?.toLowerCase().includes(searchLower) ||
        n.sellerName?.toLowerCase().includes(searchLower) ||
        n.shopName?.toLowerCase().includes(searchLower) ||
        n.orderId?.toString().toLowerCase().includes(searchLower) ||
        n.campaignId?.toString().toLowerCase().includes(searchLower) ||
        n.title?.toLowerCase().includes(searchLower) ||
        n.userName?.toLowerCase().includes(searchLower) ||
        n.userEmail?.toLowerCase().includes(searchLower) ||
        n.userRole?.toLowerCase().includes(searchLower) ||
        n.adminName?.toLowerCase().includes(searchLower) ||
        n.reason?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  };

  const getNotificationStats = () => {
    const total = newOrderNotifications.length;
    const unread = newOrderNotifications.filter(n => !n.isRead).length;
    const orders = newOrderNotifications.filter(n => n.type === 'new_order').length;
    const shops = newOrderNotifications.filter(n => n.type === 'new_shop').length;
    const campaigns = newOrderNotifications.filter(n => 
      n.type === 'new_campaign' || 
      n.type === 'campaign_approved' || 
      n.type === 'campaign_rejected' || 
      n.type === 'campaign_ads_activated'
    ).length;
    const users = newOrderNotifications.filter(n => n.type === 'new_user').length;

    return { total, unread, orders, shops, campaigns, users };
  };

  const formatNotificationDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return 'À l\'instant';
    } else if (diffInHours < 24) {
      return `Il y a ${diffInHours}h`;
    } else if (diffInHours < 48) {
      return 'Hier';
    } else {
      return date.toLocaleDateString('fr-FR', { 
        day: 'numeric', 
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  // Charger le nombre réel de commandes depuis l'API
  const loadRealOrdersCount = async () => {
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      
      if (!token) {
        console.warn('No token available, setting orders count to 0');
        setRealOrdersCount(0);
        return;
      }

      const response = await fetch('http://localhost:4000/api/admin/orders', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const ordersCount = data.orders ? data.orders.length : 0;
        setRealOrdersCount(ordersCount);
      } else {
        console.error('Failed to load orders count:', response.status);
        setRealOrdersCount(0);
      }
    } catch (error) {
      console.error('Erreur lors du chargement du nombre de commandes:', error);
      setRealOrdersCount(0);
    }
  };

  // Charger toutes les commandes pour l'admin
  const loadAdminOrders = async () => {
    setAdminOrdersLoading(true);
    try {
      const response = await adminService.getOrders({
        limit: 100 // Limiter à 100 commandes pour l'affichage
      });
      
      if (response.success) {
        setAdminOrders(response.orders);
        console.log('Commandes admin chargées:', response.orders.length);
      } else {
        console.error('Erreur lors du chargement des commandes admin');
        setAdminOrders([]);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des commandes admin:', error);
      setAdminOrders([]);
    } finally {
      setAdminOrdersLoading(false);
    }
  };

  // Charger les statistiques du portefeuille admin
  const loadAdminWalletStats = async () => {
    setAdminWalletLoading(true);
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      if (!token) {
        console.warn('No token available, skipping admin wallet stats load');
        setAdminWalletLoading(false);
        return;
      }

      const response = await fetch('http://localhost:4000/api/admin/wallet/stats', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.stats) {
          setAdminWalletStats(data.stats);
        }
      } else {
        console.error('Failed to load admin wallet stats:', response.status);
        // En cas d'échec, utiliser des données par défaut
        setAdminWalletStats({
          balance: 0,
          total_commission_livraison: 0,
          total_revenu_pub: 0,
          total_retraits_vendeurs: 0,
          total_transactions: 0,
          recent_transactions: []
        });
      }
    } catch (error) {
      console.error('Error loading admin wallet stats:', error);
      // En cas d'erreur, garder les statistiques par défaut
      setAdminWalletStats({
        balance: 0,
        total_commission_livraison: 0,
        total_revenu_pub: 0,
        total_retraits_vendeurs: 0,
        total_transactions: 0,
        recent_transactions: []
      });
    } finally {
      setAdminWalletLoading(false);
    }
  };

  // Charger les portefeuilles vendeurs
  const loadSellerWallets = async () => {
    setSellerWalletsLoading(true);
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      if (!token) {
        console.warn('No token available, skipping seller wallets load');
        setSellerWalletsLoading(false);
        return;
      }

      const response = await fetch('http://localhost:4000/api/admin/sellers/recharge', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.sellers) {
          setSellerWallets(data.sellers);
        }
      } else {
        console.error('Failed to load seller wallets:', response.status);
        setSellerWallets([]);
      }
    } catch (error) {
      console.error('Error loading seller wallets:', error);
      setSellerWallets([]);
    } finally {
      setSellerWalletsLoading(false);
    }
  };

  // Fonction pour filtrer les transactions
  const filteredTransactions = adminWalletStats.recent_transactions.filter(transaction => {
    if (transactionFilter === 'revenu_pub') {
      return transaction.type === 'revenu_pub';
    } else if (transactionFilter === 'paiement_vendeur') {
      return transaction.type === 'paiement_vendeur';
    } else if (transactionFilter === 'commission_livraison') {
      return transaction.type === 'commission_livraison';
    }
    return true; // Afficher toutes les transactions par défaut
  });

  // Fonction pour exporter l'historique publicitaire
  const exportAdvertisingHistory = (transactions: AdminWalletTransaction[]) => {
    const exportData = transactions.map(t => ({
      Date: new Date(t.date).toLocaleDateString('fr-FR'),
      Heure: new Date(t.date).toLocaleTimeString('fr-FR'),
      Type: t.type === 'revenu_pub' ? 'Revenus Publicitaires' : t.type === 'commission_livraison' ? 'Commission Livraison' : 'Paiement Vendeur',
      Montant: t.amount.toLocaleString('fr-FR') + ' F CFA',
      Vendeur: t.seller_name || 'N/A',
      Statut: t.status === 'success' ? 'Réussi' : t.status === 'pending' ? 'En attente' : 'Échec'
    }));

    const csvContent = [
      Object.keys(exportData[0]).join(','),
      ...exportData.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `historique_publicites_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success('Historique publicitaire exporté avec succès');
  };

  // Fonction pour payer un vendeur
  const handlePaySeller = async (seller: SellerWalletInfo, amount: number, reason: string) => {
    if (!amount || amount <= 0) {
      toast.error('Montant invalide');
      return;
    }

    if (amount > adminWalletStats.balance) {
      toast.error('Solde admin insuffisant pour ce paiement');
      return;
    }

    setIsProcessingPayment(true);

    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }

      if (!token) {
        toast.error('Authentification requise');
        return;
      }

      const response = await fetch('http://localhost:4000/api/admin/sellers/recharge', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          seller_id: seller.id,
          amount: amount,
          reason: reason || 'Paiement manuel par admin'
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(`✅ Paiement de ${amount.toLocaleString()} F CFA effectué à ${seller.name}`);

        // Actualiser les données
        await Promise.all([
          loadAdminWalletStats(),
          loadSellerWallets()
        ]);

        // Fermer la modal
        setShowPaySellerModal(false);
        setSelectedSellerForPayment(null);
        setPaymentAmount('');
        setPaymentReason('');
      } else {
        const error = await response.json();
        toast.error(error.message || 'Erreur lors du paiement');
      }
    } catch (error) {
      console.error('Error paying seller:', error);
      toast.error('Erreur lors du paiement du vendeur');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  // Charger les statistiques du portefeuille admin
  const loadAdminWalletStatsOld = async () => {
    setAdminWalletLoading(true);
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      if (!token) {
        console.warn('No token available, skipping admin wallet stats load');
        setAdminWalletLoading(false);
        return;
      }

      const response = await fetch('http://localhost:4000/api/admin/wallet/stats', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.stats) {
          setAdminWalletStats(data.stats);
        }
      } else {
        console.error('Failed to load admin wallet stats:', response.status);
        // En cas d'échec, utiliser des données par défaut
        setAdminWalletStats({
          balance: 0,
          total_commission_livraison: 0,
          total_revenu_pub: 0,
          total_retraits_vendeurs: 0,
          total_transactions: 0,
          recent_transactions: []
        });
      }
    } catch (error) {
      console.error('Error loading admin wallet stats:', error);
      // En cas d'erreur, garder les statistiques par défaut
      setAdminWalletStats({
        balance: 0,
        total_commission_livraison: 0,
        total_revenu_pub: 0,
        total_retraits_vendeurs: 0,
        total_transactions: 0,
        recent_transactions: []
      });
    } finally {
      setAdminWalletLoading(false);
    }
  };

  // Charger les livreurs et leurs livraisons actives avec plus de détails
  const loadDeliveryPersons = async () => {
    setDeliveryPersonsLoading(true);
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      
      if (!token) {
        console.warn('No token available, skipping delivery persons load');
        setDeliveryPersons([]);
        setDeliveryPersonsLoading(false);
        return;
      }

      // Charger les livreurs ET les commandes en parallèle
      // Note: On n'utilise plus /api/admin/deliveries car il peut ne pas exister
      // On extrait les infos de livraison directement des commandes
      const [deliveryPersonnelResponse, ordersResponse] = await Promise.all([
        fetch('http://localhost:4000/api/admin/delivery-personnel', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('http://localhost:4000/api/admin/orders', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      let deliveryPersonnelData: any = null;
      let ordersData: any = null;

      if (deliveryPersonnelResponse.ok) {
        deliveryPersonnelData = await deliveryPersonnelResponse.json();
      }

      if (ordersResponse.ok) {
        ordersData = await ordersResponse.json();
      }
      
      if (deliveryPersonnelData?.deliveryPersonnel) {
        const allOrders = ordersData?.orders || [];
        
        console.log('🔍 API Data received:', {
          deliveryPersonnelCount: deliveryPersonnelData.deliveryPersonnel.length,
          ordersCount: allOrders.length,
          ordersWithDelivery: allOrders.filter((o: any) => o.delivery_person_id).length
        });
        
        // Créer une map des commandes par livreur pour un accès rapide
        const ordersByDeliveryPerson = new Map<number, any[]>();
        const deliveryOrdersMap = new Map<number, DeliveryOrder[]>();

        // Statuts de commandes terminées (à exclure)
        const terminatedStatuses = ['delivered', 'cancelled', 'canceled', 'refunded'];
        
        // Grouper les commandes par livreur et créer les deliveryOrders
        allOrders.forEach((order: any) => {
          if (order.delivery_person_id) {
            const deliveryPersonId = parseInt(order.delivery_person_id);
            
            // Ajouter à ordersByDeliveryPerson
            if (!ordersByDeliveryPerson.has(deliveryPersonId)) {
              ordersByDeliveryPerson.set(deliveryPersonId, []);
            }
            ordersByDeliveryPerson.get(deliveryPersonId)!.push(order);
            
            // Vérifier si la commande est en cours de livraison
            const isActiveDelivery = order.status && !terminatedStatuses.includes(order.status.toLowerCase());
            
            console.log('🚚 Order delivery check:', {
              orderId: order.id,
              deliveryPersonId,
              status: order.status,
              isActive: isActiveDelivery,
              buyer: order.buyer_name || order.buyer?.full_name
            });
            
            if (isActiveDelivery) {
              if (!deliveryOrdersMap.has(deliveryPersonId)) {
                deliveryOrdersMap.set(deliveryPersonId, []);
              }
              
              // Créer un DeliveryOrder à partir de la commande
              const deliveryOrder: DeliveryOrder = {
                id: order.id, // Utiliser l'ID de la commande comme ID de livraison
                order_id: order.id,
                delivery_person_id: deliveryPersonId,
                status: order.status,
                delivery_address: order.shipping_address || '',
                assigned_at: order.created_at,
                picked_up_at: order.picked_up_at || undefined,
                delivered_at: order.delivered_at || undefined,
                order: {
                  id: order.id,
                  buyer: {
                    full_name: order.buyer_name || order.buyer?.full_name || 'Client inconnu',
                    phone_number: order.buyer_phone || order.buyer?.phone_number || ''
                  },
                  shipping_address: order.shipping_address || ''
                }
              };
              
              console.log('✅ Adding active delivery order:', deliveryOrder);
              deliveryOrdersMap.get(deliveryPersonId)!.push(deliveryOrder);
            }
          }
        });
        
        // Stocker la map des commandes par livreur
        setDeliveryPersonOrders(deliveryOrdersMap);
        
        console.log('📊 Delivery orders map summary:', {
          totalDeliveryPersons: deliveryOrdersMap.size,
          ordersPerPerson: Array.from(deliveryOrdersMap.entries()).map(([personId, orders]) => ({
            personId,
            orderCount: orders.length,
            orders: orders.map(o => ({ orderId: o.order_id, status: o.status }))
          }))
        });
        
        // Debug: Chercher le livreur "ben"
        const benDeliveryPerson = deliveryPersonnelData.deliveryPersonnel.find((p: any) => 
          p.full_name?.toLowerCase().includes('ben') || p.email?.toLowerCase().includes('ben')
        );
        if (benDeliveryPerson) {
          const benId = parseInt(benDeliveryPerson.id);
          const benOrders = deliveryOrdersMap.get(benId);
          console.log('🔎 Debug - Livreur "ben" found:', {
            id: benId,
            name: benDeliveryPerson.full_name,
            email: benDeliveryPerson.email,
            ordersInMap: benOrders?.length || 0,
            orders: benOrders || []
          });
        } else {
          console.log('⚠️ Debug - Livreur "ben" not found in delivery personnel');
        }

        // Traiter chaque livreur avec ses données détaillées
        const deliveryPersonsWithDetails: DeliveryPerson[] = deliveryPersonnelData.deliveryPersonnel.map((person: any) => {
          const personId = parseInt(person.id);
          const personOrders = ordersByDeliveryPerson.get(personId) || [];
          
          // Filtrer les commandes actives (en cours de livraison)
          const terminatedStatuses = ['delivered', 'cancelled', 'canceled', 'refunded'];
          const activeOrders = personOrders.filter((order: any) => 
            order.status && !terminatedStatuses.includes(order.status.toLowerCase())
          );

          // Trouver la destination actuelle (la première commande active)
          const currentOrder = activeOrders.length > 0 ? activeOrders[0] : null;
          let currentDestination = null;
          let currentDeliveryStatus = null;
          let currentDeliveryDetails = null;

          if (currentOrder) {
            currentDestination = currentOrder.shipping_address || 'Destination en cours...';
            currentDeliveryStatus = currentOrder.status;
            
            currentDeliveryDetails = {
              order_id: currentOrder.id,
              buyer_name: currentOrder.buyer_name || currentOrder.buyer?.full_name || 'Client inconnu',
              delivery_address: currentDestination,
              status: currentOrder.status,
              estimated_time: 'Non estimé'
            };
          }

          // Déterminer le statut basé sur l'activité
          let availability = person.availability || 'offline';
          if (activeOrders.length > 0) {
            availability = 'busy';
          } else if (person.availability === 'available' || person.availability === 'online') {
            availability = 'available';
          }

          return {
            id: personId,
            full_name: person.full_name || 'Livreur inconnu',
            email: person.email || '',
            phone_number: person.phone_number || '',
            delivery_index: person.delivery_index || `LIV${personId}`,
            address: person.address || '',
            vehicle_type: person.vehicle_type || 'moto',
            availability: availability,
            active_deliveries: activeOrders.length,
            current_location: person.location ? {
              lat: person.location.latitude || 0,
              lng: person.location.longitude || 0
            } : undefined,
            current_destination: currentDestination,
            last_seen: person.last_seen || person.updated_at,
            current_delivery_status: currentDeliveryStatus,
            current_delivery_details: currentDeliveryDetails
          };
        });
        
        setDeliveryPersons(deliveryPersonsWithDetails);
        console.log('Livreurs chargés avec détails complets:', deliveryPersonsWithDetails.length);
        console.log('Détails des livraisons:', {
          totalOrders: allOrders.length,
          ordersWithDelivery: allOrders.filter((o: any) => o.delivery_person_id).length,
          ordersByDeliveryPerson: Object.fromEntries(ordersByDeliveryPerson),
          deliveryPersonsWithOrders: deliveryPersonsWithDetails.filter(p => p.active_deliveries > 0).length
        });
      } else {
        console.warn('Pas de deliveryPersonnel dans la réponse API');
        setDeliveryPersons([]);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des livreurs:', error);
      setDeliveryPersons([]);
    } finally {
      setDeliveryPersonsLoading(false);
    }
  };


  // ===== FONCTIONS DE GESTION UTILISATEURS =====
  const handleActivateUser = async (userId: string) => {
    try {
      const result = await adminService.activateUser(userId);
      if (result.success) {
        setUserData(prev => prev.map(user =>
          user.id === userId ? { ...user, status: 'Actif' as const } : user
        ));
        toast.success(result.message || 'Utilisateur activé avec succès');
      } else {
        toast.error(result.message || "Erreur lors de l'activation de l'utilisateur");
      }
    } catch (error) {
      console.error('Erreur lors de l\'activation de l\'utilisateur:', error);
      toast.error("Erreur lors de l'activation de l'utilisateur");
    }
  };

  const handleDeactivateUser = async (userId: string) => {
    try {
      const result = await adminService.deactivateUser(userId);
      if (result.success) {
        setUserData(prev => prev.map(user =>
          user.id === userId ? { ...user, status: 'Inactif' as const } : user
        ));
        toast.success(result.message || 'Utilisateur désactivé avec succès');
      } else {
        toast.error(result.message || "Erreur lors de la désactivation de l'utilisateur");
      }
    } catch (error) {
      console.error('Erreur lors de la désactivation de l\'utilisateur:', error);
      toast.error("Erreur lors de la désactivation de l'utilisateur");
    }
  };

  const handleViewUser = (userId: string) => {
    const user = userData.find(u => u.id === userId);
    if (user) {
      setSelectedUserForDetails(user);
      setShowUserDetailsModal(true);
    } else {
      toast.error("Utilisateur introuvable");
    }
  };

  // ===== FONCTIONS DE GESTION BOUTIQUES =====
  const handleActivateShop = async (shopId: string) => {
    try {
      const result = await adminService.activateShop(shopId);
      if (result.success) {
        setShopData(prev => prev.map(shop =>
          shop.id === shopId ? { ...shop, status: 'active' as const } : shop
        ));
        toast.success(result.message || 'Boutique activée avec succès');
      } else {
        toast.error(result.message || "Erreur lors de l'activation de la boutique");
      }
    } catch (error) {
      toast.error("Erreur lors de l'activation de la boutique");
    }
  };

  const handleDeactivateShop = async (shopId: string) => {
    try {
      const result = await adminService.deactivateShop(shopId);
      if (result.success) {
        setShopData(prev => prev.map(shop =>
          shop.id === shopId ? { ...shop, status: 'inactive' as const } : shop
        ));
        toast.success(result.message || 'Boutique désactivée avec succès');
      } else {
        toast.error(result.message || "Erreur lors de la désactivation de la boutique");
      }
    } catch (error) {
      toast.error("Erreur lors de la désactivation de la boutique");
    }
  };

  const handleDeleteShop = async (shopId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette boutique ? Cette action est irréversible.')) {
      return;
    }

    try {
      const result = await adminService.deleteShop(shopId);
      if (result.success) {
        setShopData(prev => prev.filter(shop => shop.id !== shopId));
        toast.success(result.message || 'Boutique supprimée avec succès');
      } else {
        toast.error(result.message || "Erreur lors de la suppression de la boutique");
      }
    } catch (error) {
      toast.error("Erreur lors de la suppression de la boutique");
    }
  };

  const handleCertifyShop = async (shopId: string, certified: boolean) => {
    try {
      const result = await adminService.certifyShop(shopId, certified);
      if (result.success) {
        // Recharger les données depuis le serveur pour s'assurer de la cohérence
        await loadShops();
        toast.success(result.message || `Boutique ${certified ? 'certifiée' : 'décertifiée'} avec succès`);
      } else {
        toast.error(result.message || "Erreur lors de la certification de la boutique");
      }
    } catch (error) {
      toast.error("Erreur lors de la certification de la boutique");
    }
  };

  // ===== FONCTIONS UTILITAIRES =====
  // Formatage des ventes (gère milliers, millions)
  const formatSales = (sales: number): string => {
    if (sales >= 1000000) {
      const millions = sales / 1000000;
      return `${millions % 1 === 0 ? millions.toFixed(0) : millions.toFixed(1)}M F CFA`;
    } else if (sales >= 1000) {
      const thousands = sales / 1000;
      return `${thousands % 1 === 0 ? thousands.toFixed(0) : thousands.toFixed(1)}K F CFA`;
    }
    return `${sales.toLocaleString('fr-FR')} F CFA`;
  };

  // Formatage des dates en français
  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  // Fonction de tri
  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Optimisation du filtrage et tri avec useMemo
  const filteredAndSortedShops = useMemo(() => {
    let result = shopData.filter(shop =>
      (shopFilter === 'all' || shop.status === shopFilter) &&
      (searchQuery === '' ||
        shop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        shop.seller_name.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    // Tri
    if (sortConfig) {
      result = [...result].sort((a, b) => {
        let aValue: any, bValue: any;
        switch (sortConfig.key) {
          case 'name':
            aValue = a.name.toLowerCase();
            bValue = b.name.toLowerCase();
            break;
          case 'seller':
            aValue = a.seller_name.toLowerCase();
            bValue = b.seller_name.toLowerCase();
            break;
          case 'status':
            aValue = a.status;
            bValue = b.status;
            break;
          case 'products':
            aValue = a.product_count;
            bValue = b.product_count;
            break;
          case 'sales':
            aValue = a.total_sales;
            bValue = b.total_sales;
            break;
          case 'created':
            aValue = new Date(a.created_at).getTime();
            bValue = new Date(b.created_at).getTime();
            break;
          default:
            return 0;
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [shopData, shopFilter, searchQuery, sortConfig]);

  // Fonctions d'édition des boutiques
  const handleEditShop = (shop: ShopData) => {
    setEditingShop(shop);
    setShopEditForm({
      name: shop.name,
      category: shop.category || '',
      description: '' // Ajouter le champ description si nécessaire
    });
    setEditShopModalOpen(true);
  };

  const handleSaveShopEdit = async () => {
    if (!editingShop) return;

    try {
      const result = await adminService.updateShop(editingShop.id, {
        name: shopEditForm.name,
        category: shopEditForm.category,
        description: shopEditForm.description
      });
      
      if (result.success) {
        // Recharger les données depuis le serveur pour s'assurer de la cohérence
        await loadShops();
        
        setEditShopModalOpen(false);
        setEditingShop(null);
        toast.success(result.message || 'Informations de la boutique mises à jour avec succès');
      } else {
        toast.error(result.message || 'Erreur lors de la mise à jour de la boutique');
      }
    } catch (error) {
      toast.error('Erreur lors de la mise à jour de la boutique');
    }
  };

  const handleCancelShopEdit = () => {
    setEditShopModalOpen(false);
    setEditingShop(null);
    setShopEditForm({ name: '', category: '', description: '' });
  };


  // ===== FONCTIONS DE GESTION LITIGES =====
  const handleSetDisputeStatus = async (disputeId: string, newStatus: string) => {
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }

      if (!token) {
        toast.error('Authentification requise');
        return;
      }

      // Si on met en "Enquête", on stocke dans localStorage pour l'afficher différemment
      if (newStatus === 'open') {
        const investigatingDisputes = JSON.parse(localStorage.getItem('investigatingDisputes') || '[]');
        if (!investigatingDisputes.includes(disputeId)) {
          investigatingDisputes.push(disputeId);
          localStorage.setItem('investigatingDisputes', JSON.stringify(investigatingDisputes));
        }
      } else if (newStatus === 'closed') {
        // Retirer de la liste des enquêtes si résolu
        const investigatingDisputes = JSON.parse(localStorage.getItem('investigatingDisputes') || '[]');
        const updatedList = investigatingDisputes.filter((id: string) => id !== disputeId);
        localStorage.setItem('investigatingDisputes', JSON.stringify(updatedList));
      }

      const response = await fetch(`http://localhost:4000/api/admin/reports/${disputeId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: newStatus
        })
      });

      if (response.ok) {
        // Mettre à jour l'état local
        setDisputeData(prev => prev.map(dispute =>
          dispute.id === disputeId ? { ...dispute, status: newStatus as 'open' | 'closed' } : dispute
        ));
        const statusMessages = {
          'open': 'Signalement mis en enquête',
          'closed': 'Signalement résolu avec succès'
        };
        toast.success(statusMessages[newStatus as keyof typeof statusMessages] || 'Statut mis à jour');
        
        // Fermer la modale si ouverte
        if (selectedDispute?.id === disputeId) {
          setShowDisputeDetailsModal(false);
          setSelectedDispute(null);
        }
      } else {
        const error = await response.json();
        toast.error(error.message || "Erreur lors de la mise à jour du statut");
      }
    } catch (error) {
      console.error('Error updating dispute status:', error);
      toast.error("Erreur lors de la mise à jour du statut");
    }
  };


  // Fonction pour mettre à jour la priorité d'un signalement
  const handleUpdatePriority = async (disputeId: string, newPriority: string) => {
    setIsUpdatingPriority(true);
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }

      if (!token) {
        toast.error('Authentification requise');
        return;
      }

      // Mettre à jour l'état local immédiatement
      setDisputeData(prev => prev.map(dispute =>
        dispute.id === disputeId ? { ...dispute, priority: newPriority as 'low' | 'medium' | 'high' | 'urgent' } : dispute
      ));
      
      // Si le signalement est sélectionné, mettre à jour aussi
      if (selectedDispute?.id === disputeId) {
        setSelectedDispute(prev => prev ? { ...prev, priority: newPriority as 'low' | 'medium' | 'high' | 'urgent' } : null);
      }

      toast.success('Priorité mise à jour avec succès');
    } catch (error) {
      console.error('Error updating priority:', error);
      toast.error("Erreur lors de la mise à jour de la priorité");
    } finally {
      setIsUpdatingPriority(false);
    }
  };

  // Fonction pour examiner un signalement
  const handleExamineDispute = async (disputeId: string) => {
    const dispute = disputeData.find(d => d.id === disputeId);
    if (!dispute) {
      toast.error('Signalement introuvable');
      return;
    }
    
    setSelectedDispute(dispute);
    setShowDisputeDetailsModal(true);
    setOrderDetailsForDispute(null);
    
    // Si c'est un acheteur qui signale et qu'il y a un order_id, charger les détails de la commande
    if (dispute.user_type === 'buyer' && dispute.order_id) {
      try {
        let token = sessionStorage.getItem('somba_token');
        if (!token) {
          token = localStorage.getItem('somba_token');
        }
        
        const response = await fetch(`http://localhost:4000/api/admin/orders/${dispute.order_id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          const orderData = await response.json();
          setOrderDetailsForDispute(orderData);
        }
      } catch (error) {
        console.error('Erreur lors de la récupération des détails de la commande:', error);
      }
    }
  };

  // Fonction pour voir les détails d'une commande depuis un signalement
  const handleViewOrderFromDispute = (orderId: number | string) => {
    // Changer l'onglet actif vers "orders"
    setActiveTab("orders");
    
    // Dispatcher un événement personnalisé pour AdminOrderManagement
    window.dispatchEvent(new CustomEvent('admin-view-order', {
      detail: { orderId: orderId.toString() }
    }));
    
    toast.info('Chargement des détails de la commande...');
  };

  // Fonction pour envoyer un avertissement au client signalé
  const handleSendWarning = async () => {
    if (!selectedDispute?.target?.id) {
      toast.error('Impossible d\'identifier le client signalé');
      return;
    }

    if (!warningMessage.trim()) {
      toast.error('Veuillez entrer un message d\'avertissement');
      return;
    }

    setIsSendingWarning(true);
    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }

      if (!token) {
        toast.error('Authentification requise');
        return;
      }

      const response = await fetch('http://localhost:4000/api/admin/users/warning', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          userId: selectedDispute.target.id,
          reason: warningMessage,
          disputeId: selectedDispute.id,
          disputeType: selectedDispute.type,
          reportedBy: selectedDispute.user_name
        })
      });

      if (response.ok) {
        toast.success('Avertissement envoyé avec succès au client signalé');
        setShowWarningForm(false);
        setWarningMessage("");
      } else {
        const error = await response.json();
        toast.error(error.message || "Erreur lors de l'envoi de l'avertissement");
      }
    } catch (error) {
      console.error('Error sending warning:', error);
      toast.error("Erreur lors de l'envoi de l'avertissement");
    } finally {
      setIsSendingWarning(false);
    }
  };


  // ===== FONCTIONS DE GESTION LIVREURS =====
  const handleCreateDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation des champs requis
    if (!deliveryFormData.full_name || !deliveryFormData.email || !deliveryFormData.phone_number || 
        !deliveryFormData.password || !deliveryFormData.delivery_index || !deliveryFormData.address) {
      toast.error("Tous les champs requis doivent être remplis");
      return;
    }

    if (deliveryFormData.password.length < 6) {
      toast.error("Le mot de passe doit contenir au moins 6 caractères");
      return;
    }

    setIsCreatingDelivery(true);

    try {
      const result = await adminService.createDeliveryUser({
        ...deliveryFormData,
        role: 'delivery'
      });

      if (result.success) {
        toast.success("Livreur créé avec succès !");
        // Reset form
        setDeliveryFormData({
          full_name: '',
          email: '',
          phone_number: '',
          password: '',
          delivery_index: '',
          address: '',
          vehicle_type: 'moto',
          notes: ''
        });
        setShowCreateDeliveryForm(false);
        // Recharger les données du dashboard
        loadDashboardData();
      } else {
        toast.error(result.message || "Erreur lors de la création du livreur");
      }
    } catch (error: any) {
      console.error("Erreur lors de la création du livreur:", error);
      toast.error(error.response?.data?.message || "Erreur lors de la création du livreur");
    } finally {
      setIsCreatingDelivery(false);
    }
  };

  const handleDeliveryFormChange = (field: string, value: string) => {
    setDeliveryFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Fonction pour voir les commandes d'un livreur
  const handleViewDeliveryOrders = (deliveryPerson: DeliveryPerson) => {
    setSelectedDeliveryPerson(deliveryPerson);
    setShowDeliveryOrdersModal(true);
  };

  // Fonction pour supprimer une commande en cours de livraison
  const handleDeleteDeliveryOrder = async (orderId: number, _deliveryId: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette commande en cours de livraison ? Cette action est irréversible.')) {
      return;
    }

    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }

      if (!token) {
        toast.error('Authentification requise');
        return;
      }

      // Supprimer la commande via l'API admin
      const response = await fetch(`http://localhost:4000/api/admin/orders/${orderId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        toast.success('Commande supprimée avec succès');
        // Recharger les données
        await loadDeliveryPersons();
        await loadAdminOrders();
        
        // Fermer la modal si plus de commandes pour ce livreur
        if (selectedDeliveryPerson) {
          const orders = deliveryPersonOrders.get(selectedDeliveryPerson.id) || [];
          if (orders.length <= 1) {
            setShowDeliveryOrdersModal(false);
          }
        }
      } else {
        const error = await response.json();
        toast.error(error.message || 'Erreur lors de la suppression de la commande');
      }
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      toast.error('Erreur lors de la suppression de la commande');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      {/* Professional E-commerce Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-lg backdrop-blur-sm bg-white/95">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-8">
              {/* Logo and Brand - Professional Style */}
              <div className="flex items-center space-x-4">
                <div>
                  <Logo className="h-8 w-auto" />
                  <p className="text-sm text-gray-600 font-semibold mt-1">Tableau de Bord Administrateur</p>
                </div>
              </div>

              {/* Quick Stats - Professional Style */}
              <div className="hidden lg:flex items-center space-x-8">
                <div className="text-center bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl px-4 py-3 border border-green-200 shadow-sm">
                  <p className="text-xs text-green-700 uppercase tracking-wide font-semibold">Ventes aujourd'hui</p>
                  <p className="text-xl font-bold text-green-800">0M</p>
                </div>
                <div className="text-center bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl px-4 py-3 border border-blue-200 shadow-sm">
                  <p className="text-xs text-blue-700 uppercase tracking-wide font-semibold">Commandes</p>
                  <p className="text-xl font-bold text-blue-800">{realOrdersCount.toLocaleString()}</p>
                </div>
                <div className="text-center bg-gradient-to-br from-purple-50 to-violet-50 rounded-xl px-4 py-3 border border-purple-200 shadow-sm">
                  <p className="text-xs text-purple-700 uppercase tracking-wide font-semibold">Vendeurs actifs</p>
                  <p className="text-xl font-bold text-purple-800">{platformStats.active_shops}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {/* Bouton Historique des Notifications */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowNotificationHistoryModal(true)}
                className="flex items-center gap-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 border-gray-300 hover:border-blue-300"
              >
                <History className="h-4 w-4" />
                <span className="hidden sm:inline">Historique</span>
              </Button>

              {/* Notifications - Professional Style */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  className="relative p-3 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200"
                  data-notification-button
                  onClick={() => {
                    const wasOpen = showNotificationDropdown;
                    setShowNotificationDropdown(!showNotificationDropdown);
                    if (unreadNotifications > 0 && !wasOpen) {
                      markNotificationsAsRead();
                    }
                  }}
                >
                  <Bell className="h-5 w-5" />
                  {(unreadNotifications > 0 || platformStats.pending_campaigns > 0) && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold shadow-lg animate-pulse">
                      {unreadNotifications + platformStats.pending_campaigns}
                    </span>
                  )}
                </Button>
                
                {/* Dropdown des notifications */}
                {showNotificationDropdown && (
                  <div className="absolute top-12 right-0 w-96 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-[600px] overflow-hidden flex flex-col" data-notification-dropdown>
                    <div className="p-4 border-b border-gray-200">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
                          <p className="text-sm text-gray-500">
                            {getNotificationStats().total} notification(s) • {getNotificationStats().unread} non lue(s)
                          </p>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowNotificationHistory(!showNotificationHistory)}
                            className="text-xs"
                          >
                            {showNotificationHistory ? 'Récentes' : 'Historique'}
                          </Button>
                          {newOrderNotifications.length > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={clearAllNotifications}
                              className="text-xs text-gray-500 hover:text-red-600"
                            >
                              Effacer
                            </Button>
                          )}
                        </div>
                      </div>
                      
                      {/* Filtres et recherche */}
                      <div className="space-y-2">
                        <div className="flex space-x-1">
                          {[
                            { key: 'all', label: 'Toutes', count: getNotificationStats().total },
                            { key: 'unread', label: 'Non lues', count: getNotificationStats().unread },
                            { key: 'orders', label: 'Commandes', count: getNotificationStats().orders },
                            { key: 'shops', label: 'Boutiques', count: getNotificationStats().shops },
                            { key: 'campaigns', label: 'Campagnes', count: getNotificationStats().campaigns },
                            { key: 'users', label: 'Utilisateurs', count: getNotificationStats().users }
                          ].map(filter => (
                            <Button
                              key={filter.key}
                              variant={notificationFilter === filter.key ? "default" : "ghost"}
                              size="sm"
                              onClick={() => setNotificationFilter(filter.key as any)}
                              className="text-xs h-7"
                            >
                              {filter.label} ({filter.count})
                            </Button>
                          ))}
                        </div>
                        <div className="relative">
                          <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                          <input
                            type="text"
                            placeholder="Rechercher dans les notifications..."
                            value={notificationSearch}
                            onChange={(e) => setNotificationSearch(e.target.value)}
                            className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                      {getFilteredNotifications().length > 0 ? (
                        getFilteredNotifications().slice(0, 5).map((notification) => (
                          <div
                            key={notification.id}
                            className={`p-4 border-b border-gray-100 hover:bg-gray-50 ${
                              !notification.isRead ? 'bg-blue-50' : ''
                            }`}
                          >
                            <div className="flex items-start space-x-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                                notification.type === 'new_shop' 
                                  ? 'bg-blue-100' 
                                  : notification.type === 'new_user'
                                  ? 'bg-purple-100'
                                  : notification.type === 'new_campaign' || notification.type === 'campaign_approved' || notification.type === 'campaign_rejected' || notification.type === 'campaign_ads_activated'
                                  ? 'bg-orange-100'
                                  : 'bg-green-100'
                              }`}>
                                {notification.type === 'new_shop' ? (
                                  <Store className="h-4 w-4 text-blue-600" />
                                ) : notification.type === 'new_user' ? (
                                  <UserIcon className="h-4 w-4 text-purple-600" />
                                ) : notification.type === 'new_campaign' || notification.type === 'campaign_approved' || notification.type === 'campaign_rejected' || notification.type === 'campaign_ads_activated' ? (
                                  <Megaphone className="h-4 w-4 text-orange-600" />
                                ) : (
                                  <Package className="h-4 w-4 text-green-600" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                {notification.type === 'new_shop' ? (
                                  <>
                                    <p className="text-sm font-medium text-gray-900">
                                      Nouvelle boutique: {notification.shopName}
                                    </p>
                                    <p className="text-sm text-gray-600">
                                      Créée par {notification.sellerName}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                      {notification.description} • {formatNotificationDate(notification.timestamp)}
                                    </p>
                                  </>
                                ) : notification.type === 'new_user' ? (
                                  <>
                                    <p className="text-sm font-medium text-gray-900">
                                      👤 Nouvel utilisateur: {notification.userName}
                                    </p>
                                    <p className="text-sm text-gray-600">
                                      {notification.userEmail} • Rôle: {notification.userRole}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                      Inscription • {formatNotificationDate(notification.timestamp)}
                                    </p>
                                  </>
                                ) : notification.type === 'new_campaign' ? (
                                  <>
                                    <p className="text-sm font-medium text-gray-900">
                                      📢 Nouvelle campagne: {notification.title}
                                    </p>
                                    <p className="text-sm text-gray-600">
                                      {notification.sellerName} • {notification.shopName}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                      Budget: {notification.budget?.toLocaleString('fr-FR')} F CFA • {formatNotificationDate(notification.timestamp)}
                                    </p>
                                  </>
                                ) : notification.type === 'campaign_approved' ? (
                                  <>
                                    <p className="text-sm font-medium text-gray-900">
                                      ✅ Campagne approuvée: {notification.title}
                                    </p>
                                    <p className="text-sm text-gray-600">
                                      Par {notification.adminName} • Statut: {notification.status === 'active' ? 'Active' : 'Programmée'}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                      {notification.shopName} • {formatNotificationDate(notification.timestamp)}
                                    </p>
                                  </>
                                ) : notification.type === 'campaign_rejected' ? (
                                  <>
                                    <p className="text-sm font-medium text-gray-900">
                                      ❌ Campagne rejetée: {notification.title}
                                    </p>
                                    <p className="text-sm text-gray-600">
                                      Par {notification.adminName} • Remboursement: {notification.refundAmount?.toLocaleString('fr-FR')} F CFA
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                      {notification.reason ? notification.reason + ' • ' : ''}{formatNotificationDate(notification.timestamp)}
                                    </p>
                                  </>
                                ) : notification.type === 'campaign_ads_activated' ? (
                                  <>
                                    <p className="text-sm font-medium text-gray-900">
                                      🚀 Publicités activées: {notification.title}
                                    </p>
                                    <p className="text-sm text-gray-600">
                                      Par {notification.adminName} • {notification.adsCount} pub(s)
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                      {notification.shopName} • {formatNotificationDate(notification.timestamp)}
                                    </p>
                                  </>
                                ) : (
                                  <>
                                    <p className="text-sm font-medium text-gray-900">
                                      Nouvelle commande #{notification.orderId}
                                    </p>
                                    <p className="text-sm text-gray-600">
                                      {notification.buyerName} • {notification.shopName}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                      {notification.total ? notification.total.toLocaleString('fr-FR') : '0'} F CFA • {formatNotificationDate(notification.timestamp)}
                                    </p>
                                  </>
                                )}
                                <div className="mt-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openNotificationDetails(notification)}
                                    className="text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-2 py-1 h-6"
                                  >
                                    <Eye className="h-3 w-3 mr-1" />
                                    Voir détails
                                  </Button>
                                </div>
                              </div>
                              <div className="flex flex-col items-end space-y-2">
                                {!notification.isRead && (
                                  <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0"></div>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => deleteNotification(notification.id)}
                                  className="text-xs text-gray-400 hover:text-red-600 hover:bg-red-50 p-1 h-6 w-6"
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-8 text-center">
                          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Bell className="h-8 w-8 text-gray-400" />
                          </div>
                          <h3 className="text-lg font-medium text-gray-900 mb-2">
                            {getFilteredNotifications().length === 0 && newOrderNotifications.length > 0 
                              ? 'Aucune notification trouvée' 
                              : 'Aucune notification'
                            }
                          </h3>
                          <p className="text-sm text-gray-500">
                            {getFilteredNotifications().length === 0 && newOrderNotifications.length > 0
                              ? 'Essayez de modifier vos filtres ou votre recherche.'
                              : 'Vous recevrez des notifications ici pour les nouvelles commandes et boutiques.'
                            }
                          </p>
                        </div>
                      )}
                    </div>
                    {newOrderNotifications.length > 0 && (
                      <div className="p-3 bg-gray-50 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setShowNotificationHistoryModal(true);
                            setShowNotificationDropdown(false);
                          }}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <History className="h-4 w-4 mr-2" />
                          H?istorique des notifications
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>


              {/* User Menu - Professional Style */}
              <div className="flex items-center space-x-4">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-gray-900">{user?.full_name}</p>
                  <p className="text-xs text-blue-600 font-medium">Administrateur</p>
                </div>
                <div className="relative">
                  <Button
                    variant="ghost"
                    className="w-12 h-12 rounded-full bg-somba-primary from-blue-600 via-blue-700 to-indigo-800 hover:from-blue-700 hover:to-indigo-900 text-white p-0 shadow-lg ring-2 ring-blue-200 transition-all duration-200"
                  >
                    <span className="text-lg font-bold">
                    {user?.full_name?.charAt(0)?.toUpperCase()}
                  </span>
                  </Button>
                </div>
              </div>

              {/* Action Buttons - Professional Style */}
              <div className="flex items-center space-x-3">
                <Button
                  onClick={onLogout}
                  variant="outline"
                  size="sm"
                  className="border-2 border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400 hover:text-red-600 px-4 py-2 rounded-xl transition-all duration-200"
                >
                  <Power className="h-4 w-4 mr-2" />
                  Déconnexion
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          {/* Tabs Navigation améliorée - Style Dashboard Acheteur */}
          <TabsList className="flex w-full bg-white border border-somba-primary/10 mb-8 p-1 rounded-lg">
            <TabsTrigger
              value="overview"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Aperçu
            </TabsTrigger>
            <TabsTrigger
              value="users"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              <Users className="h-4 w-4 mr-2" />
              Utilisateurs
              {platformStats.total_users > 0 && (
                <Badge className="ml-2 bg-white text-somba-accent text-xs px-2 py-0.5 rounded-full">
                  {platformStats.total_users}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="stores"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              <Building2 className="h-4 w-4 mr-2" />
              Boutiques
              {platformStats.total_shops > 0 && (
                <Badge className="ml-2 bg-white text-blue-600 text-xs px-2 py-0.5 rounded-full">
                  {platformStats.total_shops}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="orders"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              <Package className="h-4 w-4 mr-2" />
              Commandes
              <Badge className="ml-2 bg-white text-purple-600 text-xs px-2 py-0.5 rounded-full">
                {realOrdersCount}
              </Badge>
            </TabsTrigger>
            <TabsTrigger
              value="campaign-approvals"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              <Megaphone className="h-4 w-4 mr-2" />
              Publicité
              {platformStats.pending_campaigns > 0 && (
                <Badge className="ml-2 bg-yellow-500 text-white text-xs px-2 py-0.5 rounded-full">
                  {platformStats.pending_campaigns}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="disputes"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              <AlertCircle className="h-4 w-4 mr-2" />
              Litiges
              {platformStats.open_disputes > 0 && (
                <Badge className="ml-2 bg-red-500/20 text-red-600 text-xs px-2 py-0.5 rounded-full">
                  {platformStats.open_disputes}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="transactions"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Transactions
            </TabsTrigger>
            <TabsTrigger
              value="delivery"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              <Truck className="h-4 w-4 mr-2" />
              Livreurs
            </TabsTrigger>
            <TabsTrigger
              value="admin-wallet"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              <Wallet className="h-4 w-4 mr-2" />
              Portefeuille Admin
            </TabsTrigger>
            <TabsTrigger
              value="featured-deals"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              <Zap className="h-4 w-4 mr-2" />
              Offres du jour
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Amazon-style Header */}
            <div className="bg-somba-primary rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-white">Aperçu du tableau de bord</h2>
                  <p className="text-white mt-1">Surveillez les performances de votre marketplace</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-white">Dernière mise à jour</p>
                  <p className="font-medium text-white">{lastUpdateTime.toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false
                  })}</p>
                </div>
              </div>
            </div>

            {/* Professional Metrics Cards */}
            {/* Professional Metrics Cards - Style Dashboard Acheteur */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              <Card className="border-somba-primary/10 overflow-hidden relative transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Utilisateurs Actifs</p>
                      <p className="text-3xl font-bold text-somba-primary">
                        {platformStatsLoading ? '...' : platformStats?.active_users || 0}
                      </p>
                      <p className="text-xs text-blue-600 flex items-center mt-1">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        {((platformStats?.active_users || 0) / (platformStats?.total_users || 1) * 100).toFixed(1)}% du total
                      </p>
                    </div>
                    <div className="p-3 bg-gradient-to-br from-blue-500/20 to-blue-500/10 rounded-full">
                      <Users className="h-6 w-6 text-blue-500" />
                    </div>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-blue-500/50"></div>
                </CardContent>
              </Card>
              <Card className="border-somba-primary/10 overflow-hidden relative transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Livreurs</p>
                      <p className="text-3xl font-bold text-somba-primary">
                        {deliveryPersonsLoading ? '...' : deliveryPersons.length}
                      </p>
                      <p className="text-xs text-blue-600 flex items-center mt-1">
                        <Truck className="h-3 w-3 mr-1" />
                        Total livreurs
                      </p>
                    </div>
                    <div className="p-3 bg-gradient-to-br from-blue-500/20 to-blue-500/10 rounded-full">
                      <Truck className="h-6 w-6 text-blue-500" />
                    </div>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-blue-500/50"></div>
                </CardContent>
              </Card>

              

              {/* Carte Revenus de la plateforme masquée sur demande */}

              <Card className="border-somba-primary/10 overflow-hidden relative transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Litiges en enquête</p>
                      <p className="text-3xl font-bold text-somba-primary">
                        {platformStatsLoading ? '...' : (
                          (() => {
                            try {
                              const investigatingDisputes = JSON.parse(localStorage.getItem('investigatingDisputes') || '[]');
                              return disputeData.filter(d => investigatingDisputes.includes(d.id) && d.status === 'open').length;
                            } catch {
                              return 0;
                            }
                          })()
                        )}
                      </p>
                      <p className="text-xs text-red-600 flex items-center mt-1">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        Enquête en cours
                      </p>
                    </div>
                    <div className="p-3 bg-gradient-to-br from-red-500/20 to-red-500/10 rounded-full">
                      <AlertTriangle className="h-6 w-6 text-red-500" />
                    </div>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 to-red-500/50"></div>
                </CardContent>
              </Card>
            </div>

            {/* Stats Cards améliorées - Style Dashboard Acheteur */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              <Card className="border-somba-primary/10 overflow-hidden relative transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Total Utilisateurs</p>
                      <p className="text-3xl font-bold text-somba-primary">
                        {platformStatsLoading ? '...' : platformStats?.total_users || 0}
                      </p>
                      <p className="text-xs text-green-600 flex items-center mt-1">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        ce mois
                      </p>
                    </div>
                    <div className="p-3 bg-gradient-to-br from-somba-accent/20 to-somba-accent/10 rounded-full">
                      <Users className="h-6 w-6 text-somba-accent" />
                    </div>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-somba-accent to-somba-accent/50"></div>
                </CardContent>
              </Card>

              <Card className="border-somba-primary/10 overflow-hidden relative transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Chiffre d'Affaires</p>
                      <p className="text-3xl font-bold text-somba-primary">
                        {adminWalletLoading ? '...' : `${(adminWalletStats.balance || 0).toLocaleString('fr-FR')} F CFA`}
                      </p>
                      <p className="text-xs text-green-600 flex items-center mt-1">
                        <DollarSign className="h-3 w-3 mr-1" />
                        F CFA
                      </p>
                    </div>
                    <div className="p-3 bg-gradient-to-br from-green-500/20 to-green-500/10 rounded-full">
                      <Wallet className="h-6 w-6 text-green-500" />
                    </div>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-green-500 to-green-500/50"></div>
                </CardContent>
              </Card>

              <Card className="border-somba-primary/10 overflow-hidden relative transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Boutiques Actives</p>
                      <p className="text-3xl font-bold text-somba-primary">
                        {platformStatsLoading ? '...' : platformStats?.active_shops || 0}
                      </p>
                      <p className="text-xs text-blue-600 flex items-center mt-1">
                        <Building2 className="h-3 w-3 mr-1" />
                        {platformStats?.total_shops || 0} au total
                      </p>
                    </div>
                    <div className="p-3 bg-gradient-to-br from-blue-500/20 to-blue-500/10 rounded-full">
                      <Building2 className="h-6 w-6 text-blue-500" />
                    </div>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-blue-500/50"></div>
                </CardContent>
              </Card>

              <Card className="border-somba-primary/10 overflow-hidden relative transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Commandes</p>
                      <p className="text-3xl font-bold text-somba-primary">
                        {platformStatsLoading ? '...' : realOrdersCount || 0}
                      </p>
                      <p className="text-xs text-purple-600 flex items-center mt-1">
                        <Package className="h-3 w-3 mr-1" />
                        En cours: {realOrdersCount || 0}
                      </p>
                    </div>
                    <div className="p-3 bg-gradient-to-br from-purple-500/20 to-purple-500/10 rounded-full">
                      <Package className="h-6 w-6 text-purple-500" />
                    </div>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-purple-500/50"></div>
                </CardContent>
              </Card>
            </div>

            {/* Charts Section - Real Data */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Sales Trend Chart - New Visual */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Tendance des ventes</h3>
                    <p className="text-sm text-gray-600">Revenus et commandes par {salesGranularity === 'week' ? 'semaine' : salesGranularity === 'day' ? 'jour' : 'mois'}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex rounded-md border border-gray-200 overflow-hidden">
                      <button
                        onClick={() => handleSalesGranularityChange('week')}
                        className={`px-3 py-1 text-xs ${salesGranularity === 'week' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700'}`}
                      >
                        Semaine
                      </button>
                      <button
                        onClick={() => handleSalesGranularityChange('day')}
                        className={`px-3 py-1 text-xs ${salesGranularity === 'day' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700'}`}
                      >
                        Jour
                      </button>
                      <button
                        onClick={() => handleSalesGranularityChange('month')}
                        className={`px-3 py-1 text-xs ${salesGranularity === 'month' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700'}`}
                      >
                        Mois
                      </button>
                    </div>
                    <TrendingUp className="h-5 w-5 text-green-600" />
                  </div>
                </div>
                <div className="h-64">
                  {chartLoading ? (
                    <div className="h-full flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  ) : salesChartData && salesChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={salesChartData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                        <defs>
                          <linearGradient id="areaRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity={0.55} />
                            <stop offset="100%" stopColor="#10b981" stopOpacity={0.15} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#eef2f7" vertical={false} />
                        <XAxis dataKey="label" stroke="#9ca3af" tickLine={false} axisLine={false} />
                        <YAxis yAxisId="left" stroke="#9ca3af" tickLine={false} axisLine={false} tickFormatter={(v) => `${(v/1000).toFixed(0)}K`} />
                        <YAxis yAxisId="right" orientation="right" stroke="#9ca3af" tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', boxShadow: '0 8px 20px rgba(0,0,0,0.06)' }}
                          formatter={(value: any, name: string) => [
                            name === 'ventes' ? `${Number(value).toLocaleString('fr-FR')} F CFA` : Number(value).toLocaleString('fr-FR'),
                            name === 'ventes' ? 'Ventes' : 'Commandes'
                          ]}
                        />
                        <Bar yAxisId="right" dataKey="commandes" barSize={14} radius={[6,6,0,0]} fill="#3b82f6" />
                        <Area
                          yAxisId="left"
                          type="monotone"
                          dataKey="ventes"
                          stroke="#059669"
                          fill="url(#areaRev)"
                          strokeWidth={3.5}
                          dot={{ r: 2, fill: '#059669' }}
                          activeDot={{ r: 4 }}
                          connectNulls
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-sm text-gray-500">Aucune donnée disponible</div>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span>Ventes (F CFA)</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-blue-500 rounded-sm"></div>
                      <span>Commandes</span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500">
                    Dernière mise à jour: {lastUpdateTime.toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                </div>
              </div>

              {/* Category Distribution - New Visual */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Ventes par catégorie</h3>
                    <p className="text-sm text-gray-600">Répartition des revenus</p>
                  </div>
                  <BarChart3 className="h-5 w-5 text-purple-600" />
                </div>
                <div className="h-64">
                  {chartLoading ? (
                    <div className="h-full flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                    </div>
                  ) : categoryChartData && categoryChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={(() => {
                        const all = [...categoryChartData];
                        const withoutOthers = all.filter(c => (c.name || '').toLowerCase() !== 'autres');
                        const toUse = withoutOthers.length > 1 ? withoutOthers : all;
                        return toUse.sort((a,b) => b.value - a.value);
                      })()}>
                        <CartesianGrid stroke="#eef2f7" vertical={false} />
                        <XAxis dataKey="name" stroke="#9ca3af" tickLine={false} axisLine={false} angle={-20} height={60} tick={{ fontSize: 12 }} />
                        <YAxis stroke="#9ca3af" tickLine={false} axisLine={false} tickFormatter={(v) => `${(v/1000).toFixed(0)}K`} />
                        <Tooltip
                          contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', boxShadow: '0 8px 20px rgba(0,0,0,0.06)' }}
                          formatter={(value: any) => [`${Number(value).toLocaleString('fr-FR')} F CFA`, 'Ventes']}
                        />
                        <Bar dataKey="value" radius={[8,8,0,0]}>
                          {(() => {
                            const all = [...categoryChartData];
                            const withoutOthers = all.filter(c => (c.name || '').toLowerCase() !== 'autres');
                            const toUse = withoutOthers.length > 1 ? withoutOthers : all;
                            return toUse.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={`hsl(${260 + index * 20}, 75%, 60%)`} />
                            ));
                          })()}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-sm text-gray-500">Aucune donnée disponible</div>
                  )}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                  {(() => {
                    const all = [...categoryChartData];
                    const withoutOthers = all.filter(c => (c.name || '').toLowerCase() !== 'autres');
                    const toUse = withoutOthers.length > 1 ? withoutOthers : all;
                    return toUse.sort((a,b) => b.value - a.value).slice(0,4).map((category, index) => (
                    <div key={category.name} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: `hsl(${260 + index * 20}, 75%, 60%)` }}></div>
                        <span className="text-gray-600 truncate">{category.name}</span>
                      </div>
                      <span className="font-medium text-gray-900">{(category.value / 1000).toFixed(0)}K</span>
                    </div>
                  ));
                  })()}
                </div>
              </div>
            </div>

          </TabsContent>

          <TabsContent value="users" className="space-y-8">
            {/* Professional Users Management */}
            <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-lg">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 gap-6">
                <div>
                  <h2 className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 bg-clip-text text-transparent">
                    Gestion des Utilisateurs
                  </h2>
                  <p className="text-gray-600 mt-2 text-lg font-medium">Gérez les comptes utilisateurs et leurs permissions</p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                  <div className="relative group">
                    <Search className="h-5 w-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-somba-primary transition-colors duration-200" />
                    <input
                      type="text"
                      placeholder="Rechercher utilisateurs..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-12 pr-12 py-3 w-80 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-somba-primary/20 focus:border-somba-primary text-sm font-medium bg-white/90 backdrop-blur-sm hover:bg-white hover:border-somba-primary/30 transition-all duration-300 shadow-sm hover:shadow-md placeholder:text-gray-400"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <select
                    value={userFilter}
                    onChange={(e) => setUserFilter(e.target.value)}
                    className="px-4 py-3 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-somba-primary/20 focus:border-somba-primary text-sm font-semibold min-w-[150px] bg-white/90 backdrop-blur-sm hover:bg-white hover:border-somba-primary/30 transition-all duration-300 shadow-sm hover:shadow-md"
                  >
                    <option value="all">Tous les rôles</option>
                    <option value="seller">Vendeurs</option>
                    <option value="buyer">Acheteurs</option>
                    <option value="superadmin">Administrateurs</option>
                  </select>
            
                </div>
              </div>

              {/* Enhanced User Statistics */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
                {/* Total Utilisateurs */}
                <Card className="border-somba-primary/10 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Total Utilisateurs</p>
                        <p className="text-3xl font-bold text-somba-primary">
                          {platformStatsLoading ? '...' : platformStats?.total_users || 0}
                        </p>
                        <p className="text-xs text-green-600 flex items-center mt-1">
                          <TrendingUp className="h-3 w-3 mr-1" />
                          ce mois
                        </p>
                      </div>
                      <div className="p-3 bg-gradient-to-br from-somba-accent/20 to-somba-accent/10 rounded-full">
                        <Users className="h-6 w-6 text-somba-accent" />
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-somba-accent to-somba-accent/50"></div>
                  </CardContent>
                </Card>

                {/* Vendeurs */}
                <Card className="border-somba-primary/10 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Vendeurs</p>
                        <p className="text-3xl font-bold text-somba-primary">
                          {platformStatsLoading ? '...' : platformStats?.total_sellers || 0}
                        </p>
                        <p className="text-xs text-green-600 flex items-center mt-1">
                          <TrendingUp className="h-3 w-3 mr-1" />
                          ce mois
                        </p>
                      </div>
                      <div className="p-3 bg-gradient-to-br from-green-500/20 to-green-500/10 rounded-full">
                        <Store className="h-6 w-6 text-green-500" />
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-green-500 to-green-500/50"></div>
                  </CardContent>
                </Card>

                {/* Acheteurs */}
                <Card className="border-somba-primary/10 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Acheteurs</p>
                        <p className="text-3xl font-bold text-somba-primary">
                          {platformStatsLoading ? '...' : platformStats?.total_buyers || 0}
                        </p>
                        <p className="text-xs text-purple-600 flex items-center mt-1">
                          <TrendingUp className="h-3 w-3 mr-1" />
                          ce mois
                        </p>
                      </div>
                      <div className="p-3 bg-gradient-to-br from-purple-500/20 to-purple-500/10 rounded-full">
                        <UserCheck className="h-6 w-6 text-purple-500" />
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-purple-500/50"></div>
                  </CardContent>
                </Card>

                {/* Utilisateurs Actifs */}
                <Card className="border-somba-primary/10 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Utilisateurs Actifs</p>
                        <p className="text-3xl font-bold text-somba-primary">
                          {platformStatsLoading ? '...' : platformStats?.active_users || 0}
                        </p>
                        <p className="text-xs text-orange-600 flex items-center mt-1">
                          <Activity className="h-3 w-3 mr-1" />
                          ce mois
                        </p>
                      </div>
                      <div className="p-3 bg-gradient-to-br from-orange-500/20 to-orange-500/10 rounded-full">
                        <Activity className="h-6 w-6 text-orange-500" />
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 to-orange-500/50"></div>
                  </CardContent>
                </Card>
              </div>

              

              {/* Professional Users Table */}
              <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-lg">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-8 py-6 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <h3 className="text-2xl font-bold text-gray-900 flex items-center space-x-3">
                      <Users className="h-7 w-7 text-blue-600" />
                      <span>Liste des Utilisateurs</span>
                    </h3>
                    <div className="flex items-center space-x-4">
                      <span className="text-sm font-semibold text-gray-600">
                        {filteredUsers.length} sur {userData.length}
                      </span>
                      <div className="flex items-center space-x-2">
                        <Button size="sm" variant="outline" className="border border-gray-300 text-gray-600 hover:bg-gray-50">
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <span className="text-sm font-medium text-gray-700">{filteredUsers.length} sur {userData.length}</span>
                        <Button size="sm" variant="outline" className="border border-gray-300 text-gray-600 hover:bg-gray-50">
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                      <tr>
                        <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                          <div className="flex items-center space-x-3">
                            <Users className="h-5 w-5 text-blue-600" />
                            <span>Utilisateur</span>
                          </div>
                        </th>
                        <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Rôle</th>
                        <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Statut</th>
                        <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Portefeuille</th>
                        <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Ventes</th>
                        <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Dernière activité</th>
                        <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Inscription</th>
                        <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                    {filteredUsers
                       .map((user: UserData) => (
                        <tr key={user.id} className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 group">
                          <td className="px-8 py-6 whitespace-nowrap">
                            <div className="flex items-center space-x-4">
                              <div className="relative">
                                <div className="w-16 h-16 bg-somba-primary from-orange-500 to-orange-600 rounded-full flex items-center justify-center shadow-lg ring-2 ring-orange-100">
                                  <span className="text-white text-lg font-bold">
                                {user.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                                {user.status === 'Actif' && (
                                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-3 border-white rounded-full shadow-lg"></div>
                                )}
                              </div>
                              <div>
                                <div className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                                  {user.name}
                                </div>
                                <div className="text-sm text-gray-600 font-medium">{user.email}</div>
                                <div className="text-xs text-blue-600 font-semibold">ID: {user.id}</div>
                            </div>
                          </div>
                        </td>
                          <td className="px-8 py-6 whitespace-nowrap">
                            <div className="flex items-center space-x-3">
                              <div className="flex items-center space-x-2">
                                {user.role === 'superadmin' && <Crown className="h-5 w-5 text-purple-600" />}
                                {user.role === 'seller' && <Store className="h-5 w-5 text-green-600" />}
                                {user.role === 'buyer' && <UserCheck className="h-5 w-5 text-blue-600" />}
                                {user.role === 'admin' && <ShieldCheck className="h-5 w-5 text-indigo-600" />}
                                {user.role === 'moderator' && <Flag className="h-5 w-5 text-orange-600" />}
                                {user.role === 'support' && <Activity className="h-5 w-5 text-cyan-600" />}
                                {user.role === 'guest' && <Users className="h-5 w-5 text-gray-600" />}
                                {!['superadmin', 'seller', 'buyer', 'admin', 'moderator', 'support', 'guest'].includes(user.role) && <UserCheck className="h-5 w-5 text-gray-600" />}
                              </div>
                              <span className={`inline-flex items-center px-4 py-2 text-sm font-bold rounded-xl ${
                                user.role === 'superadmin' ? 'bg-purple-100 text-purple-800 border-2 border-purple-200' :
                                user.role === 'seller' ? 'bg-green-100 text-green-800 border-2 border-green-200' :
                                user.role === 'buyer' ? 'bg-blue-100 text-blue-800 border-2 border-blue-200' :
                                user.role === 'admin' ? 'bg-indigo-100 text-indigo-800 border-2 border-indigo-200' :
                                user.role === 'moderator' ? 'bg-orange-100 text-orange-800 border-2 border-orange-200' :
                                user.role === 'support' ? 'bg-cyan-100 text-cyan-800 border-2 border-cyan-200' :
                                user.role === 'guest' ? 'bg-gray-100 text-gray-800 border-2 border-gray-200' :
                                'bg-gray-100 text-gray-800 border-2 border-gray-200'
                              }`}>
                                {user.role === 'superadmin' ? 'Super Admin' :
                                 user.role === 'seller' ? 'Vendeur' : 
                                 user.role === 'buyer' ? 'Acheteur' :
                                 user.role === 'admin' ? 'Administrateur' :
                                 user.role === 'moderator' ? 'Modérateur' :
                                 user.role === 'support' ? 'Support' :
                                 user.role === 'guest' ? 'Invité' :
                                 user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                          </span>
                            </div>
                        </td>
                          <td className="px-8 py-6 whitespace-nowrap">
                            <div className="flex items-center space-x-3">
                              <div className={`w-3 h-3 rounded-full ${
                                user.status === 'Actif' ? 'bg-green-500 shadow-lg' : 'bg-red-500 shadow-lg'
                              }`}></div>
                              <span className={`inline-flex px-4 py-2 text-sm font-bold rounded-xl ${
                                user.status === 'Actif' 
                                  ? 'bg-green-100 text-green-800 border-2 border-green-200' 
                                  : 'bg-red-100 text-red-800 border-2 border-red-200'
                          }`}>
                            {user.status}
                          </span>
                            </div>
                        </td>
                          <td className="px-8 py-6 whitespace-nowrap">
                          {user.wallet_balance ? (
                              <div className="flex items-center space-x-3">
                                <Wallet className="h-5 w-5 text-green-600" />
                                <span className="font-bold text-green-700 text-lg">
                              {(user.wallet_balance / 1000).toFixed(0)}K F CFA
                            </span>
                              </div>
                          ) : (
                              <span className="text-gray-400 text-sm font-medium">Aucun solde</span>
                          )}
                        </td>
                          <td className="px-8 py-6 whitespace-nowrap">
                          {user.total_sales ? (
                              <div className="flex items-center space-x-3">
                                <DollarSign className="h-5 w-5 text-blue-600" />
                                <span className="font-bold text-blue-700 text-lg">
                              {(user.total_sales / 1000).toFixed(0)}K F CFA
                            </span>
                              </div>
                          ) : (
                              <span className="text-gray-400 text-sm font-medium">Aucune vente</span>
                          )}
                        </td>
                          <td className="px-8 py-6 whitespace-nowrap">
                            <div className="text-sm text-gray-700">
                              <div className="font-bold flex items-center space-x-2">
                                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                <span>Il y a 2h</span>
                              </div>
                              <div className="text-xs text-gray-500 font-medium">Connexion active</div>
                            </div>
                        </td>
                          <td className="px-8 py-6 whitespace-nowrap">
                            <div className="text-sm text-gray-700">
                              <div className="font-bold">{user.joinDate}</div>
                              <div className="text-xs text-gray-500 font-medium">{user.lastLogin}</div>
                            </div>
                          </td>
                          <td className="px-8 py-6 whitespace-nowrap">
                            <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewUser(user.id)}
                                className="border-2 border-blue-300 text-blue-600 hover:bg-blue-50 hover:border-blue-400 transition-all duration-200 font-semibold rounded-xl px-3 py-2"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {user.status === 'Actif' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeactivateUser(user.id)}
                                  className="border-2 border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400 transition-all duration-200 font-semibold rounded-xl px-3 py-2"
                              >
                                <UserX className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleActivateUser(user.id)}
                                  className="border-2 border-green-300 text-green-600 hover:bg-green-50 hover:border-green-400 transition-all duration-200 font-semibold rounded-xl px-3 py-2"
                              >
                                <UserCheck className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>

                {/* Enhanced Table Footer */}
                <div className="bg-gradient-to-r from-gray-50 to-blue-50 px-8 py-6 border-t border-gray-200">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center space-x-6">
                      <div className="text-sm font-semibold text-gray-700">
                        Affichage de {filteredUsers.length} utilisateur{filteredUsers.length > 1 ? 's' : ''} sur {userData.length} total
                      </div>
                      
                    </div>
                    <div className="flex items-center space-x-4">
                      
                      <div className="flex items-center space-x-2">
                        <Button variant="outline" size="sm" className="border-2 border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold px-4 py-2 rounded-xl">
                          <Download className="h-4 w-4 mr-2" />
                          Exporter CSV
                        </Button>
                        <Button variant="outline" size="sm" className="border-2 border-blue-300 text-blue-700 hover:bg-blue-50 font-semibold px-4 py-2 rounded-xl">
                          <Filter className="h-4 w-4 mr-2" />
                          Filtres avancés
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="stores" className="space-y-6">
            {/* Amazon-style Stores Management */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Boutiques</h2>
                  <p className="text-gray-600 mt-1">Gérer les boutiques des vendeurs et les approbations</p>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="relative group">
                    <Search className="h-5 w-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-somba-primary transition-colors duration-200" />
                    <input
                      type="text"
                      placeholder="Rechercher boutiques..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-12 pr-12 py-3 w-80 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-somba-primary/20 focus:border-somba-primary text-sm font-medium bg-white/90 backdrop-blur-sm hover:bg-white hover:border-somba-primary/30 transition-all duration-300 shadow-sm hover:shadow-md placeholder:text-gray-400"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <select
                    value={shopFilter}
                    onChange={(e) => setShopFilter(e.target.value)}
                    className="px-4 py-3 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-somba-primary/20 focus:border-somba-primary text-sm font-semibold bg-white/90 backdrop-blur-sm hover:bg-white hover:border-somba-primary/30 transition-all duration-300 shadow-sm hover:shadow-md"
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="active">Actif</option>
                    <option value="inactive">Inactif</option>
                    <option value="pending">En attente</option>
                  </select>
                </div>
              </div>

              {/* Statistiques des Boutiques */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Boutiques</p>
                      <p className="text-2xl font-bold text-gray-900">{platformStats.total_shops.toLocaleString()}</p>
                    </div>
                    <Store className="h-8 w-8 text-blue-600" />
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Actives</p>
                      <p className="text-2xl font-bold text-gray-900">{platformStats.active_shops.toLocaleString()}</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">En attente</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {(platformStats.total_shops - platformStats.active_shops).toLocaleString()}
                      </p>
                    </div>
                    <Clock className="h-8 w-8 text-orange-600" />
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Produits</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {shopData.reduce((sum, shop) => sum + shop.product_count, 0).toLocaleString()}
                      </p>
                    </div>
                    <Package className="h-8 w-8 text-purple-600" />
                  </div>
                </div>
              </div>

              {/* Tableau des Boutiques */}
                    <div className="overflow-x-auto">
                    <table className="w-full" role="table" aria-label="Tableau des boutiques">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th 
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                            onClick={() => handleSort('name')}
                            aria-label="Trier par nom de boutique"
                          >
                            <div className="flex items-center space-x-1">
                              <span>Boutique</span>
                              {sortConfig?.key === 'name' && (
                                sortConfig.direction === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                              )}
                            </div>
                          </th>
                          <th 
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                            onClick={() => handleSort('seller')}
                            aria-label="Trier par vendeur"
                          >
                            <div className="flex items-center space-x-1">
                              <span>Vendeur</span>
                              {sortConfig?.key === 'seller' && (
                                sortConfig.direction === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                              )}
                            </div>
                          </th>
                          <th 
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                            onClick={() => handleSort('status')}
                            aria-label="Trier par statut"
                          >
                            <div className="flex items-center space-x-1">
                              <span>Statut</span>
                              {sortConfig?.key === 'status' && (
                                sortConfig.direction === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                              )}
                            </div>
                          </th>
                          <th 
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                            onClick={() => handleSort('products')}
                            aria-label="Trier par nombre de produits"
                          >
                            <div className="flex items-center space-x-1">
                              <span>Produits</span>
                              {sortConfig?.key === 'products' && (
                                sortConfig.direction === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                              )}
                            </div>
                          </th>
                          <th 
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                            onClick={() => handleSort('sales')}
                            aria-label="Trier par ventes"
                          >
                            <div className="flex items-center space-x-1">
                              <span>Ventes</span>
                              {sortConfig?.key === 'sales' && (
                                sortConfig.direction === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                              )}
                            </div>
                          </th>
                          <th 
                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                            onClick={() => handleSort('created')}
                            aria-label="Trier par date de création"
                          >
                            <div className="flex items-center space-x-1">
                              <span>Créé le</span>
                              {sortConfig?.key === 'created' && (
                                sortConfig.direction === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                              )}
                            </div>
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {filteredAndSortedShops.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-6 py-12 text-center">
                              <div className="flex flex-col items-center justify-center">
                                <Store className="h-12 w-12 text-gray-400 mb-4" />
                                <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune boutique trouvée</h3>
                                <p className="text-sm text-gray-500">
                                  {searchQuery || shopFilter !== 'all' 
                                    ? "Essayez de modifier vos critères de recherche ou de filtres."
                                    : "Aucune boutique n'est disponible pour le moment."}
                                </p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          filteredAndSortedShops.map((shop) => (
                      <tr key={shop.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {shop.logo ? (
                              <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0">
                                <ImageWithFallback
                                  src={getImageUrl(shop.logo)}
                                  alt={`Logo de ${shop.name}`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                                <Store className="h-5 w-5 text-white" />
                              </div>
                            )}
                            <div className="ml-4 min-w-0">
                              <div className="text-sm font-medium text-gray-900 truncate">{shop.name}</div>
                              <div className="text-xs text-gray-500 mt-1">
                                {shop.categories && shop.categories.length > 0 ? (
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {shop.categories.slice(0, 2).map((cat, idx) => (
                                      <Badge key={idx} variant="secondary" className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-700">
                                        {cat}
                                      </Badge>
                                    ))}
                                    {shop.categories.length > 2 && (
                                      <Badge variant="secondary" className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-700">
                                        +{shop.categories.length - 2}
                                      </Badge>
                                    )}
                                  </div>
                                ) : shop.category ? (
                                  <Badge variant="secondary" className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-700">
                                    {shop.category}
                                  </Badge>
                                ) : (
                                  <span className="text-gray-400">Aucune catégorie</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{shop.seller_name}</div>
                          <div className="text-sm text-gray-500">ID : {shop.seller_id}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex flex-col space-y-1">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              shop.status === 'active' ? 'bg-green-100 text-green-800' :
                              shop.status === 'inactive' ? 'bg-red-100 text-red-800' :
                              'bg-orange-100 text-orange-800'
                            }`} aria-label={`Statut: ${shop.status === 'active' ? 'Actif' : shop.status === 'inactive' ? 'Inactif' : 'En attente'}`}>
                              {shop.status === 'active' ? 'Actif' :
                               shop.status === 'inactive' ? 'Inactif' : 'En attente'}
                            </span>
                            {shop.is_certified && (
                              <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800" aria-label="Boutique certifiée">
                                <ShieldCheck className="h-3 w-3 mr-1" />
                                Certifié
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <span className="font-medium">{shop.product_count.toLocaleString('fr-FR')}</span>
                          <span className="text-gray-500 ml-1">produits</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <span className="font-medium text-blue-600">
                            {formatSales(shop.total_sales)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(shop.created_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2" role="group" aria-label={`Actions pour ${shop.name}`}>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditShop(shop)}
                              className="border-blue-300 text-blue-600 hover:bg-blue-50"
                              aria-label={`Modifier les informations de ${shop.name}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCertifyShop(shop.id, !shop.is_certified)}
                              className={`${
                                shop.is_certified
                                  ? 'border-orange-300 text-orange-600 hover:bg-orange-50'
                                  : 'border-green-300 text-green-600 hover:bg-green-50'
                              }`}
                              aria-label={shop.is_certified ? `Décertifier ${shop.name}` : `Certifier ${shop.name}`}
                            >
                              <ShieldCheck className={`h-4 w-4 ${shop.is_certified ? 'text-orange-600' : 'text-green-600'}`} />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteShop(shop.id)}
                              className="border-red-300 text-red-600 hover:bg-red-50"
                              aria-label={`Supprimer ${shop.name}`}
                            >
                              <Ban className="h-4 w-4" />
                            </Button>
                            {shop.status === 'active' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeactivateShop(shop.id)}
                                className="border-red-300 text-red-600 hover:bg-red-50"
                                aria-label={`Désactiver ${shop.name}`}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            ) : shop.status === 'inactive' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleActivateShop(shop.id)}
                                className="border-green-300 text-green-600 hover:bg-green-50"
                                aria-label={`Activer ${shop.name}`}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                            ) : (
                              <div className="flex space-x-1">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleActivateShop(shop.id)}
                                  className="border-green-300 text-green-600 hover:bg-green-50"
                                  aria-label={`Approuver ${shop.name}`}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDeactivateShop(shop.id)}
                                  className="border-red-300 text-red-600 hover:bg-red-50"
                                  aria-label={`Rejeter ${shop.name}`}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                      )}
                      </tbody>
                    </table>
                  </div>
            </div>
          </TabsContent>

          <TabsContent value="orders" className="space-y-6">
            <AdminOrderManagement />
          </TabsContent>

          <TabsContent value="campaign-approvals" className="space-y-6">
            <AdminCampaignApprovals />
          </TabsContent>

          <TabsContent value="disputes" className="space-y-6">
            {/* Amazon-style Disputes Management */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Signalements</h2>
                  <p className="text-gray-600 mt-1">Gérez les signalements des vendeurs et des acheteurs</p>
                </div>
                <div className="flex items-center space-x-4">
                  <select
                    value={disputeFilter}
                    onChange={(e) => setDisputeFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="open">Ouvert</option>
                    <option value="investigating">En cours d'enquête</option>
                    <option value="closed">Résolu</option>
                  </select>
                  <select
                    value={userTypeFilter}
                    onChange={(e) => setUserTypeFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">Tous les utilisateurs</option>
                    <option value="seller">Vendeurs</option>
                    <option value="buyer">Acheteurs</option>
                  </select>
                  <span className={`inline-flex px-3 py-1 text-sm font-medium rounded-full ${
                    platformStats.open_disputes > 0
                      ? 'bg-red-100 text-red-800'
                      : 'bg-green-100 text-green-800'
                  }`}>
                    {platformStats.open_disputes > 0 ? `${platformStats.open_disputes} signalements ouverts` : 'Tous résolus'}
                  </span>
                </div>
              </div>

              {/* Signalements Statistics */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Signalements Vendeurs</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {disputeData.filter(d => d.user_type === 'seller').length}
                      </p>
                    </div>
                    <Store className="h-8 w-8 text-blue-600" />
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Signalements Acheteurs</p>
                      <p className="text-2xl font-bold text-purple-600">
                        {disputeData.filter(d => d.user_type === 'buyer').length}
                      </p>
                    </div>
                    <Users className="h-8 w-8 text-purple-600" />
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">En enquête</p>
                      <p className="text-2xl font-bold text-orange-600">
                        {disputeData.filter(d => {
                          const investigatingDisputes = JSON.parse(localStorage.getItem('investigatingDisputes') || '[]');
                          return investigatingDisputes.includes(d.id) && d.status === 'open';
                        }).length}
                      </p>
                    </div>
                    <Clock className="h-8 w-8 text-orange-600" />
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Résolus</p>
                      <p className="text-2xl font-bold text-green-600">
                        {disputeData.filter(d => d.status === 'closed').length}
                      </p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                </div>
              </div>

              {/* Signalements List */}
              {disputeData.filter(d => {
                const investigatingDisputes = JSON.parse(localStorage.getItem('investigatingDisputes') || '[]');
                const isInvestigating = investigatingDisputes.includes(d.id) && d.status === 'open';
                
                let statusMatch = true;
                if (disputeFilter === 'investigating') {
                  statusMatch = isInvestigating;
                } else if (disputeFilter !== 'all') {
                  statusMatch = d.status === disputeFilter;
                }
                
                return statusMatch && (userTypeFilter === 'all' || d.user_type === userTypeFilter);
              }).length === 0 ? (
                <div className="bg-gray-50 rounded-lg p-12 text-center">
                  <Gavel className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 text-lg mb-2">Aucun signalement trouvé</p>
                  <p className="text-gray-500">Les nouveaux signalements apparaîtront ici automatiquement</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {disputeData
                    .filter(dispute => {
                      const investigatingDisputes = JSON.parse(localStorage.getItem('investigatingDisputes') || '[]');
                      const isInvestigating = investigatingDisputes.includes(dispute.id) && dispute.status === 'open';
                      
                      let statusMatch = true;
                      if (disputeFilter === 'investigating') {
                        statusMatch = isInvestigating;
                      } else if (disputeFilter !== 'all') {
                        statusMatch = dispute.status === disputeFilter;
                      }
                      
                      return statusMatch && (userTypeFilter === 'all' || dispute.user_type === userTypeFilter);
                    })
                    .map((dispute) => (
                    <div key={dispute.id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                            dispute.priority === 'urgent' ? 'bg-red-50' :
                            dispute.priority === 'high' ? 'bg-orange-50' :
                            dispute.priority === 'medium' ? 'bg-yellow-50' : 'bg-blue-50'
                          }`}>
                            <Flag className={`h-6 w-6 ${
                              dispute.priority === 'urgent' ? 'text-red-600' :
                              dispute.priority === 'high' ? 'text-orange-600' :
                              dispute.priority === 'medium' ? 'text-yellow-600' : 'text-blue-600'
                            }`} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="text-lg font-semibold text-gray-900">{dispute.title}</h3>
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                dispute.user_type === 'seller' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                              }`}>
                                {dispute.user_type === 'seller' ? 'Vendeur' : 'Acheteur'}
                              </span>
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                (() => {
                                  const investigatingDisputes = JSON.parse(localStorage.getItem('investigatingDisputes') || '[]');
                                  const isInvestigating = investigatingDisputes.includes(dispute.id);
                                  
                                  if (isInvestigating && dispute.status === 'open') {
                                    return 'bg-orange-100 text-orange-800';
                                  } else if (dispute.status === 'closed') {
                                    return 'bg-green-100 text-green-800';
                                  } else if (dispute.status === 'open') {
                                    return 'bg-red-100 text-red-800';
                                  }
                                  return 'bg-blue-100 text-blue-800';
                                })()
                              }`}>
                                {(() => {
                                  const investigatingDisputes = JSON.parse(localStorage.getItem('investigatingDisputes') || '[]');
                                  const isInvestigating = investigatingDisputes.includes(dispute.id);
                                  
                                  if (isInvestigating && dispute.status === 'open') {
                                    return 'En enquête';
                                  } else if (dispute.status === 'closed') {
                                    return 'Résolu';
                                  } else if (dispute.status === 'open') {
                                    return 'Ouvert';
                                  }
                                  return 'Fermé';
                                })()}
                              </span>
                              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${
                                dispute.priority === 'urgent' ? 'border-red-300 text-red-600' :
                                dispute.priority === 'high' ? 'border-orange-300 text-orange-600' :
                                dispute.priority === 'medium' ? 'border-yellow-300 text-yellow-600' :
                                'border-blue-300 text-blue-600'
                              }`}>
                                {dispute.priority === 'urgent' ? 'Urgent' :
                                 dispute.priority === 'high' ? 'Élevée' :
                                 dispute.priority === 'medium' ? 'Moyenne' : 'Faible'}
                              </span>
                            </div>
                            <p className="text-gray-600 mb-2">par {dispute.user_name}</p>
                            <div className="flex items-center space-x-4 text-sm text-gray-500">
                              <span>Type: {dispute.type === 'payment' ? 'Paiement' :
                                           dispute.type === 'product' ? 'Produit' :
                                           dispute.type === 'delivery' ? 'Livraison' : 'Autre'}</span>
                              <span>Créé: {dispute.created_at}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-gray-300 text-gray-700 hover:bg-green-700"
                            onClick={() => handleExamineDispute(dispute.id)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            Examiner
                          </Button>
                          {dispute.status === 'closed' ? (
                            <span className="inline-flex px-3 py-1.5 text-sm font-semibold text-green-700 bg-green-100 rounded-lg">
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Résolu
                            </span>
                          ) : (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-orange-500 text-orange-700 hover:bg-orange-50"
                                onClick={() => handleSetDisputeStatus(dispute.id, 'open')}
                                title="Placer en enquête"
                              >
                                <Clock className="h-4 w-4 mr-2" />
                                Enquête
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-green-500 text-green-700 hover:bg-green-50"
                                onClick={() => handleSetDisputeStatus(dispute.id, 'closed')}
                                title="Résoudre le signalement"
                              >
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Résoudre
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="transactions" className="space-y-6">
            {/* Amazon-style Payment Processing & Commission Management */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Traitement des Paiements</h2>
                  <p className="text-gray-600 mt-1">Surveillez les paiements clients, calculez les commissions et suivez les revenus de la plateforme</p>
                </div>
                <div className="flex items-center space-x-4">
                  <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-50">
                    <Download className="h-4 w-4 mr-2" />
                    Exporter le Rapport
                  </Button>
                </div>
              </div>

              {/* Transaction Statistics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Paiements Clients</p>
                      <p className="text-2xl font-bold text-green-600">
                        {adminOrdersLoading ? '...' : adminOrders.length}
                      </p>
                      <p className="text-xs text-green-600 mt-1">Commandes totales</p>
                    </div>
                    <CreditCard className="h-8 w-8 text-green-600" />
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Commandes Livrées</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {adminOrdersLoading ? '...' : adminOrders.filter(o => o.status === 'delivered').length}
                      </p>
                      <p className="text-xs text-blue-600 mt-1">Commandes terminées</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-blue-600" />
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Taux de Livraison</p>
                      <p className="text-2xl font-bold text-orange-600">
                        {adminOrdersLoading ? '...' : adminOrders.length > 0 ? 
                          ((adminOrders.filter(o => o.status === 'delivered').length / adminOrders.length) * 100).toFixed(1) : 0}%
                      </p>
                      <p className="text-xs text-orange-600 mt-1">Commandes livrées</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-orange-600" />
                  </div>
                </div>
              </div>

              {/* Direct Transfer Flow */}
              <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-6 border border-blue-200 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Système de Transfert Direct</h3>
                  <div className="flex items-center space-x-2">
                    <span className="inline-flex px-3 py-1 text-sm font-medium rounded-full bg-green-100 text-green-800">
                      Aucun Frais • Aucune Commission
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-gray-600">Client → Vendeur</span>
                      <CreditCard className="h-6 w-6 text-green-600" />
                    </div>
                    <p className="text-xs text-gray-600 mb-2">Paiement direct vers le portefeuille vendeur</p>
                    <div className="text-xs text-gray-500">
                      Le client paie : 25,000 F CFA<br/>
                      Le vendeur reçoit : 25,000 F CFA<br/>
                      Plateforme : Enregistre la transaction uniquement
                    </div>
                  </div>

                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-gray-600">Vendeur → Banque</span>
                      <Banknote className="h-6 w-6 text-blue-600" />
                    </div>
                    <p className="text-xs text-gray-600 mb-2">Transfert direct vers le compte vendeur</p>
                    <div className="text-xs text-gray-500">
                      Le vendeur demande : 100,000 F CFA<br/>
                      Le vendeur reçoit : 100,000 F CFA<br/>
                      Plateforme : Traite le transfert direct
                    </div>
                  </div>
                </div>
              </div>

              {/* Orders as Transactions */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Commande</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acheteur</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Boutique</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Montant</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {adminOrders.slice(0, 20).map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">Commande #{order.id}</div>
                            <div className="text-sm text-gray-500">{order.items?.length || 0} article{(order.items?.length || 0) > 1 ? 's' : ''}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div>
                            <div className="font-medium">{order.buyer_name}</div>
                            <div className="text-gray-500">{order.buyer_email}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div>
                            <div className="font-medium">{order.shop_name}</div>
                            <div className="text-gray-500">Vendeur: {order.seller_name}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            order.payment_method === 'mobile_money' ? 'bg-green-100 text-green-800' :
                            order.payment_method === 'cash_on_delivery' ? 'bg-blue-100 text-blue-800' :
                            order.payment_method === 'airtel_money' ? 'bg-purple-100 text-purple-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {order.payment_method === 'mobile_money' ? 'Mobile Money' :
                             order.payment_method === 'cash_on_delivery' ? 'Paiement à la livraison' :
                             order.payment_method === 'airtel_money' ? 'Airtel Money' :
                             order.payment_method === 'stripe' ? 'Stripe' : order.payment_method}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <span className="font-medium text-green-600">
                            {order.total ? (order.total / 1000).toFixed(0) + 'K F CFA' : '0 F CFA'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                            order.status === 'pending' ? 'bg-orange-100 text-orange-800' :
                            order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {order.status === 'pending' ? 'En attente' :
                             order.status === 'confirmed' ? 'Confirmée' :
                             order.status === 'processing' ? 'En cours' :
                             order.status === 'shipped' ? 'Expédiée' :
                             order.status === 'delivered' ? 'Livrée' :
                             order.status === 'cancelled' ? 'Annulée' : order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div>
                            <div className="font-medium">{new Date(order.created_at).toLocaleDateString('fr-FR')}</div>
                            <div className="text-xs">{new Date(order.created_at).toLocaleTimeString('fr-FR')}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toast.info(`Détails de la commande #${order.id}`)}
                            className="border-gray-300 text-gray-700 hover:bg-gray-50"
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            Détails
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="transfers" className="space-y-6">
            <div className="bg-white rounded-lg border border-gray-200 p-12">
              <div className="text-center">
                <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <Wallet className="h-8 w-8 text-gray-400" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Section Transferts</h2>
                <p className="text-lg text-gray-600">En développement</p>
                <p className="text-sm text-gray-500 mt-2">Cette fonctionnalité sera bientôt disponible</p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="revenue" className="space-y-6">
            <div className="bg-white rounded-lg border border-gray-200 p-12">
              <div className="text-center">
                <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <DollarSign className="h-8 w-8 text-gray-400" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Section Revenus</h2>
                <p className="text-lg text-gray-600">En développement</p>
                <p className="text-sm text-gray-500 mt-2">Cette fonctionnalité sera bientôt disponible</p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="delivery" className="space-y-6">
            {/* Header avec bouton d'ajout de livreur */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Gestion des Livreurs</h2>
                  <p className="text-gray-600 mt-1">Gérez les livreurs et leurs livraisons</p>
                </div>
                <Button
                  onClick={() => setShowCreateDeliveryForm(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Ajouter un Livreur
                </Button>
              </div>
            </div>

            {/* Formulaire de création de livreur */}
            {showCreateDeliveryForm && (
              <div className="bg-gradient-to-br from-white to-blue-50 rounded-xl border border-blue-200 shadow-xl p-8 relative overflow-hidden">
                {/* Decorative background elements */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100 rounded-full -translate-y-16 translate-x-16 opacity-50"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-100 rounded-full translate-y-12 -translate-x-12 opacity-50"></div>
                
                <div className="relative">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <Truck className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">Créer un nouveau livreur</h3>
                        <p className="text-sm text-gray-600 mt-1">Remplissez les informations du livreur</p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowCreateDeliveryForm(false)}
                      className="border-gray-300 text-gray-700 hover:bg-gray-50 rounded-full w-10 h-10 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  <form onSubmit={handleCreateDelivery} className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Nom complet */}
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-800 flex items-center">
                          <UserIcon className="h-4 w-4 mr-2 text-blue-600" />
                          Nom complet *
                        </label>
                        <input
                          type="text"
                          value={deliveryFormData.full_name}
                          onChange={(e) => handleDeliveryFormChange('full_name', e.target.value)}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 bg-white/70 backdrop-blur-sm"
                          placeholder="Nom et prénom du livreur"
                          required
                        />
                      </div>

                      {/* Email */}
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-800 flex items-center">
                          <Mail className="h-4 w-4 mr-2 text-blue-600" />
                          Email *
                        </label>
                        <input
                          type="email"
                          value={deliveryFormData.email}
                          onChange={(e) => handleDeliveryFormChange('email', e.target.value)}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 bg-white/70 backdrop-blur-sm"
                          placeholder="email@example.com"
                          required
                        />
                      </div>

                      {/* Téléphone */}
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-800 flex items-center">
                          <Phone className="h-4 w-4 mr-2 text-blue-600" />
                          Téléphone *
                        </label>
                        <input
                          type="tel"
                          value={deliveryFormData.phone_number}
                          onChange={(e) => handleDeliveryFormChange('phone_number', e.target.value)}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 bg-white/70 backdrop-blur-sm"
                          placeholder="+242012345678"
                          required
                        />
                      </div>

                      {/* Mot de passe */}
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-800 flex items-center">
                          <Shield className="h-4 w-4 mr-2 text-blue-600" />
                          Mot de passe *
                        </label>
                        <input
                          type="password"
                          value={deliveryFormData.password}
                          onChange={(e) => handleDeliveryFormChange('password', e.target.value)}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 bg-white/70 backdrop-blur-sm"
                          placeholder="Minimum 6 caractères"
                          required
                          minLength={6}
                        />
                      </div>

                      {/* Indice de livraison */}
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-800 flex items-center">
                          <Hash className="h-4 w-4 mr-2 text-blue-600" />
                          Indice de livraison *
                        </label>
                        <input
                          type="text"
                          value={deliveryFormData.delivery_index}
                          onChange={(e) => handleDeliveryFormChange('delivery_index', e.target.value)}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 bg-white/70 backdrop-blur-sm"
                          placeholder="Ex: LIV001, DEL123, etc."
                          required
                        />
                      </div>

                      {/* Adresse */}
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-800 flex items-center">
                          <MapPin className="h-4 w-4 mr-2 text-blue-600" />
                          Adresse *
                        </label>
                        <input
                          type="text"
                          value={deliveryFormData.address}
                          onChange={(e) => handleDeliveryFormChange('address', e.target.value)}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 bg-white/70 backdrop-blur-sm"
                          placeholder="Adresse de base du livreur"
                          required
                        />
                      </div>

                      {/* Type de véhicule */}
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-800 flex items-center">
                          <Truck className="h-4 w-4 mr-2 text-blue-600" />
                          Type de véhicule *
                        </label>
                        <select
                          value={deliveryFormData.vehicle_type}
                          onChange={(e) => handleDeliveryFormChange('vehicle_type', e.target.value)}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 bg-white/70 backdrop-blur-sm"
                          required
                        >
                          <option value="moto">🏍️ Moto</option>
                          <option value="velo">🚲 Vélo</option>
                          <option value="voiture">🚗 Voiture</option>
                          <option value="camionnette">🚐 Camionnette</option>
                          <option value="autre">🚛 Autre</option>
                        </select>
                      </div>

                      {/* Notes */}
                      <div className="space-y-3 md:col-span-2">
                        <label className="text-sm font-semibold text-gray-800 flex items-center">
                          <MessageSquare className="h-4 w-4 mr-2 text-blue-600" />
                          Notes (optionnel)
                        </label>
                        <textarea
                          value={deliveryFormData.notes}
                          onChange={(e) => handleDeliveryFormChange('notes', e.target.value)}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 bg-white/70 backdrop-blur-sm resize-none"
                          placeholder="Informations supplémentaires sur le livreur..."
                          rows={3}
                        />
                      </div>
                    </div>

                    {/* Boutons d'action */}
                    <div className="flex justify-end space-x-4 pt-8 border-t border-gray-200">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowCreateDeliveryForm(false)}
                        className="px-6 py-3 border-2 border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 rounded-xl font-medium transition-all duration-200"
                      >
                        <X className="h-4 w-4 mr-2" />
                        Annuler
                      </Button>
                      <Button
                        type="submit"
                        disabled={isCreatingDelivery}
                        className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isCreatingDelivery ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Création en cours...
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4 mr-2" />
                            Créer le livreur
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Tableau des livreurs */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Tableau des Livreurs</h3>
                    <p className="text-sm text-gray-600 mt-1">Statut des livreurs et leurs livraisons en cours</p>
                  </div>
                  <Button
                    onClick={loadDeliveryPersons}
                    disabled={deliveryPersonsLoading}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <RefreshCw className={`h-4 w-4 ${deliveryPersonsLoading ? 'animate-spin' : ''}`} />
                    Actualiser
                  </Button>
                </div>
              </div>

              {deliveryPersonsLoading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Chargement des livreurs...</p>
                </div>
              ) : deliveryPersons.length === 0 ? (
                <div className="p-8 text-center">
                  <Truck className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Aucun livreur trouvé</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Livreur
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Statut
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Livraisons Actives
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Destination Actuelle
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Véhicule
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Contact
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {deliveryPersons.map((deliveryPerson) => {
                        const getStatusColor = (status: string) => {
                          switch (status) {
                            case 'available':
                              return 'bg-green-100 text-green-800';
                            case 'busy':
                              return 'bg-blue-100 text-blue-800';
                            case 'offline':
                              return 'bg-gray-100 text-gray-800';
                            default:
                              return 'bg-gray-100 text-gray-800';
                          }
                        };

                        const getStatusText = (status: string) => {
                          switch (status) {
                            case 'available':
                              return 'Disponible';
                            case 'busy':
                              return 'En livraison';
                            case 'offline':
                              return 'Hors ligne';
                            default:
                              return 'Inconnu';
                          }
                        };

                        const getVehicleIcon = (vehicleType: string) => {
                          switch (vehicleType.toLowerCase()) {
                            case 'moto':
                              return '🏍️';
                            case 'velo':
                              return '🚲';
                            case 'voiture':
                              return '🚗';
                            case 'camionnette':
                              return '🚐';
                            default:
                              return '🚛';
                          }
                        };

                        return (
                          <tr key={deliveryPerson.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="flex-shrink-0 h-10 w-10">
                                  <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                                    <UserIcon className="h-5 w-5 text-blue-600" />
                                  </div>
                                </div>
                                <div className="ml-4">
                                  <div className="text-sm font-medium text-gray-900">
                                    {deliveryPerson.full_name}
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    #{deliveryPerson.delivery_index}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex flex-col space-y-1">
                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(deliveryPerson.availability)}`}>
                                  {getStatusText(deliveryPerson.availability)}
                                </span>
                                {deliveryPerson.last_seen && (
                                  <div className="text-xs text-gray-500">
                                    Vu: {new Date(deliveryPerson.last_seen).toLocaleTimeString('fr-FR', { 
                                      hour: '2-digit', 
                                      minute: '2-digit'
                                    })}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <Package className="h-4 w-4 text-gray-400 mr-2" />
                                <div className="flex flex-col">
                                  <span className="text-sm font-medium text-gray-900">
                                    {deliveryPerson.active_deliveries}
                                  </span>
                                  {deliveryPerson.active_deliveries > 0 && (
                                    <span className="text-xs text-gray-500">
                                      en cours
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-start">
                                <MapPin className="h-4 w-4 text-gray-400 mr-2 flex-shrink-0 mt-0.5" />
                                <div className="min-w-0 flex-1">
                                  <div className="text-sm text-gray-900 max-w-xs">
                                    {deliveryPerson.current_destination || 'Aucune livraison en cours'}
                                  </div>
                                  {deliveryPerson.current_delivery_details && (
                                    <div className="mt-1 space-y-1">
                                      <div className="text-xs text-blue-600 font-medium">
                                        Commande #{deliveryPerson.current_delivery_details.order_id}
                                      </div>
                                      <div className="text-xs text-gray-500">
                                        Client: {deliveryPerson.current_delivery_details.buyer_name}
                                      </div>
                                      {deliveryPerson.current_delivery_status && (
                                        <div className="text-xs">
                                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                            deliveryPerson.current_delivery_status === 'en_route' ? 'bg-blue-100 text-blue-800' :
                                            deliveryPerson.current_delivery_status === 'collecte_en_cours' ? 'bg-yellow-100 text-yellow-800' :
                                            'bg-gray-100 text-gray-800'
                                          }`}>
                                            {deliveryPerson.current_delivery_status === 'en_route' ? 'En route' :
                                             deliveryPerson.current_delivery_status === 'collecte_en_cours' ? 'Collecte' :
                                             deliveryPerson.current_delivery_status}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center text-sm text-gray-900">
                                <span className="mr-2">{getVehicleIcon(deliveryPerson.vehicle_type)}</span>
                                <span className="capitalize">{deliveryPerson.vehicle_type}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex flex-col space-y-1">
                                <div className="flex items-center text-sm text-gray-600">
                                  <Phone className="h-3 w-3 mr-1" />
                                  <span>{deliveryPerson.phone_number || 'N/A'}</span>
                                </div>
                                <div className="flex items-center text-sm text-gray-600">
                                  <Mail className="h-3 w-3 mr-1" />
                                  <span className="truncate max-w-32">{deliveryPerson.email || 'N/A'}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <Button
                                onClick={() => handleViewDeliveryOrders(deliveryPerson)}
                                variant="outline"
                                size="sm"
                                className="flex items-center gap-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-300"
                                disabled={deliveryPerson.active_deliveries === 0}
                              >
                                <Package className="h-4 w-4" />
                                <span>Voir commandes ({deliveryPerson.active_deliveries})</span>
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal pour afficher les commandes d'un livreur */}
            {showDeliveryOrdersModal && selectedDeliveryPerson && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                  {/* Header */}
                  <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">
                          Commandes en cours de {selectedDeliveryPerson.full_name}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">
                          {deliveryPersonOrders.get(selectedDeliveryPerson.id)?.length || 0} commande(s) en cours
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowDeliveryOrdersModal(false)}
                        className="rounded-full h-10 w-10 p-0 hover:bg-gray-200"
                      >
                        <X className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="flex-1 overflow-y-auto p-6">
                    {deliveryPersonOrders.get(selectedDeliveryPerson.id)?.length === 0 ? (
                      <div className="text-center py-12">
                        <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500">Aucune commande en cours</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {deliveryPersonOrders.get(selectedDeliveryPerson.id)?.map((order) => (
                          <div
                            key={order.id}
                            className="bg-white border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1 space-y-3">
                                {/* En-tête de commande */}
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <div className="flex items-center space-x-2">
                                      <Package className="h-5 w-5 text-blue-600" />
                                      <span className="font-semibold text-gray-900">
                                        Commande #{order.order_id}
                                      </span>
                                    </div>
                                    <span
                                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                                        order.status === 'en_route'
                                          ? 'bg-blue-100 text-blue-800'
                                          : order.status === 'collecte_en_cours'
                                          ? 'bg-yellow-100 text-yellow-800'
                                          : order.status === 'assigné'
                                          ? 'bg-purple-100 text-purple-800'
                                          : 'bg-gray-100 text-gray-800'
                                      }`}
                                    >
                                      {order.status === 'en_route'
                                        ? 'En route'
                                        : order.status === 'collecte_en_cours'
                                        ? 'Collecte en cours'
                                        : order.status === 'assigné'
                                        ? 'Assigné'
                                        : order.status}
                                    </span>
                                  </div>
                                </div>

                                {/* Détails du client */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-7">
                                  <div className="space-y-2">
                                    <div className="flex items-center text-sm">
                                      <UserIcon className="h-4 w-4 text-gray-400 mr-2" />
                                      <span className="text-gray-600">Client:</span>
                                      <span className="ml-2 font-medium text-gray-900">
                                        {order.order.buyer.full_name}
                                      </span>
                                    </div>
                                    {order.order.buyer.phone_number && (
                                      <div className="flex items-center text-sm">
                                        <Phone className="h-4 w-4 text-gray-400 mr-2" />
                                        <span className="text-gray-600">Téléphone:</span>
                                        <span className="ml-2 text-gray-900">
                                          {order.order.buyer.phone_number}
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  <div className="space-y-2">
                                    <div className="flex items-start text-sm">
                                      <MapPin className="h-4 w-4 text-gray-400 mr-2 mt-0.5 flex-shrink-0" />
                                      <div>
                                        <span className="text-gray-600">Adresse de livraison:</span>
                                        <p className="text-gray-900 mt-1">
                                          {order.order.shipping_address || order.delivery_address}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Dates */}
                                <div className="flex items-center space-x-6 pl-7 text-xs text-gray-500">
                                  <div className="flex items-center">
                                    <span className="mr-2">Assigné le:</span>
                                    <span className="font-medium">
                                      {new Date(order.assigned_at).toLocaleDateString('fr-FR', {
                                        day: '2-digit',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}
                                    </span>
                                  </div>
                                  {order.picked_up_at && (
                                    <div className="flex items-center">
                                      <span className="mr-2">Récupéré le:</span>
                                      <span className="font-medium">
                                        {new Date(order.picked_up_at).toLocaleDateString('fr-FR', {
                                          day: '2-digit',
                                          month: 'short',
                                          hour: '2-digit',
                                          minute: '2-digit'
                                        })}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Bouton de suppression */}
                              <Button
                                onClick={() => handleDeleteDeliveryOrder(order.order_id, order.id)}
                                variant="ghost"
                                size="sm"
                                className="text-red-600 hover:text-red-700 hover:bg-red-50 ml-4"
                              >
                                <Trash2 className="h-5 w-5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
                    <div className="flex justify-end">
                      <Button
                        onClick={() => setShowDeliveryOrdersModal(false)}
                        className="bg-gray-600 hover:bg-gray-700 text-white"
                      >
                        Fermer
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="admin-wallet" className="space-y-6">
            {/* Admin Wallet Dashboard */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Portefeuille Administrateur</h2>
                  <p className="text-gray-600 mt-1">Gestion des revenus et transactions de la plateforme</p>
                </div>
                <Button
                  onClick={loadAdminWalletStats}
                  disabled={adminWalletLoading}
                  variant="outline"
                  className="border-blue-300 text-blue-600 hover:bg-blue-50"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${adminWalletLoading ? 'animate-spin' : ''}`} />
                  Actualiser
                </Button>
              </div>

              {/* Wallet Statistics */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
                {/* Solde Total */}
                <Card className="border-green-200 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Solde Total Admin</p>
                        <p className="text-3xl font-bold text-green-600">
                          {adminWalletLoading ? '...' : `${adminWalletStats.balance.toLocaleString('fr-FR')} F CFA`}
                        </p>
                        <p className="text-xs text-green-600 flex items-center mt-1">
                          <Wallet className="h-3 w-3 mr-1" />
                          Disponible
                        </p>
                      </div>
                      <div className="p-3 bg-gradient-to-br from-green-500/20 to-green-500/10 rounded-full">
                        <Wallet className="h-6 w-6 text-green-500" />
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-green-500 to-green-500/50"></div>
                  </CardContent>
                </Card>

                {/* Commissions Livraison */}
                <Card className="border-blue-200 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Commissions Livraison</p>
                        <p className="text-3xl font-bold text-blue-600">
                          {adminWalletLoading ? '...' : `${adminWalletStats.total_commission_livraison.toLocaleString('fr-FR')} F CFA`}
                        </p>
                        <p className="text-xs text-blue-600 flex items-center mt-1">
                          <Truck className="h-3 w-3 mr-1" />
                          Total encaissé
                        </p>
                      </div>
                      <div className="p-3 bg-gradient-to-br from-blue-500/20 to-blue-500/10 rounded-full">
                        <Truck className="h-6 w-6 text-blue-500" />
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-blue-500/50"></div>
                  </CardContent>
                </Card>

                {/* Revenus Publicitaires */}
                <Card className="border-orange-200 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Revenus Publicitaires</p>
                        <p className="text-3xl font-bold text-orange-600">
                          {adminWalletLoading ? '...' : `${adminWalletStats.total_revenu_pub.toLocaleString('fr-FR')} F CFA`}
                        </p>
                        <p className="text-xs text-orange-600 flex items-center mt-1">
                          <Megaphone className="h-3 w-3 mr-1" />
                          Campagnes actives
                        </p>
                      </div>
                      <div className="p-3 bg-gradient-to-br from-orange-500/20 to-orange-500/10 rounded-full">
                        <Megaphone className="h-6 w-6 text-orange-500" />
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 to-orange-500/50"></div>
                  </CardContent>
                </Card>

                {/* Total Transactions */}
                <Card className="border-purple-200 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Total Transactions</p>
                        <p className="text-3xl font-bold text-purple-600">
                          {adminWalletLoading ? '...' : adminWalletStats.total_transactions}
                        </p>
                        <p className="text-xs text-purple-600 flex items-center mt-1">
                          <Activity className="h-3 w-3 mr-1" />
                          Toutes catégories
                        </p>
                      </div>
                      <div className="p-3 bg-gradient-to-br from-purple-500/20 to-purple-500/10 rounded-full">
                        <Activity className="h-6 w-6 text-purple-500" />
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-purple-500/50"></div>
                  </CardContent>
                </Card>
              </div>


              {/* Seller Wallets Overview */}
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden mb-6">
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-4 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-3">
                      <Users className="h-6 w-6 text-green-600" />
                      <span>Portefeuilles Vendeurs</span>
                    </h3>
                    <div className="flex items-center space-x-4">
                      <Button
                        onClick={loadSellerWallets}
                        disabled={sellerWalletsLoading}
                        variant="outline"
                        size="sm"
                        className="border-green-300 text-green-600 hover:bg-green-50"
                      >
                        <RefreshCw className={`h-4 w-4 mr-2 ${sellerWalletsLoading ? 'animate-spin' : ''}`} />
                        Actualiser
                      </Button>
                      <span className="text-sm font-semibold text-gray-600">
                        {sellerWallets.length} vendeur{sellerWallets.length > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {sellerWalletsLoading ? (
                  <div className="p-8 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Chargement des portefeuilles vendeurs...</p>
                  </div>
                ) : sellerWallets.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Users className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun vendeur</h3>
                    <p className="text-sm text-gray-500">Les vendeurs apparaîtront ici automatiquement</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vendeur</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Solde Disponible</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Solde Total</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">En Attente</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Boutiques</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-100">
                        {sellerWallets.map((seller) => (
                          <tr key={seller.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center">
                                  <span className="text-white font-semibold text-sm">
                                    {seller.name.charAt(0).toUpperCase()}
                                  </span>
                                </div>
                                <div>
                                  <div className="text-sm font-medium text-gray-900">{seller.name}</div>
                                  <div className="text-sm text-gray-500">{seller.email}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-lg font-bold text-green-600">
                                {seller.available_balance.toLocaleString('fr-FR')} F CFA
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-lg font-semibold text-blue-600">
                                {seller.wallet_balance.toLocaleString('fr-FR')} F CFA
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-lg font-medium text-orange-600">
                                {seller.pending_balance.toLocaleString('fr-FR')} F CFA
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {seller.shop_count} boutique{seller.shop_count > 1 ? 's' : ''}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              {/* Manual payment button removed - automatic crediting now handles seller payments */}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Transaction History */}
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="bg-gradient-to-r from-gray-50 to-blue-50 px-6 py-4 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-3">
                      <History className="h-6 w-6 text-blue-600" />
                      <span>Historique des Transactions</span>
                      <span className="text-sm font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                        Toutes les transactions
                      </span>
                    </h3>
                    <div className="flex items-center space-x-4">
                      {/* Filtres rapides */}
                      <select
                        value={transactionFilter}
                        onChange={(e) => setTransactionFilter(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="all">Toutes</option>
                        <option value="revenu_pub">Revenus pub</option>
                        <option value="paiement_vendeur">Paiements vendeurs</option>
                        <option value="commission_livraison">Commissions livraison</option>
                      </select>
                      <Button
                        onClick={loadAdminWalletStats}
                        disabled={adminWalletLoading}
                        variant="outline"
                        size="sm"
                        className="border-blue-300 text-blue-600 hover:bg-blue-50"
                      >
                        <RefreshCw className={`h-4 w-4 mr-2 ${adminWalletLoading ? 'animate-spin' : ''}`} />
                        Actualiser
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => exportAdvertisingHistory(filteredTransactions)}
                        className="border-green-300 text-green-600 hover:bg-green-50"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Exporter
                      </Button>
                      <span className="text-sm font-semibold text-gray-600">
                        {filteredTransactions.length} transaction{filteredTransactions.length > 1 ? 's' : ''} récente{filteredTransactions.length > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {adminWalletLoading ? (
                  <div className="p-8 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Chargement des publicités...</p>
                  </div>
                ) : adminWalletStats.recent_transactions.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Wallet className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune publicité</h3>
                    <p className="text-sm text-gray-500">Les publicités apparaîtront ici automatiquement</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Transaction</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-100">
                        {filteredTransactions.map((transaction) => (
                          <tr key={transaction.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="space-y-2">
                                {/* Transaction Header */}
                                <div className="flex items-center space-x-3">
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                                    transaction.type === 'revenu_pub' ? 'bg-orange-100' :
                                    transaction.type === 'paiement_vendeur' ? 'bg-red-100' :
                                    'bg-blue-100'
                                  }`}>
                                    {transaction.type === 'revenu_pub' ? (
                                      <Megaphone className="h-4 w-4 text-orange-600" />
                                    ) : transaction.type === 'paiement_vendeur' ? (
                                      <DollarSign className="h-4 w-4 text-red-600" />
                                    ) : (
                                      <Truck className="h-4 w-4 text-blue-600" />
                                    )}
                                  </div>
                                  <div className="flex-1">
                                    <div className="text-sm font-semibold text-gray-900">
                                      {transaction.type === 'commission_livraison' && transaction.order_id ? (
                                        <>Commande #{transaction.order_id}</>
                                      ) : transaction.type === 'revenu_pub' ? (
                                        <>Campagne publicitaire</>
                                      ) : transaction.type === 'paiement_vendeur' ? (
                                        <>Paiement vendeur</>
                                      ) : (
                                        <>Transaction</>
                                      )}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {transaction.type === 'revenu_pub' && 'Budget complet crédité'}
                                      {transaction.type === 'commission_livraison' && 'Commission sur livraison'}
                                      {transaction.type === 'revenu_pub' && 'Revenus publicitaires'}
                                      {transaction.type === 'paiement_vendeur' && 'Paiement vers vendeur'}
                                    </div>
                                  </div>
                                </div>

                                {/* Transaction Details */}
                                <div className="ml-11 space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-gray-900">
                                      {transaction.type === 'paiement_vendeur' ? '-' : '+'}{transaction.amount.toLocaleString('fr-FR')} F CFA
                                    </span>
                                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                      transaction.status === 'success' ? 'bg-green-100 text-green-800' :
                                      transaction.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                      'bg-red-100 text-red-800'
                                    }`}>
                                      {transaction.status === 'success' ? 'Réussie' :
                                       transaction.status === 'pending' ? 'En attente' : 'Échec'}
                                    </span>
                                  </div>

                                  <div className="text-xs text-gray-600 space-y-1">
                                    <div>
                                      <span className="font-medium">Vendeur:</span> {transaction.seller_name || `Vendeur #${transaction.seller_id}`}
                                    </div>
                                    {transaction.type === 'commission_livraison' && transaction.buyer_name && (
                                      <div>
                                        <span className="font-medium">Client:</span> {transaction.buyer_name}
                                      </div>
                                    )}
                                    {transaction.type === 'paiement_vendeur' && transaction.buyer_name && (
                                      <div>
                                        <span className="font-medium">Client:</span> {transaction.buyer_name}
                                      </div>
                                    )}
                                    <div className="flex items-center space-x-2 text-gray-500">
                                      <span>{new Date(transaction.date).toLocaleDateString('fr-FR', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric'
                                      })}</span>
                                      <span>•</span>
                                      <span>{new Date(transaction.date).toLocaleTimeString('fr-FR', {
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="featured-deals" className="space-y-6">
            <FeaturedDealsManagement />
          </TabsContent>

        </Tabs>
      </main>

      {/* Modal d'édition des boutiques */}
      {editShopModalOpen && editingShop && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Modifier la boutique</h3>
              <button
                onClick={handleCancelShopEdit}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de la boutique
                </label>
                <input
                  type="text"
                  value={shopEditForm.name}
                  onChange={(e) => setShopEditForm({ ...shopEditForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Nom de la boutique"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type/Catégorie
                </label>
                <select
                  value={shopEditForm.category}
                  onChange={(e) => setShopEditForm({ ...shopEditForm, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Sélectionnez un type</option>
                  <option value="Électroménager">Électroménager</option>
                  <option value="Électronique">Électronique</option>
                  <option value="Mode">Mode</option>
                  <option value="Gaming">Gaming</option>
                  <option value="Sport">Sport</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={shopEditForm.description}
                  onChange={(e) => setShopEditForm({ ...shopEditForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder="Description de la boutique"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={handleCancelShopEdit}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveShopEdit}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal d'historique des notifications */}
      {showNotificationHistoryModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] flex flex-col">
            {/* En-tête de la modal */}
            <div className="p-6 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Historique des Notifications</h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {getNotificationStats().total} notification(s) • {getNotificationStats().unread} non lue(s)
                  </p>
                </div>
                <div className="flex items-center space-x-3">
                  {/* Menu de navigation déroulant */}
                  <div className="relative navigation-dropdown">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowNavigationDropdown(!showNavigationDropdown)}
                      className="flex items-center gap-2"
                    >
                      <Navigation className="h-4 w-4" />
                      Navigation
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                    
                    {showNavigationDropdown && (
                      <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                        <div className="p-2">
                          <div className="text-xs font-medium text-gray-500 mb-2 px-2">Navigation rapide</div>
                          
                          {/* Navigation dans la liste */}
                          <div className="space-y-1 mb-3">
                            <button
                              onClick={scrollToTop}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <ChevronUp className="h-4 w-4" />
                              Aller en haut
                            </button>
                            <button
                              onClick={scrollToBottom}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <ChevronDown className="h-4 w-4" />
                              Aller en bas
                            </button>
                            <button
                              onClick={scrollToUnread}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <Bell className="h-4 w-4" />
                              Prochaine non lue
                            </button>
                          </div>
                          
                          <div className="border-t border-gray-200 my-2"></div>
                          
                          {/* Filtres rapides */}
                          <div className="space-y-1 mb-3">
                            <div className="text-xs font-medium text-gray-500 px-2">Filtres rapides</div>
                            <button
                              onClick={() => quickFilter('all')}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <Eye className="h-4 w-4" />
                              Toutes ({getNotificationStats().total})
                            </button>
                            <button
                              onClick={() => quickFilter('unread')}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <Bell className="h-4 w-4" />
                              Non lues ({getNotificationStats().unread})
                            </button>
                            <button
                              onClick={() => quickFilter('orders')}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <Package className="h-4 w-4" />
                              Commandes ({getNotificationStats().orders})
                            </button>
                            <button
                              onClick={() => quickFilter('shops')}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <Store className="h-4 w-4" />
                              Boutiques ({getNotificationStats().shops})
                            </button>
                            <button
                              onClick={() => quickFilter('users')}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <Users className="h-4 w-4" />
                              Utilisateurs ({getNotificationStats().users})
                            </button>
                          </div>
                          
                          <div className="border-t border-gray-200 my-2"></div>
                          
                          {/* Recherche rapide */}
                          <div className="space-y-1">
                            <div className="text-xs font-medium text-gray-500 px-2">Recherche rapide</div>
                            <button
                              onClick={() => quickSearch('commande')}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <Search className="h-4 w-4" />
                              "commande"
                            </button>
                            <button
                              onClick={() => quickSearch('boutique')}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <Search className="h-4 w-4" />
                              "boutique"
                            </button>
                            <button
                              onClick={() => quickSearch('utilisateur')}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <Search className="h-4 w-4" />
                              "utilisateur"
                            </button>
                            <button
                              onClick={() => quickSearch('')}
                              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            >
                              <X className="h-4 w-4" />
                              Effacer recherche
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={exportNotifications}
                    className="flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Exporter
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowNotificationHistoryModal(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Filtres et recherche */}
            <div className="p-6 border-b border-gray-200 bg-white">
              <div className="space-y-4">
                {/* Filtres par type */}
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'all', label: 'Toutes', count: getNotificationStats().total },
                    { key: 'unread', label: 'Non lues', count: getNotificationStats().unread },
                    { key: 'orders', label: 'Commandes', count: getNotificationStats().orders },
                    { key: 'shops', label: 'Boutiques', count: getNotificationStats().shops },
                    { key: 'campaigns', label: 'Campagnes', count: getNotificationStats().campaigns },
                    { key: 'users', label: 'Utilisateurs', count: getNotificationStats().users }
                  ].map(filter => (
                    <Button
                      key={filter.key}
                      variant={notificationFilter === filter.key ? "default" : "outline"}
                      size="sm"
                      onClick={() => setNotificationFilter(filter.key as any)}
                      className="text-sm"
                    >
                      {filter.label} ({filter.count})
                    </Button>
                  ))}
                </div>

                {/* Filtres par date et tri */}
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <select
                      value={notificationDateFilter}
                      onChange={(e) => setNotificationDateFilter(e.target.value)}
                      className="text-sm border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">Toutes les dates</option>
                      <option value="today">Aujourd'hui</option>
                      <option value="week">Cette semaine</option>
                      <option value="month">Ce mois</option>
                    </select>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-gray-500" />
                    <select
                      value={notificationSortBy}
                      onChange={(e) => setNotificationSortBy(e.target.value)}
                      className="text-sm border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="newest">Plus récentes</option>
                      <option value="oldest">Plus anciennes</option>
                      <option value="type">Par type</option>
                    </select>
                  </div>
                </div>

                {/* Barre de recherche */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Rechercher dans les notifications..."
                    value={notificationSearch}
                    onChange={(e) => setNotificationSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Liste des notifications */}
            <div 
              className="flex-1 overflow-y-auto p-6 relative notification-list-container"
              style={{ maxHeight: '60vh', minHeight: '200px' }}
              onScroll={handleScroll}
            >
              {/* Indicateur de défilement en haut */}
              <div className="absolute top-0 left-0 right-0 h-4 bg-gradient-to-b from-white to-transparent z-10 pointer-events-none"></div>
              {/* Indicateur de défilement en bas */}
              <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-white to-transparent z-10 pointer-events-none"></div>
              
              {/* Indicateur de position de défilement */}
              {showScrollButtons && (
                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 z-20">
                  <div className="w-1 h-20 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="w-full bg-gradient-to-b from-orange-500 to-orange-600 rounded-full transition-all duration-200 notification-scroll-position"
                      style={{ height: `${Math.max(10, 100 - scrollPosition)}%` }}
                    ></div>
                  </div>
                </div>
              )}
              
              {/* Boutons de navigation flottants */}
              {showScrollButtons && (
                <div className="absolute right-4 top-1/2 transform -translate-y-1/2 z-30 flex flex-col gap-2 notification-scroll-buttons">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={scrollToTop}
                    className="w-8 h-8 p-0 bg-white/90 backdrop-blur-sm border-gray-300 hover:bg-orange-50 hover:border-orange-300 shadow-lg"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={scrollToBottom}
                    className="w-8 h-8 p-0 bg-white/90 backdrop-blur-sm border-gray-300 hover:bg-orange-50 hover:border-orange-300 shadow-lg"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </div>
              )}
              
              {getFilteredNotifications().length > 0 ? (
                <div className="space-y-4 pt-2 pb-2">
                  
                  {getFilteredNotifications().map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-4 border rounded-lg hover:shadow-md transition-shadow ${
                        !notification.isRead ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-200'
                      }`}
                    >
                      <div className="flex items-start space-x-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                          notification.type === 'new_shop' 
                            ? 'bg-blue-100' 
                            : notification.type === 'new_user'
                            ? 'bg-purple-100'
                            : notification.type === 'new_campaign' || notification.type === 'campaign_approved' || notification.type === 'campaign_rejected' || notification.type === 'campaign_ads_activated'
                            ? 'bg-orange-100'
                            : 'bg-green-100'
                        }`}>
                          {notification.type === 'new_shop' ? (
                            <Store className="h-5 w-5 text-blue-600" />
                          ) : notification.type === 'new_user' ? (
                            <UserIcon className="h-5 w-5 text-purple-600" />
                          ) : notification.type === 'new_campaign' || notification.type === 'campaign_approved' || notification.type === 'campaign_rejected' || notification.type === 'campaign_ads_activated' ? (
                            <Megaphone className="h-5 w-5 text-orange-600" />
                          ) : (
                            <Package className="h-5 w-5 text-green-600" />
                          )}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              {notification.type === 'new_shop' ? (
                                <>
                                  <h3 className="text-lg font-medium text-gray-900">
                                    Nouvelle boutique: {notification.shopName}
                                  </h3>
                                  <p className="text-sm text-gray-600 mt-1">
                                    Créée par {notification.sellerName}
                                  </p>
                                  {notification.description && (
                                    <p className="text-sm text-gray-500 mt-2">
                                      {notification.description}
                                    </p>
                                  )}
                                </>
                              ) : notification.type === 'new_user' ? (
                                <>
                                  <h3 className="text-lg font-medium text-gray-900">
                                    👤 Nouvel utilisateur: {notification.userName}
                                  </h3>
                                  <p className="text-sm text-gray-600 mt-1">
                                    {notification.userEmail} • Rôle: {notification.userRole}
                                  </p>
                                </>
                              ) : notification.type === 'new_campaign' ? (
                                <>
                                  <h3 className="text-lg font-medium text-gray-900">
                                    📢 Nouvelle campagne: {notification.title}
                                  </h3>
                                  <p className="text-sm text-gray-600 mt-1">
                                    {notification.sellerName} • {notification.shopName}
                                  </p>
                                  <p className="text-sm text-gray-500 mt-1">
                                    Budget: {notification.budget?.toLocaleString('fr-FR')} F CFA
                                  </p>
                                </>
                              ) : notification.type === 'campaign_approved' ? (
                                <>
                                  <h3 className="text-lg font-medium text-gray-900">
                                    ✅ Campagne approuvée: {notification.title}
                                  </h3>
                                  <p className="text-sm text-gray-600 mt-1">
                                    {notification.sellerName} • {notification.shopName}
                                  </p>
                                  <p className="text-sm text-gray-500 mt-1">
                                    Par {notification.adminName} • Statut: {notification.status === 'active' ? 'Active' : 'Programmée'}
                                  </p>
                                </>
                              ) : notification.type === 'campaign_rejected' ? (
                                <>
                                  <h3 className="text-lg font-medium text-gray-900">
                                    ❌ Campagne rejetée: {notification.title}
                                  </h3>
                                  <p className="text-sm text-gray-600 mt-1">
                                    {notification.sellerName} • {notification.shopName}
                                  </p>
                                  <p className="text-sm text-gray-500 mt-1">
                                    Par {notification.adminName} • Remboursement: {notification.refundAmount?.toLocaleString('fr-FR')} F CFA
                                  </p>
                                  {notification.reason && (
                                    <p className="text-sm text-red-600 mt-2">
                                      Raison: {notification.reason}
                                    </p>
                                  )}
                                </>
                              ) : notification.type === 'campaign_ads_activated' ? (
                                <>
                                  <h3 className="text-lg font-medium text-gray-900">
                                    🚀 Publicités activées: {notification.title}
                                  </h3>
                                  <p className="text-sm text-gray-600 mt-1">
                                    {notification.sellerName} • {notification.shopName}
                                  </p>
                                  <p className="text-sm text-gray-500 mt-1">
                                    Par {notification.adminName} • {notification.adsCount} publicité(s)
                                  </p>
                                </>
                              ) : notification.type === 'test' ? (
                                <>
                                  <h3 className="text-lg font-medium text-gray-900">
                                    🧪 Notification de test #{notification.orderId}
                                  </h3>
                                  <p className="text-sm text-gray-600 mt-1">
                                    {notification.buyerName} • {notification.shopName}
                                  </p>
                                  <p className="text-sm text-gray-500 mt-1">
                                    {notification.total?.toLocaleString('fr-FR')} F CFA
                                  </p>
                                </>
                              ) : (
                                <>
                                  <h3 className="text-lg font-medium text-gray-900">
                                    Nouvelle commande #{notification.orderId}
                                  </h3>
                                  <p className="text-sm text-gray-600 mt-1">
                                    {notification.buyerName} • {notification.shopName}
                                  </p>
                                  <p className="text-sm text-gray-500 mt-1">
                                    {notification.total?.toLocaleString('fr-FR')} F CFA
                                  </p>
                                </>
                              )}
                            </div>
                            
                            <div className="flex items-center space-x-2 ml-4">
                              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                notification.isRead ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                              }`}>
                                {notification.isRead ? 'Lue' : 'Non lue'}
                              </span>
                              <span className="text-xs text-gray-500">
                                {formatNotificationDate(notification.timestamp)}
                              </span>
                            </div>
                          </div>
                          
                          {/* Actions */}
                          <div className="flex items-center space-x-2 mt-3">
                            {!notification.isRead && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => markNotificationAsRead(notification.id)}
                                className="text-xs h-7 px-2 text-green-600 hover:text-green-700 hover:bg-green-50"
                              >
                                <Check className="h-3 w-3 mr-1" />
                                Marquer lu
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteNotification(notification.id)}
                              className="text-xs h-7 px-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              Supprimer
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Bell className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {getFilteredNotifications().length === 0 && newOrderNotifications.length > 0 
                      ? 'Aucune notification trouvée' 
                      : 'Aucune notification'
                    }
                  </h3>
                  <p className="text-sm text-gray-500">
                    {getFilteredNotifications().length === 0 && newOrderNotifications.length > 0
                      ? 'Essayez de modifier vos filtres ou votre recherche.'
                      : 'Vous recevrez des notifications ici pour les nouvelles commandes et boutiques.'
                    }
                  </p>
                </div>
              )}
            </div>

            {/* Pied de page */}
            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Affichage de {getFilteredNotifications().length} notification(s) sur {newOrderNotifications.length}
                </p>
                <Button
                  onClick={() => setShowNotificationHistoryModal(false)}
                  className="px-4 py-2"
                >
                  Fermer
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de détails des notifications */}
      {showNotificationDetailsModal && selectedNotificationForDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100]">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    selectedNotificationForDetails.type === 'new_shop' 
                      ? 'bg-blue-100' 
                      : selectedNotificationForDetails.type === 'new_user'
                      ? 'bg-purple-100'
                      : selectedNotificationForDetails.type === 'new_campaign' || selectedNotificationForDetails.type === 'campaign_approved' || selectedNotificationForDetails.type === 'campaign_rejected' || selectedNotificationForDetails.type === 'campaign_ads_activated'
                      ? 'bg-orange-100'
                      : 'bg-green-100'
                  }`}>
                    {selectedNotificationForDetails.type === 'new_shop' ? (
                      <Store className="h-5 w-5 text-blue-600" />
                    ) : selectedNotificationForDetails.type === 'new_user' ? (
                      <UserIcon className="h-5 w-5 text-purple-600" />
                    ) : selectedNotificationForDetails.type === 'new_campaign' || selectedNotificationForDetails.type === 'campaign_approved' || selectedNotificationForDetails.type === 'campaign_rejected' || selectedNotificationForDetails.type === 'campaign_ads_activated' ? (
                      <Megaphone className="h-5 w-5 text-orange-600" />
                    ) : (
                      <Package className="h-5 w-5 text-green-600" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      {selectedNotificationForDetails.type === 'new_shop' ? 'Détails de la boutique' :
                       selectedNotificationForDetails.type === 'new_user' ? 'Détails de l\'utilisateur' :
                       selectedNotificationForDetails.type === 'new_campaign' ? 'Détails de la nouvelle campagne' :
                       selectedNotificationForDetails.type === 'campaign_approved' ? 'Détails de l\'approbation' :
                       selectedNotificationForDetails.type === 'campaign_rejected' ? 'Détails du rejet' :
                       selectedNotificationForDetails.type === 'campaign_ads_activated' ? 'Détails de l\'activation' :
                       'Détails de la commande'}
                    </h2>
                    <p className="text-sm text-gray-500">
                      {formatNotificationDate(selectedNotificationForDetails.timestamp)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowNotificationDetailsModal(false);
                    setSelectedNotificationForDetails(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {selectedNotificationForDetails.type === 'new_shop' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-3 flex items-center">
                        <Store className="h-4 w-4 mr-2" />
                        Informations de la boutique
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-blue-800">Nom :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.shopName}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-blue-800">Catégorie :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.category}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-blue-800">Description :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.description}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-purple-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-purple-900 mb-3 flex items-center">
                        <UserIcon className="h-4 w-4 mr-2" />
                        Informations du vendeur
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-purple-800">Nom :</span>
                          <p className="text-purple-700">{selectedNotificationForDetails.sellerName}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-purple-800">ID Boutique :</span>
                          <p className="text-purple-700 font-mono text-sm">{selectedNotificationForDetails.shopId}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                      <Calendar className="h-4 w-4 mr-2" />
                      Informations temporelles
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm font-medium text-gray-700">Date de création :</span>
                        <p className="text-gray-600">{new Date(selectedNotificationForDetails.timestamp).toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-700">Heure de création :</span>
                        <p className="text-gray-600">{new Date(selectedNotificationForDetails.timestamp).toLocaleTimeString('fr-FR')}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : selectedNotificationForDetails.type === 'new_user' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-purple-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-purple-900 mb-3 flex items-center">
                        <UserIcon className="h-4 w-4 mr-2" />
                        Informations personnelles
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-purple-800">Nom complet :</span>
                          <p className="text-purple-700">{selectedNotificationForDetails.userName}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-purple-800">Email :</span>
                          <p className="text-purple-700">{selectedNotificationForDetails.userEmail}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-purple-800">Rôle :</span>
                          <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                            selectedNotificationForDetails.userRole === 'buyer' 
                              ? 'bg-green-100 text-green-800'
                              : selectedNotificationForDetails.userRole === 'seller'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-purple-100 text-purple-800'
                          }`}>
                            {selectedNotificationForDetails.userRole === 'buyer' ? 'Acheteur' :
                             selectedNotificationForDetails.userRole === 'seller' ? 'Vendeur' :
                             selectedNotificationForDetails.userRole}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                        <Calendar className="h-4 w-4 mr-2" />
                        Informations d'inscription
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-gray-700">ID Utilisateur :</span>
                          <p className="text-gray-600 font-mono text-sm">{selectedNotificationForDetails.userId}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-700">Date d'inscription :</span>
                          <p className="text-gray-600">{new Date(selectedNotificationForDetails.timestamp).toLocaleDateString('fr-FR', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-700">Heure d'inscription :</span>
                          <p className="text-gray-600">{new Date(selectedNotificationForDetails.timestamp).toLocaleTimeString('fr-FR')}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : selectedNotificationForDetails.type === 'new_campaign' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-orange-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-orange-900 mb-3 flex items-center">
                        <Megaphone className="h-4 w-4 mr-2" />
                        Informations de la campagne
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-orange-800">Titre :</span>
                          <p className="text-orange-700">{selectedNotificationForDetails.title}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-orange-800">Budget :</span>
                          <p className="text-orange-700 font-semibold">
                            {selectedNotificationForDetails.budget?.toLocaleString('fr-FR')} F CFA
                          </p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-orange-800">ID Campagne :</span>
                          <p className="text-orange-700 font-mono text-sm">{selectedNotificationForDetails.campaignId}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-3 flex items-center">
                        <Store className="h-4 w-4 mr-2" />
                        Informations vendeur
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-blue-800">Vendeur :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.sellerName}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-blue-800">Boutique :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.shopName}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : selectedNotificationForDetails.type === 'campaign_approved' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-green-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-green-900 mb-3 flex items-center">
                        <Megaphone className="h-4 w-4 mr-2" />
                        Campagne approuvée
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-green-800">Titre :</span>
                          <p className="text-green-700">{selectedNotificationForDetails.title}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-green-800">Statut :</span>
                          <p className="text-green-700 font-semibold">
                            {selectedNotificationForDetails.status === 'active' ? 'Active' : 'Programmée'}
                          </p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-green-800">ID Campagne :</span>
                          <p className="text-green-700 font-mono text-sm">{selectedNotificationForDetails.campaignId}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-3 flex items-center">
                        <Store className="h-4 w-4 mr-2" />
                        Détails vendeur
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-blue-800">Vendeur :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.sellerName}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-blue-800">Boutique :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.shopName}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-purple-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-purple-900 mb-3 flex items-center">
                      <UserIcon className="h-4 w-4 mr-2" />
                      Action administrateur
                    </h3>
                    <div className="space-y-2">
                      <div>
                        <span className="text-sm font-medium text-purple-800">Approuvé par :</span>
                        <p className="text-purple-700">{selectedNotificationForDetails.adminName}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : selectedNotificationForDetails.type === 'campaign_rejected' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-red-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-red-900 mb-3 flex items-center">
                        <Megaphone className="h-4 w-4 mr-2" />
                        Campagne rejetée
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-red-800">Titre :</span>
                          <p className="text-red-700">{selectedNotificationForDetails.title}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-red-800">Remboursement :</span>
                          <p className="text-red-700 font-semibold">
                            {selectedNotificationForDetails.refundAmount?.toLocaleString('fr-FR')} F CFA
                          </p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-red-800">ID Campagne :</span>
                          <p className="text-red-700 font-mono text-sm">{selectedNotificationForDetails.campaignId}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-3 flex items-center">
                        <Store className="h-4 w-4 mr-2" />
                        Détails vendeur
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-blue-800">Vendeur :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.sellerName}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-blue-800">Boutique :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.shopName}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-purple-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-purple-900 mb-3 flex items-center">
                      <UserIcon className="h-4 w-4 mr-2" />
                      Action administrateur
                    </h3>
                    <div className="space-y-2">
                      <div>
                        <span className="text-sm font-medium text-purple-800">Rejeté par :</span>
                        <p className="text-purple-700">{selectedNotificationForDetails.adminName}</p>
                      </div>
                      {selectedNotificationForDetails.reason && (
                        <div>
                          <span className="text-sm font-medium text-purple-800">Raison :</span>
                          <p className="text-purple-700">{selectedNotificationForDetails.reason}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : selectedNotificationForDetails.type === 'campaign_ads_activated' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-green-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-green-900 mb-3 flex items-center">
                        <Megaphone className="h-4 w-4 mr-2" />
                        Publicités activées
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-green-800">Titre :</span>
                          <p className="text-green-700">{selectedNotificationForDetails.title}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-green-800">Nombre de publicités :</span>
                          <p className="text-green-700 font-semibold">
                            {selectedNotificationForDetails.adsCount} pub(s)
                          </p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-green-800">ID Campagne :</span>
                          <p className="text-green-700 font-mono text-sm">{selectedNotificationForDetails.campaignId}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-3 flex items-center">
                        <Store className="h-4 w-4 mr-2" />
                        Détails vendeur
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-blue-800">Vendeur :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.sellerName}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-blue-800">Boutique :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.shopName}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-purple-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-purple-900 mb-3 flex items-center">
                      <UserIcon className="h-4 w-4 mr-2" />
                      Action administrateur
                    </h3>
                    <div className="space-y-2">
                      <div>
                        <span className="text-sm font-medium text-purple-800">Activé par :</span>
                        <p className="text-purple-700">{selectedNotificationForDetails.adminName}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-green-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-green-900 mb-3 flex items-center">
                        <Package className="h-4 w-4 mr-2" />
                        Informations de la commande
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-green-800">Numéro de commande :</span>
                          <p className="text-green-700 font-mono">{selectedNotificationForDetails.orderId}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-green-800">Montant total :</span>
                          <p className="text-green-700 font-semibold">
                            {selectedNotificationForDetails.total ? selectedNotificationForDetails.total.toLocaleString('fr-FR') : '0'} F CFA
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-blue-900 mb-3 flex items-center">
                        <Store className="h-4 w-4 mr-2" />
                        Informations de la boutique
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-medium text-blue-800">Nom de la boutique :</span>
                          <p className="text-blue-700">{selectedNotificationForDetails.shopName}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-purple-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-purple-900 mb-3 flex items-center">
                      <UserIcon className="h-4 w-4 mr-2" />
                      Informations de l'acheteur
                    </h3>
                    <div className="space-y-2">
                      <div>
                        <span className="text-sm font-medium text-purple-800">Nom de l'acheteur :</span>
                        <p className="text-purple-700">{selectedNotificationForDetails.buyerName}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                      <Calendar className="h-4 w-4 mr-2" />
                      Informations temporelles
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm font-medium text-gray-700">Date de commande :</span>
                        <p className="text-gray-600">{new Date(selectedNotificationForDetails.timestamp).toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-700">Heure de commande :</span>
                        <p className="text-gray-600">{new Date(selectedNotificationForDetails.timestamp).toLocaleTimeString('fr-FR')}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowNotificationDetailsModal(false);
                  setSelectedNotificationForDetails(null);
                }}
              >
                Fermer
              </Button>
              {selectedNotificationForDetails.type === 'new_order' && (
                <Button
                  onClick={() => {
                    setActiveTab('orders');
                    setShowNotificationDetailsModal(false);
                    setSelectedNotificationForDetails(null);
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Voir la commande
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modale de détails du signalement */}
      {showDisputeDetailsModal && selectedDispute && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-red-50 to-orange-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className={`w-16 h-16 rounded-lg flex items-center justify-center ${
                    selectedDispute.priority === 'urgent' ? 'bg-red-100' :
                    selectedDispute.priority === 'high' ? 'bg-orange-100' :
                    selectedDispute.priority === 'medium' ? 'bg-yellow-100' : 'bg-blue-100'
                  }`}>
                    <Flag className={`h-8 w-8 ${
                      selectedDispute.priority === 'urgent' ? 'text-red-600' :
                      selectedDispute.priority === 'high' ? 'text-orange-600' :
                      selectedDispute.priority === 'medium' ? 'text-yellow-600' : 'text-blue-600'
                    }`} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">{selectedDispute.title}</h2>
                    <div className="flex items-center space-x-2 mt-2">
                      <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                        selectedDispute.user_type === 'seller' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                      }`}>
                        {selectedDispute.user_type === 'seller' ? 'Signalé par un vendeur' : 'Signalé par un acheteur'}
                      </span>
                      <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                        selectedDispute.status === 'open' ? 'bg-red-100 text-red-800' :
                        selectedDispute.status === 'investigating' ? 'bg-orange-100 text-orange-800' :
                        selectedDispute.status === 'resolved' ? 'bg-green-100 text-green-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {selectedDispute.status === 'open' ? 'Ouvert' :
                         selectedDispute.status === 'investigating' ? 'En enquête' :
                         selectedDispute.status === 'resolved' ? 'Résolu' : 'Fermé'}
                      </span>
                      <select
                        value={selectedDispute.priority}
                        onChange={(e) => handleUpdatePriority(selectedDispute.id, e.target.value)}
                        disabled={isUpdatingPriority}
                        className={`px-3 py-1 text-xs font-medium rounded border ${
                          selectedDispute.priority === 'urgent' ? 'border-red-300 text-red-600 bg-red-50' :
                          selectedDispute.priority === 'high' ? 'border-orange-300 text-orange-600 bg-orange-50' :
                          selectedDispute.priority === 'medium' ? 'border-yellow-300 text-yellow-600 bg-yellow-50' :
                          'border-blue-300 text-blue-600 bg-blue-50'
                        } cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                          selectedDispute.priority === 'urgent' ? 'focus:ring-red-500' :
                          selectedDispute.priority === 'high' ? 'focus:ring-orange-500' :
                          selectedDispute.priority === 'medium' ? 'focus:ring-yellow-500' :
                          'focus:ring-blue-500'
                        }`}
                      >
                        <option value="low">Faible</option>
                        <option value="medium">Moyenne</option>
                        <option value="high">Élevée</option>
                        <option value="urgent">Urgente</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                {/* Informations sur le signalement */}
                <div className="bg-gray-50 p-3 rounded-lg">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="text-xs text-gray-600 mb-1">Signaleur</div>
                      <div className="font-semibold text-gray-900">{selectedDispute.user_name}</div>
                      <div className="text-xs text-gray-600">{selectedDispute.user_type === 'seller' ? 'Vendeur' : 'Acheteur'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-600 mb-1">Type</div>
                      <div className="font-semibold text-gray-900">
                        {selectedDispute.type === 'payment' ? '💰 Paiement' :
                         selectedDispute.type === 'product' ? '📦 Produit' :
                         selectedDispute.type === 'delivery' ? '🚚 Livraison' : '📝 Autre'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-600 mb-1">Date</div>
                      <div className="text-gray-900">{selectedDispute.created_at}</div>
                    </div>
                  </div>
                </div>

                {/* Informations sur la cible signalée */}
                {selectedDispute.target_name && (
                  <div className="bg-red-50 border border-red-200 p-3 rounded-lg">
                    <div className="flex items-start">
                      <AlertTriangle className="h-4 w-4 mr-2 text-red-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-center space-x-4 text-sm">
                          <div>
                            <span className="text-red-700 font-medium">Client signalé :</span>
                            <span className="text-red-900 font-semibold ml-2">{selectedDispute.target_name}</span>
                          </div>
                          {selectedDispute.target_type && (
                            <div className="text-red-600">
                              {selectedDispute.target_type === 'user' ? '👤 Utilisateur' :
                               selectedDispute.target_type === 'shop' ? '🏪 Boutique' :
                               selectedDispute.target_type === 'product' ? '📦 Produit' :
                               selectedDispute.target_type}
                            </div>
                          )}
                        </div>
                        {(selectedDispute.target?.email || selectedDispute.target?.phone_number) && (
                          <div className="flex flex-wrap gap-2 mt-2 text-xs text-red-600">
                            {selectedDispute.target?.email && <span>📧 {selectedDispute.target.email}</span>}
                            {selectedDispute.target?.phone_number && <span>📱 {selectedDispute.target.phone_number}</span>}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Détails de la commande - Afficher si c'est un acheteur qui signale */}
                {selectedDispute.user_type === 'buyer' && selectedDispute.order_id && (
                  <div 
                    className="bg-blue-50 border border-blue-200 p-3 rounded-lg cursor-pointer hover:bg-blue-100 hover:border-blue-300 transition-colors duration-200"
                    onClick={() => handleViewOrderFromDispute(selectedDispute.order_id!)}
                    title="Cliquez pour voir les détails complets de la commande"
                  >
                    <div className="flex items-start">
                      <Package className="h-4 w-4 mr-2 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-medium text-blue-700 mb-2">Détails de la commande signalée</div>
                          <Eye className="h-3 w-3 text-blue-600 opacity-70" />
                        </div>
                        <div className="space-y-2 text-sm text-blue-800">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="font-medium">Commande #:</span> {selectedDispute.order_id}
                            </div>
                            {selectedDispute.target_type && (
                              <div>
                                <span className="font-medium">Type de cible:</span> {
                                  selectedDispute.target_type === 'user' ? 'Utilisateur' :
                                  selectedDispute.target_type === 'shop' ? 'Boutique' :
                                  selectedDispute.target_type === 'product' ? 'Produit' :
                                  selectedDispute.target_type === 'order' ? 'Commande' : 'Autre'
                                }
                              </div>
                            )}
                          </div>
                          {orderDetailsForDispute && (
                            <div className="mt-3 pt-3 border-t border-blue-300">
                              <div className="font-medium text-blue-900 mb-2">Informations de la commande :</div>
                              <div className="space-y-1 text-xs">
                                {orderDetailsForDispute.total && (
                                  <div><span className="font-medium">Total:</span> {orderDetailsForDispute.total} F CFA</div>
                                )}
                                {orderDetailsForDispute.status && (
                                  <div><span className="font-medium">Statut:</span> {orderDetailsForDispute.status}</div>
                                )}
                                {orderDetailsForDispute.created_at && (
                                  <div><span className="font-medium">Créée le:</span> {new Date(orderDetailsForDispute.created_at).toLocaleDateString('fr-FR')}</div>
                                )}
                              </div>
                            </div>
                          )}
                          <div className="mt-2 pt-2 border-t border-blue-300">
                            <span className="text-xs text-blue-600 italic">Cliquez pour voir les détails complets →</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Description du signalement */}
                <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg">
                  <div className="flex items-start">
                    <AlertCircle className="h-4 w-4 mr-2 text-yellow-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs font-medium text-yellow-700 mb-1">Description</div>
                      <p className="text-sm text-yellow-900">{selectedDispute.title}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Formulaire d'avertissement */}
            {showWarningForm && (
              <div className="p-6 border-t border-gray-200 bg-orange-50">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Message d'avertissement pour {selectedDispute.target_name} :
                    </label>
                    <textarea
                      value={warningMessage}
                      onChange={(e) => setWarningMessage(e.target.value)}
                      placeholder="Entrez le message d'avertissement à envoyer au client signalé..."
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                      rows={4}
                    />
                  </div>
                  <div className="flex justify-end space-x-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowWarningForm(false);
                        setWarningMessage("");
                      }}
                    >
                      Annuler
                    </Button>
                    <Button
                      onClick={handleSendWarning}
                      disabled={!warningMessage.trim() || isSendingWarning}
                      className="bg-somba-accent hover:bg-orange-700 text-white"
                    >
                      {isSendingWarning ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Envoi en cours...
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-4 w-4 mr-2" />
                          Envoyer l'avertissement
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Footer avec boutons */}
            <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowDisputeDetailsModal(false);
                  setSelectedDispute(null);
                  setShowWarningForm(false);
                  setWarningMessage("");
                }}
              >
                Fermer
              </Button>
              {selectedDispute.status !== 'closed' && selectedDispute.target?.id && (
                <Button
                  onClick={() => {
                    if (showWarningForm) {
                      setShowWarningForm(false);
                      setWarningMessage("");
                    } else {
                      setShowWarningForm(true);
                    }
                  }}
                  className="bg-somba-accent hover:bg-somba-accent-700 text-white"
                >
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  {showWarningForm ? 'Annuler' : 'Envoyer un avertissement'}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de détails utilisateur */}
      {showUserDetailsModal && selectedUserForDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100]">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center shadow-lg ring-4 ring-orange-100">
                      <span className="text-white text-2xl font-bold">
                        {selectedUserForDetails.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    {selectedUserForDetails.status === 'Actif' && (
                      <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 border-4 border-white rounded-full shadow-lg"></div>
                    )}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">{selectedUserForDetails.name}</h2>
                    <p className="text-gray-600 mt-1">{selectedUserForDetails.email}</p>
                    <div className="flex items-center space-x-3 mt-3">
                      <span className={`inline-flex items-center px-4 py-2 text-sm font-bold rounded-xl ${
                        selectedUserForDetails.role === 'superadmin' ? 'bg-purple-100 text-purple-800 border-2 border-purple-200' :
                        selectedUserForDetails.role === 'seller' ? 'bg-green-100 text-green-800 border-2 border-green-200' :
                        selectedUserForDetails.role === 'buyer' ? 'bg-blue-100 text-blue-800 border-2 border-blue-200' :
                        selectedUserForDetails.role === 'admin' ? 'bg-indigo-100 text-indigo-800 border-2 border-indigo-200' :
                        selectedUserForDetails.role === 'moderator' ? 'bg-orange-100 text-orange-800 border-2 border-orange-200' :
                        selectedUserForDetails.role === 'support' ? 'bg-cyan-100 text-cyan-800 border-2 border-cyan-200' :
                        selectedUserForDetails.role === 'guest' ? 'bg-gray-100 text-gray-800 border-2 border-gray-200' :
                        'bg-gray-100 text-gray-800 border-2 border-gray-200'
                      }`}>
                        {selectedUserForDetails.role === 'superadmin' ? 'Super Admin' :
                         selectedUserForDetails.role === 'seller' ? 'Vendeur' : 
                         selectedUserForDetails.role === 'buyer' ? 'Acheteur' :
                         selectedUserForDetails.role === 'admin' ? 'Administrateur' :
                         selectedUserForDetails.role === 'moderator' ? 'Modérateur' :
                         selectedUserForDetails.role === 'support' ? 'Support' :
                         selectedUserForDetails.role === 'guest' ? 'Invité' :
                         selectedUserForDetails.role.charAt(0).toUpperCase() + selectedUserForDetails.role.slice(1)}
                      </span>
                      <span className={`inline-flex items-center px-4 py-2 text-sm font-bold rounded-xl ${
                        selectedUserForDetails.status === 'Actif' 
                          ? 'bg-green-100 text-green-800 border-2 border-green-200' 
                          : 'bg-red-100 text-red-800 border-2 border-red-200'
                      }`}>
                        <div className={`w-2 h-2 rounded-full mr-2 ${
                          selectedUserForDetails.status === 'Actif' ? 'bg-green-500' : 'bg-red-500'
                        }`}></div>
                        {selectedUserForDetails.status}
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowUserDetailsModal(false);
                    setSelectedUserForDetails(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto max-h-[60vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Informations personnelles */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-lg">
                      <UserIcon className="h-5 w-5 mr-2 text-blue-600" />
                      Informations personnelles
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Identifiant</p>
                      <p className="text-gray-900 font-mono text-sm">{selectedUserForDetails.id}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Email</p>
                      <p className="text-gray-900">{selectedUserForDetails.email}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Rôle</p>
                      <p className="text-gray-900">
                        {selectedUserForDetails.role === 'superadmin' ? 'Super Administrateur' :
                         selectedUserForDetails.role === 'seller' ? 'Vendeur' : 
                         selectedUserForDetails.role === 'buyer' ? 'Acheteur' :
                         selectedUserForDetails.role === 'admin' ? 'Administrateur' :
                         selectedUserForDetails.role === 'moderator' ? 'Modérateur' :
                         selectedUserForDetails.role === 'support' ? 'Support' :
                         selectedUserForDetails.role === 'guest' ? 'Invité' :
                         selectedUserForDetails.role.charAt(0).toUpperCase() + selectedUserForDetails.role.slice(1)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Statut</p>
                      <p className="text-gray-900">{selectedUserForDetails.status}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Informations financières */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-lg">
                      <Wallet className="h-5 w-5 mr-2 text-green-600" />
                      Informations financières
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Solde du portefeuille</p>
                      <p className="text-gray-900 font-bold text-lg">
                        {selectedUserForDetails.wallet_balance 
                          ? `${(selectedUserForDetails.wallet_balance / 1000).toFixed(0)}K F CFA`
                          : '0 F CFA'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Total des ventes</p>
                      <p className="text-gray-900 font-bold text-lg">
                        {selectedUserForDetails.total_sales 
                          ? `${(selectedUserForDetails.total_sales / 1000).toFixed(0)}K F CFA`
                          : '0 F CFA'}
                      </p>
                    </div>
                    {selectedUserForDetails.shop_count !== undefined && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 mb-1">Nombre de boutiques</p>
                        <p className="text-gray-900 font-semibold">{selectedUserForDetails.shop_count}</p>
                      </div>
                    )}
                    {selectedUserForDetails.order_count !== undefined && (
                      <div>
                        <p className="text-sm font-medium text-gray-500 mb-1">Nombre de commandes</p>
                        <p className="text-gray-900 font-semibold">{selectedUserForDetails.order_count}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Informations d'inscription */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-lg">
                      <Calendar className="h-5 w-5 mr-2 text-purple-600" />
                      Informations d'inscription
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Date d'inscription</p>
                      <p className="text-gray-900">{selectedUserForDetails.joinDate}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Dernière connexion</p>
                      <p className="text-gray-900">{selectedUserForDetails.lastLogin}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Actions rapides */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center text-lg">
                      <Zap className="h-5 w-5 mr-2 text-orange-600" />
                      Actions rapides
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {selectedUserForDetails.status === 'Actif' ? (
                      <Button
                        variant="outline"
                        className="w-full border-red-300 text-red-600 hover:bg-red-50"
                        onClick={() => {
                          handleDeactivateUser(selectedUserForDetails.id);
                          setShowUserDetailsModal(false);
                        }}
                      >
                        <UserX className="h-4 w-4 mr-2" />
                        Désactiver l'utilisateur
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="w-full border-green-300 text-green-600 hover:bg-green-50"
                        onClick={() => {
                          handleActivateUser(selectedUserForDetails.id);
                          setShowUserDetailsModal(false);
                        }}
                      >
                        <UserCheck className="h-4 w-4 mr-2" />
                        Activer l'utilisateur
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowUserDetailsModal(false);
                  setSelectedUserForDetails(null);
                }}
              >
                Fermer
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Fonction wrapper principale
export function AdminDashboard({ onLogout }: AdminDashboardProps) {
  return (
    <NotificationProvider>
      <AdminDashboardContent onLogout={onLogout} />
    </NotificationProvider>
  );
}