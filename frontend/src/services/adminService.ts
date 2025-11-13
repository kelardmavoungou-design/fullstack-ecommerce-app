import { api } from './api';

export interface AdminOrder {
  id: number;
  buyer_id: number;
  shop_id: number;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  total: number;
  payment_method: 'mobile_money' | 'cash_on_delivery' | 'airtel_money' | 'stripe';
  shipping_address?: string;
  created_at: string;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  shop_name: string;
  seller_id: number;
  seller_name: string;
  seller_email: string;
  items: AdminOrderItem[];
}

export interface AdminOrderItem {
  id: number;
  product_id: number;
  quantity: number;
  price: number;
  product_name: string;
  product_image?: string;
  product_price: number;
}

export interface AdminOrdersResponse {
  success: boolean;
  orders: AdminOrder[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface AdminOrdersFilters {
  status?: string;
  shop_id?: number;
  buyer_id?: number;
  page?: number;
  limit?: number;
}

export interface DeliveryUserData {
  full_name: string;
  email: string;
  phone_number: string;
  password: string;
  delivery_index?: string;
  address: string;
  vehicle_type: string;
  notes?: string;
  role: string;
}

export interface DeliveryCreationResponse {
  success: boolean;
  message?: string;
  user?: {
    id: number;
    email: string;
    full_name: string;
  };
}

export interface AdminWalletTransaction {
  id: string;
  type: 'commission_livraison' | 'revenu_pub' | 'paiement_vendeur';
  amount: number;
  date: string;
  seller_id?: string;
  seller_name?: string;
  status: 'success' | 'pending' | 'failed';
}

export interface AdminWalletStats {
  balance: number;
  total_commission_livraison: number;
  total_revenu_pub: number;
  total_retraits_vendeurs: number;
  total_transactions: number;
  recent_transactions: AdminWalletTransaction[];
}

export interface DeliveryCommission {
  id: string;
  amount: number;
  date: string;
  seller_id?: string;
  seller_name?: string;
  seller_email?: string;
  order_id?: string;
  order_total: number;
  order_status?: string;
  order_date?: string;
  delivery_person_id?: string;
  delivery_person_name?: string;
  status: string;
  description?: string;
}

export interface DeliveryCommissionHistory {
  success: boolean;
  commissions: DeliveryCommission[];
  summary: {
    total_commissions: number;
    total_amount: number;
    average_commission: number;
    min_commission: number;
    max_commission: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface FeaturedDeal {
  id: number;
  name: string;
  price: string | number;
  originalPrice?: string | number;
  image: string;
  boutique: string;
  isOnSale?: boolean;
  category: string;
  rating?: number;
  reviews?: number;
  variants?: any;
}

export interface FeaturedDealsResponse {
  success: boolean;
  deals?: FeaturedDeal[];
  message?: string;
}

class AdminService {
  // Get all orders for admin dashboard
  async getOrders(filters: AdminOrdersFilters = {}): Promise<AdminOrdersResponse> {
    try {
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.shop_id) params.append('shop_id', filters.shop_id.toString());
      if (filters.buyer_id) params.append('buyer_id', filters.buyer_id.toString());
      if (filters.page) params.append('page', filters.page.toString());
      if (filters.limit) params.append('limit', filters.limit.toString());

      const url = `/admin/orders?${params.toString()}`;
      
      console.log('🚀 Récupération des commandes admin:', {
        url,
        filters
      });
      
      const response = await api.get(url);
      
      console.log('📡 Réponse API getOrders (admin):', {
        status: response.status,
        data: response.data,
        ordersCount: response.data?.orders?.length || 0,
      });

      return {
        success: true,
        orders: response.data.orders || [],
        pagination: response.data.pagination || {
          total: 0,
          page: 1,
          limit: 50,
          pages: 0
        }
      };
    } catch (error: any) {
      console.error('Erreur lors de la récupération des commandes admin:', error);
      return {
        success: false,
        orders: [],
        pagination: {
          total: 0,
          page: 1,
          limit: 50,
          pages: 0
        }
      };
    }
  }

  // Update order status
  async updateOrderStatus(orderId: string, status: string): Promise<{success: boolean; message?: string}> {
    try {
      console.log(`🚀 Mise à jour du statut de la commande ${orderId} vers ${status}`);
      
      const response = await api.patch(`/admin/orders/${orderId}/status`, { status });
      
      console.log('📡 Réponse API updateOrderStatus:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        message: response.data.message || 'Statut mis à jour avec succès'
      };
    } catch (error: any) {
      console.error('Erreur lors de la mise à jour du statut:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la mise à jour du statut'
      };
    }
  }

  // Get pending campaigns
  async getPendingCampaigns(): Promise<{success: boolean; campaigns?: any[]; message?: string}> {
    try {
      console.log('🚀 Récupération des campagnes en attente');

      // Check if token exists
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }
      console.log('🔑 Token available:', !!token);

      const response = await api.get('/admin/campaigns/pending');

      console.log('📡 Réponse API getPendingCampaigns:', {
        status: response.status,
        data: response.data,
        headers: response.headers
      });

      return {
        success: true,
        campaigns: response.data.campaigns || []
      };
    } catch (error: any) {
      console.error('Erreur lors de la récupération des campagnes en attente:', error);
      console.error('Error details:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la récupération des campagnes',
        campaigns: []
      };
    }
  }

  // Create delivery user
  async createDeliveryUser(deliveryData: DeliveryUserData): Promise<DeliveryCreationResponse> {
    try {
      console.log('🚀 Création d\'un livreur:', deliveryData);

      const response = await api.post('/admin/create-delivery', deliveryData);

      console.log('📡 Réponse API createDeliveryUser:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        message: response.data.message || 'Livreur créé avec succès',
        user: response.data.user
      };
    } catch (error: any) {
      console.error('Erreur lors de la création du livreur:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la création du livreur'
      };
    }
  }

  // Shop Management Functions
  async updateShop(shopId: string, shopData: { name?: string; category?: string; description?: string }): Promise<{success: boolean; message?: string}> {
    try {
      console.log(`🚀 Mise à jour de la boutique ${shopId}:`, shopData);
      
      const response = await api.put(`/admin/shops/${shopId}`, shopData);
      
      console.log('📡 Réponse API updateShop:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        message: response.data.message || 'Boutique mise à jour avec succès'
      };
    } catch (error: any) {
      console.error('Erreur lors de la mise à jour de la boutique:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la mise à jour de la boutique'
      };
    }
  }

  async activateShop(shopId: string): Promise<{success: boolean; message?: string}> {
    try {
      console.log(`🚀 Activation de la boutique ${shopId}`);
      
      const response = await api.patch(`/admin/shops/${shopId}/activate`);
      
      console.log('📡 Réponse API activateShop:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        message: response.data.message || 'Boutique activée avec succès'
      };
    } catch (error: any) {
      console.error('Erreur lors de l\'activation de la boutique:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de l\'activation de la boutique'
      };
    }
  }

  async deactivateShop(shopId: string): Promise<{success: boolean; message?: string}> {
    try {
      console.log(`🚀 Désactivation de la boutique ${shopId}`);
      
      const response = await api.patch(`/admin/shops/${shopId}/deactivate`);
      
      console.log('📡 Réponse API deactivateShop:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        message: response.data.message || 'Boutique désactivée avec succès'
      };
    } catch (error: any) {
      console.error('Erreur lors de la désactivation de la boutique:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la désactivation de la boutique'
      };
    }
  }

  async deleteShop(shopId: string): Promise<{success: boolean; message?: string}> {
    try {
      console.log(`🚀 Suppression de la boutique ${shopId}`);
      
      const response = await api.delete(`/admin/shops/${shopId}`);
      
      console.log('📡 Réponse API deleteShop:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        message: response.data.message || 'Boutique supprimée avec succès'
      };
    } catch (error: any) {
      console.error('Erreur lors de la suppression de la boutique:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la suppression de la boutique'
      };
    }
  }

  async certifyShop(shopId: string, certified: boolean): Promise<{success: boolean; message?: string}> {
    try {
      console.log(`🚀 ${certified ? 'Certification' : 'Décertification'} de la boutique ${shopId}`);
      
      const response = await api.put(`/admin/shops/${shopId}/certify`, { certified });
      
      console.log('📡 Réponse API certifyShop:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        message: response.data.message || `Boutique ${certified ? 'certifiée' : 'décertifiée'} avec succès`
      };
    } catch (error: any) {
      console.error('Erreur lors de la certification de la boutique:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la certification de la boutique'
      };
    }
  }


  // Seller Wallet Recharge Functions
  async getSellersForRecharge(search?: string, page: number = 1, limit: number = 20): Promise<{success: boolean; sellers?: any[]; pagination?: any; message?: string}> {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      console.log('🚀 Récupération des vendeurs pour rechargement');
      
      const response = await api.get(`/admin/sellers/recharge?${params.toString()}`);
      
      console.log('📡 Réponse API getSellersForRecharge:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        sellers: response.data.sellers || [],
        pagination: response.data.pagination
      };
    } catch (error: any) {
      console.error('Erreur lors de la récupération des vendeurs:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la récupération des vendeurs',
        sellers: []
      };
    }
  }

  async rechargeSellerWallet(sellerId: number, amount: number, reason?: string): Promise<{success: boolean; data?: any; message?: string}> {
    try {
      console.log('🚀 Rechargement du portefeuille vendeur:', { sellerId, amount, reason });

      const response = await api.post('/admin/sellers/recharge', {
        seller_id: sellerId,
        amount,
        reason
      });

      console.log('📡 Réponse API rechargeSellerWallet:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        data: response.data.data,
        message: response.data.message || 'Portefeuille rechargé avec succès'
      };
    } catch (error: any) {
      console.error('Erreur lors du rechargement du portefeuille vendeur:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors du rechargement du portefeuille'
      };
    }
  }

  // Get admin wallet statistics
  async getAdminWalletStats(): Promise<{success: boolean; stats?: AdminWalletStats; message?: string}> {
    try {
      console.log('🚀 Récupération des statistiques du portefeuille admin');

      const response = await api.get('/admin/wallet/stats');

      console.log('📡 Réponse API getAdminWalletStats:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        stats: response.data.stats
      };
    } catch (error: any) {
      console.error('Erreur lors de la récupération des statistiques du portefeuille admin:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la récupération des statistiques'
      };
    }
  }

  // Get delivery commission history
  async getDeliveryCommissionHistory(filters: {
    page?: number;
    limit?: number;
    startDate?: string;
    endDate?: string;
    sellerId?: number;
  } = {}): Promise<DeliveryCommissionHistory> {
    try {
      const params = new URLSearchParams();

      if (filters.page) params.append('page', filters.page.toString());
      if (filters.limit) params.append('limit', filters.limit.toString());
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.sellerId) params.append('sellerId', filters.sellerId.toString());

      console.log('🚀 Récupération de l\'historique des commissions de livraison');

      const response = await api.get(`/admin/wallet/delivery-commissions?${params.toString()}`);

      console.log('📡 Réponse API getDeliveryCommissionHistory:', {
        status: response.status,
        data: response.data
      });

      return response.data;
    } catch (error: any) {
      console.error('Erreur lors de la récupération de l\'historique des commissions:', error);
      return {
        success: false,
        commissions: [],
        summary: {
          total_commissions: 0,
          total_amount: 0,
          average_commission: 0,
          min_commission: 0,
          max_commission: 0
        },
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          total_pages: 0
        }
      };
    }
  }

  // Get featured deals
  async getFeaturedDeals(): Promise<FeaturedDealsResponse> {
    try {
      console.log('🚀 Récupération des offres du jour');
      
      const response = await api.get('/admin/featured-deals');
      
      console.log('📡 Réponse API getFeaturedDeals:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        deals: response.data.deals || []
      };
    } catch (error: any) {
      console.error('Erreur lors de la récupération des offres du jour:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la récupération des offres du jour',
        deals: []
      };
    }
  }

  // Set featured deals
  async setFeaturedDeals(productIds: number[]): Promise<{success: boolean; message?: string}> {
    try {
      console.log('🚀 Mise à jour des offres du jour:', productIds);
      
      const response = await api.post('/admin/featured-deals', { product_ids: productIds });
      
      console.log('📡 Réponse API setFeaturedDeals:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        message: response.data.message || 'Offres du jour mises à jour avec succès'
      };
    } catch (error: any) {
      console.error('Erreur lors de la mise à jour des offres du jour:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la mise à jour des offres du jour'
      };
    }
  }

  // Get all products for selection
  async getAllProducts(filters?: {
    search?: string;
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<{success: boolean; products?: FeaturedDeal[]; pagination?: any; message?: string}> {
    try {
      const params = new URLSearchParams();
      
      if (filters?.search) params.append('search', filters.search);
      if (filters?.category) params.append('category', filters.category);
      if (filters?.page) params.append('page', filters.page.toString());
      if (filters?.limit) params.append('limit', filters.limit.toString());

      console.log('🚀 Récupération des produits pour sélection');
      
      const response = await api.get(`/admin/products?${params.toString()}`);
      
      console.log('📡 Réponse API getAllProducts:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        products: response.data.products || [],
        pagination: response.data.pagination
      };
    } catch (error: any) {
      console.error('Erreur lors de la récupération des produits:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la récupération des produits',
        products: []
      };
    }
  }

  // User Management Functions
  async activateUser(userId: string): Promise<{success: boolean; message?: string}> {
    try {
      console.log(`🚀 Activation de l'utilisateur ${userId}`);
      
      const response = await api.patch(`/admin/users/${userId}/activate`);
      
      console.log('📡 Réponse API activateUser:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        message: response.data.message || 'Utilisateur activé avec succès'
      };
    } catch (error: any) {
      console.error('Erreur lors de l\'activation de l\'utilisateur:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de l\'activation de l\'utilisateur'
      };
    }
  }

  async deactivateUser(userId: string): Promise<{success: boolean; message?: string}> {
    try {
      console.log(`🚀 Désactivation de l'utilisateur ${userId}`);
      
      const response = await api.patch(`/admin/users/${userId}/deactivate`);
      
      console.log('📡 Réponse API deactivateUser:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        message: response.data.message || 'Utilisateur désactivé avec succès'
      };
    } catch (error: any) {
      console.error('Erreur lors de la désactivation de l\'utilisateur:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erreur lors de la désactivation de l\'utilisateur'
      };
    }
  }
}

export const adminService = new AdminService();
