import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminOrder } from '../services/adminService';

interface DeliveryOrder extends AdminOrder {
  visitedShops?: number;
  totalShops?: number;
  delivery?: any;
  shops?: Record<number, {
    id: number;
    name: string;
    seller_name: string;
    products: any[];
    approvalStatus: string;
  }>;
}

interface UseDeliveryOrdersOptions {
  isAdminMode?: boolean;
  adminOrders?: AdminOrder[];
  userId?: string;
  page?: number;
  pageSize?: number;
}

const fetchDeliveryOrders = async (
  userId: string,
  page: number = 1,
  pageSize: number = 20
): Promise<{ orders: DeliveryOrder[]; total: number }> => {
  let token = sessionStorage.getItem('somba_token');
  if (!token) {
    token = localStorage.getItem('somba_token');
  }

  if (!token) {
    throw new Error('No authentication token available');
  }

  const response = await fetch(
    `http://localhost:4000/api/delivery/assigned?page=${page}&pageSize=${pageSize}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch delivery orders: ${response.status} ${errorText}`);
  }

  const data = await response.json();

  if (!data.deliveries || !Array.isArray(data.deliveries)) {
    throw new Error('Invalid response format from API');
  }

  // Transformer les données en DeliveryOrder
  const deliveryOrders: DeliveryOrder[] = data.deliveries.map((delivery: any) => ({
    id: delivery.order.id.toString(),
    orderNumber: `ORDER-${delivery.order.id}`,
    buyer: delivery.order.buyer,
    buyer_name: delivery.order.buyer?.name || 'Client inconnu',
    buyer_email: delivery.order.buyer?.email || '',
    buyer_phone: delivery.order.buyer?.phone || '',
    shop: delivery.order.shop,
    shop_name: delivery.order.shop?.name || 'Boutique inconnue',
    seller_name: delivery.order.shop?.seller?.full_name || 'Vendeur inconnu',
    seller_email: '',
    seller_id: delivery.order.shop?.seller?.id || 0,
    buyer_id: delivery.order.buyer?.id || 0,
    shop_id: delivery.order.shop?.id || 0,
    total: parseFloat(delivery.order.total) || 0,
    status:
      delivery.status === 'pending'
        ? 'pending'
        : delivery.status === 'en_attente'
        ? 'pending'
        : delivery.status === 'en_attente_approbation_vendeur'
        ? 'pending'
        : delivery.status === 'collecte_en_cours'
        ? 'processing'
        : delivery.status === 'en_route'
        ? 'shipped'
        : delivery.status === 'livré'
        ? 'delivered'
        : 'pending',
    payment_method: 'mobile_money',
    delivery: {
      id: delivery.id,
      status: delivery.status,
      assigned_at: delivery.assigned_at,
      picked_up_at: delivery.picked_up_at,
      delivered_at: delivery.delivered_at,
      validation_code: delivery.validation_code,
      notes: delivery.notes,
    },
    shipping_address: delivery.order.shipping_address,
    created_at: delivery.order.order_date || delivery.assigned_at,
    items: delivery.order.items || [],
    shops: delivery.order.shops || {}, // Ajouter la structure shops avec les statuts d'approbation
    visitedShops: 0,
    totalShops: Object.keys(delivery.order.shops || {}).length || 1,
  }));

  return {
    orders: deliveryOrders,
    total: data.total || deliveryOrders.length,
  };
};

export const useDeliveryOrders = ({
  isAdminMode = false,
  adminOrders = [],
  userId,
  page = 1,
  pageSize = 20,
}: UseDeliveryOrdersOptions) => {
  const queryClient = useQueryClient();

  // En mode admin, utiliser directement adminOrders
  const adminData = {
    orders: adminOrders
      .filter(
        (order) =>
          order.status === 'processing' ||
          order.status === 'shipped' ||
          order.status === 'delivered'
      )
      .map((order) => ({
        id: order.id,
        orderNumber: `ORDER-${order.id}`,
        buyer_id: order.buyer_id,
        buyer: { name: order.buyer_name, email: order.buyer_email, phone: order.buyer_phone },
        buyer_name: order.buyer_name,
        buyer_email: order.buyer_email,
        buyer_phone: order.buyer_phone,
        shop_id: order.shop_id,
        shop: { name: order.shop_name, address: '' },
        shop_name: order.shop_name,
        seller_id: order.seller_id,
        seller_name: order.seller_name,
        seller_email: order.seller_email,
        total: order.total,
        status: order.status,
        created_at: order.created_at,
        delivery_address: order.shipping_address || '',
        shipping_address: order.shipping_address || '',
        payment_method: order.payment_method,
        items: order.items,
      })),
    total: adminOrders.length,
  };

  const query = useQuery({
    queryKey: ['deliveryOrders', userId, page, pageSize],
    queryFn: () => fetchDeliveryOrders(userId!, page, pageSize),
    enabled: !isAdminMode && !!userId,
    staleTime: 30000, // Les données restent fraîches pendant 30 secondes
    gcTime: 300000, // Cache pendant 5 minutes (React Query v5: renamed from cacheTime)
    refetchOnWindowFocus: true,
    // ✅ FIXED: Disabled polling - WebSocket provides real-time updates
    refetchInterval: false, // WebSocket handles real-time updates, no need for polling
    // 🔥 IMPORTANT: Refetch on mount to ensure fresh data after status changes
    refetchOnMount: true,
  });

  // Mutation pour mettre à jour le statut d'une commande
  const updateOrderStatus = useMutation({
    mutationFn: async ({
      deliveryId,
      status,
      notes,
    }: {
      deliveryId: number;
      status: string;
      notes?: string;
    }) => {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }

      const response = await fetch('http://localhost:4000/api/delivery/status', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ deliveryId, status, notes }),
      });

      if (!response.ok) {
        throw new Error('Failed to update delivery status');
      }

      return response.json();
    },
    onSuccess: () => {
      // 🔥 Invalider et rafraîchir immédiatement les données après mise à jour
      queryClient.invalidateQueries({ queryKey: ['deliveryOrders'] });
      // Forçer un refetch immédiat pour voir les changements tout de suite
      query.refetch();
    },
  });

  return {
    orders: isAdminMode ? adminData.orders : (query.data?.orders || []),
    total: isAdminMode ? adminData.total : (query.data?.total || 0),
    isLoading: isAdminMode ? false : query.isLoading,
    isError: isAdminMode ? false : query.isError,
    error: isAdminMode ? null : query.error,
    refetch: query.refetch,
    updateOrderStatus: updateOrderStatus.mutate,
    isUpdating: updateOrderStatus.isPending,
  };
};

