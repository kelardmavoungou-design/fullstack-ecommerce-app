import { useState, useEffect } from 'react';

import { useNotifications } from '../contexts/NotificationContext';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

import { Button } from './ui/button';

import { Badge } from './ui/badge';

import { Input } from './ui/input';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';

import {

  Package,

  Search,

  Eye,

  User,

  MapPin,

  Clock,

  Truck,

  CheckCircle,

  AlertCircle,

  Users,

  Calendar,

  DollarSign,

  Phone,

  Mail,

  ArrowRight,

  RefreshCw,

  CreditCard,

  QrCode,

  Key,

  Trash2,

  UserMinus,
  Store,
  Download,
  X

} from 'lucide-react';



interface Order {

  id: string;

  orderNumber: string;

  customer: {

    id: number;

    name: string;

    email: string;

    phone: string;

  };

  totalAmount: number;

  status: 'pending' | 'processing' | 'assigned' | 'in_transit' | 'delivered' | 'cancelled';

  createdAt: string;

  estimatedDelivery: string;

  deliveryAddress: string;

  paymentMethod: string;

  items?: Array<{

    id: number;

    product_id: number;

    product_name: string;

    product_price: number;

    quantity: number;

    name?: string;

    price?: number;

  }>;

  shops: Array<{

    id: number;

    name: string;

    address: string;

    products: string[];

    status: 'pending' | 'collected' | 'delivered';

  }>;

  assignedDeliveryPerson?: {

    id: number;

    name: string;

    phone: string;

    email?: string;

    avatar?: string;

    status: 'available' | 'busy' | 'offline';

  };

  qrCode: string;

  validationCode: string;

}



interface DeliveryPerson {

  id: number;

  name: string;

  phone: string;

  email: string;

  status: 'available' | 'busy' | 'offline';

  currentOrders: number;

  totalDeliveries: number;

  rating: number;

  location?: {

    lat: number;

    lng: number;

  };

}



interface AdminOrderManagementProps {

  onLogout?: () => void;

}



