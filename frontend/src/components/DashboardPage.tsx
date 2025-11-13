import React, { useState, useEffect } from "react";
import { Package, Heart, Award, Eye, Truck, CheckCircle, Clock, MapPin, User, Edit, CreditCard, TrendingUp, Activity, Gift, ChevronRight, ChevronDown, Plus, Bell, Settings, Trash2, Download, Search, Loader2, QrCode, Mail, Lock, Phone, Camera, TruckIcon, X, AlertTriangle } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Progress } from "./ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Switch } from "./ui/switch";
import { useAuth } from "./AuthContext";
import { useCart } from "./CartContext";
import { toast } from 'sonner';
import orderService from "../services/orderService";
import wishlistService, { ShopLikeItem } from "../services/wishlistService";
import authService from "../services/authService";
import buyerService from "../services/buyerService";
import AddressManagementModal from "./AddressManagementModal";
import { CashPaymentModal } from "./CashPaymentModal";
import { FeatureInDevelopmentModal } from "./FeatureInDevelopmentModal";
import { WishlistItem, Order as ApiOrder, OrderItem as ApiOrderItem, BuyerStats, Address, Notification, getImageUrl } from "../services/api";
import { jwtDecode } from "jwt-decode";
import { exportInvoicePdf, type ExportableOrder } from "../utils/exportPdf";
import { PLATFORM_CONFIG } from "../config/platformConfig";


interface Order {
  id: string;
  date: string;
  total: string;
  status: 'En cours' | 'Livré' | 'Annulé' | 'En préparation';
  originalStatus?: string; // Statut original de l'API pour distinguer les étapes
  items: OrderItem[];
  trackingSteps: TrackingStep[];
  deliveryAddress: string;
  paymentMethod: string;
  estimatedDelivery?: string;
  deliveryCommission?: number;
  subtotal?: number;
  totalNumber?: number;
  deliveryCode?: string; // Code de validation pour paiement en espèces
  assignedDeliveryPerson?: {
    id: number;
    name: string;
    phone: string;
    email?: string;
    avatar?: string;
    status: 'available' | 'busy' | 'offline';
  };
}

interface OrderItem {
  id: number;
  name: string;
  price: string;
  quantity: number;
  image: string;
  boutique: string;
  size?: string;
  color?: string;
}

interface TrackingStep {
  step: number;
  title: string;
  description: string;
  completed: boolean;
  date?: string;
}

interface FavoriteItem {
  id: number;
  name: string;
  price: string;
  originalPrice?: string;
  image: string;
  boutique: string;
  category: string;
  isOnSale?: boolean;
  rating?: number;
}

interface LikedShopItem {
  id: number;
  name: string;
  description?: string;
  logo?: string;
  category?: string;
  address?: string;
  phone?: string;
  email?: string;
  is_certified?: boolean;
  certified_at?: string;
  latitude?: number;
  longitude?: number;
  opening_hours?: string;
  facebook_url?: string;
  twitter_url?: string;
  instagram_url?: string;
  youtube_url?: string;
  footer_description?: string;
  total_products: number;
  like_id: number;
  liked_at: string;
}

//add
interface UserPayload {
  userId: string;
  full_name: string;
  email: string;
  avatar: string;
  exp: number;
}

// Removed local interfaces - now using imported types from api.ts

// Helper functions to transform API data to local types
const mapApiStatusToLocal = (apiStatus: string): Order['status'] => {
  switch (apiStatus) {
    case 'pending':
      return 'En cours'; // Commande confirmée, en attente d'assignation
    case 'paid':
      return 'En cours'; // Commande payée, assignée à un livreur
    case 'shipped':
      return 'En cours'; // Commande expédiée, en route
    case 'delivered':
      return 'Livré'; // Commande livrée et confirmée
    case 'cancelled':
      return 'Annulé';
    default:
      return 'En cours';
  }
};

const mapApiPaymentMethodToLocal = (apiMethod: string): string => {
  switch (apiMethod) {
    case 'mobile_money':
      return 'Mobile Money';
    case 'cash_on_delivery':
      return 'Espèces';
    default:
      return 'Non spécifié';
  }
};

// Fonction pour obtenir un texte de statut plus descriptif
const getStatusDescription = (originalStatus: string): string => {
  switch (originalStatus) {
    case 'pending':
      return 'En attente d\'assignation';
    case 'paid':
      return 'Assignée à un livreur';
    case 'shipped':
      return 'En cours de livraison';
    case 'delivered':
      return 'Livrée avec succès';
    case 'cancelled':
      return 'Commande annulée';
    default:
      return 'Statut inconnu';
  }
};

const transformApiOrderItemToLocal = (apiItem: ApiOrderItem, shopName?: string): OrderItem => {
  console.log('🖼️ Transformation OrderItem:', {
    itemId: apiItem.id,
    itemName: apiItem.name,
    originalImage: apiItem.image,
    transformedImage: getImageUrl(apiItem.image),
    itemShopName: apiItem.shop_name, // ✅ Nom de boutique spécifique du produit
    apiItem: apiItem
  });
  
  return {
    id: apiItem.id,
    name: apiItem.name,
    price: (() => {
      if (apiItem.price === undefined || apiItem.price === null) return 'Prix non disponible';
      const numPrice = typeof apiItem.price === 'string' ? parseFloat(apiItem.price) : apiItem.price;
      if (isNaN(numPrice)) return 'Prix non disponible';
      return numPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
    })(),
    quantity: apiItem.quantity,
    image: getImageUrl(apiItem.image) || '',
    boutique: apiItem.shop_name || shopName || 'Boutique', // ✅ Utiliser le shop_name du produit en priorité
    size: undefined, // Not available in API
    color: undefined, // Not available in API
  };
};

const getDefaultTrackingSteps = (originalStatus?: string): TrackingStep[] => {
  const baseSteps: TrackingStep[] = [
    { step: 1, title: "Commande confirmée", description: "Votre commande a été confirmée et payée", completed: true, date: "Commande confirmée" },
    { step: 2, title: "Préparation", description: "L'administrateur a assigné votre commande à un livreur", completed: false, date: undefined },
    { step: 3, title: "Expédition", description: "Le livreur a récupéré votre colis", completed: false, date: undefined },
    { step: 4, title: "Livraison", description: "Le livreur a scanné le code pour confirmer la livraison", completed: false, date: undefined },
  ];

  // Logique de progression basée sur le statut original de l'API
  switch (originalStatus) {
    case 'pending':
      // Commande confirmée seulement
      return baseSteps.map((step, index) => ({
        ...step,
        completed: index === 0,
        date: index === 0 ? "Commande confirmée" : undefined
      }));

    case 'paid':
      // Commande confirmée + Préparation (admin assigne à un livreur)
      return baseSteps.map((step, index) => ({
        ...step,
        completed: index <= 1,
        date: index <= 1 ? (index === 0 ? "Commande confirmée" : "Assignée à un livreur") : undefined
      }));

    case 'shipped':
      // Commande confirmée + Préparation + Expédition (livreur a récupéré le colis)
      return baseSteps.map((step, index) => ({
        ...step,
        completed: index <= 2,
        date: index <= 2 ? (
          index === 0 ? "Commande confirmée" : 
          index === 1 ? "Assignée à un livreur" : 
          "Colis récupéré"
        ) : undefined
      }));

    case 'delivered':
      // Toutes les étapes complétées (livreur a scanné le code)
      return baseSteps.map((step, index) => ({
        ...step,
        completed: true,
        date: index === 0 ? "Commande confirmée" :
              index === 1 ? "Assignée à un livreur" :
              index === 2 ? "Colis récupéré" :
              "Livraison confirmée"
      }));

    case 'cancelled':
      // Commande annulée - seulement la première étape
      return baseSteps.map((step, index) => ({
        ...step,
        completed: index === 0,
        date: index === 0 ? "Commande confirmée" : undefined
      }));

    default:
      // Par défaut, seulement la première étape
      return baseSteps.map((step, index) => ({
        ...step,
        completed: index === 0,
        date: index === 0 ? "Commande confirmée" : undefined
      }));
  }
};

const transformApiOrderToLocal = async (apiOrder: ApiOrder): Promise<Order> => {
  const localStatus = mapApiStatusToLocal(apiOrder.status);
  
  console.log(`🔄 Transformation de la commande ${apiOrder.id}:`, {
    hasItems: !!apiOrder.items,
    itemsCount: apiOrder.items?.length || 0,
    items: apiOrder.items || 'AUCUN ITEM'
  });

  // Log des données brutes des items
  if (apiOrder.items && apiOrder.items.length > 0) {
    console.log(`📦 Items bruts de la commande ${apiOrder.id}:`, apiOrder.items);
    apiOrder.items.forEach((item, index) => {
      console.log(`  Item ${index + 1}:`, {
        id: item.id,
        name: item.name,
        image: item.image,
        price: item.price,
        quantity: item.quantity
      });
    });
  }

  let items = apiOrder.items?.map(item => transformApiOrderItemToLocal(item, apiOrder.shop_name)) || [];
  
  // Si les items manquent, essayer de les récupérer via l'API
  if (!apiOrder.items || apiOrder.items.length === 0) {
    console.log(`⚠️ Aucun item trouvé pour la commande ${apiOrder.id}, tentative de récupération...`);
    try {
      const orderDetails = await orderService.getOrderById(apiOrder.id.toString());
      
      if (orderDetails.success && orderDetails.data?.items) {
        items = orderDetails.data.items.map(item => transformApiOrderItemToLocal(item, apiOrder.shop_name));
        console.log(`✅ Items récupérés pour la commande ${apiOrder.id}:`, items);
      } else {
        console.log(`❌ Impossible de récupérer les items pour la commande ${apiOrder.id}`);
        // Créer un item factice pour éviter une liste vide
        items = [{
          id: 1,
          name: `Produit de la commande ${apiOrder.id}`,
          price: 'Prix non disponible',
          quantity: 1,
          image: '/img/produits/default.jpg',
          boutique: apiOrder.shop_name || 'Boutique inconnue'
        }];
      }
    } catch (error) {
      console.error(`❌ Erreur lors de la récupération des items pour la commande ${apiOrder.id}:`, error);
      // Créer un item factice en cas d'erreur
      items = [{
        id: 1,
        name: `Produit de la commande ${apiOrder.id}`,
        price: 'Prix non disponible',
        quantity: 1,
        image: '/img/produits/default.jpg',
        boutique: apiOrder.shop_name || 'Boutique inconnue'
      }];
    }
  }

  const deliveryCommission = Number((apiOrder as any).delivery_commission || 0);
  const totalNumber = typeof apiOrder.total === 'string' ? parseFloat(apiOrder.total) : Number(apiOrder.total || 0);
  let subtotalNumber = 0;
  if (apiOrder.items && apiOrder.items.length) {
    subtotalNumber = (apiOrder.items as any[]).reduce((sum: number, it: any) => sum + Number(it.price || 0) * Number(it.quantity || 1), 0);
  } else {
    subtotalNumber = Math.max(0, totalNumber - deliveryCommission);
  }

  // Récupérer le delivery_code depuis l'API
  const deliveryCode = (apiOrder as any).delivery_code || '';
  console.log(`📝 Commande ${apiOrder.id} - delivery_code:`, deliveryCode || 'AUCUN');

  return {
    id: apiOrder.id.toString(),
    date: new Date(apiOrder.created_at).toLocaleDateString('fr-FR'),
    total: (() => {
      if (apiOrder.total === undefined || apiOrder.total === null) return 'Prix non disponible';
      const numPrice = typeof apiOrder.total === 'string' ? parseFloat(apiOrder.total) : apiOrder.total;
      if (isNaN(numPrice)) return 'Prix non disponible';
      return numPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
    })(),
    status: localStatus,
    originalStatus: apiOrder.status, // Conserver le statut original de l'API
    items: items,
    trackingSteps: getDefaultTrackingSteps(apiOrder.status),
    deliveryAddress: apiOrder.shipping_address || 'Adresse non spécifiée',
    paymentMethod: mapApiPaymentMethodToLocal(apiOrder.payment_method),
    deliveryCommission: deliveryCommission,
    subtotal: subtotalNumber,
    totalNumber: totalNumber,
    deliveryCode: deliveryCode, // Ajouter le code de validation
    estimatedDelivery: localStatus === 'En cours' ? 'Livraison estimée' : undefined,
  };
};

const transformApiWishlistItemToLocal = (apiItem: WishlistItem): FavoriteItem => {
  return {
    id: apiItem.id,
    name: apiItem.name,
    price: (() => {
      if (apiItem.price === undefined || apiItem.price === null) return 'Prix non disponible';
      const numPrice = typeof apiItem.price === 'string' ? parseFloat(apiItem.price) : apiItem.price;
      if (isNaN(numPrice)) return 'Prix non disponible';
      return numPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
    })(),
    image: apiItem.image || '',
    boutique: apiItem.shop_name || 'Boutique',
    category: apiItem.category,
    rating: undefined, // Not available in API
    isOnSale: undefined, // Not available in API
    originalPrice: undefined, // Not available in API
  };
};



interface DashboardPageProps {
  initialTab?: string;
}

