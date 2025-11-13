import { ApiResponse } from './api';

export interface ShopProduct {
  id: number;
  name: string;
  price: string;
  originalPrice?: string;
  image: string;
  boutique: string;
  isOnSale?: boolean;
  category: string;
  description?: string;
  rating?: number;
  reviews?: number;
  inStock?: boolean;
  sizes?: string[];
  colors?: string[];
  specifications?: { [key: string]: string };
  images?: string[];
  stock?: number;
  shopId: number;
}

export interface AdCampaign {
  id: number;
  title: string;
  description: string;
  image: string;
  link: string;
  type: 'banner' | 'product' | 'promotion';
  isActive: boolean;
  startDate: string;
  endDate: string;
  shopId: number;
}

export interface Promotion {
  id: number;
  title: string;
  description: string;
  discount: number;
  type: 'percentage' | 'fixed';
  minAmount?: number;
  validUntil: string;
  image: string;
  isActive: boolean;
  shopId: number;
}

export interface ShopStats {
  totalProducts: number;
  totalSales: number;
  monthlyRevenue: number;
  totalViews: number;
  conversionRate: number;
  averageRating: number;
  totalReviews: number;
}

class ShopService {
  private baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

  // Récupérer les produits d'une boutique
  async getShopProducts(shopId: number, params?: {
    page?: number;
    limit?: number;
    category?: string;
    sortBy?: string;
    search?: string;
  }): Promise<ApiResponse<{
    products: ShopProduct[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }>> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.page) queryParams.append('page', params.page.toString());
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      if (params?.category) queryParams.append('category', params.category);
      if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
      if (params?.search) queryParams.append('search', params.search);

      const response = await fetch(`${this.baseUrl}/shops/${shopId}/products?${queryParams}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || 'Erreur lors du chargement des produits',
        };
      }

      return {
        success: true,
        data: data,
      };
    } catch (error) {
      console.error('Error fetching shop products:', error);
      return {
        success: false,
        error: 'Erreur de connexion au serveur',
      };
    }
  }

  // Récupérer les campagnes publicitaires d'une boutique
  async getShopAdCampaigns(shopId: number): Promise<ApiResponse<AdCampaign[]>> {
    try {
      const response = await fetch(`${this.baseUrl}/shops/${shopId}/ads`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || 'Erreur lors du chargement des publicités',
        };
      }

      return {
        success: true,
        data: data.ads || [],
      };
    } catch (error) {
      console.error('Error fetching shop ad campaigns:', error);
      return {
        success: false,
        error: 'Erreur de connexion au serveur',
      };
    }
  }

  // Récupérer les promotions d'une boutique
  async getShopPromotions(shopId: number): Promise<ApiResponse<Promotion[]>> {
    try {
      const response = await fetch(`${this.baseUrl}/shops/${shopId}/promotions`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || 'Erreur lors du chargement des promotions',
        };
      }

      return {
        success: true,
        data: data.promotions || [],
      };
    } catch (error) {
      console.error('Error fetching shop promotions:', error);
      return {
        success: false,
        error: 'Erreur de connexion au serveur',
      };
    }
  }

  // Récupérer les meilleures ventes d'une boutique
  async getShopBestsellers(shopId: number, limit: number = 10): Promise<ApiResponse<ShopProduct[]>> {
    try {
      const response = await fetch(`${this.baseUrl}/shops/${shopId}/bestsellers?limit=${limit}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || 'Erreur lors du chargement des meilleures ventes',
        };
      }

      return {
        success: true,
        data: data.products || [],
      };
    } catch (error) {
      console.error('Error fetching shop bestsellers:', error);
      return {
        success: false,
        error: 'Erreur de connexion au serveur',
      };
    }
  }

  // Récupérer les statistiques d'une boutique
  async getShopStats(shopId: number): Promise<ApiResponse<ShopStats>> {
    try {
      const response = await fetch(`${this.baseUrl}/shops/${shopId}/stats`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || 'Erreur lors du chargement des statistiques',
        };
      }

      return {
        success: true,
        data: data.stats,
      };
    } catch (error) {
      console.error('Error fetching shop stats:', error);
      return {
        success: false,
        error: 'Erreur de connexion au serveur',
      };
    }
  }

  // Suivre/Ne plus suivre une boutique
  async followShop(shopId: number): Promise<ApiResponse<{ isFollowing: boolean }>> {
    try {
      const response = await fetch(`${this.baseUrl}/shops/${shopId}/follow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || 'Erreur lors de l\'abonnement à la boutique',
        };
      }

      return {
        success: true,
        data: { isFollowing: data.isFollowing },
      };
    } catch (error) {
      console.error('Error following shop:', error);
      return {
        success: false,
        error: 'Erreur de connexion au serveur',
      };
    }
  }

  // Vérifier si l'utilisateur suit une boutique
  async isFollowingShop(shopId: number): Promise<ApiResponse<{ isFollowing: boolean }>> {
    try {
      const response = await fetch(`${this.baseUrl}/shops/${shopId}/follow-status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || 'Erreur lors de la vérification de l\'abonnement',
        };
      }

      return {
        success: true,
        data: { isFollowing: data.isFollowing },
      };
    } catch (error) {
      console.error('Error checking follow status:', error);
      return {
        success: false,
        error: 'Erreur de connexion au serveur',
      };
    }
  }
}

export const shopService = new ShopService();