export function AdminOrderManagement({ }: AdminOrderManagementProps) {

  const [orders, setOrders] = useState<Order[]>([]);

  const [deliveryPersons, setDeliveryPersons] = useState<DeliveryPerson[]>([]);

  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [showAssignDialog, setShowAssignDialog] = useState(false);

  const [selectedDeliveryPerson, setSelectedDeliveryPerson] = useState<string>('');

  const [currentView, setCurrentView] = useState<'list' | 'detail'>('list');

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

   const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);

   const [showCancelDialog, setShowCancelDialog] = useState(false);

   const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);

  const [showUnassignDialog, setShowUnassignDialog] = useState(false);

  const [orderToUnassign, setOrderToUnassign] = useState<Order | null>(null);
  const [connectionStats, setConnectionStats] = useState<{
    total: number;
    deliveries: number;
    admins: number;
    others: number;
  } | null>(null);

  const { addNotification } = useNotifications();



  useEffect(() => {

    loadOrders();

    loadDeliveryPersons();

    loadConnectionStats();

    // Écouter les notifications de livraison terminée
    const handleDeliveryCompleted = (data: any) => {
      console.log('Livraison terminée reçue:', data);
      addNotification(`Livraison #${data.deliveryId} terminée avec succès`, 'success');
      // Actualiser les commandes pour refléter le nouveau statut
      loadOrders();
    };

    // Ajouter l'écouteur d'événement
    window.addEventListener('admin-delivery-completed', handleDeliveryCompleted);

    // Nettoyage
    return () => {
      window.removeEventListener('admin-delivery-completed', handleDeliveryCompleted);
    };

  }, []);

  // Écouter l'événement pour voir une commande depuis AdminDashboard
  useEffect(() => {
    const handleViewOrder = async (event: CustomEvent) => {
      const { orderId } = event.detail;
      if (!orderId) return;

      try {
        // Chercher d'abord dans les commandes déjà chargées
        const foundOrder = orders.find(o => 
          o.id === orderId || 
          o.id.toString() === orderId.toString() ||
          o.orderNumber === orderId ||
          o.orderNumber.toLowerCase().includes(orderId.toLowerCase())
        );

        if (foundOrder) {
          handleViewOrderDetails(foundOrder);
          addNotification(`Détails de la commande #${foundOrder.orderNumber} affichés`, 'success');
          return;
        }

        // Si la commande n'est pas trouvée, charger depuis l'API
        let token = sessionStorage.getItem('somba_token');
        if (!token) {
          token = localStorage.getItem('somba_token');
        }

        if (!token) {
          addNotification('Aucun token d\'authentification trouvé', 'error');
          return;
        }

        const response = await fetch(`http://localhost:4000/api/admin/orders/${orderId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const orderData = await response.json();
          
          // Mapper les données de l'API vers le format Order
          const order: Order = {
            id: orderData.id.toString(),
            orderNumber: orderData.order_number || `CMD-${orderData.id}`,
            customer: {
              id: orderData.buyer_id,
              name: orderData.buyer_name || 'Client inconnu',
              email: orderData.buyer_email || '',
              phone: orderData.buyer_phone || ''
            },
            totalAmount: parseFloat(orderData.total) || 0,
            status: orderData.delivery_status === 'livré' ? 'delivered' : 
                    orderData.delivery_person_id ? 'assigned' : 
                    mapBackendStatusToFrontend(orderData.status),
            createdAt: orderData.created_at,
            estimatedDelivery: orderData.estimated_delivery || '',
            deliveryAddress: orderData.shipping_address || '',
            paymentMethod: orderData.payment_method || 'mobile_money',
            items: orderData.items || [],
            shops: orderData.shops || [],
            assignedDeliveryPerson: orderData.delivery_person_id ? {
              id: orderData.delivery_person_id,
              name: orderData.delivery_person_name || 'Livreur inconnu',
              phone: orderData.delivery_person_phone || '',
              email: orderData.delivery_person_email || '',
              avatar: orderData.delivery_person_avatar || undefined,
              status: orderData.delivery_status === 'en_attente' ? 'busy' : 'busy'
            } : undefined,
            qrCode: orderData.qr_code || '',
            validationCode: orderData.validation_code || ''
          };

          handleViewOrderDetails(order);
          addNotification(`Détails de la commande #${order.orderNumber} affichés`, 'success');
        } else {
          addNotification('Commande introuvable', 'error');
        }
      } catch (error) {
        console.error('Erreur lors du chargement de la commande:', error);
        addNotification('Erreur lors du chargement de la commande', 'error');
      }
    };

    // Wrapper pour l'événement personnalisé
    const eventHandler = (event: Event) => {
      const customEvent = event as CustomEvent;
      handleViewOrder(customEvent);
    };

    // Ajouter l'écouteur d'événement
    window.addEventListener('admin-view-order', eventHandler);

    // Nettoyage
    return () => {
      window.removeEventListener('admin-view-order', eventHandler);
    };
  }, [orders]);



  // Fonction pour rafraîchir toutes les données

  const refreshData = async () => {

    setLoading(true);

    try {

      await Promise.all([

        loadOrders(),

        loadDeliveryPersons(),

        loadConnectionStats()

      ]);

    } catch (error) {

      console.error('Erreur lors du rafraîchissement des données:', error);

    } finally {

      setLoading(false);

    }

  };

  // Fonction pour charger les statistiques de connexion

  const loadConnectionStats = async () => {

    try {

      let token = sessionStorage.getItem('somba_token');

      if (!token) {

        token = localStorage.getItem('somba_token');

      }

      

      if (!token) {

        console.warn('No token available for connection stats');

        return;

      }

      const response = await fetch('http://localhost:4000/api/admin/deliveries/connection-stats', {

        headers: {

          'Authorization': `Bearer ${token}`

        }

      });

      if (response.ok) {

        const data = await response.json();

        if (data.connectionStats) {

          setConnectionStats(data.connectionStats);

          console.log('Statistiques de connexion:', data.connectionStats);

        }

      } else {

        console.error('Erreur API statistiques de connexion:', response.status, response.statusText);

      }

    } catch (error) {

      console.error('Erreur lors du chargement des statistiques de connexion:', error);

    }

  };



  const loadOrders = async () => {

    setLoading(true);

    try {

      // Charger les commandes depuis l'API backend

      let token = sessionStorage.getItem('somba_token');

      if (!token) {

        token = localStorage.getItem('somba_token');

      }

      

      if (!token) {

        addNotification('Aucun token d\'authentification trouvé', 'warning');

        setOrders([]);

        return;

      }



      const response = await fetch('http://localhost:4000/api/admin/orders', {

        headers: {

          'Authorization': `Bearer ${token}`

        }

      });



      if (response.ok) {

        const data = await response.json();

        if (data.orders) {

          // Mapper les données de l'API vers le format frontend

          const orders: Order[] = data.orders.map((order: any) => ({

            id: order.id.toString(),

            orderNumber: order.order_number || `CMD-${order.id}`,

            customer: {

              id: order.buyer_id,

              name: order.buyer_name || 'Client inconnu',

              email: order.buyer_email || '',

              phone: order.buyer_phone || ''

            },

            totalAmount: parseFloat(order.total) || 0,

            status: order.delivery_status === 'livré' ? 'delivered' : 
                    order.delivery_person_id ? 'assigned' : 
                    mapBackendStatusToFrontend(order.status),

            createdAt: order.created_at,

            estimatedDelivery: order.estimated_delivery || '',

            deliveryAddress: order.shipping_address || '',

            paymentMethod: order.payment_method || 'mobile_money',

            items: order.items || [],

            shops: order.shops || [],

            assignedDeliveryPerson: order.delivery_person_id ? {

              id: order.delivery_person_id,

              name: order.delivery_person_name || 'Livreur inconnu',

              phone: order.delivery_person_phone || '',

              email: order.delivery_person_email || '',

              avatar: order.delivery_person_avatar || undefined,

              status: order.delivery_status === 'en_attente' ? 'busy' : 'busy'

            } : undefined,

            qrCode: order.qr_code || '',

            validationCode: order.validation_code || ''

          }));

          setOrders(orders);

          addNotification(`${orders.length} commande(s) chargée(s) avec succès`, 'success');

        }

      } else {

        addNotification('Erreur lors du chargement des commandes', 'error');

        setOrders([]);

      }

    } catch (error) {

      addNotification(`Erreur lors du chargement des commandes: ${error instanceof Error ? error.message : 'Erreur inconnue'}`, 'error');

      setOrders([]);

    } finally {

      setLoading(false);

    }

  };



  // Mapper les statuts backend vers frontend

  const mapBackendStatusToFrontend = (backendStatus: string): Order['status'] => {

    switch (backendStatus.toLowerCase()) {

      case 'pending':

        return 'pending';

      case 'paid':

        return 'processing';

      case 'assigned':

      case 'en_attente':

        return 'assigned';

      case 'shipped':

      case 'en_route':

        return 'in_transit';

      case 'delivered':

      case 'livré':

        return 'delivered';

      case 'cancelled':

      case 'échoué':

        return 'cancelled';

      default:

        return 'pending';

    }

  };



  const loadDeliveryPersons = async () => {

    try {

      // Charger les livreurs depuis l'API backend

      let token = sessionStorage.getItem('somba_token');

      if (!token) {

        token = localStorage.getItem('somba_token');

      }

      

      if (!token) {

        console.warn('No token available, skipping delivery persons load');

        setDeliveryPersons([]);

        return;

      }



      const response = await fetch('http://localhost:4000/api/admin/delivery-personnel', {

        headers: {

          'Authorization': `Bearer ${token}`

        }

      });



      if (response.ok) {

        const data = await response.json();

        

        if (data.deliveryPersonnel) {

          // Mapper les données de l'API vers le format frontend

          const deliveryPersons: DeliveryPerson[] = data.deliveryPersonnel.map((person: any) => ({

            id: parseInt(person.id),

            name: person.full_name || 'Livreur inconnu',

            phone: person.phone_number || '',

            email: person.email || '',

            status: mapBackendDeliveryStatusToFrontend(person.availability),

            currentOrders: person.active_deliveries || 0,

            totalDeliveries: 0, // Pas disponible dans cette API

            rating: 0, // Pas disponible dans cette API

            location: undefined

          }));

          

          setDeliveryPersons(deliveryPersons);

        } else {

          console.warn('Pas de deliveryPersonnel dans la réponse API');

        }

      } else {

        console.error('Erreur API livreurs:', response.status, response.statusText);

        setDeliveryPersons([]);

      }

    } catch (error) {

      console.error('Erreur lors du chargement des livreurs:', error);

      setDeliveryPersons([]);

    }

  };



  // Mapper les statuts de livreur backend vers frontend

  const mapBackendDeliveryStatusToFrontend = (backendStatus: string): DeliveryPerson['status'] => {

    switch (backendStatus?.toLowerCase()) {

      case 'available':

        return 'available';

      case 'busy':

        return 'busy';

      case 'overloaded':

        return 'busy'; // Considérer overloaded comme busy

      case 'offline':

        return 'offline';

      default:

        return 'available'; // Par défaut, considérer comme disponible

    }

  };



  const getStatusColor = (status: string) => {

    switch (status) {

      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';

      case 'processing': return 'bg-blue-100 text-blue-800 border-blue-200';

      case 'assigned': return 'bg-purple-100 text-purple-800 border-purple-200';

      case 'in_transit': return 'bg-green-100 text-green-800 border-green-200';

      case 'delivered': return 'bg-green-100 text-green-800 border-green-200';

      case 'cancelled': return 'bg-destructive text-white border-red-200';

      default: return 'bg-gray-100 text-gray-800 border-gray-200';

    }

  };



  const getStatusLabel = (status: string) => {

    switch (status) {

      case 'pending': return 'En attente';

      case 'processing': return 'En traitement';

      case 'assigned': return 'Assignée';

      case 'in_transit': return 'En cours';

      case 'delivered': return 'Livrée';

      case 'cancelled': return 'Annulée';

      default: return status;

    }

  };



  const getPaymentMethodLabel = (method: string) => {

    switch (method?.toLowerCase()) {

      case 'cash_on_delivery': return 'Paiement à la livraison';

      case 'mobile_money': return 'Mobile Money';

      case 'airtel_money': return 'Airtel Money';

      case 'stripe': return 'Carte bancaire';

      case 'card': return 'Carte bancaire';

      default: return method;

    }

  };





  const filteredOrders = orders.filter(order => {

    const matchesSearch = order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||

                         order.customer.name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;

    return matchesSearch && matchesStatus;

  });



  const availableDeliveryPersons = deliveryPersons.filter(dp => dp.status === 'available');



  const handleAssignDelivery = (orderId: string) => {

    const order = orders.find(o => o.id === orderId);

    if (order) {

      setSelectedOrder(order);

      setShowAssignDialog(true);

    }

  };



  const confirmAssignment = async () => {

    if (selectedOrder && selectedDeliveryPerson) {

      try {

        const deliveryPerson = deliveryPersons.find(dp => dp.id.toString() === selectedDeliveryPerson);

        

        let token = sessionStorage.getItem('somba_token');

        if (!token) {

          token = localStorage.getItem('somba_token');

        }

        

        if (!token) {

          console.error('No token available for assignment');

          return;

        }



        // Appeler l'API pour assigner la commande

        const orderId = parseInt(selectedOrder.id);

        const deliveryPersonId = parseInt(selectedDeliveryPerson);

        

        // Afficher les informations de débogage dans une notification

        addNotification(`Tentative d'assignation - Commande: ${selectedOrder.id} (${orderId}), Livreur: ${selectedDeliveryPerson} (${deliveryPersonId})`, 'info');

        

        if (isNaN(orderId) || isNaN(deliveryPersonId)) {

          addNotification('Erreur: ID de commande ou de livreur invalide', 'error');

          return;

        }

        

        const response = await fetch(`http://localhost:4000/api/admin/deliveries/assign-to-order`, {

          method: 'POST',

          headers: {

            'Content-Type': 'application/json',

            'Authorization': `Bearer ${token}`

          },

          body: JSON.stringify({

            order_id: orderId,

            delivery_person_id: deliveryPersonId

          })

        });



        if (response.ok) {

          await response.json();

          

          // Mettre à jour l'état local avec les données de l'API

          setOrders(prev => prev.map(order => 

            order.id === selectedOrder.id 

              ? { 

                  ...order, 

                  status: 'assigned' as const,

                  assignedDeliveryPerson: deliveryPerson ? {

                    id: deliveryPerson.id,

                    name: deliveryPerson.name,

                    phone: deliveryPerson.phone,

                    status: 'busy' as const

                  } : undefined

                }

              : order

          ));



          setDeliveryPersons(prev => prev.map(dp => 

            dp.id.toString() === selectedDeliveryPerson

              ? { ...dp, status: 'busy' as const, currentOrders: dp.currentOrders + 1 }

              : dp

          ));



          addNotification(`Commande ${selectedOrder.orderNumber} assignée avec succès à ${deliveryPerson?.name}`, 'success');

        } else {

          const errorData = await response.json();

          addNotification(`Erreur lors de l'assignation: ${errorData.message || 'Erreur inconnue'}`, 'error');

        }

      } catch (error) {

        addNotification(`Erreur lors de l'assignation: ${error instanceof Error ? error.message : 'Erreur inconnue'}`, 'error');

      }



      setShowAssignDialog(false);

      setSelectedOrder(null);

      setSelectedDeliveryPerson('');

    }

  };

  // Fonction pour ouvrir le dialogue de confirmation de retrait d'assignation
  const handleUnassignDelivery = (order: Order) => {
    setOrderToUnassign(order);
    setShowUnassignDialog(true);
  };

  // Fonction pour confirmer le retrait d'assignation
  const confirmUnassignDelivery = async () => {
    if (!orderToUnassign) return;

    try {
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }

      if (!token) {
        addNotification('Erreur: Token d\'authentification non disponible', 'error');
        return;
      }

      const orderId = parseInt(orderToUnassign.id);
      if (isNaN(orderId)) {
        addNotification('Erreur: ID de commande invalide', 'error');
        return;
      }

      const response = await fetch(`http://localhost:4000/api/admin/deliveries/unassign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          order_id: orderId,
          notes: `Assignation retirée par l'administrateur le ${new Date().toLocaleString('fr-FR')}`
        })
      });

      if (response.ok) {
        const result = await response.json();
        addNotification(result.message, 'success');
        
        // Mettre à jour l'état local
        setOrders(prev => prev.map(o => 
          o.id === orderToUnassign.id 
            ? { 
                ...o, 
                status: 'pending' as const,
                assignedDeliveryPerson: undefined
              }
            : o
        ));
        
        // Recharger les données pour s'assurer de la cohérence
        loadOrders();
      } else {
        const errorData = await response.json();
        addNotification(errorData.message || 'Erreur lors du retrait de l\'assignation', 'error');
      }
    } catch (error) {
      console.error('Erreur lors du retrait de l\'assignation:', error);
      addNotification('Erreur lors du retrait de l\'assignation', 'error');
    } finally {
      setShowUnassignDialog(false);
      setOrderToUnassign(null);
    }
  };

  const handleViewOrderDetails = (order: Order) => {

    setSelectedOrder(order);

    setCurrentView('detail');

  };



  const handleBackToList = () => {

    setCurrentView('list');

    setSelectedOrder(null);

  };





  const handleDeleteOrder = (order: Order) => {

     setOrderToDelete(order);

     setShowDeleteDialog(true);

   };

   const handleCancelOrder = (order: Order) => {

     setOrderToCancel(order);

     setShowCancelDialog(true);

   };



  const confirmDeleteOrder = async () => {

     if (orderToDelete) {

       try {

         let token = sessionStorage.getItem('somba_token');

         if (!token) {

           token = localStorage.getItem('somba_token');

         }


         if (!token) {

           console.error('No token available for deletion');

           alert('Erreur: Token d\'authentification manquant');

           return;

         }



         // Appeler l'API pour supprimer la commande

         const response = await fetch(`http://localhost:4000/api/admin/orders/${orderToDelete.id}`, {

           method: 'DELETE',

           headers: {

             'Authorization': `Bearer ${token}`

           }

         });



         if (response.ok) {

           // Mettre à jour l'état local en supprimant la commande

           setOrders(prev => prev.filter(order => order.id !== orderToDelete.id));



           addNotification(`Commande ${orderToDelete.orderNumber} supprimée avec succès`, 'success');

         } else {

           const errorData = await response.json();

           addNotification(`Erreur lors de la suppression: ${errorData.message || 'Erreur inconnue'}`, 'error');

         }

       } catch (error) {

         addNotification(`Erreur lors de la suppression: ${error instanceof Error ? error.message : 'Erreur inconnue'}`, 'error');

       }



       setShowDeleteDialog(false);

       setOrderToDelete(null);

     }

   };

   const confirmCancelOrder = async () => {

     if (orderToCancel) {

       try {

         let token = sessionStorage.getItem('somba_token');

         if (!token) {

           token = localStorage.getItem('somba_token');

         }


         if (!token) {

           console.error('No token available for cancellation');

           alert('Erreur: Token d\'authentification manquant');

           return;

         }

         // Appeler l'API pour annuler la commande

         const response = await fetch(`http://localhost:4000/api/admin/orders/${orderToCancel.id}/cancel`, {

           method: 'PUT',

           headers: {

             'Content-Type': 'application/json',

             'Authorization': `Bearer ${token}`

           },

           body: JSON.stringify({

             reason: 'Annulée par l\'administrateur',

             cancelled_by: 'admin'

           })

         });

         if (response.ok) {

           // Mettre à jour l'état local en changeant le statut à cancelled

           setOrders(prev => prev.map(order =>

             order.id === orderToCancel.id

               ? { ...order, status: 'cancelled' as const }

               : order

           ));

           addNotification(`Commande ${orderToCancel.orderNumber} annulée avec succès`, 'success');

           // Envoyer une notification à l'admin

           addNotification(`Commande ${orderToCancel.orderNumber} a été annulée par l'administrateur`, 'info');

         } else {

           const errorData = await response.json();

           addNotification(`Erreur lors de l'annulation: ${errorData.message || 'Erreur inconnue'}`, 'error');

         }

       } catch (error) {

         addNotification(`Erreur lors de l'annulation: ${error instanceof Error ? error.message : 'Erreur inconnue'}`, 'error');

       }

       setShowCancelDialog(false);

       setOrderToCancel(null);

     }

   };



  if (loading) {

    return (

      <div className="flex items-center justify-center py-12">

        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-somba-primary"></div>

        <span className="ml-2">Chargement des commandes...</span>

      </div>

    );

  }



  // Si on est en vue détail, afficher les détails de la commande

  if (currentView === 'detail' && selectedOrder) {

    return (

      <div className="space-y-6">

        {/* En-tête avec bouton retour */}

        <div className="flex justify-between items-center">

          <div className="flex items-center space-x-4">

            <Button onClick={handleBackToList} variant="outline" size="sm">

              <ArrowRight className="h-4 w-4 mr-2 rotate-180" />

              Retour à la liste

            </Button>

            <div>

              <h1 className="text-2xl font-bold text-somba-primary">

                Détails de la commande {selectedOrder.orderNumber}

              </h1>

              <p className="text-gray-600">Informations complètes sur la commande et le client</p>

            </div>

          </div>

          <Button
            variant="outline"
            size="sm"
            className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
            onClick={() => {
              // Afficher un message "Fonctionnalité en développement"
              addNotification('Fonctionnalité en développement: La génération de factures sera bientôt disponible', 'info');
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            Facture
          </Button>

        </div>



        {/* Contenu des détails */}

        <div className="space-y-6">

          {/* Informations client */}

          <Card>

            <CardHeader>

              <CardTitle className="flex items-center">

                <User className="h-5 w-5 mr-2" />

                Informations client

              </CardTitle>

              <CardDescription>

                Détails du client et informations de livraison

              </CardDescription>

            </CardHeader>

            <CardContent>

              <div className="space-y-6">

                {/* Informations personnelles */}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                  <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">

                    <div className="flex items-center mb-2">

                      <User className="h-4 w-4 text-blue-600 mr-2" />

                      <p className="text-sm font-medium text-blue-800">Nom complet</p>

                    </div>

                    <p className="font-semibold text-gray-900">{selectedOrder.customer.name}</p>

                  </div>

                  <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200">

                    <div className="flex items-center mb-2">

                      <Phone className="h-4 w-4 text-green-600 mr-2" />

                      <p className="text-sm font-medium text-green-800">Téléphone</p>

                    </div>

                    <p className="font-semibold text-gray-900">{selectedOrder.customer.phone}</p>

                  </div>

                  <div className="p-4 bg-gradient-to-br from-purple-50 to-violet-50 rounded-lg border border-purple-200">

                    <div className="flex items-center mb-2">

                      <Mail className="h-4 w-4 text-purple-600 mr-2" />

                      <p className="text-sm font-medium text-purple-800">Email</p>

                    </div>

                    <p className="font-semibold text-gray-900">{selectedOrder.customer.email || 'Non renseigné'}</p>

                  </div>

                </div>

                {/* Adresse de livraison */}

                <div className="p-4 bg-gradient-to-r from-orange-50 to-red-50 rounded-lg border border-orange-200">

                  <div className="flex items-center mb-3">

                    <MapPin className="h-5 w-5 text-orange-600 mr-2" />

                    <p className="text-sm font-medium text-orange-800">Adresse de livraison</p>

                  </div>

                  <p className="font-medium text-gray-900 leading-relaxed">{selectedOrder.deliveryAddress}</p>

                </div>

              </div>

            </CardContent>

          </Card>


          {/* Produits commandés */}

          <Card>

            <CardHeader>

              <CardTitle className="flex items-center">

                <Package className="h-5 w-5 mr-2" />

                Produits commandés

              </CardTitle>

              <CardDescription>

                Détail des articles commandés avec quantités et prix

              </CardDescription>

            </CardHeader>

            <CardContent>

              <div className="space-y-4">

                {selectedOrder.shops.map((shop) => (

                  <div key={shop.id} className="border border-gray-200 rounded-lg p-4">

                    {/* En-tête boutique */}

                    <div className="flex items-center justify-between mb-4">

                      <div className="flex items-center space-x-3">

                        <div className="w-8 h-8 bg-gradient-to-br from-[#003333] to-[#FF6600] rounded-full flex items-center justify-center">

                          <span className="text-white font-bold text-xs">

                            {shop.name.split(' ').map(n => n[0]).join('').slice(0, 2)}

                          </span>

                        </div>

                        <div>

                          <h4 className="font-semibold text-[#003333]">{shop.name}</h4>

                          <p className="text-sm text-gray-600">{shop.address}</p>

                        </div>

                      </div>

                      <Badge className={`px-3 py-1 text-xs font-medium ${

                        shop.status === 'pending' 

                          ? 'bg-[#FF6600] text-white' 

                          : shop.status === 'collected' 

                            ? 'bg-[#00AA00] text-white' 

                            : 'bg-gray-500 text-white'

                      }`}>

                        {shop.status === 'pending' ? 'En attente' :

                         shop.status === 'collected' ? 'Récupéré' : 'Livré'}

                      </Badge>

                    </div>

                    {/* Liste des produits */}

                    <div className="space-y-2">

                      {shop.products.length > 0 ? (

                        shop.products.map((product, index) => (

                          <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">

                            <div className="flex items-center space-x-3">

                              <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center border border-gray-200">

                                <Package className="w-4 h-4 text-gray-600" />

                              </div>

                              <div>

                                <p className="font-medium text-gray-900">{product}</p>

                                <p className="text-sm text-gray-500">Produit #{index + 1}</p>

                              </div>

                            </div>

                            <div className="text-right">

                              <p className="text-sm font-medium text-gray-900">Quantité: 1</p>

                            </div>

                          </div>

                        ))

                      ) : (

                        <div className="text-center py-8 text-gray-500">

                          <Package className="w-12 h-12 mx-auto mb-2 text-gray-300" />

                          <p>Aucun produit disponible</p>

                        </div>

                      )}

                    </div>

                  </div>

                ))}

              </div>

            </CardContent>

          </Card>



          {/* Suivi de livraison */}

          <Card>

            <CardHeader>

              <CardTitle className="flex items-center">

                <Truck className="h-5 w-5 mr-2" />

                Suivi de livraison

              </CardTitle>

              <CardDescription>

                Statut de la commande et informations de livraison

              </CardDescription>

            </CardHeader>

            <CardContent>

              <div className="space-y-6">

                {/* Statut actuel */}

                <div className="flex items-center justify-between p-4 bg-somba-primary/10 from-blue-50 to-indigo-50 rounded-lg border border-blue-200">

                  <div className="flex items-center space-x-3">

                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${

                      selectedOrder.status === 'delivered' ? 'bg-green-100' :

                      selectedOrder.status === 'in_transit' ? 'bg-blue-100' :

                      selectedOrder.status === 'assigned' ? 'bg-yellow-100' :

                      'bg-gray-100'

                    }`}>

                      {selectedOrder.status === 'delivered' ? <CheckCircle className="w-6 h-6 text-green-600" /> :

                       selectedOrder.status === 'in_transit' ? <Truck className="w-6 h-6 text-blue-600" /> :

                       selectedOrder.status === 'assigned' ? <Users className="w-6 h-6 text-yellow-600" /> :

                       <Clock className="w-6 h-6 text-gray-600" />}

                    </div>

                    <div>

                      <p className="font-semibold text-gray-900">{getStatusLabel(selectedOrder.status)}</p>

                      <p className="text-sm text-gray-600">

                        {selectedOrder.status === 'delivered' ? 'Commande livrée avec succès' :

                         selectedOrder.status === 'in_transit' ? 'En cours de livraison' :

                         selectedOrder.status === 'assigned' ? 'Livreur assigné' :

                         'En attente de traitement'}

                      </p>

                    </div>

                  </div>

                  <Badge className={getStatusColor(selectedOrder.status)}>

                    {getStatusLabel(selectedOrder.status)}

                  </Badge>

                </div>

                {/* Informations livreur */}

                {selectedOrder.assignedDeliveryPerson && (

                  <div className="p-6 bg-somba-light  rounded-lg border border-green-200">

                    <div className="flex items-center justify-between mb-4">

                      <div className="flex items-center space-x-4">

                        {/* Photo de profil du livreur */}

                        <div className="relative">

                          {selectedOrder.assignedDeliveryPerson.avatar ? (

                            <img 

                              src={selectedOrder.assignedDeliveryPerson.avatar} 

                              alt={`Photo de ${selectedOrder.assignedDeliveryPerson.name}`}

                              className="w-16 h-16 rounded-full object-cover border-3 border-white shadow-md"

                              onError={(e) => {

                                e.currentTarget.style.display = 'none';

                                e.currentTarget.nextElementSibling?.classList.remove('hidden');

                              }}

                            />

                          ) : null}

                          

                          {/* Avatar de fallback */}

                          <div className={`w-16 h-16 bg-somba-primary from-[#003333] to-[#FF6600] rounded-full flex items-center justify-center border-3 border-white shadow-md ${

                            selectedOrder.assignedDeliveryPerson.avatar ? 'hidden' : ''

                          }`}>

                            <span className="text-white font-bold text-lg">

                              {selectedOrder.assignedDeliveryPerson.name.split(' ').map(n => n[0]).join('').slice(0, 2)}

                            </span>

                          </div>

                          

                          {/* Indicateur de statut */}

                          <div className={`bg-green-500 absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-3 border-white shadow-sm ${

                            selectedOrder.assignedDeliveryPerson.status === 'available' ? 'bg-[#00AA00]' : 

                            selectedOrder.assignedDeliveryPerson.status === 'busy' ? 'bg-[#FF6600]' : 'bg-gray-500'

                          }`}></div>

                        </div>

                        {/* Informations du livreur */}

                        <div className="flex-1">

                          <h4 className="font-semibold text-[#003333] text-lg">{selectedOrder.assignedDeliveryPerson.name}</h4>

                          <div className="space-y-1">

                            <p className="text-sm text-gray-600 flex items-center">

                              <Phone className="w-3 h-3 mr-2" />

                              {selectedOrder.assignedDeliveryPerson.phone}

                            </p>

                            {selectedOrder.assignedDeliveryPerson.email && (

                              <p className="text-sm text-gray-600 flex items-center">

                                <Mail className="w-3 h-3 mr-2" />

                                {selectedOrder.assignedDeliveryPerson.email}

                              </p>

                            )}

                          </div>

                        </div>

                      </div>

                      {/* Badge de statut */}

                      <Badge className={`px-4 py-2 text-sm font-medium shadow-sm bg-somba-primary ${

                        selectedOrder.assignedDeliveryPerson.status === 'busy' 

                          ? 'bg-[#FF6600] text-white border-[#FF6600]' 

                          : selectedOrder.assignedDeliveryPerson.status === 'available' 

                            ? 'bg-somba-primary text-white border-[#00AA00]' 

                            : 'bg-gray-500 text-white border-gray-500'

                      }`}>

                        <div className={`w-2 h-2 rounded-full mr-2 bg-somba-light ${

                          selectedOrder.assignedDeliveryPerson.status === 'busy' ? 'bg-white' : 

                          selectedOrder.assignedDeliveryPerson.status === 'available' ? 'bg-white' : 'bg-white'

                        }`}></div>

                        {selectedOrder.assignedDeliveryPerson.status === 'busy' ? 'Occupé' : 

                         selectedOrder.assignedDeliveryPerson.status === 'available' ? 'Disponible' : 'Hors ligne'}

                      </Badge>

                    </div>

                  </div>

                )}

                {/* Dates importantes */}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <div className="p-4 bg-gradient-to-br from-purple-50 to-violet-50 rounded-lg border border-purple-200">

                    <div className="flex items-center mb-2">

                      <Calendar className="w-4 h-4 text-purple-600 mr-2" />

                      <p className="text-sm font-medium text-purple-800">Date de commande</p>

                    </div>

                    <p className="font-semibold text-gray-900">

                      {new Date(selectedOrder.createdAt).toLocaleDateString('fr-FR', {

                        weekday: 'long',

                        year: 'numeric',

                        month: 'long',

                        day: 'numeric'

                      })}

                    </p>

                  </div>

                  <div className="p-4 bg-gradient-to-br from-orange-50 to-red-50 rounded-lg border border-orange-200">

                    <div className="flex items-center mb-2">

                      <Clock className="w-4 h-4 text-orange-600 mr-2" />

                      <p className="text-sm font-medium text-orange-800">Livraison prévue</p>

                    </div>

                    <p className="font-semibold text-gray-900">

                      {selectedOrder.estimatedDelivery ? 

                        new Date(selectedOrder.estimatedDelivery).toLocaleDateString('fr-FR', {

                          weekday: 'long',

                          year: 'numeric',

                          month: 'long',

                          day: 'numeric'

                        }) : 'Non définie'}

                    </p>

                  </div>

                </div>

              </div>

            </CardContent>

          </Card>



          {/* Détails de la commande assignée à un livreur */}

          <Card>

            <CardHeader>

              <CardTitle className="flex items-center">

                <Truck className="h-5 w-5 mr-2" />

                Détails de la commande assignée

              </CardTitle>

              <CardDescription>

                Informations complètes sur la commande et le livreur assigné

              </CardDescription>

            </CardHeader>

            <CardContent>

              <div className="space-y-6">

                {/* Informations générales de la commande */}
                <div className="p-6 bg-gray-50 from-gray-50 to-slate-50 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-somba-primary from-[#003333] to-[#FF6600] rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-lg">#</span>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">Commande {selectedOrder.orderNumber}</h4>
                        <p className="text-sm text-gray-600">{new Date(selectedOrder.createdAt).toLocaleDateString('fr-FR')}</p>
                      </div>
                    </div>
                    <Badge className={getStatusColor(selectedOrder.status)}>
                      {getStatusLabel(selectedOrder.status)}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <User className="w-4 h-4 text-gray-500" />
                        <span className="text-sm text-gray-600">Client:</span>
                        <span className="font-medium">{selectedOrder.customer.name}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Phone className="w-4 h-4 text-gray-500" />
                        <span className="text-sm text-gray-600">Téléphone:</span>
                        <span className="font-medium">{selectedOrder.customer.phone}</span>
                      </div>
                      {selectedOrder.customer.email && (
                        <div className="flex items-center space-x-2">
                          <Mail className="w-4 h-4 text-gray-500" />
                          <span className="text-sm text-gray-600">Email:</span>
                          <span className="font-medium">{selectedOrder.customer.email}</span>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <DollarSign className="w-4 h-4 text-gray-500" />
                        <span className="text-sm text-gray-600">Montant total:</span>
                        <span className="font-medium">{selectedOrder.totalAmount.toLocaleString('fr-FR')} FCFA</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <CreditCard className="w-4 h-4 text-gray-500" />
                        <span className="text-sm text-gray-600">Paiement:</span>
                        <span className="font-medium">{getPaymentMethodLabel(selectedOrder.paymentMethod)}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-4 h-4 text-gray-500" />
                        <span className="text-sm text-gray-600">Adresse:</span>
                        <span className="font-medium max-w-xs truncate" title={selectedOrder.deliveryAddress}>
                          {selectedOrder.deliveryAddress}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Détail des frais */}
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h5 className="font-medium text-gray-900 mb-3">Détail des frais</h5>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Sous-total produits:</span>
                        <span className="font-medium">
                          {(selectedOrder.totalAmount - ((selectedOrder as any).deliveryCommission || 0)).toLocaleString('fr-FR')} FCFA
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Commission de livraison:</span>
                        <span className="font-medium text-orange-600">
                          {((selectedOrder as any).deliveryCommission || 1000).toLocaleString('fr-FR')} FCFA
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-semibold pt-2 border-t border-gray-300">
                        <span className="text-gray-900">Montant total:</span>
                        <span className="text-gray-900">{selectedOrder.totalAmount.toLocaleString('fr-FR')} FCFA</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Produits commandés */}
                <div className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                  <div className="flex items-center space-x-3 mb-4">
                    <Package className="w-8 h-8 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-gray-900">Produits commandés</h4>
                      <p className="text-sm text-gray-600">Articles inclus dans cette commande</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {selectedOrder.items && selectedOrder.items.length > 0 ? (
                      selectedOrder.items.map((item: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-white rounded-lg border border-green-100">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                              <Package className="w-4 h-4 text-green-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{item.product_name || item.name || `Produit ${index + 1}`}</p>
                              <p className="text-sm text-gray-600">Quantité: {item.quantity || 1}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-medium text-gray-900">{((item.product_price || item.price || 0) * (item.quantity || 1)).toLocaleString('fr-FR')} FCFA</p>
                            <p className="text-sm text-gray-600">{(item.product_price || item.price || 0).toLocaleString('fr-FR')} FCFA/unité</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Package className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                        <p>Aucun produit disponible</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Informations du livreur assigné */}
                {selectedOrder.assignedDeliveryPerson ? (
                  <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                          <span className="text-white font-bold text-lg">
                            {selectedOrder.assignedDeliveryPerson.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                          </span>
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900">Livreur assigné</h4>
                          <p className="text-sm text-gray-600">{selectedOrder.assignedDeliveryPerson.name}</p>
                        </div>
                      </div>
                      <Badge className={`px-3 py-1 ${
                        selectedOrder.assignedDeliveryPerson.status === 'busy'
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {selectedOrder.assignedDeliveryPerson.status === 'busy' ? 'Occupé' : 'Disponible'}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Phone className="w-4 h-4 text-gray-500" />
                          <span className="text-sm text-gray-600">Téléphone:</span>
                          <span className="font-medium">{selectedOrder.assignedDeliveryPerson.phone}</span>
                        </div>
                        {selectedOrder.assignedDeliveryPerson.email && (
                          <div className="flex items-center space-x-2">
                            <Mail className="w-4 h-4 text-gray-500" />
                            <span className="text-sm text-gray-600">Email:</span>
                            <span className="font-medium">{selectedOrder.assignedDeliveryPerson.email}</span>
                          </div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4 text-gray-500" />
                          <span className="text-sm text-gray-600">Date d'assignation:</span>
                          <span className="font-medium">{new Date(selectedOrder.createdAt).toLocaleDateString('fr-FR')}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Clock className="w-4 h-4 text-gray-500" />
                          <span className="text-sm text-gray-600">Statut actuel:</span>
                          <span className="font-medium">{getStatusLabel(selectedOrder.status)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg border border-yellow-200">
                    <div className="flex items-center space-x-3">
                      <AlertCircle className="w-8 h-8 text-yellow-600" />
                      <div>
                        <h4 className="font-semibold text-yellow-800">Aucun livreur assigné</h4>
                        <p className="text-sm text-yellow-700">Cette commande n'a pas encore été assignée à un livreur.</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Statut de livraison détaillé */}
                <div className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        selectedOrder.status === 'delivered' ? 'bg-green-100' :
                        selectedOrder.status === 'in_transit' ? 'bg-blue-100' :
                        selectedOrder.status === 'assigned' ? 'bg-yellow-100' :
                        'bg-gray-100'
                      }`}>
                        {selectedOrder.status === 'delivered' ? <CheckCircle className="w-5 h-5 text-green-600" /> :
                         selectedOrder.status === 'in_transit' ? <Truck className="w-5 h-5 text-blue-600" /> :
                         selectedOrder.status === 'assigned' ? <Users className="w-5 h-5 text-yellow-600" /> :
                         <Clock className="w-5 h-5 text-gray-600" />}
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">Statut de livraison</h4>
                        <p className="text-sm text-gray-600">État actuel de la commande</p>
                      </div>
                    </div>
                    <Badge className={getStatusColor(selectedOrder.status)}>
                      {getStatusLabel(selectedOrder.status)}
                    </Badge>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Commande créée:</span>
                      <span className="font-medium">{new Date(selectedOrder.createdAt).toLocaleString('fr-FR')}</span>
                    </div>
                    {selectedOrder.estimatedDelivery && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Livraison prévue:</span>
                        <span className="font-medium">{new Date(selectedOrder.estimatedDelivery).toLocaleString('fr-FR')}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Adresse de livraison:</span>
                      <span className="font-medium max-w-xs truncate" title={selectedOrder.deliveryAddress}>
                        {selectedOrder.deliveryAddress}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Boutiques impliquées */}
                <div className="p-6 bg-gradient-to-r from-purple-50 to-violet-50 rounded-lg border border-purple-200">
                  <div className="flex items-center space-x-3 mb-4">
                    <Store className="w-8 h-8 text-purple-600" />
                    <div>
                      <h4 className="font-semibold text-gray-900">Boutiques impliquées</h4>
                      <p className="text-sm text-gray-600">{selectedOrder.shops.length} boutique(s) dans cette commande</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {selectedOrder.shops.map((shop, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-white rounded-lg border border-purple-100">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-violet-600 rounded-full flex items-center justify-center">
                            <span className="text-white font-bold text-xs">
                              {shop.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{shop.name}</p>
                            <p className="text-sm text-gray-600">{shop.address}</p>
                          </div>
                        </div>
                        <Badge className={`px-2 py-1 text-xs ${
                          shop.status === 'collected' ? 'bg-green-100 text-green-800' :
                          shop.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {shop.status === 'collected' ? 'Récupéré' :
                           shop.status === 'pending' ? 'En attente' : 'Livré'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Instructions pour le livreur */}
                <div className="p-4 bg-gradient-to-r from-amber-50 to-yellow-50 rounded-lg border border-amber-200">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Instructions pour le livreur</h4>
                      <ul className="text-sm text-gray-700 space-y-1">
                        <li>• Récupérer les produits dans les boutiques indiquées</li>
                        <li>• Vérifier l'état des produits avant livraison</li>
                        <li>• Contacter le client avant livraison si nécessaire</li>
                        <li>• Obtenir confirmation de réception du client</li>
                        <li>• Mettre à jour le statut de livraison dans l'application</li>
                      </ul>
                    </div>
                  </div>
                </div>

              </div>

            </CardContent>

          </Card>

        </div>

      </div>

    );

  }



  // Vue liste des commandes

  return (

    <div className="space-y-6">



      {/* En-tête */}

      <div className="flex justify-between items-center">

        <div>

          <h1 className="text-2xl font-bold text-somba-primary">Gestion des commandes</h1>

          <p className="text-gray-600">Gérez et assignez les commandes aux livreurs</p>

        </div>

        <div className="flex space-x-2">

          <Button onClick={refreshData} variant="outline" disabled={loading}>

            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />

            {loading ? 'Actualisation...' : 'Actualiser'}

          </Button>

        </div>

      </div>



      {/* Statistiques */}

      <div className="flex flex-row gap-4 overflow-x-auto pb-2">

        <Card className="min-w-[200px] flex-1">

          <CardContent className="p-6">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-sm text-gray-600">Total commandes</p>

                <p className="text-2xl font-bold text-somba-primary">{orders.length}</p>

              </div>

              <Package className="h-8 w-8 text-somba-accent" />

            </div>

          </CardContent>

        </Card>



        <Card className="min-w-[200px] flex-1">

          <CardContent className="p-6">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-sm text-gray-600">En attente</p>

                <p className="text-2xl font-bold text-yellow-600">

                  {orders.filter(o => o.status === 'pending').length}

                </p>

              </div>

              <Clock className="h-8 w-8 text-yellow-600" />

            </div>

          </CardContent>

        </Card>



        <Card className="min-w-[200px] flex-1">

          <CardContent className="p-6">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-sm text-gray-600">Assignées</p>

                <p className="text-2xl font-bold text-purple-600">

                  {orders.filter(o => o.status === 'assigned' || o.status === 'in_transit').length}

                </p>

              </div>

              <Truck className="h-8 w-8 text-purple-600" />

            </div>

          </CardContent>

        </Card>



        <Card className="min-w-[200px] flex-1">

          <CardContent className="p-6">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-sm text-gray-600">Livrées</p>

                <p className="text-2xl font-bold text-green-600">

                  {orders.filter(o => o.status === 'delivered').length}

                </p>

              </div>

              <CheckCircle className="h-8 w-8 text-green-600" />

            </div>

          </CardContent>

        </Card>



        <Card className="min-w-[200px] flex-1">

          <CardContent className="p-6">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-sm text-gray-600">Livreurs disponibles</p>

                <p className="text-2xl font-bold text-green-600">

                  {availableDeliveryPersons.length}

                </p>

                {connectionStats && (

                  <p className="text-xs text-gray-500 mt-1">

                    {connectionStats.deliveries} connecté(s)

                  </p>

                )}

              </div>

              <Users className="h-8 w-8 text-green-600" />

            </div>

          </CardContent>

        </Card>

      </div>



      {/* Filtres et recherche */}

      <Card>

        <CardContent className="p-6">

          <div className="flex flex-col sm:flex-row gap-4">

            <div className="flex-1">

              <div className="relative">

                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />

                <Input

                  placeholder="Rechercher par numéro de commande ou nom du client..."

                  value={searchTerm}

                  onChange={(e) => setSearchTerm(e.target.value)}

                  className="pl-10"

                />

              </div>

            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>

              <SelectTrigger className="w-48">

                <SelectValue placeholder="Filtrer par statut" />

              </SelectTrigger>

              <SelectContent>

                <SelectItem value="all">Tous les statuts</SelectItem>

                <SelectItem value="pending">En attente</SelectItem>

                <SelectItem value="processing">En traitement</SelectItem>

                <SelectItem value="assigned">Assignées</SelectItem>

                <SelectItem value="in_transit">En cours</SelectItem>

                <SelectItem value="delivered">Livrées</SelectItem>

                <SelectItem value="cancelled">Annulées</SelectItem>

              </SelectContent>

            </Select>

          </div>

        </CardContent>

      </Card>



      {/* Tableau des commandes */}

      <Card>

        <CardHeader>

          <CardTitle>Commandes ({filteredOrders.length})</CardTitle>

          <CardDescription>

            Liste de toutes les commandes et leur statut d'assignation

          </CardDescription>

        </CardHeader>

        <CardContent>

          <div className="overflow-x-auto">

            <Table>

              <TableHeader>

                <TableRow>

                  <TableHead>Commande</TableHead>

                  <TableHead>Client</TableHead>

                  <TableHead>Produits</TableHead>

                  <TableHead>Montant</TableHead>

                  <TableHead>Statut</TableHead>

                  <TableHead>Boutiques</TableHead>

                  <TableHead>Livreur assigné</TableHead>

                  <TableHead>Actions</TableHead>

                </TableRow>

              </TableHeader>

              <TableBody>

                {filteredOrders.map((order) => (

                  <TableRow key={order.id}>

                    <TableCell>

                      <div>

                        <p className="font-medium">{order.orderNumber}</p>

                        <p className="text-sm text-gray-500">

                          {new Date(order.createdAt).toLocaleDateString('fr-FR')}

                        </p>

                      </div>

                    </TableCell>

                    <TableCell>

                      <div>

                        <p className="font-medium">{order.customer.name}</p>

                        <p className="text-sm text-gray-500">{order.customer.phone}</p>

                      </div>

                    </TableCell>

                    <TableCell>

                      <div className="text-sm max-w-xs">

                        {order.items && order.items.length > 0 ? (

                          <div className="space-y-1">

                            {order.items.map((item: any, itemIndex: number) => (

                              <div key={itemIndex} className="flex items-center space-x-1">

                                <div className="w-1.5 h-1.5 bg-[#FF6600] rounded-full flex-shrink-0"></div>

                                <div className="flex flex-col">

                                  <p className="text-xs text-gray-800 font-medium truncate">

                                    {item.product_name || item.name || `Produit ${itemIndex + 1}`}

                                  </p>

                                  <p className="text-xs text-gray-500">

                                    Qté: {item.quantity || 1}

                                  </p>

                                </div>

                              </div>

                            ))}

                          </div>

                        ) : (

                          <div className="flex items-center space-x-1">

                            <div className="w-1.5 h-1.5 bg-gray-400 rounded-full flex-shrink-0"></div>

                            <p className="text-xs text-gray-500">

                              Aucun produit

                            </p>

                          </div>

                        )}

                      </div>

                    </TableCell>

                    <TableCell>

                      <p className="font-medium">{order.totalAmount.toLocaleString('fr-FR')} FCFA</p>

                    </TableCell>

                    <TableCell>

                      <Badge className={getStatusColor(order.status)}>

                        {getStatusLabel(order.status)}

                      </Badge>

                    </TableCell>

                    <TableCell>

                      <div className="text-sm">

                        <p className="font-medium">{order.shops.length} boutique(s)</p>

                        <p className="text-gray-500">
                          {order.shops.filter(s => s.status === 'collected').length}/{order.shops.length} récupérées
                        </p>

                      </div>

                    </TableCell>

                    <TableCell>

                      {order.assignedDeliveryPerson ? (

                        <div className="flex flex-col items-center space-y-3 p-4 bg-gray from-[#003333]/5 to-[#FF6600]/10 rounded-xl border border-[#003333]/20">

                          {/* Avatar avec photo de profil ou fallback */}

                          <div className="relative">

                            {order.assignedDeliveryPerson.avatar ? (

                              <img 

                                src={order.assignedDeliveryPerson.avatar} 

                                alt={`Photo de ${order.assignedDeliveryPerson.name}`}

                                className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-lg"

                                onError={(e) => {

                                  e.currentTarget.style.display = 'none';

                                  e.currentTarget.nextElementSibling?.classList.remove('hidden');

                                }}

                              />

                            ) : null}

                            

                            {/* Avatar de fallback */}

                            <div className={`w-12 h-12 bg-somba-primary from-[#003333] to-[#FF6600] rounded-full flex items-center justify-center shadow-lg border-2 border-white ${

                              order.assignedDeliveryPerson.avatar ? 'hidden' : ''

                            }`}>

                              <span className="text-white font-bold text-sm">

                                {order.assignedDeliveryPerson.name.split(' ').map(n => n[0]).join('').slice(0, 2)}

                              </span>

                            </div>

                            <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white shadow-sm ${

                              order.assignedDeliveryPerson.status === 'available' ? 'bg-[#00AA00]' : 

                              order.assignedDeliveryPerson.status === 'busy' ? 'bg-[#FF6600]' : 'bg-gray-500'

                            }`}></div>

                          </div>

                          

                          {/* Informations du livreur */}

                          <div className="text-center space-y-2">

                            <h4 className="font-semibold text-[#003333] text-sm">{order.assignedDeliveryPerson.name}</h4>

                            <p className="text-xs text-gray-600 flex items-center justify-center">

                              <Phone className="w-3 h-3 mr-1" />

                              {order.assignedDeliveryPerson.phone}

                            </p>

                          </div>

                          

                          {/* Badge de statut stylé ici pour changer le fond dans le livreur*/ }

                          <Badge className={`px-3 py-1 rounded-full text-xs font-medium shadow-sm  ${

                            order.status === 'delivered'

                              ? 'bg-green-500 text-white border-[#00AA00]'

                              : order.assignedDeliveryPerson.status === 'busy' 

                                ? 'bg-destructive text-white border-[#FF6600]' 

                                : order.assignedDeliveryPerson.status === 'available' 

                                  ? 'bg-green-500 text-black border-[#00AA00]' 

                                  : 'bg-green-500 text-black border-gray-500'

                          }`}>

                            <div className={`w-2 h-2 rounded-full mr-2 ${

                              order.status === 'delivered' ? 'bg-somba-primary' :

                              order.assignedDeliveryPerson.status === 'busy' ? 'bg-white' :

                              order.assignedDeliveryPerson.status === 'available' ? 'bg-somba-primary' : 'bg-somba-primary'

                            }`}></div>

                            {order.status === 'delivered' ? 'Disponible' :

                             order.assignedDeliveryPerson.status === 'busy' ? 'Occupé' :

                             order.assignedDeliveryPerson.status === 'available' ? 'Disponible' : 'Hors ligne'}

                          </Badge>

                        </div>

                      ) : (

                        <div className="flex flex-col items-center space-y-2 p-4 bg-gray-50 rounded-xl border border-gray-200">

                          <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center">

                            <User className="w-6 h-6 text-gray-500" />

                          </div>

                          <div className="text-center">

                            <p className="text-sm font-medium text-gray-600">Non assigné</p>

                            <p className="text-xs text-gray-500">Aucun livreur</p>

                          </div>

                        </div>

                      )}

                    </TableCell>

                    <TableCell>

                      <div className="flex space-x-2">

                        <Button

                          variant="outline"

                          size="sm"

                          onClick={() => handleViewOrderDetails(order)}

                        >

                          <Eye className="h-4 w-4" />

                        </Button>

                        {order.status === 'pending' && (

                          <Button

                            size="sm"

                            className="bg-somba-accent hover:bg-somba-accent/90"

                            onClick={() => handleAssignDelivery(order.id)}

                          >

                            <Truck className="h-4 w-4 mr-1" />

                            Assigner

                          </Button>

                        )}

                        {order.assignedDeliveryPerson && order.status === 'assigned' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-orange-600 hover:text-orange-700 hover:bg-orange-50 border-orange-200"
                            onClick={() => handleUnassignDelivery(order)}
                          >
                            <UserMinus className="h-4 w-4 mr-1" />
                            Retirer
                          </Button>
                        )}

                        <Button

                          variant="outline"

                          size="sm"

                          onClick={() => handleCancelOrder(order)}

                          className="text-orange-600 hover:text-orange-700 hover:bg-orange-50 border-orange-200"

                        >

                          <X className="h-4 w-4" />

                        </Button>

                        {/* Bouton Supprimer - Seulement pour certains statuts */}
                        {(order.status === 'pending' || order.status === 'cancelled' || order.status === 'processing' || order.status === 'assigned') && (
                          <Button

                            variant="outline"

                            size="sm"

                            onClick={() => handleDeleteOrder(order)}

                            className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"

                          >

                            <Trash2 className="h-4 w-4" />

                          </Button>
                        )}

                      </div>

                    </TableCell>

                  </TableRow>

                ))}

              </TableBody>

            </Table>

          </div>

        </CardContent>

      </Card>



      {/* Dialog d'assignation */}

      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>

        <DialogContent className="max-w-2xl">

          <DialogHeader>

            <DialogTitle className="text-xl font-semibold">Assigner un livreur</DialogTitle>

            <DialogDescription>

              Choisissez un livreur pour la commande #{selectedOrder?.orderNumber}

            </DialogDescription>

          </DialogHeader>

          

          <div className="space-y-3">

            {availableDeliveryPersons.length === 0 ? (

              <div className="text-center py-6">

                <AlertCircle className="h-10 w-10 text-yellow-500 mx-auto mb-3" />

                <p className="text-gray-600 font-medium">Aucun livreur disponible</p>

              </div>

            ) : (

              <div className="space-y-3">

                {availableDeliveryPersons.map((deliveryPerson) => (

                  <div

                    key={deliveryPerson.id}

                    className={`flex items-center justify-between p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 ${

                      selectedDeliveryPerson === deliveryPerson.id.toString()

                        ? 'border-[#FF6600] bg-orange-50'

                        : 'border-gray-200 bg-white hover:border-orange-300 hover:bg-orange-50/50'

                    }`}

                    onClick={() => setSelectedDeliveryPerson(deliveryPerson.id.toString())}

                  >

                    <div className="flex items-center space-x-3">

                      <div className="w-10 h-10 bg-gradient-to-br from-[#003333] to-[#FF6600] rounded-full flex items-center justify-center">

                        <span className="text-white font-bold text-sm">

                          {deliveryPerson.name.split(' ').map(n => n[0]).join('').slice(0, 2)}

                        </span>

                      </div>

                      <div>

                        <h4 className="font-semibold text-gray-900">{deliveryPerson.name}</h4>

                        <p className="text-sm text-gray-600">{deliveryPerson.phone}</p>

                      </div>

                    </div>

                    

                    <div className="flex items-center space-x-4">

                      <div className="text-center">

                        <div className="text-lg font-bold text-[#003333]">{deliveryPerson.totalDeliveries}</div>

                        <div className="text-xs text-gray-500">Livraisons</div>

                      </div>

                      <div className="text-center">

                        <div className="text-lg font-bold text-[#FF6600] flex items-center">

                          ⭐ {deliveryPerson.rating}

                        </div>

                        <div className="text-xs text-gray-500">Note</div>

                      </div>

                      <div className="flex items-center space-x-2">

                        <div className={`w-3 h-3 rounded-full ${

                          deliveryPerson.status === 'available' ? 'bg-green-500' : 'bg-red-500'

                        }`}></div>

                        <span className="text-sm font-medium text-gray-700">

                          {deliveryPerson.status === 'available' ? 'Disponible' : 'Occupé'}

                        </span>

                      </div>

                      {selectedDeliveryPerson === deliveryPerson.id.toString() && (

                        <CheckCircle className="w-5 h-5 text-[#FF6600]" />

                      )}

                    </div>

                  </div>

                ))}

              </div>

            )}

          </div>



          <div className="flex justify-end space-x-3 pt-4">

            <Button variant="outline" onClick={() => setShowAssignDialog(false)}>

              Annuler

            </Button>

            <Button

              onClick={confirmAssignment}

              disabled={!selectedDeliveryPerson || availableDeliveryPersons.length === 0}

              className="bg-white hover:bg-somba-accent text-red"

            >

              Assigner

            </Button>

          </div>

        </DialogContent>

      </Dialog>



      {/* Dialog de confirmation de suppression */}

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>

        <DialogContent className="max-w-md">

          <DialogHeader>

            <DialogTitle className="text-xl font-semibold text-red-600 flex items-center">

              <Trash2 className="h-5 w-5 mr-2" />

              Supprimer la commande

            </DialogTitle>

            <DialogDescription>

              Êtes-vous sûr de vouloir supprimer la commande #{orderToDelete?.orderNumber} ?

              <br />

              <span className="text-red-600 font-medium">Cette action est irréversible.</span>

            </DialogDescription>

          </DialogHeader>

          

          {orderToDelete && (

            <div className="space-y-4">

              <div className="p-4 bg-red-50 rounded-lg border border-red-200">

                <h4 className="font-semibold text-red-800 mb-2">Détails de la commande à supprimer :</h4>

                <div className="space-y-1 text-sm text-red-700">

                  <p><strong>Client :</strong> {orderToDelete.customer.name}</p>

                  <p><strong>Montant :</strong> {orderToDelete.totalAmount.toLocaleString('fr-FR')} FCFA</p>

                  <p><strong>Statut :</strong> {getStatusLabel(orderToDelete.status)}</p>

                  <p><strong>Date :</strong> {new Date(orderToDelete.createdAt).toLocaleDateString('fr-FR')}</p>

                </div>

              </div>

            </div>

          )}



          <div className="flex justify-end space-x-3 pt-4">

            <Button 

              variant="outline" 

              onClick={() => setShowDeleteDialog(false)}

            >

              Annuler

            </Button>

            <Button

              onClick={confirmDeleteOrder}

              className="bg-destructive hover:bg-red-700 text-white"

            >

              <Trash2 className="h-4 w-4 mr-2" />

              Supprimer définitivement

            </Button>

          </div>

        </DialogContent>

      </Dialog>





      {/* Dialog de confirmation de retrait d'assignation */}
      <Dialog open={showUnassignDialog} onOpenChange={setShowUnassignDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-orange-600 flex items-center">
              <UserMinus className="h-5 w-5 mr-2" />
              Retirer l'assignation
            </DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir retirer l'assignation du livreur pour la commande #{orderToUnassign?.orderNumber} ?
              <br />
              <span className="text-orange-600 font-medium">La commande redeviendra disponible pour une nouvelle assignation.</span>
            </DialogDescription>
          </DialogHeader>

          {orderToUnassign && orderToUnassign.assignedDeliveryPerson && (
            <div className="space-y-4">
              <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                <h4 className="font-semibold text-orange-800 mb-2">Livreur actuellement assigné :</h4>
                <div className="space-y-1 text-sm text-orange-700">
                  <p><strong>Nom :</strong> {orderToUnassign.assignedDeliveryPerson.name}</p>
                  <p><strong>Téléphone :</strong> {orderToUnassign.assignedDeliveryPerson.phone}</p>
                  <p><strong>Statut :</strong> {orderToUnassign.assignedDeliveryPerson.status === 'busy' ? 'Occupé' :
                    orderToUnassign.assignedDeliveryPerson.status === 'available' ? 'Disponible' : 'Hors ligne'}</p>
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                <h4 className="font-semibold text-gray-800 mb-2">Détails de la commande :</h4>
                <div className="space-y-1 text-sm text-gray-700">
                  <p><strong>Client :</strong> {orderToUnassign.customer.name}</p>
                  <p><strong>Montant :</strong> {orderToUnassign.totalAmount.toLocaleString('fr-FR')} FCFA</p>
                  <p><strong>Statut actuel :</strong> {getStatusLabel(orderToUnassign.status)}</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <Button
              variant="outline"
              onClick={() => setShowUnassignDialog(false)}
            >
              Annuler
            </Button>
            <Button
              onClick={confirmUnassignDelivery}
              className="bg-orange-600 hover:bg-somba-accent hover:text-white text-somba-primary"
            >
              <UserMinus className="h-4 w-4 mr-2" />
              Retirer l'assignation
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de confirmation d'annulation */}
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-orange-600 flex items-center">
              <X className="h-5 w-5 mr-2" />
              Annuler la commande
            </DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir annuler la commande #{orderToCancel?.orderNumber} ?
              <br />
              <span className="text-orange-600 font-medium">Le client sera notifié de l'annulation.</span>
            </DialogDescription>
          </DialogHeader>

          {orderToCancel && (
            <div className="space-y-4">
              <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                <h4 className="font-semibold text-orange-800 mb-2">Détails de la commande à annuler :</h4>
                <div className="space-y-1 text-sm text-orange-700">
                  <p><strong>Client :</strong> {orderToCancel.customer.name}</p>
                  <p><strong>Montant :</strong> {orderToCancel.totalAmount.toLocaleString('fr-FR')} FCFA</p>
                  <p><strong>Statut actuel :</strong> {getStatusLabel(orderToCancel.status)}</p>
                  <p><strong>Date :</strong> {new Date(orderToCancel.createdAt).toLocaleDateString('fr-FR')}</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <Button
              variant="outline"
              onClick={() => setShowCancelDialog(false)}
            >
              Annuler
            </Button>
            <Button
              onClick={confirmCancelOrder}
              className="bg-somba-primary hover:bg-orange-700 text-white"
            >
              <X className="h-4 w-4 mr-2" />
              Annuler la commande
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>

  );

}