export function DashboardPage({ initialTab = "overview" }: DashboardPageProps) {
   const { user } = useAuth();

   const [activeTab, setActiveTab] = useState(initialTab);
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [orderFilter, setOrderFilter] = useState("all");
  // Removed mock data state - now using real API data
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(false);
  const [notificationPreferences, setNotificationPreferences] = useState({
    order_delivered: true,
    order_shipped: true,
    profile_update: true,
    email_change: true,
    password_change: true,
    avatar_change: false,
    phone_change: true,
    promo: false,
    system: true
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [likedShops, setLikedShops] = useState<LikedShopItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [favoritesLoading, setFavoritesLoading] = useState(true);
  const [likedShopsLoading, setLikedShopsLoading] = useState(true);
  const [buyerStats, setBuyerStats] = useState<BuyerStats | null>(null);
  const [buyerStatsLoading, setBuyerStatsLoading] = useState(true);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [allNotifications, setAllNotifications] = useState<Notification[]>([]); // Toutes les notifications pour pagination côté client
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationFilter, setNotificationFilter] = useState<string>('all');
  const [notificationSearch, setNotificationSearch] = useState<string>('');
  const [notificationPage, setNotificationPage] = useState(1);
  const [notificationLimit, setNotificationLimit] = useState(10);
  const [notificationTotal, setNotificationTotal] = useState(0);
  const [notificationTotalPages, setNotificationTotalPages] = useState(0);
  const [notificationSort, setNotificationSort] = useState<'date-desc' | 'date-asc' | 'type' | 'read'>('date-desc');
  const [notificationReadFilter, setNotificationReadFilter] = useState<'all' | 'read' | 'unread'>('all');
  const [useClientPagination, setUseClientPagination] = useState(false); // Flag pour utiliser pagination côté client
  const [favoritesPage, setFavoritesPage] = useState(1);
  const [favoritesLimit, setFavoritesLimit] = useState(6);
  const [favoritesTotal, setFavoritesTotal] = useState(0);
  const [favoritesTotalPages, setFavoritesTotalPages] = useState(0);
  const [shopsPage, setShopsPage] = useState(1);
  const [shopsLimit, setShopsLimit] = useState(6);
  const [shopsTotal, setShopsTotal] = useState(0);
  const [shopsTotalPages, setShopsTotalPages] = useState(0);
  const [showCashPaymentModal, setShowCashPaymentModal] = useState(false);
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<Order | null>(null);
  const [orderDeliveryPersons, setOrderDeliveryPersons] = useState<{[orderId: string]: {
    id: number;
    name: string;
    phone: string;
    email?: string;
    avatar?: string;
    status: 'available' | 'busy' | 'offline';
  }}>({});
  const [profileData, setProfileData] = useState({
    full_name: '',
    email: '',
    phone_number: ''
  });
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // État pour l'actualisation automatique
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(30000); // 30 secondes par défaut
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // État pour la modal de fonctionnalité en développement
  const [showFeatureModal, setShowFeatureModal] = useState(false);
  const [featureName, setFeatureName] = useState<string>("");

  // Dans la fonction DashboardPage, ajouter ces états
  const [showReportOrderModal, setShowReportOrderModal] = useState(false);
  const [selectedOrderToReport, setSelectedOrderToReport] = useState<Order | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportDescription, setReportDescription] = useState("");

  // Function to load delivery person for an order
  const loadOrderDeliveryPerson = async (orderId: string) => {
    try {
      const response = await orderService.getOrderDeliveryPerson(orderId);
      if (response.success) {
        const deliveryPersonData = response.data;
        if (deliveryPersonData) {
          setOrderDeliveryPersons(prev => ({
            ...prev,
            [orderId]: deliveryPersonData
          }));
        }
        
        // Mettre à jour aussi la commande dans la liste
        setOrders(prev => prev.map(order => 
          order.id === orderId 
            ? { ...order, assignedDeliveryPerson: deliveryPersonData || undefined }
            : order
        ));
      }
    } catch (error) {
      console.error('Erreur lors de la récupération du livreur assigné:', error);
    }
  };

  // Fonction centralisée pour actualiser toutes les données importantes
  const refreshAllData = async () => {
    if (!user || !autoRefresh) return;

    try {
      console.log('🔄 Actualisation automatique des données (parallèle)...');

      const [ordersResponse, favoritesResponse, statsResponse, notificationsResponse, addressesResponse] = await Promise.all([
        orderService.getOrders(),
        wishlistService.getWishlist(),
        buyerService.getBuyerStats(),
        buyerService.getNotifications(),
        buyerService.getAddresses()
      ]);

      if (ordersResponse.success && ordersResponse.data?.orders) {
        const transformedOrders = await Promise.all(
          ordersResponse.data.orders.map(transformApiOrderToLocal)
        );
        setOrders(transformedOrders);

        // Limiter les requêtes de livreur aux 10 premières commandes et paralléliser
        await Promise.all(transformedOrders.slice(0, 10).map(o => loadOrderDeliveryPerson(o.id)));
      }

      if (favoritesResponse.success && favoritesResponse.data?.items) {
        setFavorites(favoritesResponse.data.items.map(transformApiWishlistItemToLocal));
      }

      // Load liked shops
      const likedShopsResponse = await wishlistService.getShopLikes();
      if (likedShopsResponse.success && likedShopsResponse.data?.shops) {
        setLikedShops(likedShopsResponse.data.shops);
      }

      if (statsResponse.success && statsResponse.data) {
        setBuyerStats(statsResponse.data);
      }

      if (notificationsResponse.success && notificationsResponse.data?.notifications) {
        setNotifications(notificationsResponse.data.notifications);
      }

      if (addressesResponse.success && addressesResponse.data) {
        setAddresses(addressesResponse.data);
      }

      setLastRefresh(new Date());
      console.log('✅ Actualisation terminée');
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'actualisation automatique:', error);
    }
  };

  // Function to get notification icon and style
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'order_delivered':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'order_shipped':
        return <TruckIcon className="h-5 w-5 text-blue-500" />;
      case 'profile_update':
        return <User className="h-5 w-5 text-purple-500" />;
      case 'email_change':
        return <Mail className="h-5 w-5 text-orange-500" />;
      case 'password_change':
        return <Lock className="h-5 w-5 text-red-500" />;
      case 'avatar_change':
        return <Camera className="h-5 w-5 text-pink-500" />;
      case 'phone_change':
        return <Phone className="h-5 w-5 text-indigo-500" />;
      case 'new_order':
        return <Package className="h-5 w-5 text-emerald-500" />;
      case 'new_user':
        return <User className="h-5 w-5 text-green-500" />;
      case 'removed_user':
        return <User className="h-5 w-5 text-red-500" />;
      case 'new_shop':
        return <Package className="h-5 w-5 text-blue-500" />;
      case 'removed_shop':
        return <Package className="h-5 w-5 text-red-500" />;
      case 'new_seller':
        return <User className="h-5 w-5 text-indigo-500" />;
      case 'removed_seller':
        return <User className="h-5 w-5 text-red-500" />;
      case 'promo':
        return <Gift className="h-5 w-5 text-yellow-500" />;
      case 'system':
        return <Settings className="h-5 w-5 text-gray-500" />;
      default:
        return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  const getNotificationBadgeColor = (type: string) => {
    switch (type) {
      case 'order_delivered':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'order_shipped':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'profile_update':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'email_change':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'password_change':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'avatar_change':
        return 'bg-pink-100 text-pink-800 border-pink-200';
      case 'phone_change':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'new_order':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'new_user':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'removed_user':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'new_shop':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'removed_shop':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'new_seller':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'removed_seller':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'promo':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'system':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getNotificationTypeLabel = (type: string) => {
    switch (type) {
      case 'order_delivered':
        return 'Commande livrée';
      case 'order_shipped':
        return 'Commande expédiée';
      case 'profile_update':
        return 'Profil';
      case 'email_change':
        return 'Email';
      case 'password_change':
        return 'Sécurité';
      case 'avatar_change':
        return 'Photo';
      case 'phone_change':
        return 'Téléphone';
      case 'new_order':
        return 'Nouvelle commande';
      case 'new_user':
        return 'Nouvel utilisateur';
      case 'removed_user':
        return 'Utilisateur supprimé';
      case 'new_shop':
        return 'Nouvelle boutique';
      case 'removed_shop':
        return 'Boutique supprimée';
      case 'new_seller':
        return 'Nouveau vendeur';
      case 'removed_seller':
        return 'Vendeur supprimé';
      case 'promo':
        return 'Promotions';
      case 'system':
        return 'Système';
      default:
        return 'Autre';
    }
  };

  // Fonction pour formater intelligemment les notifications
  const formatNotificationContent = (notification: Notification) => {
    // Si la notification a déjà un titre et message formatés, les utiliser
    if (notification.title && notification.message && 
        notification.title !== 'Notification' && 
        !notification.message.includes('{')) {
      return {
        title: notification.title,
        message: notification.message
      };
    }

    // Essayer de détecter le type depuis le message JSON si le type est corrompu
    let detectedType = notification.type;
    let messageData = null;

    // Si le message contient du JSON, essayer de le parser
    if (notification.message && notification.message.includes('{')) {
      try {
        messageData = JSON.parse(notification.message);
        // Détecter le type depuis les données JSON
        if (messageData.type) {
          detectedType = messageData.type;
        }
      } catch (error) {
        // Si le JSON est corrompu, essayer de récupérer des informations partielles
        console.warn('JSON corrompu détecté:', notification.message);
        
        // Extraire des informations partielles avec des regex
        const titleMatch = notification.message.match(/"title":"([^"]+)"/);
        const orderIdMatch = notification.message.match(/"orderId":(\d+)/);
        const shopNameMatch = notification.message.match(/"shopName":"([^"]+)"/);
        const sellerNameMatch = notification.message.match(/"sellerName":"([^"]+)"/);
        const userNameMatch = notification.message.match(/"userName":"([^"]+)"/);
        const userEmailMatch = notification.message.match(/"userEmail":"([^"]+)"/);
        const userRoleMatch = notification.message.match(/"userRole":"([^"]+)"/);
        const descriptionMatch = notification.message.match(/"description":"([^"]+)"/);
        const categoryMatch = notification.message.match(/"category":"([^"]+)"/);
        
        // Détecter le type depuis le texte corrompu
        const typeMatch = notification.message.match(/type[^"]*"([^"]+)"/);
        const detectedTypeFromText = typeMatch ? typeMatch[1] : null;
        
        if (orderIdMatch) {
          // C'est probablement une commande
          return {
            title: `🛒 Commande #${orderIdMatch[1]}`,
            message: `Nouvelle commande ${shopNameMatch ? `chez ${shopNameMatch[1]}` : ''}`
          };
        } else if (userNameMatch && userRoleMatch) {
          // C'est probablement un utilisateur
          const isNewUser = detectedTypeFromText?.includes('new') || notification.message.includes('new');
          const isRemovedUser = detectedTypeFromText?.includes('removed') || notification.message.includes('removed');
          
          if (isNewUser) {
            return {
              title: `👤 Nouvel utilisateur`,
              message: `${userNameMatch[1]} (${userRoleMatch[1]}) s'est inscrit${userEmailMatch ? ` • ${userEmailMatch[1]}` : ''}`
            };
          } else if (isRemovedUser) {
            return {
              title: `🗑️ Utilisateur supprimé`,
              message: `${userNameMatch[1]} (${userRoleMatch[1]}) a été supprimé`
            };
          } else {
            return {
              title: `👤 Utilisateur`,
              message: `${userNameMatch[1]} (${userRoleMatch[1]})${userEmailMatch ? ` • ${userEmailMatch[1]}` : ''}`
            };
          }
        } else if (shopNameMatch && sellerNameMatch) {
          // C'est probablement une boutique
          const isNewShop = detectedTypeFromText?.includes('new') || notification.message.includes('new');
          const isRemovedShop = detectedTypeFromText?.includes('removed') || notification.message.includes('removed');
          
          if (isNewShop) {
            return {
              title: `🏪 Nouvelle boutique`,
              message: `Boutique "${shopNameMatch[1]}" créée par ${sellerNameMatch[1]}${descriptionMatch ? ` • ${descriptionMatch[1]}` : ''}${categoryMatch ? ` • ${categoryMatch[1]}` : ''}`
            };
          } else if (isRemovedShop) {
            return {
              title: `🗑️ Boutique supprimée`,
              message: `Boutique "${shopNameMatch[1]}" de ${sellerNameMatch[1]} a été supprimée`
            };
          } else {
            return {
              title: `🏪 Boutique`,
              message: `Boutique "${shopNameMatch[1]}" par ${sellerNameMatch[1]}`
            };
          }
        } else if (titleMatch) {
          // Utiliser le titre extrait
          return {
            title: `🔔 ${titleMatch[1]}`,
            message: notification.message.length > 100 ? 
              notification.message.substring(0, 100) + '...' : 
              notification.message
          };
        }
      }
    }

    // Formater selon le type détecté
    switch (detectedType) {
      case 'new_order':
        try {
          const data = messageData || JSON.parse(notification.message);
          return {
            title: `🛒 Nouvelle commande #${data.orderId}`,
            message: `${data.buyerName} a passé une commande chez ${data.shopName} • Montant: ${data.total?.toLocaleString('fr-FR') || 'N/A'} FCFA`
          };
        } catch {
          return {
            title: '🛒 Nouvelle commande',
            message: notification.message || 'Une nouvelle commande a été passée'
          };
        }

      case 'order_delivered':
        return {
          title: '✅ Commande livrée',
          message: notification.message || 'Votre commande a été livrée avec succès'
        };

      case 'order_shipped':
        return {
          title: '🚚 Commande expédiée',
          message: notification.message || 'Votre commande a été expédiée'
        };

      case 'profile_update':
        return {
          title: '👤 Profil mis à jour',
          message: notification.message || 'Votre profil a été mis à jour'
        };

      case 'email_change':
        return {
          title: '📧 Email modifié',
          message: notification.message || 'Votre adresse email a été modifiée'
        };

      case 'password_change':
        return {
          title: '🔒 Mot de passe modifié',
          message: notification.message || 'Votre mot de passe a été modifié'
        };

      case 'avatar_change':
        return {
          title: '📷 Avatar modifié',
          message: notification.message || 'Votre photo de profil a été modifiée'
        };

      case 'phone_change':
        return {
          title: '📱 Téléphone modifié',
          message: notification.message || 'Votre numéro de téléphone a été modifié'
        };

      case 'new_user':
        try {
          const data = messageData || JSON.parse(notification.message);
          return {
            title: `👤 Nouvel utilisateur`,
            message: `${data.userName} (${data.userRole}) s'est inscrit${data.userEmail ? ` • ${data.userEmail}` : ''}`
          };
        } catch {
          return {
            title: '👤 Nouvel utilisateur',
            message: notification.message || 'Un nouvel utilisateur s\'est inscrit'
          };
        }

      case 'removed_user':
        try {
          const data = messageData || JSON.parse(notification.message);
          return {
            title: `🗑️ Utilisateur supprimé`,
            message: `${data.userName} (${data.userRole}) a été supprimé`
          };
        } catch {
          return {
            title: '🗑️ Utilisateur supprimé',
            message: notification.message || 'Un utilisateur a été supprimé'
          };
        }

      case 'new_shop':
        try {
          const data = messageData || JSON.parse(notification.message);
          return {
            title: `🏪 Nouvelle boutique`,
            message: `Boutique "${data.shopName}" créée par ${data.sellerName}${data.description ? ` • ${data.description}` : ''}${data.category ? ` • ${data.category}` : ''}`
          };
        } catch {
          return {
            title: '🏪 Nouvelle boutique',
            message: notification.message || 'Une nouvelle boutique a été créée'
          };
        }

      case 'removed_shop':
        try {
          const data = messageData || JSON.parse(notification.message);
          return {
            title: `🗑️ Boutique supprimée`,
            message: `Boutique "${data.shopName}" de ${data.sellerName} a été supprimée`
          };
        } catch {
          return {
            title: '🗑️ Boutique supprimée',
            message: notification.message || 'Une boutique a été supprimée'
          };
        }

      case 'new_seller':
        try {
          const data = messageData || JSON.parse(notification.message);
          return {
            title: `👨‍💼 Nouveau vendeur`,
            message: `${data.userName} (${data.userRole}) s'est inscrit${data.userEmail ? ` • ${data.userEmail}` : ''}`
          };
        } catch {
          return {
            title: '👨‍💼 Nouveau vendeur',
            message: notification.message || 'Un nouveau vendeur s\'est inscrit'
          };
        }

      case 'removed_seller':
        try {
          const data = messageData || JSON.parse(notification.message);
          return {
            title: `🗑️ Vendeur supprimé`,
            message: `${data.userName} (${data.userRole}) a été supprimé`
          };
        } catch {
          return {
            title: '🗑️ Vendeur supprimé',
            message: notification.message || 'Un vendeur a été supprimé'
          };
        }

      default:
        // Pour les notifications "Autre", essayer de formater intelligemment
        if (notification.message && notification.message.includes('{')) {
          try {
            const data = JSON.parse(notification.message);
            if (data.title) {
              return {
                title: `🔔 ${data.title}`,
                message: data.message || data.title
              };
            }
          } catch {
            // JSON corrompu, utiliser le message brut mais tronqué
            return {
              title: '🔔 Notification',
              message: notification.message.length > 150 ? 
                notification.message.substring(0, 150) + '...' : 
                notification.message
            };
          }
        }
        
        return {
          title: notification.title || '🔔 Notification',
          message: notification.message || 'Nouvelle notification'
        };
    }
  };

  // Filter and sort notifications based on selected filter, search, and sort option
  // Si pagination client, filtrer/trier toutes les notifications puis paginer
  // Si pagination serveur, filtrer/trier seulement la page actuelle
  const sourceNotifications = useClientPagination ? allNotifications : notifications;
  
  // Types de notifications administratives à exclure pour l'acheteur
  const adminNotificationTypes = [
    'new_order',
    'new_user',
    'removed_user',
    'new_shop',
    'removed_shop',
    'new_seller',
    'removed_seller'
  ];
  
  const filteredAndSortedNotifications = (sourceNotifications || [])
    .filter(notification => {
      // Exclure les notifications administratives pour l'acheteur
      if (adminNotificationTypes.includes(notification.type)) {
        return false;
      }
      
      // Filter by type
      let matchesFilter = true;
      if (notificationFilter === 'all') {
        matchesFilter = true;
      } else if (notificationFilter === 'orders') {
        matchesFilter = notification.type === 'order_delivered' || notification.type === 'order_shipped';
      } else if (notificationFilter === 'account') {
        matchesFilter = notification.type === 'profile_update' || notification.type === 'email_change' || 
                       notification.type === 'password_change' || notification.type === 'avatar_change' || 
                       notification.type === 'phone_change';
      } else {
        matchesFilter = notification.type === notificationFilter;
      }

      // Filter by read status
      let matchesReadFilter = true;
      if (notificationReadFilter === 'read') {
        matchesReadFilter = notification.read === true;
      } else if (notificationReadFilter === 'unread') {
        matchesReadFilter = notification.read === false;
      }

      // Filter by search term
      let matchesSearch = true;
      if (notificationSearch.trim()) {
        const searchLower = notificationSearch.toLowerCase();
        matchesSearch = 
          notification.title.toLowerCase().includes(searchLower) ||
          notification.message.toLowerCase().includes(searchLower) ||
          notification.type.toLowerCase().includes(searchLower);
      }

      return matchesFilter && matchesSearch && matchesReadFilter;
    })
    .sort((a, b) => {
      // Sort notifications
      switch (notificationSort) {
        case 'date-desc':
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        case 'date-asc':
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        case 'type':
          return a.type.localeCompare(b.type);
        case 'read':
          return (a.read === b.read) ? 0 : a.read ? 1 : -1;
        default:
          return 0;
      }
    });
  
  // Appliquer la pagination client après filtrage si nécessaire
  const filteredNotifications = useClientPagination 
    ? (() => {
        const startIndex = (notificationPage - 1) * notificationLimit;
        const endIndex = startIndex + notificationLimit;
        return filteredAndSortedNotifications.slice(startIndex, endIndex);
      })()
    : filteredAndSortedNotifications;
  
  // Calculer le nombre total de pages basé sur les résultats filtrés
  const filteredTotalPages = useClientPagination 
    ? Math.ceil(filteredAndSortedNotifications.length / notificationLimit)
    : notificationTotalPages;
  
  const filteredTotal = useClientPagination 
    ? filteredAndSortedNotifications.length
    : notificationTotal;

  // Function to cancel photo selection
  const handleCancelPhotoSelection = () => {
    setSelectedPhoto(null);
    setPhotoPreview(null);

    // Clear the file input
    const fileInput = document.getElementById('photo-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }

    toast.info('📸 Sélection annulée', {
      description: 'La photo sélectionnée a été supprimée',
      duration: 2000,
    });
  };

  // Function to remove current profile photo
  const handleRemoveProfilePhoto = async () => {
    if (!user) return;

    const confirmRemove = window.confirm('Êtes-vous sûr de vouloir supprimer votre photo de profil ?');
    if (!confirmRemove) return;

    setLoading(true);
    try {
      const response = await updateUserProfile({ avatar: null });

      if (response.success) {
        toast.success('🗑️ Photo supprimée', {
          description: 'Votre photo de profil a été supprimée',
          duration: 3000,
        });

        // Reset photo states
        setSelectedPhoto(null);
        setPhotoPreview(null);

        // Clear the file input
        const fileInput = document.getElementById('photo-upload') as HTMLInputElement;
        if (fileInput) {
          fileInput.value = '';
        }
      } else {
        toast.error('❌ Erreur', {
          description: 'Impossible de supprimer la photo',
          duration: 4000,
        });
      }
    } catch (error) {
      console.error('Error removing profile photo:', error);
      toast.error('❌ Erreur serveur', {
        description: 'Problème lors de la suppression',
        duration: 4000,
      });
    } finally {
      setLoading(false);
    }
  };
  const { logout, updateProfile: updateUserProfile } = useAuth();
  const { addToCart } = useCart();

  //add
  // Nouvel effet pour gérer le token Facebook dans l'URL
  useEffect(() => {
    const handleFacebookLogin = () => {
      // Lire le token dans l'URL
      const params = new URLSearchParams(window.location.search);
      const token = params.get("token");

      if (token) {
        try {
          const decoded: UserPayload = jwtDecode(token);

          // Mettre à jour le profil utilisateur avec les données Facebook
          setProfileData({
            full_name: decoded.full_name || '',
            email: decoded.email || '',
            phone_number: user?.phone_number || '' // Garder le téléphone existant si disponible
          });

          // Si l'utilisateur a une photo de profil via Facebook, mettre à jour l'état
          if (decoded.avatar) {
            setPhotoPreview(decoded.avatar);
          }

          // Stocker le token dans localStorage pour les requêtes API
          localStorage.setItem("authToken", token);

          // Nettoyer l'URL pour retirer le token
          window.history.replaceState({}, document.title, window.location.pathname);

          toast.success('🎉 Connexion Facebook réussie !', {
            description: `Bienvenue ${decoded.full_name}`,
            duration: 3000,
          });

        } catch (error) {
          console.error("Token Facebook invalide:", error);
          toast.error('❌ Erreur de connexion Facebook', {
            description: 'Le token est invalide',
            duration: 4000,
          });
        }
      }
    };

    handleFacebookLogin();
  }, []);


  // Load orders from API
  useEffect(() => {
    const loadOrders = async () => {
      setOrdersLoading(true);
      try {
        const response = await orderService.getOrders();
        if (response.success && response.data && response.data.orders) {
          // Transform API orders to local format (now async)
          const transformedOrders = await Promise.all(
            response.data.orders.map(transformApiOrderToLocal)
          );
          setOrders(transformedOrders);
          
          // Charger les informations des livreurs assignés (limité aux 10 premières) en parallèle
          await Promise.all(transformedOrders.slice(0, 10).map(order => loadOrderDeliveryPerson(order.id)));
        } else {
          // Show empty state if no orders
          setOrders([]);
        }
      } catch (error) {
        console.error('Error loading orders:', error);
        setOrders([]);
      } finally {
        setOrdersLoading(false);
      }
    };

    if (user) {
      loadOrders();
    } else {
      setOrders([]);
      setOrdersLoading(false);
    }
  }, [user]);

  // Load favorites from API with pagination
  useEffect(() => {
    const loadFavorites = async () => {
      setFavoritesLoading(true);
      try {
        const response = await wishlistService.getWishlist({
          page: favoritesPage,
          limit: favoritesLimit
        });
        if (response.success && response.data && response.data.items) {
          // Transform API wishlist items to local format
          const transformedFavorites = response.data.items.map(transformApiWishlistItemToLocal);
          setFavorites(transformedFavorites);

          // Set pagination info
          setFavoritesTotal(response.data.total || transformedFavorites.length);
          setFavoritesTotalPages(Math.ceil((response.data.total || transformedFavorites.length) / favoritesLimit));
        } else {
          // Show empty state if no favorites
          setFavorites([]);
          setFavoritesTotal(0);
          setFavoritesTotalPages(0);
        }
      } catch (error) {
        console.error('Error loading favorites:', error);
        setFavorites([]);
        setFavoritesTotal(0);
        setFavoritesTotalPages(0);
      } finally {
        setFavoritesLoading(false);
      }
    };

    if (user) {
      loadFavorites();
    } else {
      setFavorites([]);
      setFavoritesLoading(false);
      setFavoritesTotal(0);
      setFavoritesTotalPages(0);
    }
  }, [user, favoritesPage, favoritesLimit]);

  // Load liked shops with pagination
  useEffect(() => {
    const loadLikedShops = async () => {
      setLikedShopsLoading(true);
      try {
        const response = await wishlistService.getShopLikes({
          page: shopsPage,
          limit: shopsLimit
        });
        if (response.success && response.data?.shops) {
          setLikedShops(response.data.shops);

          // Set pagination info
          setShopsTotal(response.data.total || response.data.shops.length);
          setShopsTotalPages(Math.ceil((response.data.total || response.data.shops.length) / shopsLimit));
        } else {
          setLikedShops([]);
          setShopsTotal(0);
          setShopsTotalPages(0);
        }
      } catch (error) {
        console.error('Error loading liked shops:', error);
        setLikedShops([]);
        setShopsTotal(0);
        setShopsTotalPages(0);
      } finally {
        setLikedShopsLoading(false);
      }
    };

    if (user) {
      loadLikedShops();
    } else {
      setLikedShops([]);
      setLikedShopsLoading(false);
      setShopsTotal(0);
      setShopsTotalPages(0);
    }
  }, [user, shopsPage, shopsLimit]);

  // Initialize profile data when user changes
  useEffect(() => {
    if (user) {
      setProfileData({
        full_name: user.full_name || '',
        email: user.email || '',
        phone_number: user.phone_number || ''
      });
    }
  }, [user]);

  // Load buyer statistics
  useEffect(() => {
    const loadBuyerStats = async () => {
      setBuyerStatsLoading(true);
      try {
        const response = await buyerService.getBuyerStats();
        if (response.success && response.data) {
          setBuyerStats(response.data);
        }
      } catch (error) {
        console.error('Error loading buyer stats:', error);
      } finally {
        setBuyerStatsLoading(false);
      }
    };

    if (user) {
      loadBuyerStats();
    } else {
      setBuyerStats(null);
      setBuyerStatsLoading(false);
    }
  }, [user]);

  // Load addresses
  useEffect(() => {
    const loadAddresses = async () => {
      setAddressesLoading(true);
      try {
        const response = await buyerService.getAddresses();
        if (response.success && response.data) {
          setAddresses(response.data);
        }
      } catch (error) {
        console.error('Error loading addresses:', error);
        setAddresses([]);
      } finally {
        setAddressesLoading(false);
      }
    };

    if (user) {
      loadAddresses();
    } else {
      setAddresses([]);
      setAddressesLoading(false);
    }
  }, [user]);

  // Load notification preferences
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const response = await buyerService.getNotificationPreferences();
        if (response.success && response.data) {
          const prefs = response.data;
          setEmailNotifications(prefs.email_notifications ?? true);
          setSmsNotifications(prefs.sms_notifications ?? false);
          setNotificationPreferences({
            order_delivered: prefs.order_delivered ?? true,
            order_shipped: prefs.order_shipped ?? true,
            profile_update: prefs.profile_update ?? true,
            email_change: prefs.email_change ?? true,
            password_change: prefs.password_change ?? true,
            avatar_change: prefs.avatar_change ?? false,
            phone_change: prefs.phone_change ?? true,
            promo: prefs.promo ?? false,
            system: prefs.system ?? true
          });
        }
      } catch (error) {
        console.error('❌ Erreur lors du chargement des préférences:', error);
      }
    };

    if (user) {
      loadPreferences();
    }
  }, [user]);

  // Load notifications with pagination (charge une seule fois toutes les notifications)
  useEffect(() => {
    const loadNotifications = async () => {
      setNotificationsLoading(true);
      try {
        // Charger sans paramètres de pagination d'abord pour détecter le support
        const response = await buyerService.getNotifications({
          page: notificationPage,
          limit: notificationLimit
        });
        
        console.log('📦 Réponse API notifications:', response);
        
        if (response.success && response.data) {
          const data = response.data;
          
          let notifs: any[] = [];
          let total = 0;
          let totalPages = 0;
          let serverSupportsPagination = false;
          
          if (data.notifications) {
            notifs = data.notifications;
            
            // Détecter si le serveur supporte la pagination
            if (data.total !== undefined && data.totalPages !== undefined) {
              // Serveur supporte la pagination
              serverSupportsPagination = true;
              total = data.total;
              totalPages = data.totalPages;
              console.log('✅ API supporte la pagination côté serveur');
            } else {
              // Serveur ne supporte pas la pagination, on fait côté client
              serverSupportsPagination = false;
              setAllNotifications(notifs); // Stocker toutes les notifications
              total = notifs.length;
              totalPages = Math.ceil(total / notificationLimit);
              console.log('⚠️ API ne supporte pas la pagination, pagination côté client activée');
            }
          } else if (Array.isArray(data)) {
            // Si l'API retourne directement un tableau
            notifs = data;
            setAllNotifications(notifs);
            total = notifs.length;
            totalPages = Math.ceil(total / notificationLimit);
            serverSupportsPagination = false;
            console.log('⚠️ API retourne un tableau, pagination côté client activée');
          }
          
          setUseClientPagination(!serverSupportsPagination);
          
          console.log(`📊 Notifications chargées: ${notifs.length} sur ${total} au total, ${totalPages} pages`);
          
          if (!serverSupportsPagination) {
            // Pagination côté client : découper les notifications
            const startIndex = (notificationPage - 1) * notificationLimit;
            const endIndex = startIndex + notificationLimit;
            setNotifications(notifs.slice(startIndex, endIndex));
          } else {
            setNotifications(notifs);
          }
          
          setNotificationTotal(total);
          setNotificationTotalPages(totalPages);
        } else {
          setNotifications([]);
          setAllNotifications([]);
          setNotificationTotal(0);
          setNotificationTotalPages(0);
        }
      } catch (error) {
        console.error('❌ Erreur lors du chargement des notifications:', error);
        setNotifications([]);
        setAllNotifications([]);
        setNotificationTotal(0);
        setNotificationTotalPages(0);
      } finally {
        setNotificationsLoading(false);
      }
    };

    if (user) {
      loadNotifications();
    } else {
      setNotifications([]);
      setAllNotifications([]);
      setNotificationTotal(0);
      setNotificationTotalPages(0);
      setNotificationsLoading(false);
    }
  }, [user]); // Charger seulement au montage ou changement d'utilisateur

  // Appliquer la pagination côté client quand la page ou limite change
  useEffect(() => {
    if (useClientPagination && allNotifications.length > 0) {
      const startIndex = (notificationPage - 1) * notificationLimit;
      const endIndex = startIndex + notificationLimit;
      setNotifications(allNotifications.slice(startIndex, endIndex));
      
      const totalPages = Math.ceil(allNotifications.length / notificationLimit);
      setNotificationTotal(allNotifications.length);
      setNotificationTotalPages(totalPages);
      
      console.log(`📄 Pagination côté client: page ${notificationPage}, affichant ${startIndex}-${endIndex} sur ${allNotifications.length}`);
    }
  }, [notificationPage, notificationLimit, useClientPagination, allNotifications]);

  // Actualisation automatique des données (optimisée par onglet)
  useEffect(() => {
    if (!user || !autoRefresh) return;

    const interval = setInterval(() => {
      // Rafraîchir seulement les données de l'onglet actif pour optimiser les performances
      if (activeTab === 'notifications') {
        refreshNotificationsOnly();
      } else {
        refreshAllData();
      }
    }, refreshInterval);

    // Actualisation immédiate au montage si l'actualisation automatique est activée
    if (autoRefresh) {
      if (activeTab === 'notifications') {
        refreshNotificationsOnly();
      } else {
        refreshAllData();
      }
    }

    return () => {
      clearInterval(interval);
    };
  }, [user, autoRefresh, refreshInterval, activeTab, notificationPage, notificationLimit]);

  // Mise à jour du temps écoulé en temps réel
  useEffect(() => {
    if (!autoRefresh) return;

    const timeInterval = setInterval(() => {
      // Force un re-render pour mettre à jour l'affichage du temps
      setLastRefresh(prev => new Date(prev.getTime()));
    }, 1000);

    return () => {
      clearInterval(timeInterval);
    };
  }, [autoRefresh]);

  // Fonction pour actualiser manuellement
  const handleManualRefresh = async () => {
    setLoading(true);
    try {
      await refreshAllData();
      toast.success('🔄 Données actualisées', {
        description: 'Toutes les données ont été mises à jour',
        duration: 2000,
      });
    } catch (error) {
      toast.error('❌ Erreur d\'actualisation', {
        description: 'Impossible de mettre à jour les données',
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour changer l'intervalle d'actualisation
  const handleRefreshIntervalChange = (newInterval: number) => {
    setRefreshInterval(newInterval);
    toast.info('⏱️ Intervalle mis à jour', {
      description: `Actualisation toutes les ${newInterval / 1000} secondes`,
      duration: 2000,
    });
  };

  // Fonction pour sauvegarder les préférences de notification
  const handleSaveNotificationPreferences = async () => {
    try {
      setLoading(true);
      const preferences = {
        email_notifications: emailNotifications,
        sms_notifications: smsNotifications,
        order_delivered: notificationPreferences.order_delivered,
        order_shipped: notificationPreferences.order_shipped,
        profile_update: notificationPreferences.profile_update,
        email_change: notificationPreferences.email_change,
        password_change: notificationPreferences.password_change,
        avatar_change: notificationPreferences.avatar_change,
        phone_change: notificationPreferences.phone_change,
        promo: notificationPreferences.promo,
        system: notificationPreferences.system,
      };

      const response = await buyerService.updateNotificationPreferences(preferences);
      
      if (response.success) {
        toast.success('✅ Préférences sauvegardées', {
          description: 'Vos préférences de notification ont été mises à jour',
          duration: 3000,
        });
      } else {
        toast.error('❌ Erreur de sauvegarde', {
          description: response.error || 'Impossible de sauvegarder les préférences',
          duration: 4000,
        });
      }
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des préférences:', error);
      toast.error('❌ Erreur serveur', {
        description: 'Problème lors de la sauvegarde des préférences',
        duration: 4000,
      });
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour actualiser uniquement les notifications (optimisé)
  const refreshNotificationsOnly = async () => {
    try {
      const response = await buyerService.refreshNotifications({
        page: useClientPagination ? 1 : notificationPage, // Si pagination client, charger toutes
        limit: useClientPagination ? 1000 : notificationLimit // Limite élevée pour tout charger
      });
      
      if (response.success && response.data) {
        const data = response.data;
        
        let notifs: any[] = [];
        let total = 0;
        let totalPages = 0;
        
        if (data.notifications) {
          notifs = data.notifications;
          
          if (data.total !== undefined && data.totalPages !== undefined && !useClientPagination) {
            // Serveur supporte la pagination
            total = data.total;
            totalPages = data.totalPages;
          } else {
            // Pagination côté client
            setAllNotifications(notifs);
            total = notifs.length;
            totalPages = Math.ceil(total / notificationLimit);
            
            // Appliquer la pagination côté client
            const startIndex = (notificationPage - 1) * notificationLimit;
            const endIndex = startIndex + notificationLimit;
            notifs = notifs.slice(startIndex, endIndex);
          }
        } else if (Array.isArray(data)) {
          setAllNotifications(data);
          total = data.length;
          totalPages = Math.ceil(total / notificationLimit);
          
          const startIndex = (notificationPage - 1) * notificationLimit;
          const endIndex = startIndex + notificationLimit;
          notifs = data.slice(startIndex, endIndex);
        }
        
        setNotifications(notifs || []);
        setNotificationTotal(total);
        setNotificationTotalPages(totalPages);
        setLastRefresh(new Date());
      }
    } catch (error) {
      console.error('❌ Erreur lors de l\'actualisation des notifications:', error);
    }
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      console.log('❌ Invalid file type:', file.type);
      toast.error('❌ Format non supporté', {
        description: 'Veuillez sélectionner un fichier image (JPG, PNG, GIF, etc.)',
        duration: 4000,
      });
      return;
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast.error('📁 Fichier trop volumineux', {
        description: `La taille maximale autorisée est de ${Math.round(maxSize / 1024 / 1024)}MB`,
        duration: 4000,
      });
      return;
    }

    // Validate minimum size (too small images might be problematic)
    if (file.size < 1024) { // 1KB minimum
      toast.error('📷 Image trop petite', {
        description: 'Veuillez sélectionner une image de meilleure qualité',
        duration: 4000,
      });
      return;
    }

    setSelectedPhoto(file);

    // Create preview with loading state
    const reader = new FileReader();
    reader.onloadstart = () => {
      // Could add loading state here if needed
    };

    reader.onload = (e) => {
      const result = e.target?.result as string;
      setPhotoPreview(result);

      toast.success('📸 Photo sélectionnée', {
        description: `${file.name} (${Math.round(file.size / 1024)}KB)`,
        duration: 3000,
      });
    };

    reader.onerror = () => {
      toast.error('❌ Erreur de lecture', {
        description: 'Impossible de lire le fichier sélectionné',
        duration: 4000,
      });
    };

    reader.readAsDataURL(file);
  };

  const handleProfileUpdate = async () => {
    if (!user) {
      toast.error('❌ Erreur', {
        description: 'Utilisateur non connecté',
        duration: 4000,
      });
      return;
    }

    setLoading(true);

    try {
      let photoUrl = user.avatar;
      let hasPhotoUpload = false;

      // Upload photo if selected
      if (selectedPhoto) {
        hasPhotoUpload = true;
        toast.info('📤 Téléchargement de la photo...', {
          description: 'Veuillez patienter pendant le téléchargement',
          duration: 2000,
        });

        try {
          const uploadResponse = await authService.uploadProfilePhoto(selectedPhoto);

          if (uploadResponse.success && uploadResponse.data) {
            photoUrl = uploadResponse.data.photoUrl;
            toast.success('✅ Photo téléchargée', {
              description: 'Votre nouvelle photo a été sauvegardée',
              duration: 2000,
            });
          } else {
            toast.error('❌ Échec du téléchargement', {
              description: uploadResponse.error || 'Erreur lors du téléchargement de la photo',
              duration: 4000,
            });
            setLoading(false);
            return;
          }
        } catch (uploadError: any) {
          toast.error('❌ Erreur de téléchargement', {
            description: 'Impossible de télécharger la photo. Réessayez.',
            duration: 4000,
          });
          setLoading(false);
          return;
        }
      }

      // Check if there are any changes to update
      const hasProfileChanges =
        profileData.full_name !== user.full_name ||
        profileData.email !== user.email ||
        profileData.phone_number !== user.phone_number ||
        (selectedPhoto && photoUrl); // Always update if photo was uploaded

      if (!hasProfileChanges) {
        toast.info('ℹ️ Aucune modification', {
          description: 'Vos informations sont déjà à jour',
          duration: 3000,
        });
        setLoading(false);
        return;
      }

      // Update profile with new data including photo URL
      const updateData = {
        ...profileData,
        ...(selectedPhoto && photoUrl && { avatar: photoUrl }) // Always include avatar if photo was uploaded
      };

      console.log('📤 Update data:', updateData);
      console.log('📸 Photo URL:', photoUrl);
      console.log('📸 Selected photo:', selectedPhoto);

      toast.info('🔄 Mise à jour en cours...', {
        description: 'Sauvegarde de vos modifications',
        duration: 2000,
      });

      const response = await updateUserProfile(updateData);

      if (response.success) {
        console.log('✅ Profile update successful, response:', response);

        // Success message based on what was updated
        const updateType = hasPhotoUpload ? 'photo et informations' : 'informations';
        toast.success('🎉 Profil mis à jour !', {
          description: `Vos ${updateType} ont été sauvegardées avec succès`,
          duration: 4000,
        });

        // Reset photo states
        setSelectedPhoto(null);
        setPhotoPreview(null);

        // Update profile data state to reflect changes
        if ((response as any).user) {
          console.log('👤 Updating profile data with:', (response as any).user);
          setProfileData({
            full_name: (response as any).user.full_name || '',
            email: (response as any).user.email || '',
            phone_number: (response as any).user.phone_number || ''
          });
        } else {
          // Fallback: update with current user data if no user object returned
          console.log('👤 No user object returned, using current user data');
          setProfileData({
            full_name: user.full_name || '',
            email: user.email || '',
            phone_number: user.phone_number || ''
          });
        }

        // Clear the file input
        const fileInput = document.getElementById('photo-upload') as HTMLInputElement;
        if (fileInput) {
          fileInput.value = '';
        }

        // Force refresh user data to ensure avatar is updated
        if (hasPhotoUpload) {
          // Special message for OAuth photo replacement
          const wasOAuthPhoto = user.avatar && user.avatar.startsWith('http');
          const successMessage = wasOAuthPhoto
            ? '📸 Photo OAuth remplacée ! Votre photo personnalisée est maintenant visible'
            : '📸 Photo mise à jour ! Votre nouvelle photo de profil est maintenant visible';

          toast.success('Photo de profil mise à jour !', {
            description: successMessage,
            duration: 4000,
          });

          console.log('🔄 Reloading page to show updated avatar...');
          // Small delay to show the success message before refresh
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        }

      } else {
        toast.error('❌ Échec de la mise à jour', {
          description: 'Une erreur est survenue lors de la mise à jour du profil',
          duration: 4000,
        });
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('❌ Erreur serveur', {
        description: 'Problème de connexion. Veuillez réessayer.',
        duration: 4000,
      });
    } finally {
      setLoading(false);
    }
  };

  const getUserInitials = (name: string | undefined | null) => {
    if (!name || typeof name !== 'string') {
      return 'U';
    }
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'En cours': return 'bg-yellow-500';
      case 'Livré': return 'bg-green-500';
      case 'Annulé': return 'bg-red-500';
      case 'En préparation': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getTrackingProgress = (steps: TrackingStep[]) => {
    const completedSteps = steps.filter(step => step.completed).length;
    return (completedSteps / steps.length) * 100;
  };

  const toggleOrderDetails = (orderId: string) => {
    const newExpanded = new Set(expandedOrders);
    if (newExpanded.has(orderId)) {
      newExpanded.delete(orderId);
    } else {
      newExpanded.add(orderId);
    }
    setExpandedOrders(newExpanded);
  };

  const handleShowCashPayment = (order: Order) => {
    setSelectedOrderForPayment(order);
    setShowCashPaymentModal(true);
  };

  const handleAddFavoriteToCart = (item: any) => {
    const product = {
      id: item.id,
      name: item.name,
      price: typeof item.price === 'number' ? item.price.toString() : item.price,
      image: item.image,
      boutique: item.boutique || item.shop_name || '',
      quantity: 1,
      stock: item.stock || 0
    };

    addToCart(product);

    toast.success(`${item.name} ajouté au panier`, {
      description: `Chez ${product.boutique} • ${product.price}`,
      duration: 2000,
    });
  };

  const handleRemoveFromWishlist = async (productId: number) => {
    try {
      const response = await wishlistService.removeFromWishlist(productId);
      if (response.success) {
        setFavorites(prev => prev.filter(item => item.id !== productId));
        setFavoritesTotal(prev => Math.max(0, prev - 1));
        toast.success('Produit retiré des favoris');
      } else {
        toast.error('Erreur lors de la suppression');
      }
    } catch (error) {
      console.error('Error removing from wishlist:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleRemoveShopLike = async (shopId: number) => {
    try {
      const response = await wishlistService.removeShopLike(shopId);
      if (response.success) {
        setLikedShops(prev => prev.filter(shop => shop.id !== shopId));
        setShopsTotal(prev => Math.max(0, prev - 1));
        toast.success('Boutique retirée des likes');
      } else {
        toast.error('Erreur lors de la suppression');
      }
    } catch (error) {
      console.error('Error removing shop like:', error);
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await buyerService.markNotificationRead(id);
      // Update local state
      setNotifications(prev =>
        prev.map(notif =>
          notif.id === id ? { ...notif, read: true } : notif
        )
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
      if (unreadIds.length === 0) return;

      // Marquer toutes comme lues en parallèle
      await Promise.all(unreadIds.map(id => buyerService.markNotificationRead(id)));
      
      // Update local state
      setNotifications(prev =>
        prev.map(notif => ({ ...notif, read: true }))
      );
      
      toast.success(`${unreadIds.length} notification(s) marquée(s) comme lue(s)`);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      toast.error('Erreur lors du marquage des notifications');
    }
  };

  const handleViewOrderFromNotification = (notification: Notification) => {
    // Extraire l'ID de commande du message ou du titre
    const orderIdMatch = notification.message.match(/commande\s*#?(\d+)/i) || 
                        notification.title.match(/commande\s*#?(\d+)/i);
    
    if (orderIdMatch) {
      const orderId = orderIdMatch[1];
      // Basculer vers l'onglet commandes et filtrer par cette commande
      setActiveTab('orders');
      setSearchTerm(orderId);
      toast.info(`Recherche de la commande #${orderId}`);
    } else {
      // Si on ne peut pas extraire l'ID, basculer vers les commandes
      setActiveTab('orders');
      toast.info('Basculé vers les commandes');
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    try {
      const response = await buyerService.deleteNotification(notificationId);
      if (response.success) {
        // Update local state
        setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
        toast.success('Notification supprimée');
      } else {
        toast.error(response.error || 'Erreur lors de la suppression');
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      toast.error('Erreur lors de la suppression de la notification');
    }
  };

  const handleDeleteAllNotifications = async () => {
    try {
      const response = await buyerService.deleteAllNotifications();
      if (response.success) {
        // Update local state
        setNotifications([]);
        toast.success('Toutes les notifications ont été supprimées');
      } else {
        toast.error(response.error || 'Erreur lors de la suppression');
      }
    } catch (error) {
      console.error('Error deleting all notifications:', error);
      toast.error('Erreur lors de la suppression des notifications');
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    try {
      const response = await buyerService.setDefaultAddress(id);
      if (response.success) {
        // Update local state - set all addresses to not default, then set the selected one as default
        setAddresses(prev =>
          prev.map(addr => ({
            ...addr,
            is_default: addr.id === id
          }))
        );
        toast.success("Adresse définie comme adresse par défaut");
      } else {
        toast.error(response.error || 'Erreur lors de la définition de l\'adresse par défaut');
      }
    } catch (error) {
      console.error('Error setting default address:', error);
      toast.error("Erreur lors de la définition de l'adresse par défaut");
    }
  };

  const handleShowFeatureModal = (feature: string) => {
    setFeatureName(feature);
    setShowFeatureModal(true);
  };

  // Fonction pour exporter la facture en PDF
  const handleExportInvoice = (order: Order) => {
    try {
      // Récupérer les informations de l'utilisateur
      const token = localStorage.getItem('token');
      let customerName = 'Client';
      let customerEmail = '';
      let customerPhone = '';

      if (token) {
        try {
          const decoded: any = jwtDecode(token);
          customerName = decoded.name || decoded.username || 'Client';
          customerEmail = decoded.email || '';
          customerPhone = decoded.phone || '';
        } catch (error) {
          console.error('Erreur lors du décodage du token:', error);
        }
      }

      // Convertir la commande au format ExportableOrder
      const exportableOrder: ExportableOrder = {
        id: order.id,
        customerName: customerName,
        customerEmail: customerEmail,
        customerPhone: customerPhone,
        status: order.status,
        totalAmount: order.total,
        orderDate: order.date,
        deliveryAddress: order.deliveryAddress,
        storeName: order.items.length > 0 ? order.items[0].boutique : 'SOMBANGO',
        items: order.items.map(item => ({
          id: item.id,
          productName: item.name,
          quantity: item.quantity,
          price: item.price,
          total: `${(parseFloat(item.price.replace(/[^\d]/g, '')) * item.quantity).toLocaleString('fr-FR')} F CFA`
        }))
      };

      // Exporter la facture
      exportInvoicePdf(exportableOrder, `facture-${order.id}.pdf`, PLATFORM_CONFIG);
      toast.success('Facture téléchargée avec succès !');
    } catch (error) {
      console.error('Erreur lors de l\'export de la facture:', error);
      toast.error('Erreur lors de la génération de la facture');
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    // Vérifier si la commande peut être annulée
    const order = orders.find(o => o.id === orderId);
    if (!order) {
      toast.error('Commande non trouvée');
      return;
    }

    // Vérifier si la commande a déjà été assignée à un livreur
    if (order.assignedDeliveryPerson) {
      toast.error('Impossible d\'annuler cette commande car elle a déjà été assignée à un livreur');
      return;
    }

    // Vérifier le statut de la commande
    if (order.status === 'Livré' || order.status === 'Annulé') {
      toast.error('Cette commande ne peut plus être annulée');
      return;
    }

    // Confirmer l'annulation
    const confirmCancel = window.confirm(
      `Êtes-vous sûr de vouloir annuler la commande ${orderId} ? Cette action est irréversible.`
    );

    if (!confirmCancel) return;

    try {
      setLoading(true);

      // Appeler l'API pour annuler la commande
      const response = await orderService.cancelOrder(orderId);

      if (response.success) {
        // Mettre à jour l'état local
        setOrders(prev => prev.map(o =>
          o.id === orderId
            ? { ...o, status: 'Annulé' as const }
            : o
        ));

        toast.success('Commande annulée avec succès');

        // Envoyer une notification à l'admin via WebSocket
        try {
          // Créer un événement personnalisé pour notifier l'admin
          const notificationEvent = new CustomEvent('buyer-order-cancelled', {
            detail: {
              orderId,
              buyerName: user?.full_name || 'Utilisateur inconnu',
              products: order.items.map(item => item.name).join(', '),
              total: order.total
            }
          });
          window.dispatchEvent(notificationEvent);
        } catch (notificationError) {
          console.error('Erreur lors de l\'envoi de la notification:', notificationError);
          // Ne pas afficher d'erreur à l'utilisateur pour les notifications
        }

      } else {
        toast.error(response.error || 'Erreur lors de l\'annulation de la commande');
      }
    } catch (error) {
      console.error('Erreur lors de l\'annulation:', error);
      toast.error('Erreur lors de l\'annulation de la commande');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (addresses.find(addr => addr.id === id)?.is_default) {
      toast.error("Impossible de supprimer l'adresse par défaut");
      return;
    }
    try {
      await buyerService.deleteAddress(id);
      // Update local state
      setAddresses(prev => prev.filter(addr => addr.id !== id));
      toast.success("Adresse supprimée");
    } catch (error) {
      console.error('Error deleting address:', error);
      toast.error("Erreur lors de la suppression de l'adresse");
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.id.toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.items && order.items.some(item => item.name.toLowerCase().includes(searchTerm.toLowerCase())));
    const matchesFilter = orderFilter === "all" || order.status === orderFilter;
    return matchesSearch && matchesFilter;
  });

  const unreadNotifications = (notifications || []).filter(n => !n.read).length;

  const handleReportOrder = (order: Order) => {
    setSelectedOrderToReport(order);
    setShowReportOrderModal(true);
  };

  const handleReportSubmit = async () => {
    if (!reportReason || !reportDescription || !selectedOrderToReport) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    try {
      // Récupérer le token d'authentification
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }

      if (!token) {
        toast.error('Authentification requise');
        return;
      }

      // Envoyer le signalement à l'API
      const response = await fetch('http://localhost:4000/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          target_id: selectedOrderToReport.id,
          target_type: 'order',
          reporter_role: 'buyer',
          reason: reportReason,
          description: reportDescription,
          order_id: selectedOrderToReport.id // Ajouter l'ID de la commande pour que l'admin puisse voir les détails
        })
      });

      if (response.ok) {
        toast.success(`Signalement envoyé pour la commande #${selectedOrderToReport.id}`);
        setShowReportOrderModal(false);
        setReportReason("");
        setReportDescription("");
        setSelectedOrderToReport(null);
      } else {
        const error = await response.json();
        toast.error(error.message || "Erreur lors de l'envoi du signalement");
      }
    } catch (error) {
      console.error('Error submitting report:', error);
      toast.error("Erreur lors de l'envoi du signalement");
    }
  };

  // Définir les motifs de signalement
  const reportReasons = [
    "Produit non conforme",
    "Problème de livraison",
    "Qualité insatisfaisante", 
    "Retard de livraison",
    "Erreur de commande",
    "Problème de paiement",
    "Autre"
  ];

  if (!user) {
    return (
      <div className="min-h-screen bg-somba-light flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-somba-primary mb-4">Accès restreint</h2>
          <p className="text-gray-600 mb-6">Veuillez vous connecter pour accéder à votre dashboard.</p>
          <Button
            onClick={() => window.location.href = '/login'}
            className="bg-somba-accent hover:bg-somba-accent/90"
          >
            Se connecter
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-somba-light">
      <div className="container mx-auto px-4 py-8">
        {/* Header amélioré */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-6 lg:mb-0">
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-3xl font-bold text-somba-primary">Tableau de bord</h1>
                {autoRefresh && (
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <Activity className="h-4 w-4 text-green-500" />
                    <span>Actualisation automatique</span>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  </div>
                )}
              </div>
              <p className="text-gray-600">Gérez votre compte et suivez vos activités</p>
              {autoRefresh && (
                <p className="text-xs text-gray-500 mt-1">
                  Dernière mise à jour: {lastRefresh.toLocaleTimeString('fr-FR')} 
                  (il y a {Math.floor((new Date().getTime() - lastRefresh.getTime()) / 1000)}s)
                </p>
              )}
            </div>
            <div className="flex items-center space-x-4">
              {/* Notifications */}
              <div className="relative">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-somba-primary text-somba-primary hover:bg-somba-light"
                  onClick={() => setActiveTab('notifications')}
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotifications > 0 && (
                    <Badge className="absolute -top-2 -right-2 bg-red-500 text-white text-xs min-w-5 h-5 rounded-full p-0 flex items-center justify-center">
                      {unreadNotifications}
                    </Badge>
                  )}
                </Button>
              </div>

              {/* Profil utilisateur */}
              <div className="flex items-center space-x-4 p-4 bg-white rounded-xl shadow-sm border border-somba-primary/10">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={photoPreview || user.avatar} alt={user.full_name} />
                  <AvatarFallback className="bg-somba-accent text-white">
                    {getUserInitials(user.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h3 className="font-semibold text-somba-primary">{user.full_name}</h3>
                  <p className="text-sm text-gray-500">{user.email}</p>
                  <div className="flex items-center space-x-2 mt-1">
                    <Badge variant="outline" className="border-green-600 text-green-600 text-xs">
                      <Activity className="h-2 w-2 mr-1" />
                      Actif
                    </Badge>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <div className="relative">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleManualRefresh}
                      disabled={loading}
                      className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Activity className="h-4 w-4" />
                      )}
                    </Button>
                    {autoRefresh && (
                      <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2">
                        <div className="flex items-center space-x-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full border border-green-200">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                          <span>Auto</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      logout();
                      window.location.href = '/';
                    }}
                    className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                  >
                    Déconnexion
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Notification en cours - Affiché uniquement quand le livreur récupère la commande */}
        {orders.some(order => order.status === 'En cours' && order.originalStatus === 'shipped') && (
          <div className="mb-8">
            <Card className="border-somba-accent/20 bg-gradient-to-r from-somba-accent/5 to-somba-accent/10">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-somba-accent/20 rounded-full">
                    <Truck className="h-6 w-6 text-somba-accent" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-somba-primary mb-1">🚛 Livraison en cours</h4>
                    <p className="text-sm text-gray-600">
                      {orders.find(order => order.status === 'En cours' && order.originalStatus === 'shipped')?.estimatedDelivery || 'Le livreur a récupéré votre commande et est en route'}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    className="border-somba-accent text-somba-accent hover:bg-somba-accent hover:text-white"
                    onClick={() => setActiveTab('orders')}
                  >
                    Suivre la livraison
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Stats Cards améliorées */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
          <Card
            className="border-somba-primary/10 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => setActiveTab('orders')}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Commandes passées</p>
                  <p className="text-3xl font-bold text-somba-primary">
                    {buyerStatsLoading ? '...' : (buyerStats?.totalOrders || 0)}
                  </p>
                  <p className="text-xs text-green-600 flex items-center mt-1">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    {(buyerStats?.totalOrders || 0) > 0 ? 'Commandes actives' : 'Aucune commande'}
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-somba-accent/20 to-somba-accent/10 rounded-full">
                  <Package className="h-6 w-6 text-somba-accent" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-somba-accent to-somba-accent/50"></div>
            </CardContent>
          </Card>

          <Card
            className="border-somba-primary/10 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => setActiveTab('overview')}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Articles favoris</p>
                  <p className="text-3xl font-bold text-somba-primary">
                    {favoritesLoading ? '...' : (buyerStats?.favoritesCount || 0)}
                  </p>
                  <p className="text-xs text-blue-600 flex items-center mt-1">
                    <Heart className="h-3 w-3 mr-1" />
                    {(buyerStats?.favoritesCount || 0) > 0 ? 'Articles sauvegardés' : 'Aucun favori'}
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-red-500/20 to-red-500/10 rounded-full">
                  <Heart className="h-6 w-6 text-red-500" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 to-red-500/50"></div>
            </CardContent>
          </Card>

          <Card className="border-somba-primary/10 overflow-hidden relative">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Points fidélité</p>
                  <p className="text-3xl font-bold text-somba-primary">
                    {buyerStatsLoading ? '...' : (buyerStats?.loyaltyPoints || 0)}
                  </p>
                  <p className="text-xs text-somba-accent flex items-center mt-1">
                    <Gift className="h-3 w-3 mr-1" />
                    {(buyerStats?.loyaltyPoints || 0) >= 150 ? 'Éligible au cadeau' : `${150 - (buyerStats?.loyaltyPoints || 0)} pour cadeau`}
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-yellow-500/20 to-yellow-500/10 rounded-full">
                  <Award className="h-6 w-6 text-yellow-500" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-yellow-500 to-yellow-500/50"></div>
            </CardContent>
          </Card>

          <Card className="border-somba-primary/10 overflow-hidden relative">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total dépensé</p>
                  <p className="text-3xl font-bold text-somba-primary">
                    {buyerStatsLoading ? '...' : `${(buyerStats?.totalSpent || 0).toLocaleString()}`}
                  </p>
                  <p className="text-xs text-gray-500 flex items-center mt-1">
                    <Activity className="h-3 w-3 mr-1" />
                    F CFA
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-green-500/20 to-green-500/10 rounded-full">
                  <CreditCard className="h-6 w-6 text-green-500" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-green-500 to-green-500/50"></div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs Navigation améliorée */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="flex w-full bg-white border border-somba-primary/10 mb-8 p-1 rounded-lg">
            <TabsTrigger
              value="overview"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              Vue d'ensemble
            </TabsTrigger>
            <TabsTrigger
              value="orders"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              Commandes
            </TabsTrigger>
            <TabsTrigger
              value="deliveries"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              Livraisons
            </TabsTrigger>
            <TabsTrigger
              value="addresses"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              Adresses
            </TabsTrigger>
            <TabsTrigger
              value="notifications"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              Notifications
              {unreadNotifications > 0 && (
                <Badge className="ml-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                  {unreadNotifications}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="settings"
              className="flex-1 data-[state=active]:bg-somba-accent data-[state=active]:text-white rounded-md"
            >
              Paramètres
            </TabsTrigger>
          </TabsList>

          {/* Vue d'ensemble */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Commandes récentes avec détails */}
              <Card className="border-somba-primary/10">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-somba-primary">Vos commandes récentes</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-somba-accent hover:bg-somba-light"
                      onClick={() => setActiveTab('orders')}
                    >
                      Voir tout <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {orders.slice(0, 2).map((order) => (
                      <div key={order.id} className="border border-somba-primary/10 rounded-lg overflow-hidden">
                        <div
                          className="flex items-center justify-between p-4 bg-somba-light cursor-pointer hover:bg-somba-gray transition-colors"
                          onClick={() => toggleOrderDetails(order.id)}
                        >
                          <div className="flex items-center space-x-4">
                            <div className="p-2 bg-white rounded-lg">
                              <Package className="h-5 w-5 text-somba-accent" />
                            </div>
                            <div>
                              <p className="font-medium text-somba-primary">Commande #{order.id}</p>
                              <p className="text-sm text-gray-500">{order.date}</p>
                              {order.estimatedDelivery && order.status === 'En cours' && (
                                <p className="text-xs text-somba-accent font-medium">{order.estimatedDelivery}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-somba-primary">{order.total}</p>
                            <Badge className={`${getStatusColor(order.status)} text-white`}>
                              {order.originalStatus ? getStatusDescription(order.originalStatus) : order.status}
                            </Badge>
                            <div className="flex items-center mt-1">
                              {expandedOrders.has(order.id) ? (
                                <ChevronDown className="h-4 w-4 text-gray-400" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-gray-400" />
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Détails de la commande */}
                        {expandedOrders.has(order.id) && (
                          <div className="p-4 bg-white border-t border-somba-primary/10">
                            <div className="space-y-4">
                              {/* Articles commandés */}
                              <div>
                                <h5 className="font-medium text-somba-primary mb-3">Articles commandés</h5>
                                <div className="space-y-3">
                                  {order.items.map((item) => (
                                    <div key={item.id} className="flex items-center space-x-3">
                                      <div className="w-12 h-12 rounded-lg overflow-hidden">
                                        <ImageWithFallback
                                          src={item.image}
                                          alt={item.name}
                                          className="w-full h-full object-cover"
                                        />
                                      </div>
                                      <div className="flex-1">
                                        <p className="font-medium text-sm text-somba-primary">{item.name}</p>
                                        <p className="text-xs text-gray-500">{item.boutique}</p>
                                        <div className="flex items-center space-x-2 text-xs text-gray-600">
                                          {item.size && <span>Taille: {item.size}</span>}
                                          {item.color && <span>Couleur: {item.color}</span>}
                                          <span>Qty: {item.quantity}</span>
                                        </div>
                                      </div>
                                      <div className="text-right">
                                        <p className="font-semibold text-sm text-somba-accent">{item.price}</p>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => handleAddFavoriteToCart(item)}
                                          className="mt-1 text-xs h-6 px-2 border-somba-accent text-somba-accent hover:bg-somba-accent hover:text-white"
                                        >
                                          Racheter
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Informations livraison */}
                              <div className="flex items-center justify-between pt-3 border-t border-somba-primary/10">
                                <div className="flex items-center space-x-2 text-sm text-gray-600">
                                  <MapPin className="h-4 w-4 text-somba-accent" />
                                  <span className="truncate max-w-48">{order.deliveryAddress}</span>
                                </div>
                                <div className="text-sm text-gray-600">
                                  {order.paymentMethod}
                                </div>
                              </div>

                              {/* Récapitulatif prix */}
                              <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                                <h6 className="font-medium text-somba-primary mb-2">Récapitulatif</h6>
                                <div className="text-sm space-y-1">
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Sous-total produits:</span>
                                    <span className="font-medium text-gray-900">{(order.subtotal || 0).toLocaleString('fr-FR')} F CFA</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Commission de livraison:</span>
                                    <span className="font-medium text-orange-600">{(order.deliveryCommission || 0).toLocaleString('fr-FR')} F CFA</span>
                                  </div>
                                  <div className="flex justify-between pt-1 border-t border-gray-200">
                                    <span className="text-gray-900 font-semibold">Montant total:</span>
                                    <span className="font-semibold text-gray-900">{order.total}</span>
                                  </div>
                                </div>
                              </div>

                              {/* Boutons d'action */}
                              <div className="flex justify-end space-x-3 pt-4 border-t border-somba-primary/10">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400"
                                  onClick={() => handleReportOrder(order)}
                                >
                                  <AlertTriangle className="h-4 w-4 mr-2" />
                                  Signaler
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Articles favoris */}
              <Card className="border-somba-primary/10">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-somba-primary flex items-center">
                      <Heart className="h-5 w-5 mr-2 text-red-500" />
                      Vos favoris
                    </CardTitle>
                    <div className="flex items-center space-x-3">
                      <Badge className="bg-somba-accent text-white">
                        {favorites.length} articles
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-somba-accent hover:bg-somba-light"
                        onClick={() => setActiveTab('favorites')}
                      >
                        Voir tout <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {favoritesLoading ? (
                      <div className="space-y-4">
                        {[...Array(3)].map((_, index) => (
                          <div key={index} className="animate-pulse">
                            <div className="bg-gray-200 h-16 rounded-lg"></div>
                          </div>
                        ))}
                      </div>
                    ) : favorites.length === 0 ? (
                      <div className="text-center py-8">
                        <Heart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">Aucun article favori</p>
                      </div>
                    ) : (
                      favorites.slice(0, 3).map((item) => (
                        <div key={item.id} className="flex items-center space-x-4 p-3 border border-somba-primary/10 rounded-lg hover:bg-somba-light transition-colors">
                          <div className="w-16 h-16 rounded-lg overflow-hidden">
                            <ImageWithFallback
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium text-somba-primary text-sm">{item.name}</h4>
                            <p className="text-xs text-gray-500">{item.boutique}</p>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                {item.category}
                              </Badge>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex flex-col space-y-1">
                              <span className="font-semibold text-somba-accent text-sm">{item.price}</span>
                            </div>
                            <div className="flex space-x-1 mt-2">
                              <Button
                                size="sm"
                                className="bg-somba-accent hover:bg-somba-accent/90 flex-1"
                                onClick={() => handleAddFavoriteToCart(item)}
                              >
                                Ajouter
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                                onClick={() => handleRemoveFromWishlist(item.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  {favorites.length > 3 && (
                    <div className="text-center mt-4">
                      <p className="text-sm text-gray-500">
                        Et {favorites.length - 3} autres articles favoris
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Onglet Commandes */}
          <TabsContent value="orders" className="space-y-6">
            <Card className="border-somba-primary/10">
              <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
                  <CardTitle className="text-somba-primary">Mes commandes</CardTitle>
                  <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        type="text"
                        placeholder="Rechercher une commande..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 w-full sm:w-64"
                      />
                    </div>
                    <Select value={orderFilter} onValueChange={setOrderFilter}>
                      <SelectTrigger className="w-full sm:w-40">
                        <SelectValue placeholder="Filtrer" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Toutes</SelectItem>
                        <SelectItem value="En cours">En cours</SelectItem>
                        <SelectItem value="Livré">Livrées</SelectItem>
                        <SelectItem value="Annulé">Annulées</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {ordersLoading ? (
                    <div className="space-y-4">
                      {[...Array(3)].map((_, index) => (
                        <div key={index} className="animate-pulse">
                          <div className="bg-gray-200 h-32 rounded-lg"></div>
                        </div>
                      ))}
                    </div>
                  ) : filteredOrders.length === 0 ? (
                    <div className="text-center py-8">
                      <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">Aucune commande trouvée</p>
                    </div>
                  ) : (
                    filteredOrders.map((order) => (
                      <div key={order.id} className="border border-somba-primary/10 rounded-lg overflow-hidden">
                        <div
                          className="flex items-center justify-between p-4 bg-white cursor-pointer hover:bg-somba-light transition-colors"
                          onClick={() => toggleOrderDetails(order.id)}
                        >
                          <div className="flex items-center space-x-4">
                            <div className="p-2 bg-somba-light rounded-lg">
                              <Package className="h-5 w-5 text-somba-accent" />
                            </div>
                            <div>
                              <p className="font-medium text-somba-primary">Commande #{order.id}</p>
                              <p className="text-sm text-gray-500">{order.date} • {order.items.length} article(s)</p>
                              {order.estimatedDelivery && order.status === 'En cours' && (
                                <p className="text-xs text-somba-accent font-medium">{order.estimatedDelivery}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-somba-primary">{order.total}</p>
                            <Badge className={`${getStatusColor(order.status)} text-white`}>
                              {order.originalStatus ? getStatusDescription(order.originalStatus) : order.status}
                            </Badge>
                            <div className="flex items-center justify-end mt-1">
                              {expandedOrders.has(order.id) ? (
                                <ChevronDown className="h-4 w-4 text-gray-400" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-gray-400" />
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Détails étendus de la commande */}
                        {expandedOrders.has(order.id) && (
                          <div className="border-t border-somba-primary/10 bg-somba-light/50">
                            <div className="p-6 space-y-6">
                              {/* Suivi de commande */}
                              <div>
                                <h5 className="font-medium text-somba-primary mb-4 flex items-center">
                                  <Clock className="h-4 w-4 mr-2" />
                                  Suivi de votre commande
                                </h5>
                                <div className="relative">
                                  <Progress value={getTrackingProgress(order.trackingSteps)} className="h-2 mb-4" />
                                  <div className="flex justify-between">
                                    {order.trackingSteps.map((step) => (
                                      <div key={step.step} className="flex flex-col items-center">
                                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${step.completed
                                          ? 'bg-somba-accent text-white'
                                          : 'bg-gray-200 text-gray-500'
                                          }`}>
                                          {step.completed ? (
                                            <CheckCircle className="h-3 w-3" />
                                          ) : (
                                            step.step
                                          )}
                                        </div>
                                        <div className="mt-2 text-center">
                                          <p className="text-xs font-medium text-somba-primary">{step.title}</p>
                                          <p className="text-xs text-gray-500">{step.description}</p>
                                          {step.date && (
                                            <p className="text-xs text-gray-400 mt-1">{step.date}</p>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Articles de la commande */}
                              <div>
                                <h5 className="font-medium text-somba-primary mb-4">Articles commandés</h5>
                                <div className="space-y-3">
                                  {order.items.map((item) => (
                                    <div key={item.id} className="flex items-center space-x-4 p-3 bg-white rounded-lg border border-somba-primary/10">
                                      <div className="w-16 h-16 rounded-lg overflow-hidden">
                                        <ImageWithFallback
                                          src={item.image}
                                          alt={item.name}
                                          className="w-full h-full object-cover"
                                        />
                                      </div>
                                      <div className="flex-1">
                                        <p className="font-medium text-somba-primary">{item.name}</p>
                                        <p className="text-sm text-gray-500">{item.boutique}</p>
                                        <div className="flex items-center space-x-3 text-sm text-gray-600 mt-1">
                                          {item.size && <span>Taille: {item.size}</span>}
                                          {item.color && <span>Couleur: {item.color}</span>}
                                          <span>Quantité: {item.quantity}</span>
                                        </div>
                                      </div>
                                      <div className="text-right">
                                        <p className="font-semibold text-somba-accent">{item.price}</p>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => handleAddFavoriteToCart(item)}
                                          className="mt-2 border-somba-accent text-somba-accent hover:bg-somba-accent hover:text-white"
                                        >
                                          Racheter
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Informations de livraison */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                  <h6 className="font-medium text-somba-primary flex items-center">
                                    <MapPin className="h-4 w-4 mr-2" />
                                    Adresse de livraison
                                  </h6>
                                  <p className="text-sm text-gray-600">{order.deliveryAddress}</p>
                                </div>
                                <div className="space-y-2">
                                  <h6 className="font-medium text-somba-primary flex items-center">
                                    <CreditCard className="h-4 w-4 mr-2" />
                                    Mode de paiement
                                  </h6>
                                  <p className="text-sm text-gray-600">{order.paymentMethod}</p>
                                </div>
                              </div>

                              {/* Récapitulatif prix */}
                              <div className="mt-1 p-3 bg-gray-50 rounded-lg border border-gray-200">
                                <h6 className="font-medium text-somba-primary mb-2">Récapitulatif</h6>
                                <div className="text-sm space-y-1">
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Sous-total produits:</span>
                                    <span className="font-medium text-gray-900">{(order.subtotal || 0).toLocaleString('fr-FR')} F CFA</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Commission de livraison:</span>
                                    <span className="font-medium text-orange-600">{(order.deliveryCommission || 0).toLocaleString('fr-FR')} F CFA</span>
                                  </div>
                                  <div className="flex justify-between pt-1 border-t border-gray-200">
                                    <span className="text-gray-900 font-semibold">Montant total:</span>
                                    <span className="font-semibold text-gray-900">{order.total}</span>
                                  </div>
                                </div>
                              </div>

                              {/* Actions */}
                              <div className="flex justify-end space-x-3 pt-4 border-t border-somba-primary/10">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                                  onClick={() => handleExportInvoice(order)}
                                >
                                  <Download className="h-4 w-4 mr-2" />
                                  Télécharger Facture
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                                  onClick={() => handleCancelOrder(order.id)}
                                >
                                  <X className="h-4 w-4 mr-2" />
                                  Annuler
                                </Button>
                                {order.paymentMethod === 'Espèces' && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="border-green-600 text-green-600 hover:bg-green-600 hover:text-somba-primary"
                                    onClick={() => handleShowCashPayment(order)}
                                  >
                                    <QrCode className="h-4 w-4 mr-2" />
                                    Voir QR Code
                                  </Button>
                                )}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400"
                                  onClick={() => handleReportOrder(order)}
                                >
                                  <AlertTriangle className="h-4 w-4 mr-2" />
                                  Signaler
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Onglet Livraisons */}
          <TabsContent value="deliveries" className="space-y-6">
            <Card className="border-somba-primary/10">
              <CardHeader>
                <CardTitle className="text-somba-primary flex items-center">
                  <Truck className="h-5 w-5 mr-2" />
                  Suivi de mes livraisons
                </CardTitle>
                <CardDescription>Suivez l'état de vos livraisons en cours</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Statistiques de livraison */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-center space-x-3">
                        <Package className="h-8 w-8 text-blue-600" />
                        <div>
                          <p className="text-sm text-blue-600 font-medium">En préparation</p>
                          <p className="text-2xl font-bold text-blue-800">
                            {orders.filter(o => o.status === 'En préparation').length}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <div className="flex items-center space-x-3">
                        <Truck className="h-8 w-8 text-yellow-600" />
                        <div>
                          <p className="text-sm text-yellow-600 font-medium">En cours</p>
                          <p className="text-2xl font-bold text-yellow-800">
                            {orders.filter(o => o.status === 'En cours').length}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="h-8 w-8 text-green-600" />
                        <div>
                          <p className="text-sm text-green-600 font-medium">Livrées</p>
                          <p className="text-2xl font-bold text-green-800">
                            {orders.filter(o => o.status === 'Livré').length}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Liste des livraisons */}
                  <div className="space-y-4">
                    <h4 className="font-medium text-somba-primary">Mes livraisons récentes</h4>
                    {ordersLoading ? (
                      <div className="space-y-4">
                        {[...Array(3)].map((_, index) => (
                          <div key={index} className="animate-pulse">
                            <div className="bg-gray-200 h-24 rounded-lg"></div>
                          </div>
                        ))}
                      </div>
                    ) : orders.filter(o => ['En cours', 'En préparation', 'Livré'].includes(o.status)).length === 0 ? (
                      <div className="text-center py-8">
                        <Truck className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">Aucune livraison en cours</p>
                      </div>
                    ) : (
                      orders
                        .filter(o => ['En cours', 'En préparation', 'Livré'].includes(o.status))
                        .slice(0, 5)
                        .map((order) => (
                          <div key={order.id} className="border border-somba-primary/10 rounded-lg p-4">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-3">
                                <div className="p-2 bg-somba-light rounded-lg">
                                  <Package className="h-5 w-5 text-somba-accent" />
                                </div>
                                <div>
                                  <p className="font-medium text-somba-primary">Commande #{order.id}</p>
                                  <p className="text-sm text-gray-500">{order.date}</p>
                                </div>
                              </div>
                              <Badge className={`${getStatusColor(order.status)} text-white`}>
                                {order.status}
                              </Badge>
                            </div>

                            {order.status === 'En cours' && order.trackingSteps && (
                              <div className="mb-3">
                                <div className="flex items-center justify-between text-sm mb-2">
                                  <span className="text-gray-600">Progression de la livraison</span>
                                  <span className="font-medium">
                                    {order.trackingSteps.filter(s => s.completed).length}/{order.trackingSteps.length} étapes
                                  </span>
                                </div>
                                <Progress value={getTrackingProgress(order.trackingSteps)} className="h-2" />
                                <div className="flex justify-between mt-2">
                                  {order.trackingSteps.map((step) => (
                                    <div key={step.step} className="flex flex-col items-center flex-1">
                                      <div className={`w-3 h-3 rounded-full ${
                                        step.completed ? 'bg-somba-accent' : 'bg-gray-300'
                                      }`} />
                                      <span className="text-xs text-center mt-1 text-gray-500">
                                        {step.title}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="flex items-center justify-between text-sm">
                              <div className="flex items-center space-x-2">
                                <MapPin className="h-4 w-4 text-gray-400" />
                                <span className="text-gray-600 truncate max-w-48">{order.deliveryAddress}</span>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold text-somba-accent">{order.total}</p>
                                {order.estimatedDelivery && order.status === 'En cours' && (
                                  <p className="text-xs text-somba-accent">{order.estimatedDelivery}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                    )}
                  </div>

                  {/* Informations de livraison */}
                  <div className="bg-somba-light/50 rounded-lg p-4">
                    <h5 className="font-medium text-somba-primary mb-2 flex items-center">
                      <Clock className="h-4 w-4 mr-2" />
                      Informations sur la livraison
                    </h5>
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>• Livraison gratuite dès 50.000 FCFA d'achat</p>
                      <p>• Délai de livraison: 2-5 jours ouvrés</p>
                      <p>• Suivi en temps réel de vos colis</p>
                      <p>• Service client disponible 7j/7</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Onglet Favoris */}
          <TabsContent value="favorites" className="space-y-6">
            <Card className="border-somba-primary/10">
              <CardHeader>
                <CardTitle className="text-somba-primary flex items-center">
                  <Heart className="h-5 w-5 mr-2" />
                  Mes favoris
                </CardTitle>
                <CardDescription>
                  Produits et boutiques que vous avez aimés
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="products" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="products" className="flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      Produits ({favoritesTotal})
                    </TabsTrigger>
                    <TabsTrigger value="shops" className="flex items-center gap-2">
                      <Award className="h-4 w-4" />
                      Boutiques ({shopsTotal})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="products" className="space-y-4">
                    {favoritesLoading ? (
                      <div className="space-y-4">
                        {[...Array(3)].map((_, index) => (
                          <div key={index} className="animate-pulse">
                            <div className="bg-gray-200 h-24 rounded-lg"></div>
                          </div>
                        ))}
                      </div>
                    ) : favorites.length === 0 ? (
                      <div className="text-center py-8">
                        <Heart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">Aucun produit favori</p>
                        <p className="text-sm text-gray-400 mt-2">
                          Cliquez sur le cœur des produits qui vous intéressent
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {favorites.map((item) => (
                            <div key={item.id} className="border border-somba-primary/10 rounded-lg p-4 hover:shadow-md transition-shadow">
                              <div className="flex items-start space-x-3">
                                <ImageWithFallback
                                  src={getImageUrl(item.image)}
                                  alt={item.name}
                                  className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-medium text-somba-primary truncate">{item.name}</h4>
                                  <p className="text-sm text-gray-600 truncate">{item.boutique}</p>
                                  <p className="text-sm font-semibold text-somba-accent mt-1">{item.price}</p>
                                  <div className="flex items-center justify-between mt-2">
                                    <Badge variant="outline" className="text-xs">{item.category}</Badge>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleRemoveFromWishlist(item.id)}
                                      className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Pagination pour les produits favoris */}
                        {favoritesTotalPages > 1 && (
                          <div className="flex items-center justify-between pt-4 border-t">
                            <div className="text-sm text-gray-600">
                              Page {favoritesPage} sur {favoritesTotalPages} • {favoritesTotal} produit(s) favori(s) au total
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setFavoritesPage(prev => Math.max(1, prev - 1))}
                                disabled={favoritesPage === 1}
                                className="h-8"
                              >
                                <ChevronDown className="h-4 w-4 rotate-90" />
                                Précédent
                              </Button>

                              {/* Numéros de page */}
                              <div className="flex gap-1">
                                {Array.from({ length: Math.min(5, favoritesTotalPages) }, (_, i) => {
                                  let pageNum;
                                  if (favoritesTotalPages <= 5) {
                                    pageNum = i + 1;
                                  } else if (favoritesPage <= 3) {
                                    pageNum = i + 1;
                                  } else if (favoritesPage >= favoritesTotalPages - 2) {
                                    pageNum = favoritesTotalPages - 4 + i;
                                  } else {
                                    pageNum = favoritesPage - 2 + i;
                                  }

                                  return (
                                    <Button
                                      key={pageNum}
                                      variant={favoritesPage === pageNum ? 'default' : 'outline'}
                                      size="sm"
                                      onClick={() => setFavoritesPage(pageNum)}
                                      className="h-8 w-8 p-0"
                                    >
                                      {pageNum}
                                    </Button>
                                  );
                                })}
                              </div>

                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setFavoritesPage(prev => Math.min(favoritesTotalPages, prev + 1))}
                                disabled={favoritesPage === favoritesTotalPages}
                                className="h-8"
                              >
                                Suivant
                                <ChevronDown className="h-4 w-4 -rotate-90" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="shops" className="space-y-4">
                    {likedShopsLoading ? (
                      <div className="space-y-4">
                        {[...Array(3)].map((_, index) => (
                          <div key={index} className="animate-pulse">
                            <div className="bg-gray-200 h-24 rounded-lg"></div>
                          </div>
                        ))}
                      </div>
                    ) : likedShops.length === 0 ? (
                      <div className="text-center py-8">
                        <Award className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">Aucune boutique aimée</p>
                        <p className="text-sm text-gray-400 mt-2">
                          Cliquez sur le cœur des boutiques qui vous intéressent
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {likedShops.map((shop) => (
                            <div key={shop.id} className="border border-somba-primary/10 rounded-lg p-4 hover:shadow-md transition-shadow">
                              <div className="flex items-start space-x-3">
                                <ImageWithFallback
                                  src={getImageUrl(shop.logo)}
                                  alt={shop.name}
                                  className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center space-x-2 mb-1">
                                    <h4 className="font-medium text-somba-primary truncate">{shop.name}</h4>
                                    {shop.is_certified && (
                                      <Badge className="bg-green-500 text-white text-xs">Certifié</Badge>
                                    )}
                                  </div>
                                  <p className="text-sm text-gray-600 truncate">{shop.category}</p>
                                  <p className="text-sm text-gray-500 truncate">{shop.address}</p>
                                  <div className="flex items-center justify-between mt-2">
                                    <span className="text-xs text-gray-500">
                                      {shop.total_products} produit{shop.total_products > 1 ? 's' : ''}
                                    </span>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleRemoveShopLike(shop.id)}
                                      className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Pagination pour les boutiques aimées */}
                        {shopsTotalPages > 1 && (
                          <div className="flex items-center justify-between pt-4 border-t">
                            <div className="text-sm text-gray-600">
                              Page {shopsPage} sur {shopsTotalPages} • {shopsTotal} boutique(s) aimée(s) au total
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShopsPage(prev => Math.max(1, prev - 1))}
                                disabled={shopsPage === 1}
                                className="h-8"
                              >
                                <ChevronDown className="h-4 w-4 rotate-90" />
                                Précédent
                              </Button>

                              {/* Numéros de page */}
                              <div className="flex gap-1">
                                {Array.from({ length: Math.min(5, shopsTotalPages) }, (_, i) => {
                                  let pageNum;
                                  if (shopsTotalPages <= 5) {
                                    pageNum = i + 1;
                                  } else if (shopsPage <= 3) {
                                    pageNum = i + 1;
                                  } else if (shopsPage >= shopsTotalPages - 2) {
                                    pageNum = shopsTotalPages - 4 + i;
                                  } else {
                                    pageNum = shopsPage - 2 + i;
                                  }

                                  return (
                                    <Button
                                      key={pageNum}
                                      variant={shopsPage === pageNum ? 'default' : 'outline'}
                                      size="sm"
                                      onClick={() => setShopsPage(pageNum)}
                                      className="h-8 w-8 p-0"
                                    >
                                      {pageNum}
                                    </Button>
                                  );
                                })}
                              </div>

                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShopsPage(prev => Math.min(shopsTotalPages, prev + 1))}
                                disabled={shopsPage === shopsTotalPages}
                                className="h-8"
                              >
                                Suivant
                                <ChevronDown className="h-4 w-4 -rotate-90" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Onglet Adresses */}
          <TabsContent value="addresses" className="space-y-6">
            <Card className="border-somba-primary/10">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-somba-primary">Mes adresses de livraison</CardTitle>
                  <AddressManagementModal onAddressAdded={() => window.location.reload()}>
                    <Button className="bg-somba-accent hover:bg-somba-accent/90">
                      <Plus className="h-4 w-4 mr-2" />
                      Ajouter une adresse
                    </Button>
                  </AddressManagementModal>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {addressesLoading ? (
                    <div className="space-y-4">
                      {[...Array(2)].map((_, index) => (
                        <div key={index} className="animate-pulse">
                          <div className="bg-gray-200 h-24 rounded-lg"></div>
                        </div>
                      ))}
                    </div>
                  ) : addresses.length === 0 ? (
                    <div className="text-center py-8">
                      <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">Aucune adresse enregistrée</p>
                      <AddressManagementModal onAddressAdded={() => window.location.reload()}>
                        <Button className="mt-4 bg-somba-accent hover:bg-somba-accent/90">
                          <Plus className="h-4 w-4 mr-2" />
                          Ajouter une adresse
                        </Button>
                      </AddressManagementModal>
                    </div>
                  ) : (
                    addresses.map((address) => (
                      <div key={address.id} className="border border-somba-primary/10 rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <h4 className="font-medium text-somba-primary">
                                {address.city || 'Adresse'}
                              </h4>
                              {address.is_default && (
                                <Badge className="bg-somba-accent text-white text-xs">Par défaut</Badge>
                              )}
                            </div>
                            <div className="text-sm text-gray-600 space-y-1">
                              <p><strong>{address.full_name}</strong></p>
                              <p>{address.street_address}</p>
                              <p>{address.district}, {address.city}</p>
                              {address.additional_info && (
                                <p className="text-xs text-gray-500">{address.additional_info}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            {!address.is_default && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteAddress(address.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                        {!address.is_default && (
                          <div className="mt-3 pt-3 border-t border-somba-primary/10">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleSetDefaultAddress(address.id)}
                              className="border-somba-accent text-somba-accent hover:bg-somba-accent hover:text-white"
                            >
                              Définir par défaut
                            </Button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Onglet Notifications */}
          <TabsContent value="notifications" className="space-y-6">
            <Card className="border-somba-primary/10">
              <CardHeader>
                <div className="flex justify-between items-center mb-4">
                  <CardTitle className="text-somba-primary flex items-center">
                    <Bell className="h-5 w-5 mr-2" />
                    Centre de notifications
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-red-500 text-white">
                      {unreadNotifications} non lues
                    </Badge>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          setNotificationsLoading(true);
                          await refreshNotificationsOnly();
                          setNotificationsLoading(false);
                          toast.success('🔄 Notifications actualisées');
                        }}
                        disabled={notificationsLoading}
                        className="text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-300 hover:border-blue-400"
                      >
                        {notificationsLoading ? (
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        ) : (
                          <Activity className="h-3 w-3 mr-1" />
                        )}
                        Actualiser
                      </Button>
                      {unreadNotifications > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleMarkAllNotificationsRead}
                          className="text-xs text-green-600 hover:text-green-700 hover:bg-green-50 border-green-300 hover:border-green-400"
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Tout marquer lu
                        </Button>
                      )}
                      {notifications.length > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleDeleteAllNotifications}
                          className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50 border-red-300 hover:border-red-400"
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Tout supprimer
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
                {/* Barre de recherche */}
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      type="text"
                      placeholder="Rechercher dans les notifications..."
                      value={notificationSearch}
                      onChange={(e) => setNotificationSearch(e.target.value)}
                      className="pl-10 pr-4 py-2 border-somba-primary/20 focus:border-somba-primary focus:ring-somba-primary/20"
                    />
                    {notificationSearch && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setNotificationSearch('')}
                        className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  {/* Filtres de type */}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={notificationFilter === 'all' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setNotificationFilter('all')}
                      className="text-xs"
                    >
                      Toutes ({filteredTotal})
                    </Button>
                    <Button
                      variant={notificationFilter === 'orders' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setNotificationFilter('orders')}
                      className="text-xs"
                    >
                      Commandes ({(notifications || []).filter(n => n.type === 'order_delivered' || n.type === 'order_shipped').length})
                    </Button>
                    <Button
                      variant={notificationFilter === 'account' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setNotificationFilter('account')}
                      className="text-xs"
                    >
                      Compte ({(notifications || []).filter(n => n.type === 'profile_update' || n.type === 'password_change' || n.type === 'avatar_change' || n.type === 'phone_change').length})
                    </Button>
                  </div>

                  {/* Contrôles avancés : tri et filtres */}
                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t">
                    {/* Filtre lu/non lu */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-600 font-medium">Statut:</span>
                      <div className="flex gap-1">
                        <Button
                          variant={notificationReadFilter === 'all' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setNotificationReadFilter('all')}
                          className="text-xs h-7"
                        >
                          Toutes
                        </Button>
                        <Button
                          variant={notificationReadFilter === 'unread' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setNotificationReadFilter('unread')}
                          className="text-xs h-7"
                        >
                          Non lues
                        </Button>
                        <Button
                          variant={notificationReadFilter === 'read' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setNotificationReadFilter('read')}
                          className="text-xs h-7"
                        >
                          Lues
                        </Button>
                      </div>
                    </div>

                    {/* Tri */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-600 font-medium">Trier par:</span>
                      <Select value={notificationSort} onValueChange={(value: any) => setNotificationSort(value)}>
                        <SelectTrigger className="h-7 text-xs w-[140px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="date-desc">Plus récentes</SelectItem>
                          <SelectItem value="date-asc">Plus anciennes</SelectItem>
                          <SelectItem value="type">Type</SelectItem>
                          <SelectItem value="read">Non lues d'abord</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Limite par page */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-600 font-medium">Afficher:</span>
                      <Select value={notificationLimit.toString()} onValueChange={(value) => setNotificationLimit(parseInt(value))}>
                        <SelectTrigger className="h-7 text-xs w-[80px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">5</SelectItem>
                          <SelectItem value="10">10</SelectItem>
                          <SelectItem value="20">20</SelectItem>
                          <SelectItem value="50">50</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {notificationsLoading ? (
                    <div className="space-y-4">
                      {[...Array(3)].map((_, index) => (
                        <div key={index} className="animate-pulse">
                          <div className="bg-gray-200 h-20 rounded-lg"></div>
                        </div>
                      ))}
                    </div>
                  ) : filteredNotifications.length === 0 ? (
                    <div className="text-center py-8">
                      <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">
                        {notificationFilter === 'all' ? 'Aucune notification' : 
                         notificationFilter === 'orders' ? 'Aucune notification de commande' :
                         notificationFilter === 'account' ? 'Aucune notification de compte' :
                         'Aucune notification de ce type'}
                      </p>
                    </div>
                  ) : (
                    filteredNotifications.map((notification) => {
                      const formattedContent = formatNotificationContent(notification);
                      return (
                        <div
                          key={notification.id}
                          className={`border rounded-lg p-4 transition-all duration-200 hover:shadow-md ${notification.read
                            ? 'border-somba-primary/10 bg-white'
                            : 'border-somba-accent/20 bg-somba-accent/5 shadow-sm'
                            }`}
                        >
                          <div className="flex items-start space-x-3">
                            <div className="flex-shrink-0 mt-1">
                              {getNotificationIcon(notification.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <h4 className="font-medium text-somba-primary truncate">{formattedContent.title}</h4>
                                <div className="flex items-center gap-2">
                                  {!notification.read && (
                                    <div className="w-2 h-2 bg-red-500 rounded-full flex-shrink-0"></div>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleMarkNotificationRead(notification.id);
                                    }}
                                    className="text-xs h-6 px-2 text-green-600 hover:text-green-700 hover:bg-green-50"
                                  >
                                    <CheckCircle className="h-3 w-3 mr-1" />
                                    Marquer lu
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteNotification(notification.id);
                                    }}
                                    className="text-xs h-6 px-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3 w-3 mr-1" />
                                    Supprimer
                                  </Button>
                                </div>
                              </div>
                              <p className="text-sm text-gray-800 mb-3 leading-relaxed font-normal">{formattedContent.message}</p>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs border ${getNotificationBadgeColor(notification.type)}`}
                                  >
                                    {getNotificationTypeLabel(notification.type)}
                                  </Badge>
                                  {notification.type === 'order_delivered' && (
                                    <Badge className="bg-green-500 text-white text-xs">
                                      Livré
                                    </Badge>
                                  )}
                                  {notification.type === 'order_shipped' && (
                                    <Badge className="bg-blue-500 text-white text-xs">
                                      En cours
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-gray-400 flex-shrink-0">
                                    {new Date(notification.date).toLocaleDateString('fr-FR', {
                                      day: 'numeric',
                                      month: 'short',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </span>
                                  {/* Actions rapides pour les notifications de commandes */}
                                  {(notification.type === 'order_delivered' || notification.type === 'order_shipped') && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleViewOrderFromNotification(notification);
                                      }}
                                      className="text-xs h-6 px-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-300 hover:border-blue-400"
                                    >
                                      <Eye className="h-3 w-3 mr-1" />
                                      Voir commande
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Pagination */}
                {!notificationsLoading && filteredNotifications.length > 0 && filteredTotalPages > 1 && (
                  <div className="flex items-center justify-between pt-4 border-t">
                    <div className="text-sm text-gray-600">
                      Page {notificationPage} sur {filteredTotalPages} • {filteredTotal} notification(s) au total
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setNotificationPage(prev => Math.max(1, prev - 1))}
                        disabled={notificationPage === 1}
                        className="h-8"
                      >
                        <ChevronDown className="h-4 w-4 rotate-90" />
                        Précédent
                      </Button>
                      
                      {/* Numéros de page */}
                      <div className="flex gap-1">
                        {Array.from({ length: Math.min(5, filteredTotalPages) }, (_, i) => {
                          let pageNum;
                          if (filteredTotalPages <= 5) {
                            pageNum = i + 1;
                          } else if (notificationPage <= 3) {
                            pageNum = i + 1;
                          } else if (notificationPage >= filteredTotalPages - 2) {
                            pageNum = filteredTotalPages - 4 + i;
                          } else {
                            pageNum = notificationPage - 2 + i;
                          }
                          
                          return (
                            <Button
                              key={pageNum}
                              variant={notificationPage === pageNum ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setNotificationPage(pageNum)}
                              className="h-8 w-8 p-0"
                            >
                              {pageNum}
                            </Button>
                          );
                        })}
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setNotificationPage(prev => Math.min(filteredTotalPages, prev + 1))}
                        disabled={notificationPage === filteredTotalPages}
                        className="h-8"
                      >
                        Suivant
                        <ChevronDown className="h-4 w-4 -rotate-90" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Préférences de notifications */}
            <Card className="border-somba-primary/10">
              <CardHeader>
                <CardTitle className="text-somba-primary flex items-center">
                  <Settings className="h-5 w-5 mr-2" />
                  Préférences de notifications
                </CardTitle>
                <CardDescription>
                  Configurez les types de notifications que vous souhaitez recevoir
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Notifications générales */}
                  <div>
                    <h4 className="font-medium text-somba-primary mb-3">Notifications générales</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Mail className="h-4 w-4 text-orange-500" />
                          <span className="text-sm">Notifications par email</span>
                        </div>
                        <Switch
                          checked={emailNotifications}
                          onCheckedChange={setEmailNotifications}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Phone className="h-4 w-4 text-indigo-500" />
                          <span className="text-sm">Notifications par SMS</span>
                        </div>
                        <Switch
                          checked={smsNotifications}
                          onCheckedChange={setSmsNotifications}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Types de notifications */}
                  <div>
                    <h4 className="font-medium text-somba-primary mb-3">Types de notifications</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {Object.entries(notificationPreferences)
                        .filter(([type]) => {
                          // Exclure les notifications administratives pour l'acheteur
                          const adminTypes = ['new_order', 'new_user', 'removed_user', 'new_shop', 'removed_shop', 'new_seller', 'removed_seller'];
                          return !adminTypes.includes(type);
                        })
                        .map(([type, enabled]) => (
                        <div key={type} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center space-x-3">
                            {getNotificationIcon(type)}
                            <span className="text-sm">{getNotificationTypeLabel(type)}</span>
                          </div>
                          <Switch
                            checked={enabled}
                            onCheckedChange={(checked) => 
                              setNotificationPreferences(prev => ({
                                ...prev,
                                [type]: checked
                              }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-between pt-4 border-t">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setNotificationPreferences({
                          order_delivered: true,
                          order_shipped: true,
                          profile_update: true,
                          email_change: true,
                          password_change: true,
                          avatar_change: false,
                          phone_change: true,
                          promo: false,
                          system: true
                        });
                        setEmailNotifications(true);
                        setSmsNotifications(false);
                      }}
                    >
                      Réinitialiser
                    </Button>
                    <Button
                      onClick={handleSaveNotificationPreferences}
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Sauvegarde...
                        </>
                      ) : (
                        'Sauvegarder'
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Onglet Paramètres */}
          <TabsContent value="settings" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Informations personnelles */}
              <Card className="border-somba-primary/10">
                <CardHeader>
                  <CardTitle className="text-somba-primary flex items-center">
                    <User className="h-5 w-5 mr-2" />
                    Informations personnelles
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-6 mb-6">
                    <div className="relative group">
                      <Avatar className="h-24 w-24 ring-4 ring-somba-accent/20">
                        <AvatarImage
                          src={photoPreview || user.avatar}
                          alt={user.full_name}
                          className="object-cover"
                        />
                        <AvatarFallback className="bg-somba-accent text-white text-xl">
                          {getUserInitials(user.full_name)}
                        </AvatarFallback>
                      </Avatar>

                      {/* Overlay pour l'upload */}
                      <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center cursor-pointer">
                        <label
                          htmlFor="photo-upload"
                          className="cursor-pointer p-4 rounded-full bg-white/20 hover:bg-white/30 transition-colors flex items-center justify-center"
                          title="Changer de photo"
                          onClick={(e) => {
                            e.preventDefault();
                            const fileInput = document.getElementById('photo-upload') as HTMLInputElement;
                            if (fileInput) {
                              fileInput.click();
                            }
                          }}
                        >
                          <Edit className="h-6 w-6 text-white" />
                        </label>
                        <input
                          id="photo-upload"
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoChange}
                          className="hidden"
                          style={{ display: 'none' }}
                        />
                      </div>

                      {/* Indicateur de chargement */}
                      {loading && (
                        <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                          <Loader2 className="h-6 w-6 text-white animate-spin" />
                        </div>
                      )}

                      {/* Message pour les utilisateurs sans photo */}
                      {!user.avatar && !photoPreview && !selectedPhoto && (
                        <div className="absolute inset-0 bg-black/30 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <div className="text-center text-white">
                            <User className="h-6 w-6 mx-auto mb-1" />
                            <p className="text-xs font-medium">Ajouter une photo</p>
                          </div>
                        </div>
                      )}

                      {/* Message de confirmation pour photo existante */}
                      {user.avatar && !photoPreview && !selectedPhoto && (
                        <div className="absolute inset-0 bg-black/20 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <div className="text-center text-white">
                            <Edit className="h-5 w-5 mx-auto mb-1" />
                            <p className="text-xs font-medium">Changer la photo</p>
                          </div>
                        </div>
                      )}

                      {/* Bouton changer photo pour OAuth photos */}
                      {user.avatar && user.avatar.startsWith('http') && !photoPreview && !selectedPhoto && (
                        <div className="absolute bottom-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={(e) => {
                              e.preventDefault();
                              const fileInput = document.getElementById('photo-upload') as HTMLInputElement;
                              if (fileInput) {
                                fileInput.click();
                              }
                            }}
                            className="h-8 w-8 p-0 rounded-full bg-white/90 hover:bg-white text-somba-primary border border-somba-primary/20"
                            title="Remplacer la photo OAuth par une photo personnalisée"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      )}

                      {/* Bouton supprimer pour les utilisateurs avec photo */}
                      {user.avatar && !selectedPhoto && !photoPreview && (
                        <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={handleRemoveProfilePhoto}
                            disabled={loading}
                            className="h-6 w-6 p-0 rounded-full"
                            title="Supprimer la photo"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="flex-1">
                      <h3 className="font-bold text-somba-primary text-xl">{user.full_name}</h3>
                      <p className="text-sm text-gray-600 mb-2">{user.email}</p>

                      {/* Badge de statut */}
                      <div className="flex items-center space-x-2 mb-3">
                        <Badge className="bg-green-500 text-white">
                          <Activity className="h-3 w-3 mr-1" />
                          Actif
                        </Badge>
                        <Badge variant="outline" className="border-somba-accent text-somba-accent">
                          Membre Premium
                        </Badge>
                      </div>

                      {/* Statistiques utilisateur */}
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div className="bg-somba-light/50 rounded-lg p-2">
                          <div className="text-lg font-bold text-somba-primary">{buyerStats?.totalOrders || 0}</div>
                          <div className="text-xs text-gray-600">Commandes</div>
                        </div>
                        <div className="bg-somba-light/50 rounded-lg p-2">
                          <div className="text-lg font-bold text-somba-primary">{buyerStats?.favoritesCount || 0}</div>
                          <div className="text-xs text-gray-600">Favoris</div>
                        </div>
                        <div className="bg-somba-light/50 rounded-lg p-2">
                          <div className="text-lg font-bold text-somba-primary">{buyerStats?.loyaltyPoints || 0}</div>
                          <div className="text-xs text-gray-600">Points</div>
                        </div>
                      </div>

                      {/* Message de photo sélectionnée */}
                      {selectedPhoto && (
                        <div className="mt-3 p-3 bg-somba-accent/10 border border-somba-accent/20 rounded-lg">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <CheckCircle className="h-4 w-4 text-somba-accent" />
                              <div>
                                <span className="text-sm text-somba-accent font-medium">
                                  Photo sélectionnée: {selectedPhoto.name}
                                </span>
                                <p className="text-xs text-gray-600 mt-1">
                                  {Math.round(selectedPhoto.size / 1024)}KB • Cliquez sur "Mettre à jour" pour sauvegarder
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={handleCancelPhotoSelection}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                              title="Annuler la sélection"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Bouton changer photo pour OAuth ou photos existantes */}
                      {!selectedPhoto && !photoPreview && (
                        <div className="mt-3 flex justify-center">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const fileInput = document.getElementById('photo-upload') as HTMLInputElement;
                              if (fileInput) {
                                fileInput.click();
                              }
                            }}
                            className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            {user.avatar ? 'Changer de photo' : 'Ajouter une photo'}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-somba-primary">Nom complet</label>
                      <Input
                        value={profileData.full_name}
                        onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-somba-primary">Email</label>
                      <Input
                        value={profileData.email}
                        onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-somba-primary">Téléphone</label>
                      <Input
                        value={profileData.phone_number}
                        onChange={(e) => setProfileData({ ...profileData, phone_number: e.target.value })}
                        placeholder="+242 XXX XX XX"
                        className="mt-1"
                      />
                    </div>
                    <div className="space-y-3">
                      <Button
                        onClick={handleProfileUpdate}
                        disabled={loading}
                        className="w-full bg-somba-accent hover:bg-somba-accent/90 disabled:opacity-50 disabled:cursor-not-allowed"
                        size="lg"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Mise à jour en cours...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Mettre à jour le profil
                          </>
                        )}
                      </Button>

                      {selectedPhoto && (
                        <p className="text-xs text-center text-gray-500">
                          💡 La photo sera automatiquement sauvegardée avec vos informations
                        </p>
                      )}

                      {/* Guide d'utilisation */}
                      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <h4 className="text-sm font-medium text-blue-900 mb-2 flex items-center">
                          <User className="h-4 w-4 mr-2" />
                          Conseils pour votre photo de profil
                        </h4>
                        <ul className="text-xs text-blue-800 space-y-1">
                          <li>• Formats acceptés: JPG, PNG, GIF, WebP</li>
                          <li>• Taille maximale: 5MB</li>
                          <li>• Résolution recommandée: 200x200px minimum</li>
                          <li>• La photo sera automatiquement redimensionnée</li>
                          {user.avatar && user.avatar.startsWith('http') && (
                            <li className="text-orange-700 font-medium">• 💡 Vous pouvez remplacer votre photo Google/Facebook par une photo personnalisée</li>
                          )}
                        </ul>
                      </div>

                      {/* Historique des modifications */}
                      <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                        <h4 className="text-sm font-medium text-green-900 mb-2 flex items-center">
                          <Activity className="h-4 w-4 mr-2" />
                          Dernière activité
                        </h4>
                        <div className="text-xs text-green-800 space-y-1">
                          <p>• Profil actif depuis votre inscription</p>
                          {user.avatar && (
                            <p>• Photo de profil: Active</p>
                          )}
                          <p>• Dernière connexion: Aujourd'hui</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Préférences de notification */}
              <Card className="border-somba-primary/10">
                <CardHeader>
                  <CardTitle className="text-somba-primary flex items-center">
                    <Settings className="h-5 w-5 mr-2" />
                    Préférences de notification
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-somba-primary">Notifications par email</h4>
                      <p className="text-sm text-gray-500">Recevoir les mises à jour par email</p>
                    </div>
                    <Switch
                      checked={emailNotifications}
                      onCheckedChange={setEmailNotifications}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-somba-primary">Notifications SMS</h4>
                      <p className="text-sm text-gray-500">Recevoir les alertes par SMS</p>
                    </div>
                    <Switch
                      checked={smsNotifications}
                      onCheckedChange={setSmsNotifications}
                    />
                  </div>

                  <div className="pt-4 border-t border-somba-primary/10">
                    <h4 className="font-medium text-somba-primary mb-3">Types de notifications</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Commandes et livraisons</span>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Promotions et offres</span>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Nouveaux produits</span>
                        <Switch />
                      </div>
                    </div>
                  </div>

                  <Button variant="outline" className="w-full border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white">
                    Sauvegarder les préférences
                  </Button>
                </CardContent>
              </Card>

              {/* Paramètres d'actualisation automatique */}
              <Card className="border-somba-primary/10">
                <CardHeader>
                  <CardTitle className="text-somba-primary flex items-center">
                    <Activity className="h-5 w-5 mr-2" />
                    Actualisation automatique
                  </CardTitle>
                  <CardDescription>
                    Configurez la fréquence de mise à jour des données de votre tableau de bord
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-somba-primary">Actualisation automatique</h4>
                      <p className="text-sm text-gray-500">
                        Mise à jour automatique des commandes, notifications et statistiques
                      </p>
                      {autoRefresh && (
                        <p className="text-xs text-green-600 mt-1">
                          Dernière actualisation: {lastRefresh.toLocaleTimeString('fr-FR')}
                        </p>
                      )}
                    </div>
                    <Switch
                      checked={autoRefresh}
                      onCheckedChange={setAutoRefresh}
                    />
                  </div>

                  {autoRefresh && (
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium text-somba-primary mb-2 block">
                          Fréquence d'actualisation
                        </label>
                        <Select
                          value={refreshInterval.toString()}
                          onValueChange={(value) => handleRefreshIntervalChange(parseInt(value))}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="10000">Toutes les 10 secondes</SelectItem>
                            <SelectItem value="30000">Toutes les 30 secondes</SelectItem>
                            <SelectItem value="60000">Toutes les minutes</SelectItem>
                            <SelectItem value="300000">Toutes les 5 minutes</SelectItem>
                            <SelectItem value="600000">Toutes les 10 minutes</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          onClick={handleManualRefresh}
                          disabled={loading}
                          className="flex-1 border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                        >
                          {loading ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Actualisation...
                            </>
                          ) : (
                            <>
                              <Activity className="h-4 w-4 mr-2" />
                              Actualiser maintenant
                            </>
                          )}
                        </Button>
                      </div>

                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <h4 className="text-sm font-medium text-blue-900 mb-2 flex items-center">
                          <Activity className="h-4 w-4 mr-2" />
                          À propos de l'actualisation automatique
                        </h4>
                        <ul className="text-xs text-blue-800 space-y-1">
                          <li>• Actualise automatiquement les commandes, notifications et statistiques</li>
                          <li>• Économise la batterie en désactivant si nécessaire</li>
                          <li>• S'arrête automatiquement quand vous quittez la page</li>
                          <li>• Vous pouvez toujours actualiser manuellement</li>
                        </ul>
                      </div>
                    </div>
                  )}

                  {!autoRefresh && (
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                      <p className="text-sm text-gray-600 text-center">
                        L'actualisation automatique est désactivée. 
                        <br />
                        Activez-la pour recevoir les mises à jour en temps réel.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      {/* Modal de paiement en espèces */}
      {selectedOrderForPayment && (
        <CashPaymentModal
          isOpen={showCashPaymentModal}
          onClose={() => {
            setShowCashPaymentModal(false);
            setSelectedOrderForPayment(null);
          }}
          orderId={selectedOrderForPayment.id}
          orderNumber={selectedOrderForPayment.id}
          totalAmount={parseFloat(selectedOrderForPayment.total.replace(/[^\d.-]/g, ''))}
          shippingAddress={selectedOrderForPayment.deliveryAddress}
          deliveryCode={selectedOrderForPayment.deliveryCode} // Passer le code de validation
          assignedDeliveryPerson={selectedOrderForPayment.assignedDeliveryPerson || orderDeliveryPersons[selectedOrderForPayment.id]}
        />
      )}

      {/* Modal de fonctionnalité en développement */}
      <FeatureInDevelopmentModal
        isOpen={showFeatureModal}
        onClose={() => {
          setShowFeatureModal(false);
          setFeatureName("");
        }}
        featureName={featureName}
      />

      {/* Modal de signalement de commande */}
      <div
        className={`fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 ${showReportOrderModal ? 'block' : 'hidden'}`}
        onClick={() => setShowReportOrderModal(false)}
      >
        <div
          className="bg-white w-1/2 p-6 rounded-lg shadow-lg"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-3 bg-red-100 rounded-full">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-somba-primary">Signaler une commande</h2>
              <p className="text-sm text-somba-text-light">Commande #{selectedOrderToReport?.id}</p>
            </div>
          </div>

          {/* Motif du signalement */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-somba-primary mb-3">
              Motif du signalement *
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {reportReasons.map((reason) => (
                <button
                  key={reason}
                  onClick={() => setReportReason(reason)}
                  className={`p-3 text-left rounded-lg border transition-all ${
                    reportReason === reason
                      ? 'border-red-500 bg-red-50 text-red-700'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      reportReason === reason
                        ? 'border-red-500 bg-red-500'
                        : 'border-gray-300'
                    }`}>
                      {reportReason === reason && (
                        <div className="w-2 h-2 bg-white rounded-full m-0.5" />
                      )}
                    </div>
                    <span className="text-sm">{reason}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Description détaillée */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-somba-primary mb-3">
              Description détaillée *
            </label>
            <textarea
              value={reportDescription}
              onChange={(e) => setReportDescription(e.target.value)}
              placeholder="Décrivez en détail le problème rencontré avec cette commande..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
              rows={4}
            />
            <p className="text-xs text-somba-text-light mt-2">
              Plus de détails nous aideront à traiter votre signalement plus efficacement.
            </p>
          </div>

          {/* Avertissement */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-800">Important</p>
                <p className="text-xs text-yellow-700 mt-1">
                  Les signalements abusifs peuvent entraîner des conséquences. 
                  Assurez-vous que votre signalement est justifié.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowReportOrderModal(false);
                setReportReason("");
                setReportDescription("");
              }}
            >
              Annuler
            </Button>
            <Button
              className="text-white bg-red-500 hover:bg-red-700"
              onClick={handleReportSubmit}
              disabled={!reportReason || !reportDescription}
            >
              <AlertTriangle className="h-4 w-4 mr-2" />
              Envoyer le signalement
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}