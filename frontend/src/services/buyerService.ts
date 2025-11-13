import api, { BuyerStats, Address, Notification, ApiResponse, endpoints } from './api';

export interface CreateAddressData {
  full_name: string;
  phone?: string;
  city: string;
  district: string;
  street_address: string;
  additional_info?: string;
  is_default?: boolean;
}

export interface UpdateAddressData {
  label?: string;
  fullAddress?: string;
  isDefault?: boolean;
}

export interface NotificationFilters {
  page?: number;
  limit?: number;
}

export interface NotificationListResponse {
  notifications: Notification[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface NotificationPreferences {
  email_notifications?: boolean;
  sms_notifications?: boolean;
  order_delivered?: boolean;
  order_shipped?: boolean;
  profile_update?: boolean;
  email_change?: boolean;
  password_change?: boolean;
  avatar_change?: boolean;
  phone_change?: boolean;
  promo?: boolean;
  system?: boolean;
}

class BuyerService {
  // Get buyer statistics
  async getBuyerStats(): Promise<ApiResponse<BuyerStats>> {
    try {
      const response = await api.get(endpoints.buyer.stats);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la récupération des statistiques',
      };
    }
  }

  // Get user's addresses
  async getAddresses(): Promise<ApiResponse<Address[]>> {
    try {
      const response = await api.get(endpoints.buyer.addresses);
      return {
        success: true,
        data: response.data.addresses,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la récupération des adresses',
      };
    }
  }

  // Add new address
  async addAddress(addressData: CreateAddressData): Promise<ApiResponse<Address>> {
    try {
      const response = await api.post(endpoints.buyer.addresses, addressData);
      return {
        success: true,
        data: response.data.address,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de l\'ajout de l\'adresse',
      };
    }
  }

  // Update address
  async updateAddress(addressId: string, addressData: UpdateAddressData): Promise<ApiResponse<Address>> {
    try {
      const response = await api.put(`${endpoints.buyer.addresses}/${addressId}`, addressData);
      return {
        success: true,
        data: response.data.address,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la mise à jour de l\'adresse',
      };
    }
  }

  // Set default address
  async setDefaultAddress(addressId: string): Promise<ApiResponse<void>> {
    try {
      const response = await api.put(`${endpoints.buyer.addresses}/${addressId}/default`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la définition de l\'adresse par défaut',
      };
    }
  }

  // Delete address
  async deleteAddress(addressId: string): Promise<ApiResponse<{ message: string }>> {
    try {
      const response = await api.delete(`${endpoints.buyer.addresses}/${addressId}`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la suppression de l\'adresse',
      };
    }
  }

  // Get user's notifications
  async getNotifications(filters: NotificationFilters = {}): Promise<ApiResponse<NotificationListResponse>> {
    try {
      const params = new URLSearchParams();

      if (filters.page) params.append('page', filters.page.toString());
      if (filters.limit) params.append('limit', filters.limit.toString());

      const response = await api.get(`${endpoints.buyer.notifications}?${params.toString()}`);
      
      // L'API retourne { success: true, data: { notifications: [...] } }
      // On retourne directement cette structure
      return {
        success: response.data.success,
        data: response.data.data, // { notifications: [...] }
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la récupération des notifications',
      };
    }
  }

  // Mark notification as read
  async markNotificationRead(notificationId: string): Promise<ApiResponse<{ message: string }>> {
    try {
      const response = await api.put(`${endpoints.buyer.notifications}/${notificationId}/read`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors du marquage de la notification',
      };
    }
  }

  // Mark all notifications as read
  async markAllNotificationsRead(): Promise<ApiResponse<{ message: string }>> {
    try {
      const response = await api.put(`${endpoints.buyer.notifications}/mark-all-read`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors du marquage des notifications',
      };
    }
  }

  // Delete notification
  async deleteNotification(notificationId: string): Promise<ApiResponse<{ message: string }>> {
    try {
      const response = await api.delete(`${endpoints.buyer.notifications}/${notificationId}`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la suppression de la notification',
      };
    }
  }

  // Delete all notifications
  async deleteAllNotifications(): Promise<ApiResponse<{ message: string }>> {
    try {
      const response = await api.delete(`${endpoints.buyer.notifications}/delete-all`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la suppression des notifications',
      };
    }
  }

  // Get notification preferences
  async getNotificationPreferences(): Promise<ApiResponse<NotificationPreferences>> {
    try {
      const response = await api.get(`${endpoints.buyer.notifications}/preferences`);
      return {
        success: true,
        data: response.data.preferences,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la récupération des préférences',
      };
    }
  }

  // Update notification preferences
  async updateNotificationPreferences(preferences: NotificationPreferences): Promise<ApiResponse<NotificationPreferences>> {
    try {
      const response = await api.put(`${endpoints.buyer.notifications}/preferences`, preferences);
      return {
        success: true,
        data: response.data.preferences,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.message || 'Erreur lors de la sauvegarde des préférences',
      };
    }
  }

  // Refresh only notifications (optimized for auto-refresh)
  async refreshNotifications(filters: NotificationFilters = {}): Promise<ApiResponse<NotificationListResponse>> {
    return this.getNotifications(filters);
  }
}

const buyerService = new BuyerService();
export default buyerService;