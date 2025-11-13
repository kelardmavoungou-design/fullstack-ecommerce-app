import React, { useState, useMemo } from 'react';
import { 
  Bell, 
  Calendar, 
  Filter, 
  Search, 
  Download, 
  Trash2, 
  CheckCircle,
  Clock,
  TrendingUp,
  Package,
  Truck,
  AlertCircle,
  ChevronDown,
  X,
  ArrowLeft
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDeliveryNotifications } from '../hooks/useDeliveryNotifications';

type FilterType = 'all' | 'new_order' | 'collection_reminder' | 'delivery_ready' | 'urgent';
type FilterStatus = 'all' | 'read' | 'unread';
type SortOrder = 'newest' | 'oldest';

export const DeliveryNotificationHistory: React.FC = () => {
  const {
    notifications,
    unreadCount,
    removeNotification,
    clearAllNotifications,
    markAsRead
  } = useDeliveryNotifications();

  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [showFilters, setShowFilters] = useState(false);

  // Filtrer et trier les notifications
  const filteredNotifications = useMemo(() => {
    let filtered = [...notifications];

    // Filtre par type
    if (filterType !== 'all') {
      filtered = filtered.filter(n => n.type === filterType);
    }

    // Filtre par statut
    if (filterStatus === 'read') {
      filtered = filtered.filter(n => n.read === true);
    } else if (filterStatus === 'unread') {
      filtered = filtered.filter(n => !n.read);
    }

    // Recherche
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(n =>
        n.title.toLowerCase().includes(query) ||
        n.message.toLowerCase().includes(query) ||
        n.orderNumber?.toLowerCase().includes(query)
      );
    }

    // Tri
    filtered.sort((a, b) => {
      const dateA = new Date(a.timestamp).getTime();
      const dateB = new Date(b.timestamp).getTime();
      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });

    return filtered;
  }, [notifications, filterType, filterStatus, searchQuery, sortOrder]);

  // Statistiques
  const stats = useMemo(() => {
    const total = notifications.length;
    const unread = unreadCount;
    const read = total - unread;
    const byType = {
      new_order: notifications.filter(n => n.type === 'new_order').length,
      collection_reminder: notifications.filter(n => n.type === 'collection_reminder').length,
      delivery_ready: notifications.filter(n => n.type === 'delivery_ready').length,
      urgent: notifications.filter(n => n.type === 'urgent').length
    };

    return { total, read, unread, byType };
  }, [notifications, unreadCount]);

  // Formater la date
  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;
    
    return date.toLocaleDateString('fr-FR', { 
      day: 'numeric', 
      month: 'short',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  };

  const formatFullDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Export CSV
  const exportToCSV = () => {
    const headers = ['Date', 'Type', 'Titre', 'Message', 'Numéro Commande', 'Priorité', 'Statut'];
    const rows = filteredNotifications.map(n => [
      new Date(n.timestamp).toLocaleString('fr-FR'),
      n.type,
      n.title,
      n.message,
      n.orderNumber || '',
      n.priority,
      n.read ? 'Lu' : 'Non lu'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `notifications_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  // Icône par type
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'new_order': return <Bell className="w-5 h-5" />;
      case 'collection_reminder': return <Package className="w-5 h-5" />;
      case 'delivery_ready': return <Truck className="w-5 h-5" />;
      case 'urgent': return <AlertCircle className="w-5 h-5" />;
      default: return <Bell className="w-5 h-5" />;
    }
  };

  // Couleur par type
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'new_order': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'collection_reminder': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'delivery_ready': return 'bg-green-100 text-green-700 border-green-200';
      case 'urgent': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  // Label par type
  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'new_order': return 'Nouvelle commande';
      case 'collection_reminder': return 'Rappel collecte';
      case 'delivery_ready': return 'Prêt à livrer';
      case 'urgent': return 'Urgent';
      default: return type;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Bouton de retour */}
        <div className="mb-4">
          <button
            onClick={() => navigate('/dashboard-delivery')}
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm hover:shadow-md transition-all border border-gray-200"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour au dashboard
          </button>
        </div>

        {/* En-tête */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-600 rounded-xl">
                <Clock className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Historique des Notifications</h1>
                <p className="text-gray-600 mt-1">
                  Consultez et gérez toutes vos notifications
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={exportToCSV}
                disabled={filteredNotifications.length === 0}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4" />
                Exporter CSV
              </button>
              
              {notifications.length > 0 && (
                <button
                  onClick={clearAllNotifications}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Tout effacer
                </button>
              )}
            </div>
          </div>

          {/* Statistiques */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                <span className="text-sm font-medium text-blue-900">Total</span>
              </div>
              <div className="text-3xl font-bold text-blue-700">{stats.total}</div>
            </div>

            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
              <div className="flex items-center gap-2 mb-2">
                <Bell className="w-5 h-5 text-orange-600" />
                <span className="text-sm font-medium text-orange-900">Non lues</span>
              </div>
              <div className="text-3xl font-bold text-orange-700">{stats.unread}</div>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="text-sm font-medium text-green-900">Lues</span>
              </div>
              <div className="text-3xl font-bold text-green-700">{stats.read}</div>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
              <div className="flex items-center gap-2 mb-2">
                <Package className="w-5 h-5 text-purple-600" />
                <span className="text-sm font-medium text-purple-900">Collectes</span>
              </div>
              <div className="text-3xl font-bold text-purple-700">{stats.byType.collection_reminder}</div>
            </div>

            <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-4 border border-red-200">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <span className="text-sm font-medium text-red-900">Urgentes</span>
              </div>
              <div className="text-3xl font-bold text-red-700">{stats.byType.urgent}</div>
            </div>
          </div>
        </div>

        {/* Barre de recherche et filtres */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Recherche */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher par titre, message ou numéro de commande..."
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 hover:bg-gray-100 rounded"
                >
                  <X className="w-4 h-4 text-gray-500" />
                </button>
              )}
            </div>

            {/* Bouton filtres */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-3 rounded-lg border transition-colors ${
                showFilters ? 'bg-blue-50 border-blue-300 text-blue-700' : 'bg-white border-gray-300 hover:bg-gray-50'
              }`}
            >
              <Filter className="w-5 h-5" />
              Filtres
              <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </button>

            {/* Tri */}
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="newest">Plus récentes</option>
              <option value="oldest">Plus anciennes</option>
            </select>
          </div>

          {/* Filtres détaillés */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="grid md:grid-cols-2 gap-4">
                {/* Filtre par type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type de notification
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: 'all', label: 'Tous', icon: Bell },
                      { value: 'new_order', label: 'Nouvelles commandes', icon: Bell },
                      { value: 'collection_reminder', label: 'Rappels', icon: Package },
                      { value: 'delivery_ready', label: 'Prêt à livrer', icon: Truck },
                      { value: 'urgent', label: 'Urgentes', icon: AlertCircle }
                    ].map(({ value, label, icon: Icon }) => (
                      <button
                        key={value}
                        onClick={() => setFilterType(value as FilterType)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                          filterType === value
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Filtre par statut */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Statut de lecture
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: 'all', label: 'Toutes' },
                      { value: 'unread', label: 'Non lues' },
                      { value: 'read', label: 'Lues' }
                    ].map(({ value, label }) => (
                      <button
                        key={value}
                        onClick={() => setFilterStatus(value as FilterStatus)}
                        className={`px-4 py-2 rounded-lg border transition-colors ${
                          filterStatus === value
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Actions rapides */}
              {unreadCount > 0 && (
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => markAsRead()}
                    className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Marquer tout comme lu
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Liste des notifications */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              {filteredNotifications.length} notification{filteredNotifications.length > 1 ? 's' : ''} trouvée{filteredNotifications.length > 1 ? 's' : ''}
            </h2>
          </div>

          {filteredNotifications.length === 0 ? (
            <div className="text-center py-12">
              <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">
                {searchQuery || filterType !== 'all' || filterStatus !== 'all'
                  ? 'Aucune notification correspondante'
                  : 'Aucune notification'}
              </h3>
              <p className="text-gray-500">
                {searchQuery || filterType !== 'all' || filterStatus !== 'all'
                  ? 'Essayez de modifier vos critères de recherche'
                  : 'Vous serez notifié ici des nouvelles assignations'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    notification.read
                      ? 'bg-gray-50 border-gray-200 opacity-70'
                      : 'bg-white border-blue-200'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    {/* Icône */}
                    <div className={`p-3 rounded-lg border-2 ${getTypeColor(notification.type)}`}>
                      {getTypeIcon(notification.type)}
                    </div>

                    {/* Contenu */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-gray-900">{notification.title}</h3>
                            {!notification.read && (
                              <span className="inline-block w-2 h-2 bg-blue-600 rounded-full"></span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`text-xs font-semibold px-2 py-1 rounded-full border ${getTypeColor(notification.type)}`}>
                              {getTypeLabel(notification.type)}
                            </span>
                            {notification.orderNumber && (
                              <span className="text-xs font-semibold px-2 py-1 bg-gray-100 text-gray-700 rounded-full">
                                📦 {notification.orderNumber}
                              </span>
                            )}
                            <span className="text-xs text-gray-500">
                              {formatDate(notification.timestamp)}
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          {!notification.read && (
                            <button
                              onClick={() => markAsRead(notification.id)}
                              className="p-2 hover:bg-green-100 rounded-lg transition-colors"
                              title="Marquer comme lu"
                            >
                              <CheckCircle className="w-5 h-5 text-green-600" />
                            </button>
                          )}
                          <button
                            onClick={() => removeNotification(notification.id)}
                            className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                            title="Supprimer"
                          >
                            <X className="w-5 h-5 text-red-600" />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm text-gray-700 mb-2">{notification.message}</p>

                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Calendar className="w-3 h-3" />
                        {formatFullDate(notification.timestamp)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

