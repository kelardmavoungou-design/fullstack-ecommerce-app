import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { toast } from "sonner";
import {
  Package,
  Search,
  X,
  RefreshCw,
  Eye,
  Edit,
  MessageSquare,
  Download,
  Filter,
  Clock,
  CheckCircle,
  DollarSign
} from "lucide-react";
import { adminService, AdminOrder } from '../services/adminService';

interface AdminOrdersManagementProps {
  onLogout: () => void;
}

export function AdminOrdersManagement({ onLogout }: AdminOrdersManagementProps) {
  const [adminOrders, setAdminOrders] = useState<AdminOrder[]>([]);
  const [adminOrdersLoading, setAdminOrdersLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState("all");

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

  useEffect(() => {
    loadAdminOrders();
  }, []);

  return (
    <div className="space-y-6">
      {/* Professional Orders Management */}
      <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 gap-6">
          <div>
            <h2 className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 bg-clip-text text-transparent">
              Gestion des Commandes
            </h2>
            <p className="text-gray-600 mt-2 text-lg font-medium">Surveillez et gérez toutes les commandes de la plateforme</p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
            <div className="relative group">
              <Search className="h-5 w-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-somba-primary transition-colors duration-200" />
              <input
                type="text"
                placeholder="Rechercher commandes..."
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
              value={orderFilter}
              onChange={(e) => setOrderFilter(e.target.value)}
              className="px-4 py-3 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-somba-primary/20 focus:border-somba-primary text-sm font-semibold min-w-[150px] bg-white/90 backdrop-blur-sm hover:bg-white hover:border-somba-primary/30 transition-all duration-300 shadow-sm hover:shadow-md"
            >
              <option value="all">Tous les statuts</option>
              <option value="pending">En attente</option>
              <option value="confirmed">Confirmée</option>
              <option value="processing">En cours</option>
              <option value="shipped">Expédiée</option>
              <option value="delivered">Livrée</option>
              <option value="cancelled">Annulée</option>
            </select>
            <Button 
              onClick={loadAdminOrders}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
            >
              <RefreshCw className="h-5 w-5 mr-2" />
              Actualiser
            </Button>
          </div>
        </div>

        {/* Orders Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
          <Card className="border-somba-primary/10 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total Commandes</p>
                  <p className="text-3xl font-bold text-somba-primary">
                    {adminOrdersLoading ? '...' : adminOrders.length}
                  </p>
                  <p className="text-xs text-blue-600 flex items-center mt-1">
                    <Package className="h-3 w-3 mr-1" />
                    Toutes les commandes
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-blue-500/20 to-blue-500/10 rounded-full">
                  <Package className="h-6 w-6 text-blue-500" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-blue-500/50"></div>
            </CardContent>
          </Card>

          <Card className="border-somba-primary/10 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">En Attente</p>
                  <p className="text-3xl font-bold text-somba-primary">
                    {adminOrdersLoading ? '...' : adminOrders.filter(o => o.status === 'pending').length}
                  </p>
                  <p className="text-xs text-orange-600 flex items-center mt-1">
                    <Clock className="h-3 w-3 mr-1" />
                    Nécessitent une action
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-orange-500/20 to-orange-500/10 rounded-full">
                  <Clock className="h-6 w-6 text-orange-500" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 to-orange-500/50"></div>
            </CardContent>
          </Card>

          <Card className="border-somba-primary/10 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Livrées</p>
                  <p className="text-3xl font-bold text-somba-primary">
                    {adminOrdersLoading ? '...' : adminOrders.filter(o => o.status === 'delivered').length}
                  </p>
                  <p className="text-xs text-green-600 flex items-center mt-1">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Commandes terminées
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-green-500/20 to-green-500/10 rounded-full">
                  <CheckCircle className="h-6 w-6 text-green-500" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-green-500 to-green-500/50"></div>
            </CardContent>
          </Card>

          <Card className="border-somba-primary/10 overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Chiffre d'Affaires</p>
                  <p className="text-3xl font-bold text-somba-primary">
                    {adminOrdersLoading ? '...' : (adminOrders.reduce((sum, order) => sum + order.total, 0) / 1000).toFixed(0)}K
                  </p>
                  <p className="text-xs text-purple-600 flex items-center mt-1">
                    <DollarSign className="h-3 w-3 mr-1" />
                    F CFA total
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-purple-500/20 to-purple-500/10 rounded-full">
                  <DollarSign className="h-6 w-6 text-purple-500" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-purple-500/50"></div>
            </CardContent>
          </Card>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-lg">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-8 py-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-bold text-gray-900 flex items-center space-x-3">
                <Package className="h-7 w-7 text-blue-600" />
                <span>Liste des Commandes</span>
              </h3>
              <div className="flex items-center space-x-4">
                <span className="text-sm font-semibold text-gray-600">
                  {adminOrders.filter(order =>
                    (orderFilter === 'all' || order.status === orderFilter) &&
                    (searchQuery === '' ||
                      order.buyer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      order.shop_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      order.id.toString().includes(searchQuery))
                  ).length} commande{adminOrders.filter(order =>
                    (orderFilter === 'all' || order.status === orderFilter) &&
                    (searchQuery === '' ||
                      order.buyer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      order.shop_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      order.id.toString().includes(searchQuery))
                  ).length > 1 ? 's' : ''} trouvée{adminOrders.filter(order =>
                    (orderFilter === 'all' || order.status === orderFilter) &&
                    (searchQuery === '' ||
                      order.buyer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      order.shop_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      order.id.toString().includes(searchQuery))
                  ).length > 1 ? 's' : ''}
                </span>
              </div>
            </div>
          </div>

          {adminOrdersLoading ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <RefreshCw className="h-8 w-8 text-gray-400 animate-spin" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Chargement des commandes...</h3>
              <p className="text-sm text-gray-500">Veuillez patienter pendant que nous récupérons les données.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                  <tr>
                    <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                      <div className="flex items-center space-x-3">
                        <Package className="h-5 w-5 text-blue-600" />
                        <span>Commande</span>
                      </div>
                    </th>
                    <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Acheteur</th>
                    <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Boutique</th>
                    <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Statut</th>
                    <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Montant</th>
                    <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Date</th>
                    <th className="px-8 py-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {adminOrders
                    .filter(order =>
                      (orderFilter === 'all' || order.status === orderFilter) &&
                      (searchQuery === '' ||
                        order.buyer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        order.shop_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        order.id.toString().includes(searchQuery))
                    )
                    .map((order) => (
                      <tr key={order.id} className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 group">
                        <td className="px-8 py-6 whitespace-nowrap">
                          <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-somba-primary rounded-full flex items-center justify-center shadow-lg ring-2 ring-orange-100">
                              <span className="text-white text-lg font-bold">
                                #{order.id}
                              </span>
                            </div>
                            <div>
                              <div className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                                Commande #{order.id}
                              </div>
                              <div className="text-sm text-gray-600 font-medium">{order.items?.length || 0} article{(order.items?.length || 0) > 1 ? 's' : ''}</div>
                              <div className="text-xs text-blue-600 font-semibold">ID: {order.id}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap">
                          <div>
                            <div className="text-lg font-bold text-gray-900">{order.buyer_name}</div>
                            <div className="text-sm text-gray-600 font-medium">{order.buyer_email}</div>
                            <div className="text-xs text-gray-500">{order.buyer_phone}</div>
                          </div>
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap">
                          <div>
                            <div className="text-lg font-bold text-gray-900">{order.shop_name}</div>
                            <div className="text-sm text-gray-600 font-medium">Vendeur: {order.seller_name}</div>
                            <div className="text-xs text-gray-500">{order.seller_email}</div>
                          </div>
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap">
                          <div className="flex items-center space-x-3">
                            <div className={`w-3 h-3 rounded-full ${
                              order.status === 'delivered' ? 'bg-green-500 shadow-lg' : 
                              order.status === 'pending' ? 'bg-orange-500 shadow-lg' :
                              order.status === 'cancelled' ? 'bg-red-500 shadow-lg' :
                              'bg-blue-500 shadow-lg'
                            }`}></div>
                            <span className={`inline-flex px-4 py-2 text-sm font-bold rounded-xl ${
                              order.status === 'delivered' 
                                ? 'bg-green-100 text-green-800 border-2 border-green-200' 
                                : order.status === 'pending'
                                ? 'bg-orange-100 text-orange-800 border-2 border-orange-200'
                                : order.status === 'cancelled'
                                ? 'bg-red-100 text-red-800 border-2 border-red-200'
                                : 'bg-blue-100 text-blue-800 border-2 border-blue-200'
                            }`}>
                              {order.status === 'pending' ? 'En attente' :
                               order.status === 'confirmed' ? 'Confirmée' :
                               order.status === 'processing' ? 'En cours' :
                               order.status === 'shipped' ? 'Expédiée' :
                               order.status === 'delivered' ? 'Livrée' :
                               order.status === 'cancelled' ? 'Annulée' : order.status}
                            </span>
                          </div>
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap">
                          <div className="flex items-center space-x-3">
                            <DollarSign className="h-5 w-5 text-green-600" />
                            <span className="font-bold text-green-700 text-lg">
                              {(order.total / 1000).toFixed(0)}K F CFA
                            </span>
                          </div>
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap">
                          <div className="text-sm text-gray-700">
                            <div className="font-bold">{new Date(order.created_at).toLocaleDateString('fr-FR')}</div>
                            <div className="text-xs text-gray-500 font-medium">{new Date(order.created_at).toLocaleTimeString('fr-FR')}</div>
                          </div>
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap">
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => toast.info(`Détails de la commande #${order.id}`)}
                              className="border-2 border-blue-300 text-blue-600 hover:bg-blue-50 hover:border-blue-400 transition-all duration-200 font-semibold rounded-xl px-3 py-2"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-2 border-gray-300 text-gray-600 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-semibold rounded-xl px-3 py-2"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-2 border-purple-300 text-purple-600 hover:bg-purple-50 hover:border-purple-400 transition-all duration-200 font-semibold rounded-xl px-3 py-2"
                            >
                              <MessageSquare className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Table Footer */}
          <div className="bg-gradient-to-r from-gray-50 to-blue-50 px-8 py-6 border-t border-gray-200">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center space-x-6">
                <div className="text-sm font-semibold text-gray-700">
                  Affichage de {adminOrders.filter(order =>
                    (orderFilter === 'all' || order.status === orderFilter) &&
                    (searchQuery === '' ||
                      order.buyer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      order.shop_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      order.id.toString().includes(searchQuery))
                  ).length} commande{adminOrders.filter(order =>
                    (orderFilter === 'all' || order.status === orderFilter) &&
                    (searchQuery === '' ||
                      order.buyer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      order.shop_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      order.id.toString().includes(searchQuery))
                  ).length > 1 ? 's' : ''} sur {adminOrders.length} total
                </div>
              </div>
              <div className="flex items-center space-x-4">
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
  );
}
