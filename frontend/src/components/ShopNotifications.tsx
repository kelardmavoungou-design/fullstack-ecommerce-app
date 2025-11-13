import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  X, 
  Check, 
  Star, 
  ShoppingBag, 
  Package,
  Truck,
  MessageCircle,
  Heart,
  Share2,
  Calendar,
  AlertCircle,
  Info,
  CheckCircle,
  Clock,
  User,
  Settings,
  Filter,
  Search
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';

interface Notification {
  id: number;
  type: 'order' | 'review' | 'follow' | 'promotion' | 'system' | 'social';
  title: string;
  message: string;
  date: string;
  isRead: boolean;
  isImportant: boolean;
  actionUrl?: string;
  icon?: string;
  user?: {
    name: string;
    avatar: string;
  };
  metadata?: {
    orderId?: string;
    productId?: number;
    reviewId?: number;
    promotionId?: number;
  };
}

interface ShopNotificationsProps {
  shopId: number;
  shopName: string;
  isOpen: boolean;
  onClose: () => void;
  onMarkAsRead?: (notificationId: number) => void;
  onMarkAllAsRead?: () => void;
  onDelete?: (notificationId: number) => void;
  onDeleteAll?: () => void;
}

export function ShopNotifications({ 
  shopId, 
  shopName, 
  isOpen, 
  onClose,
  onMarkAsRead,
  onMarkAllAsRead,
  onDelete,
  onDeleteAll
}: ShopNotificationsProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (isOpen) {
      loadNotifications();
    }
  }, [isOpen, shopId, filter, searchTerm]);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      // Simuler le chargement des notifications
      const mockNotifications: Notification[] = [
        {
          id: 1,
          type: 'order',
          title: 'Nouvelle commande reçue',
          message: 'Commande #12345 pour 2x iPhone 15 Pro Max - Total: 1,200,000 F',
          date: '2024-01-15T10:30:00Z',
          isRead: false,
          isImportant: true,
          actionUrl: '/orders/12345',
          icon: 'shopping-bag',
          metadata: { orderId: '12345' }
        },
        {
          id: 2,
          type: 'review',
          title: 'Nouvel avis reçu',
          message: 'Jean Kouassi a laissé un avis 5 étoiles sur iPhone 15 Pro Max',
          date: '2024-01-15T09:15:00Z',
          isRead: false,
          isImportant: false,
          actionUrl: '/reviews/456',
          icon: 'star',
          user: {
            name: 'Jean Kouassi',
            avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&auto=format&fit=crop&q=60'
          },
          metadata: { reviewId: 456, productId: 789 }
        },
        {
          id: 3,
          type: 'follow',
          title: 'Nouveau follower',
          message: 'Marie Traoré suit maintenant votre boutique',
          date: '2024-01-15T08:45:00Z',
          isRead: true,
          isImportant: false,
          actionUrl: '/followers',
          icon: 'user',
          user: {
            name: 'Marie Traoré',
            avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&auto=format&fit=crop&q=60'
          }
        },
        {
          id: 4,
          type: 'promotion',
          title: 'Promotion créée',
          message: 'Votre promotion "Réduction 20% sur tous les accessoires" est maintenant active',
          date: '2024-01-14T16:20:00Z',
          isRead: true,
          isImportant: false,
          actionUrl: '/promotions/123',
          icon: 'percent',
          metadata: { promotionId: 123 }
        },
        {
          id: 5,
          type: 'system',
          title: 'Mise à jour du système',
          message: 'Nouvelles fonctionnalités disponibles dans votre tableau de bord',
          date: '2024-01-14T14:00:00Z',
          isRead: true,
          isImportant: false,
          actionUrl: '/dashboard',
          icon: 'settings'
        },
        {
          id: 6,
          type: 'order',
          title: 'Commande expédiée',
          message: 'Commande #12344 a été expédiée - Numéro de suivi: TRK123456789',
          date: '2024-01-14T11:30:00Z',
          isRead: true,
          isImportant: false,
          actionUrl: '/orders/12344',
          icon: 'truck',
          metadata: { orderId: '12344' }
        },
        {
          id: 7,
          type: 'social',
          title: 'Nouveau commentaire',
          message: 'Paul Koné a commenté votre publication sur Facebook',
          date: '2024-01-14T10:15:00Z',
          isRead: false,
          isImportant: false,
          actionUrl: '/social/facebook',
          icon: 'message-circle',
          user: {
            name: 'Paul Koné',
            avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&auto=format&fit=crop&q=60'
          }
        },
        {
          id: 8,
          type: 'review',
          title: 'Avis mis à jour',
          message: 'Fatou Diallo a modifié son avis sur MacBook Air M2',
          date: '2024-01-13T15:45:00Z',
          isRead: true,
          isImportant: false,
          actionUrl: '/reviews/789',
          icon: 'star',
          user: {
            name: 'Fatou Diallo',
            avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&auto=format&fit=crop&q=60'
          },
          metadata: { reviewId: 789, productId: 456 }
        }
      ];

      // Filtrer les notifications
      let filteredNotifications = mockNotifications;

      if (filter !== 'all') {
        filteredNotifications = filteredNotifications.filter(notification => {
          switch (filter) {
            case 'unread':
              return !notification.isRead;
            case 'important':
              return notification.isImportant;
            case 'orders':
              return notification.type === 'order';
            case 'reviews':
              return notification.type === 'review';
            case 'follows':
              return notification.type === 'follow';
            case 'promotions':
              return notification.type === 'promotion';
            case 'system':
              return notification.type === 'system';
            case 'social':
              return notification.type === 'social';
            default:
              return true;
          }
        });
      }

      if (searchTerm) {
        filteredNotifications = filteredNotifications.filter(notification =>
          notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          notification.message.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }

      // Trier par date (plus récent en premier)
      filteredNotifications.sort((a, b) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      setNotifications(filteredNotifications);
      setUnreadCount(mockNotifications.filter(n => !n.isRead).length);
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = (notificationId: number) => {
    setNotifications(prev => prev.map(notification => 
      notification.id === notificationId 
        ? { ...notification, isRead: true }
        : notification
    ));
    setUnreadCount(prev => Math.max(0, prev - 1));
    if (onMarkAsRead) {
      onMarkAsRead(notificationId);
    }
  };

  const handleMarkAllAsRead = () => {
    setNotifications(prev => prev.map(notification => 
      ({ ...notification, isRead: true })
    ));
    setUnreadCount(0);
    if (onMarkAllAsRead) {
      onMarkAllAsRead();
    }
  };

  const handleDelete = (notificationId: number) => {
    setNotifications(prev => prev.filter(notification => notification.id !== notificationId));
    if (onDelete) {
      onDelete(notificationId);
    }
  };

  const handleDeleteAll = () => {
    setNotifications([]);
    setUnreadCount(0);
    if (onDeleteAll) {
      onDeleteAll();
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'order':
        return <ShoppingBag className="h-5 w-5 text-blue-500" />;
      case 'review':
        return <Star className="h-5 w-5 text-yellow-500" />;
      case 'follow':
        return <User className="h-5 w-5 text-green-500" />;
      case 'promotion':
        return <Package className="h-5 w-5 text-purple-500" />;
      case 'system':
        return <Settings className="h-5 w-5 text-gray-500" />;
      case 'social':
        return <MessageCircle className="h-5 w-5 text-pink-500" />;
      default:
        return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'order':
        return 'border-l-blue-500';
      case 'review':
        return 'border-l-yellow-500';
      case 'follow':
        return 'border-l-green-500';
      case 'promotion':
        return 'border-l-purple-500';
      case 'system':
        return 'border-l-gray-500';
      case 'social':
        return 'border-l-pink-500';
      default:
        return 'border-l-gray-300';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Overlay */}
        <div 
          className="fixed inset-0 bg-black/50 transition-opacity"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <div className="flex items-center space-x-3">
              <Bell className="h-6 w-6 text-somba-accent" />
              <div>
                <h2 className="text-2xl font-bold text-somba-primary">Notifications</h2>
                <p className="text-sm text-gray-600">{shopName}</p>
              </div>
              {unreadCount > 0 && (
                <Badge className="bg-red-500 text-white">
                  {unreadCount}
                </Badge>
              )}
            </div>
            <div className="flex items-center space-x-2">
              {unreadCount > 0 && (
                <Button
                  variant="outline"
                  onClick={handleMarkAllAsRead}
                  className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Tout marquer comme lu
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 max-h-96 overflow-y-auto">
            <Tabs defaultValue="all" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="all">Toutes ({notifications.length})</TabsTrigger>
                <TabsTrigger value="unread">Non lues ({unreadCount})</TabsTrigger>
                <TabsTrigger value="important">Important</TabsTrigger>
                <TabsTrigger value="orders">Commandes</TabsTrigger>
              </TabsList>

              {/* Filtres et recherche */}
              <div className="flex flex-col sm:flex-row gap-4 mt-6">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Rechercher dans les notifications..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={filter} onValueChange={setFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filtrer" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les types</SelectItem>
                    <SelectItem value="orders">Commandes</SelectItem>
                    <SelectItem value="reviews">Avis</SelectItem>
                    <SelectItem value="follows">Followers</SelectItem>
                    <SelectItem value="promotions">Promotions</SelectItem>
                    <SelectItem value="system">Système</SelectItem>
                    <SelectItem value="social">Social</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Liste des notifications */}
              <div className="mt-6 space-y-3">
                {loading ? (
                  <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                      <Card key={i} className="animate-pulse">
                        <CardContent className="p-4">
                          <div className="flex items-start space-x-3">
                            <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
                            <div className="flex-1 space-y-2">
                              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="text-center py-12">
                    <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune notification</h3>
                    <p className="text-gray-500">Vous n'avez pas de notifications pour le moment.</p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <Card 
                      key={notification.id} 
                      className={`hover:shadow-md transition-shadow cursor-pointer ${
                        !notification.isRead ? 'bg-blue-50 border-l-4' : 'border-l-4'
                      } ${getNotificationColor(notification.type)}`}
                      onClick={() => handleMarkAsRead(notification.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-3">
                          <div className="flex-shrink-0">
                            {getNotificationIcon(notification.type)}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className={`font-medium ${!notification.isRead ? 'text-somba-primary' : 'text-gray-900'}`}>
                                {notification.title}
                              </h4>
                              <div className="flex items-center space-x-2">
                                {notification.isImportant && (
                                  <Badge className="bg-red-500 text-white text-xs">
                                    <AlertCircle className="h-3 w-3 mr-1" />
                                    Important
                                  </Badge>
                                )}
                                {!notification.isRead && (
                                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDelete(notification.id);
                                  }}
                                  className="h-6 w-6 p-0 text-gray-400 hover:text-red-500"
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                            
                            <p className="text-sm text-gray-600 mb-2">{notification.message}</p>
                            
                            <div className="flex items-center justify-between text-xs text-gray-500">
                              <span>{new Date(notification.date).toLocaleDateString('fr-FR', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}</span>
                              {notification.user && (
                                <div className="flex items-center space-x-1">
                                  <Avatar className="h-4 w-4">
                                    <AvatarImage src={notification.user.avatar} />
                                    <AvatarFallback>{notification.user.name.charAt(0)}</AvatarFallback>
                                  </Avatar>
                                  <span>{notification.user.name}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}
