import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  Bell, 
  X, 
  Trash2, 
  History, 
  Search, 
  Calendar, 
  Filter, 
  Download, 
  CheckCircle,
  Clock,
  TrendingUp,
  Package,
  ShoppingCart,
  AlertCircle,
  ChevronDown
} from 'lucide-react';

interface Notification {
  id: number;
  type: 'new-order' | 'status-change' | 'approval-request';
  title: string;
  message: string;
  timestamp: string;
  data: any;
  read?: boolean;
}

type FilterType = 'all' | 'new-order' | 'status-change' | 'approval-request';
type FilterStatus = 'all' | 'read' | 'unread';
type SortOrder = 'newest' | 'oldest';

interface SellerNotificationCenterProps {
  isConnected: boolean;
  notifications: Notification[];
  unreadCount: number;
  onMarkAsRead: () => void;
  onClearNotification: (id: number) => void;
  onClearAll: () => void;
}

export const SellerNotificationCenter = ({
  isConnected,
  notifications,
  unreadCount,
  onMarkAsRead,
  onClearNotification,
  onClearAll
}: SellerNotificationCenterProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  
  // Nouvelles variables pour le système d'historique complet
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [showFilters, setShowFilters] = useState(false);

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return "À l'instant";
    if (diffInMinutes < 60) return `Il y a ${diffInMinutes} min`;
    if (diffInMinutes < 1440) return `Il y a ${Math.floor(diffInMinutes / 60)}h`;
    return date.toLocaleDateString('fr-FR');
  };

  // Formater la date pour l'historique complet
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

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new-order':
        return '🛒';
      case 'status-change':
        return '📦';
      case 'approval-request':
        return '⏳';
      default:
        return '🔔';
    }
  };

  // Icône par type pour l'historique complet
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'new-order': return <ShoppingCart className="w-5 h-5" />;
      case 'status-change': return <Package className="w-5 h-5" />;
      case 'approval-request': return <AlertCircle className="w-5 h-5" />;
      default: return <Bell className="w-5 h-5" />;
    }
  };

  // Couleur par type
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'new-order': return 'bg-green-100 text-green-700 border-green-200';
      case 'status-change': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'approval-request': return 'bg-orange-100 text-orange-700 border-orange-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  // Label par type
  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'new-order': return 'Nouvelle commande';
      case 'status-change': return 'Changement de statut';
      case 'approval-request': return 'Demande d\'approbation';
      default: return type;
    }
  };


  // Filtrer et trier les notifications pour l'historique complet
  const filteredNotifications = useMemo(() => {
    let filtered = [...notifications];

    // Filtre par type
    if (filterType !== 'all') {
      filtered = filtered.filter(n => n.type === filterType);
    }

    // Filtre par statut de lecture
    if (filterStatus === 'read') {
      filtered = filtered.filter(n => n.read === true);
    } else if (filterStatus === 'unread') {
      filtered = filtered.filter(n => !n.read);
    }

    // Recherche
    if (historySearch) {
      const query = historySearch.toLowerCase();
      filtered = filtered.filter(n =>
        n.title.toLowerCase().includes(query) ||
        n.message.toLowerCase().includes(query) ||
        (n.data?.orderId && n.data.orderId.toString().includes(query))
      );
    }

    // Tri
    filtered.sort((a, b) => {
      const dateA = new Date(a.timestamp).getTime();
      const dateB = new Date(b.timestamp).getTime();
      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });

    return filtered;
  }, [notifications, filterType, filterStatus, historySearch, sortOrder]);

  // Statistiques
  const stats = useMemo(() => {
    const total = notifications.length;
    const unread = unreadCount;
    const read = total - unread;
    const byType = {
      'new-order': notifications.filter(n => n.type === 'new-order').length,
      'status-change': notifications.filter(n => n.type === 'status-change').length,
      'approval-request': notifications.filter(n => n.type === 'approval-request').length
    };

    return { total, read, unread, byType };
  }, [notifications, unreadCount]);

  // Export CSV
  const exportToCSV = () => {
    const headers = ['Date', 'Type', 'Titre', 'Message', 'Numéro Commande', 'Statut'];
    const rows = filteredNotifications.map(n => [
      new Date(n.timestamp).toLocaleString('fr-FR'),
      n.type,
      n.title,
      n.message,
      n.data?.orderId || '',
      n.read ? 'Lu' : 'Non lu'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `notifications_vendeur_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };


  // Styles de scrollbar personnalisée pour une meilleure visibilité
  useEffect(() => {
    const styleId = 'notification-scrollbar-styles';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        .custom-scrollbar {
          scrollbar-width: thin !important;
          scrollbar-color: #cbd5e1 #f8fafc !important;
          scroll-behavior: smooth;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px !important;
          display: block !important;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f8fafc !important;
          border-radius: 4px !important;
          border: 1px solid #e2e8f0 !important;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1 !important;
          border-radius: 4px !important;
          border: 1px solid #94a3b8 !important;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8 !important;
        }
        .custom-scrollbar::-webkit-scrollbar-corner {
          background: #f8fafc !important;
        }
        .notification-dropdown::-webkit-scrollbar {
          width: 6px;
          display: block !important;
        }
        .notification-dropdown::-webkit-scrollbar-track {
          background: #f8fafc;
          border-radius: 3px;
          border: 1px solid #e2e8f0;
        }
        .notification-dropdown::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 3px;
          border: 1px solid #94a3b8;
        }
        .notification-dropdown::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
        .notification-dropdown {
          scrollbar-width: thin;
          scrollbar-color: #cbd5e1 #f8fafc;
          scroll-behavior: smooth;
        }
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .sticky {
          position: sticky;
        }
        /* Force l'historique des notifications au-dessus de tout */
        .notification-history-modal {
          z-index: 2147483647 !important;
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          right: 0 !important;
          bottom: 0 !important;
        }
        /* Améliorer le scrollbar dans la modal */
        .notification-history-modal .custom-scrollbar {
          overflow-y: auto !important;
          overflow-x: hidden !important;
          scrollbar-width: thin !important;
          scrollbar-color: #cbd5e1 #f8fafc !important;
        }
        .notification-history-modal .custom-scrollbar::-webkit-scrollbar {
          width: 10px !important;
          display: block !important;
        }
        .notification-history-modal .custom-scrollbar::-webkit-scrollbar-track {
          background: #f8fafc !important;
          border-radius: 5px !important;
          border: 1px solid #e2e8f0 !important;
        }
        .notification-history-modal .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1 !important;
          border-radius: 5px !important;
          border: 1px solid #94a3b8 !important;
        }
        .notification-history-modal .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8 !important;
        }
        /* Style spécifique pour la zone de scroll de l'historique */
        .notification-history-scroll {
          min-height: 0 !important;
          overflow-y: scroll !important;
          overflow-x: hidden !important;
          scroll-behavior: smooth !important;
          -webkit-overflow-scrolling: touch !important;
        }
        /* Assurer que la structure flex fonctionne */
        .notification-history-modal .flex-1 {
          min-height: 0 !important;
        }
        /* Forcer le scroll à fonctionner */
        .notification-history-modal .flex {
          display: flex !important;
        }
        .notification-history-modal .flex-col {
          flex-direction: column !important;
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  // Gestion de la fermeture avec la touche Échap
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (showHistory) {
          setShowHistory(false);
          setHistorySearch('');
          setFilterType('all');
          setFilterStatus('all');
          setShowFilters(false);
        }
        if (isOpen) {
          setIsOpen(false);
        }
      }
    };

    if (showHistory || isOpen) {
      document.addEventListener('keydown', handleEscape);
      // Empêcher le scroll du body quand la modal est ouverte
      if (showHistory) {
        document.body.style.overflow = 'hidden';
      }
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [showHistory, isOpen]);

  // Gestion du clic à l'extérieur pour fermer le dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isOpen) {
        const target = event.target as Element;
        // Vérifier si le clic est à l'extérieur du dropdown et du bouton
        if (!target.closest('.notification-dropdown-container') && !target.closest('.notification-button')) {
          setIsOpen(false);
        }
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);


  return (
    <div className="flex items-center space-x-2">
      {/* Indicateur de connexion */}
      <div className="flex items-center space-x-1">
        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
        <span className="text-xs text-gray-500">
          {isConnected ? 'Connecté' : 'Déconnecté'}
        </span>
      </div>

      {/* Bouton de notification */}
      <div className="relative w-full">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setIsOpen(!isOpen);
            if (unreadCount > 0) {
              onMarkAsRead();
            }
          }}
          className="relative w-full justify-start notification-button"
        >
          <Bell className="h-4 w-4 mr-2" />
          <span className="text-sm">Notifications</span>
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {unreadCount}
            </Badge>
          )}
        </Button>

        {/* Dropdown des notifications */}
        {isOpen && (
        <div 
          className="absolute left-1/2 transform -translate-x-1/2 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-72 notification-dropdown-container"
          onClick={(e) => {
            // Empêcher la propagation pour que le clic sur le contenu ne ferme pas le dropdown
            e.stopPropagation();
          }}
        >
          {/* Header */}
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Notifications</h3>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowHistory(true)}
                className="text-gray-500 hover:text-gray-700 p-1 h-8 w-8"
                title="Voir l'historique"
              >
                <History className="h-4 w-4" />
              </Button>
              {notifications.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClearAll}
                  className="text-gray-500 hover:text-gray-700 p-1 h-8 w-8"
                  title="Supprimer toutes les notifications"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsOpen(false)}
                className="text-gray-500 hover:text-gray-700 p-1 h-8 w-8"
                title="Fermer"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Liste des notifications */}
          <div className="max-h-40 overflow-y-auto notification-dropdown custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                <Bell className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                <p>Aucune notification</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="p-4 border-b border-gray-100 hover:bg-gray-50 flex items-start space-x-3"
                >
                  <div className="text-lg">{getNotificationIcon(notification.type)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm">
                      {notification.title}
                    </p>
                    <p className="text-gray-600 text-xs mt-1 line-clamp-2">
                      {notification.message}
                    </p>
                    
                    {/* Affichage condensé des produits pour le dropdown */}
                    {notification.type === 'new-order' && notification.data?.items && (
                      <div className="mt-1">
                        <p className="text-xs text-blue-600 font-medium">
                          {notification.data.items.length === 1 
                            ? `📦 ${notification.data.items[0].productName}`
                            : `📦 ${notification.data.items.length} produits`
                          }
                        </p>
                      </div>
                    )}
                    
                    <p className="text-gray-400 text-xs mt-1">
                      {formatTime(notification.timestamp)}
                    </p>
                  </div>
                  {/* Bouton de suppression - seulement pour les changements de statut */}
                  {notification.type !== 'new-order' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onClearNotification(notification.id)}
                      className="text-gray-400 hover:text-gray-600 p-1 h-6 w-6"
                      title="Supprimer cette notification"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
        )}
      </div>

      {/* Modal d'historique des notifications - Style complet */}
      {showHistory && createPortal(
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 notification-history-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowHistory(false);
              setHistorySearch('');
              setFilterType('all');
              setFilterStatus('all');
              setShowFilters(false);
            }
          }}
        >
          <div className="bg-white rounded-xl shadow-lg w-full max-w-6xl h-[90vh] flex flex-col">
            {/* En-tête */}
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 flex-shrink-0">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-600 rounded-xl">
                    <Clock className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900">Historique des Notifications</h1>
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
                      onClick={onClearAll}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Tout effacer
                    </button>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowHistory(false);
                      setHistorySearch('');
                      setFilterType('all');
                      setFilterStatus('all');
                      setShowFilters(false);
                    }}
                    className="text-gray-500 hover:text-gray-700 hover:bg-white/50 rounded-lg p-2"
                    title="Fermer l'historique"
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              {/* Statistiques */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
                    <ShoppingCart className="w-5 h-5 text-purple-600" />
                    <span className="text-sm font-medium text-purple-900">Commandes</span>
                  </div>
                  <div className="text-3xl font-bold text-purple-700">{stats.byType['new-order']}</div>
                </div>
              </div>
            </div>

            {/* Barre de recherche et filtres */}
            <div className="p-4 border-b border-gray-200 bg-gray-50 flex-shrink-0">
              <div className="flex flex-col md:flex-row gap-4">
                {/* Recherche */}
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Rechercher par titre, message ou numéro de commande..."
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  {historySearch && (
                    <button
                      onClick={() => setHistorySearch('')}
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
                          { value: 'new-order', label: 'Nouvelles commandes', icon: ShoppingCart },
                          { value: 'status-change', label: 'Changements de statut', icon: Package },
                          { value: 'approval-request', label: 'Approbations', icon: AlertCircle }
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
                        onClick={onMarkAsRead}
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
            <div 
              className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar notification-history-scroll"
              style={{ 
                minHeight: 0,
                maxHeight: 'calc(90vh - 300px)',
                WebkitOverflowScrolling: 'touch'
              }}
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-gray-900">
                    {filteredNotifications.length} notification{filteredNotifications.length > 1 ? 's' : ''} trouvée{filteredNotifications.length > 1 ? 's' : ''}
                  </h2>
                </div>

              {filteredNotifications.length === 0 ? (
                <div className="text-center py-12">
                  <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">
                    {historySearch || filterType !== 'all' || filterStatus !== 'all'
                      ? 'Aucune notification correspondante'
                      : 'Aucune notification'}
                  </h3>
                  <p className="text-gray-500">
                    {historySearch || filterType !== 'all' || filterStatus !== 'all'
                      ? 'Essayez de modifier vos critères de recherche'
                      : 'Vous serez notifié ici des nouvelles activités'}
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
                                {notification.data?.orderId && (
                                  <span className="text-xs font-semibold px-2 py-1 bg-gray-100 text-gray-700 rounded-full">
                                    📦 {notification.data.orderId}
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
                                  onClick={onMarkAsRead}
                                  className="p-2 hover:bg-green-100 rounded-lg transition-colors"
                                  title="Marquer comme lu"
                                >
                                  <CheckCircle className="w-5 h-5 text-green-600" />
                                </button>
                              )}
                              <button
                                onClick={() => onClearNotification(notification.id)}
                                className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                                title="Supprimer"
                              >
                                <X className="w-5 h-5 text-red-600" />
                              </button>
                            </div>
                          </div>

                          <p className="text-sm text-gray-700 mb-2">{notification.message}</p>

                          {/* Détails des produits pour les nouvelles commandes */}
                          {notification.type === 'new-order' && notification.data?.items && (
                            <div className="mt-2 p-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded border border-green-200">
                              <div className="flex items-center justify-between mb-2">
                                <p className="text-sm font-semibold text-green-800">
                                  📦 {notification.data.items.length} article{notification.data.items.length > 1 ? 's' : ''}
                                </p>
                                {notification.data.total && (
                                  <span className="text-sm font-semibold text-green-700">
                                    {notification.data.total.toLocaleString('fr-FR')} FCFA
                                  </span>
                                )}
                              </div>
                              <div className="space-y-1">
                                {notification.data.items.slice(0, 3).map((item: any, itemIndex: number) => (
                                  <div key={itemIndex} className="flex items-center justify-between text-sm">
                                    <span className="text-gray-700 truncate flex-1 mr-2">
                                      {item.productName}
                                    </span>
                                    <span className="text-gray-600 bg-gray-100 px-2 py-1 rounded">
                                      ×{item.quantity}
                                    </span>
                                  </div>
                                ))}
                                {notification.data.items.length > 3 && (
                                  <p className="text-sm text-gray-500 italic">
                                    +{notification.data.items.length - 3} autre{notification.data.items.length - 3 > 1 ? 's' : ''} produit{notification.data.items.length - 3 > 1 ? 's' : ''}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Détails pour les demandes d'approbation */}
                          {notification.type === 'approval-request' && notification.data?.orderId && (
                            <div className="mt-2 p-3 bg-gradient-to-r from-orange-100 to-amber-100 rounded-lg border-2 border-orange-300">
                              <div className="flex items-center justify-between mb-2">
                                <p className="text-sm font-bold text-orange-900">
                                  ⏳ Demande de récupération
                                </p>
                                {notification.data?.shopName && (
                                  <span className="text-xs font-semibold text-orange-900 bg-orange-200 px-2 py-1 rounded-md border border-orange-400">
                                    {notification.data.shopName}
                                  </span>
                                )}
                              </div>
                              <div className="text-sm text-gray-900 space-y-1">
                                <div className="flex items-center">
                                  <span className="font-semibold text-gray-900">Commande:</span>
                                  <span className="ml-1 text-blue-700 font-bold">#{notification.data.orderId}</span>
                                </div>
                                {notification.data?.buyerName && (
                                  <div className="flex items-center">
                                    <span className="font-semibold text-gray-900">Client:</span>
                                    <span className="ml-1 text-gray-800">{notification.data.buyerName}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="flex items-center gap-2 text-xs text-gray-500 mt-2">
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
        </div>,
        document.body
      )}

    </div>
  );
};
