import api, { Order, OrderItem, ApiResponse, endpoints } from './api';

export interface CreateOrderData {
  cartId?: number;
  paymentMethod: 'mobile_money' | 'cash_on_delivery' | 'airtel_money' | 'stripe';
  shippingAddress: string;
  deliveryCommission?: number;
}

export interface OrderFilters {
  status?: 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';
  paymentMethod?: 'mobile_money' | 'cash_on_delivery' | 'airtel_money' | 'stripe';
  page?: number;
  limit?: number;
}

export interface OrderListResponse {
  orders: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class OrderService {
  // Create new order
  async createOrder(orderData: CreateOrderData): Promise<ApiResponse<{ order: Order; paymentUrl?: string }>> {
    try {
      const response = await api.post(endpoints.buyer.orders, orderData);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la création de la commande',
      };
    }
  }

  // Get user's orders
  async getOrders(filters: OrderFilters = {}): Promise<ApiResponse<OrderListResponse>> {
    try {
      const params = new URLSearchParams();

      if (filters.status) params.append('status', filters.status);
      if (filters.page) params.append('page', filters.page.toString());
      if (filters.limit) params.append('limit', filters.limit.toString());

      const url = `${endpoints.buyer.orders}?${params.toString()}`;
      
      console.log('🚀 Récupération des commandes de l\'acheteur:', {
        url,
        filters
      });
      
      const response = await api.get(url);
      
      console.log('📡 Réponse API getOrders (acheteur):', {
        status: response.status,
        data: response.data,
        ordersCount: response.data?.orders?.length || 0,
        firstOrder: response.data?.orders?.[0] || null
      });
      
      // Vérifier si les commandes ont des items
      if (response.data?.orders) {
        response.data.orders.forEach((order: any, index: number) => {
          console.log(`📦 Commande acheteur ${index + 1} (ID: ${order.id}):`, {
            hasItems: !!order.items,
            itemsCount: order.items?.length || 0,
            items: order.items || 'AUCUN ITEM'
          });
        });
      }
      
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      console.error('❌ Erreur lors de la récupération des commandes acheteur:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la récupération des commandes',
      };
    }
  }

  // Get order details by ID
  async getOrderById(orderId: string): Promise<ApiResponse<Order>> {
    try {
      const url = `${endpoints.buyer.orders}/${orderId}`;
      
      console.log('🚀 Récupération des détails de la commande:', {
        orderId,
        url
      });
      
      const response = await api.get(url);
      
      console.log('📡 Réponse API getOrderById:', {
        status: response.status,
        data: response.data,
        hasItems: !!response.data?.items,
        itemsCount: response.data?.items?.length || 0,
        items: response.data?.items || 'AUCUN ITEM'
      });
      
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      console.error('❌ Erreur lors de la récupération des détails de la commande:', {
        orderId,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la récupération de la commande',
      };
    }
  }

  // Cancel order (if allowed)
  async cancelOrder(orderId: string): Promise<ApiResponse<{ message: string }>> {
    try {
      const response = await api.put(`${endpoints.buyer.orders}/${orderId}/cancel`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      console.error('❌ Erreur lors de l\'annulation de la commande:', {
        orderId,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de l\'annulation de la commande',
      };
    }
  }

  // Get order tracking information
  async getOrderTracking(orderId: string): Promise<ApiResponse<{ steps: any[]; currentStep: number }>> {
    try {
      const response = await api.get(`${endpoints.buyer.orders}/${orderId}/tracking`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la récupération du suivi',
      };
    }
  }

  // Request refund for order
  async requestRefund(orderId: string, reason: string): Promise<ApiResponse<{ message: string }>> {
    try {
      const response = await api.post(`${endpoints.buyer.orders}/${orderId}/refund`, { reason });
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la demande de remboursement',
      };
    }
  }

  // Get order invoice/receipt
  async getOrderInvoice(orderId: string): Promise<ApiResponse<{ invoiceUrl: string }>> {
    try {
      const response = await api.get(`${endpoints.buyer.orders}/${orderId}/invoice`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la récupération de la facture',
      };
    }
  }

  // Reorder from existing order
  async reorder(orderId: string): Promise<ApiResponse<{ message: string; cartId: number }>> {
    try {
      const response = await api.post(`${endpoints.buyer.orders}/${orderId}/reorder`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la recommande',
      };
    }
  }

  // Get delivery person assigned to an order
  async getOrderDeliveryPerson(orderId: string): Promise<ApiResponse<{
    id: number;
    name: string;
    phone: string;
    email?: string;
    avatar?: string;
    status: 'available' | 'busy' | 'offline';
  } | null>> {
    try {
      const response = await api.get(`${endpoints.buyer.orders}/${orderId}/delivery-person`);
      return {
        success: true,
        data: response.data.deliveryPerson || null,
      };
    } catch (error: any) {
      // Si l'erreur est 404, cela signifie qu'aucun livreur n'est assigné
      if (error.response?.status === 404) {
        return {
          success: true,
          data: null,
        };
      }
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la récupération du livreur assigné',
      };
    }
  }
}

const orderService = new OrderService();
export default orderService;