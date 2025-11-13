import { useState, useEffect, useMemo } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { toast } from "sonner";
import sellerService, { SellerClient } from "../services/sellerService";
import { 
  Search,
  Users,
  User,
  Crown,
  TrendingUp,
  Eye,
  Filter,
  Star,
  MapPin,
  Heart,
  Award,
  AlertTriangle,
  ThumbsUp,
  Clock,
  Gift,
  Zap,
  BarChart3,
  PieChart,
  Activity,
  Loader2
} from "lucide-react";

export function ClientManagement() {
  const [clients, setClients] = useState<SellerClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [isRevenueLoading, setIsRevenueLoading] = useState(true);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 50,
    totalPages: 0
  });
  const [activeTab, setActiveTab] = useState("clients");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("Tous les types");
  const [selectedStore, setSelectedStore] = useState("Toutes les boutiques");
  const [selectedRiskLevel, setSelectedRiskLevel] = useState("Tous les niveaux");
  const [selectedClient, setSelectedClient] = useState<SellerClient | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDescription, setReportDescription] = useState("");

  // Calculate total revenue from orders (same logic as OrderManagement)
  const calculateTotalRevenue = async () => {
    setIsRevenueLoading(true);
    try {
      const shopsResponse = await sellerService.getShops();
      if (!shopsResponse.success) {
        setTotalRevenue(0);
        return;
      }

      const shops = shopsResponse.data || [];
      let allRevenue = 0;

      for (const shop of shops) {
        try {
          const ordersResponse = await sellerService.getOrders(shop.id.toString());
          if (ordersResponse.success && ordersResponse.data) {
            const orders = (ordersResponse.data.orders || []) as any[];

            const shopRevenue = orders.reduce((sum, order: any) => {
              try {
                // MÊME LOGIQUE QUE OrderManagement.tsx : utiliser shop_subtotal si disponible, sinon total
                const displayTotal = order.shop_subtotal !== undefined ? order.shop_subtotal : order.total;
                
                let amount = 0;
                if (order.totalAmount) {
                  amount = parseInt(order.totalAmount.replace(/[^\d]/g, '')) || 0;
                } else {
                  amount = Number(displayTotal) || 0;
                }
                return sum + amount;
              } catch (error) {
                const displayTotal = order.shop_subtotal !== undefined ? order.shop_subtotal : order.total;
                return sum + (Number(displayTotal) || 0);
              }
            }, 0);

            allRevenue += shopRevenue;
          }
        } catch (error) {
          console.warn(`Error fetching orders for shop ${shop.id}:`, error);
        }
      }

      setTotalRevenue(allRevenue);
    } catch (error) {
      console.error('Error calculating total revenue:', error);
      setTotalRevenue(0);
    } finally {
      setIsRevenueLoading(false);
    }
  };

  // Load clients from API
  useEffect(() => {
    loadClients();
  }, [searchQuery, pagination.page]);

  // Calculate total revenue only once on component mount
  useEffect(() => {
    calculateTotalRevenue();
  }, []);

  const loadClients = async () => {
    setLoading(true);
    try {
      const response = await sellerService.getClients({
        page: pagination.page,
        limit: pagination.limit,
        search: searchQuery
      });

      if (response.success && response.data) {
        setClients(response.data.data);
        setPagination(response.data.pagination);
      } else {
        toast.error(response.error || 'Erreur lors du chargement des clients');
      }
    } catch (error) {
      console.error('Error loading clients:', error);
      toast.error('Erreur lors du chargement des clients');
    } finally {
      setLoading(false);
    }
  };

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery !== '') {
        setPagination(prev => ({ ...prev, page: 1 }));
        loadClients();
      } else {
        loadClients();
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleClientAction = (clientId: number, action: 'view' | 'more' | 'report') => {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    switch (action) {
      case 'view':
        setSelectedClient(client);
        setShowProfileModal(true);
        break;
      case 'report':
        setSelectedClient(client);
        setShowReportModal(true);
        break;
      case 'more':
        toast.info(`Menu d'options pour ${client.name}`);
        break;
    }
  };

  const handleReportSubmit = async () => {
    if (!reportReason || !reportDescription || !selectedClient) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    try {
      // Récupérer le token d'authentification
      let token = sessionStorage.getItem('somba_token');
      if (!token) {
        token = localStorage.getItem('somba_token');
      }

      if (!token) {
        toast.error('Authentification requise');
        return;
      }

      // Envoyer le signalement à l'API
      const response = await fetch('http://localhost:4000/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          target_id: selectedClient.id,
          target_type: 'buyer',
          reporter_role: 'seller',
          reason: reportReason,
          description: reportDescription
        })
      });

      if (response.ok) {
        toast.success(`Signalement envoyé pour ${selectedClient.name}`);
        setShowReportModal(false);
        setReportReason("");
        setReportDescription("");
        setSelectedClient(null);
      } else {
        const error = await response.json();
        toast.error(error.message || "Erreur lors de l'envoi du signalement");
      }
    } catch (error) {
      console.error('Error submitting report:', error);
      toast.error("Erreur lors de l'envoi du signalement");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Champion':
        return (
          <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100">
            <Award className="h-3 w-3 mr-1" />
            Champion
          </Badge>
        );
      case 'VIP':
        return (
          <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
            <Crown className="h-3 w-3 mr-1" />
            VIP
          </Badge>
        );
      case 'Régulier':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Régulier</Badge>;
      case 'Nouveau':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Nouveau</Badge>;
      case 'At Risk':
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
            <AlertTriangle className="h-3 w-3 mr-1" />
            At Risk
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getRiskBadge = (riskLevel: string) => {
    switch (riskLevel) {
      case 'Low':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Faible</Badge>;
      case 'Medium':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Moyen</Badge>;
      case 'High':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Élevé</Badge>;
      default:
        return <Badge>{riskLevel}</Badge>;
    }
  };

  // Get unique shops from clients for filter
  const uniqueShops = Array.from(new Set(clients.map(client => client.preferredStore)));

  // Filter clients (now done on server side)

  const renderClientsList = () => (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-64">
          <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-somba-text-light" />
          <Input
            type="text"
            placeholder="Rechercher un client ou catégorie..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-somba-light border-somba-primary/20"
          />
        </div>
        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger className="w-48 bg-somba-light border-somba-primary/20">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Tous les types">Tous les types</SelectItem>
            <SelectItem value="Champion">Champion</SelectItem>
            <SelectItem value="VIP">VIP</SelectItem>
            <SelectItem value="Régulier">Régulier</SelectItem>
            <SelectItem value="Nouveau">Nouveau</SelectItem>
            <SelectItem value="At Risk">At Risk</SelectItem>
          </SelectContent>
        </Select>
        <Select value={selectedStore} onValueChange={setSelectedStore}>
          <SelectTrigger className="w-48 bg-somba-light border-somba-primary/20">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Toutes les boutiques">Toutes les boutiques</SelectItem>
            {uniqueShops.map(shop => (
              <SelectItem key={shop} value={shop}>{shop}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={selectedRiskLevel} onValueChange={setSelectedRiskLevel}>
          <SelectTrigger className="w-48 bg-somba-light border-somba-primary/20">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Tous les niveaux">Tous les niveaux</SelectItem>
            <SelectItem value="Low">Faible</SelectItem>
            <SelectItem value="Medium">Moyen</SelectItem>
            <SelectItem value="High">Élevé</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" className="border-somba-primary/20">
          <Filter className="h-4 w-4 mr-2" />
          Filtres avancés
        </Button>
      </div>

      {/* Clients List */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-somba-primary" />
              <span className="ml-2 text-somba-text-light">Chargement des clients...</span>
            </div>
          ) : (
            <div className="space-y-0">
              {clients.map((client, index) => (
              <div 
                key={client.id} 
                className={`p-6 hover:bg-somba-light/50 transition-colors ${
                  index < clients.length - 1 ? 'border-b border-somba-primary/10' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  {/* Client Info */}
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="relative">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={client.avatar} alt={client.name} />
                        <AvatarFallback className="bg-somba-accent text-white">
                          {client.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      {client.isPrime && (
                        <div className="absolute -top-1 -right-1 bg-yellow-500 text-white rounded-full p-1">
                          <Crown className="h-3 w-3" />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="font-semibold text-somba-primary text-lg">{client.name}</h4>
                        {getStatusBadge(client.status)}
                        {getRiskBadge(client.riskLevel)}
                      </div>
                      
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-1 text-sm text-somba-text-light">
                        <div className="flex items-center space-x-1">
                          <MapPin className="h-3 w-3" />
                          <span className="truncate">{client.location}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>Actif {client.lastActivity}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Métriques principales */}
                  <div className="flex items-center space-x-8">
                    <div className="text-center">
                      <p className="font-semibold text-somba-primary text-lg">{client.totalOrders}</p>
                      <p className="text-xs text-somba-text-light">Commandes</p>
                    </div>
                    <div className="text-center">
                      <p className="font-semibold text-somba-primary text-lg">{client.totalSpent}</p>
                      <p className="text-xs text-somba-text-light">Total dépensé</p>
                    </div>
                    
                    {/* Actions */}
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                        onClick={() => handleClientAction(client.id, 'view')}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Voir profil
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400"
                        onClick={() => handleClientAction(client.id, 'report')}
                      >
                        <AlertTriangle className="h-4 w-4 mr-1" />
                        Signaler
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {!loading && clients.length > 0 && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-somba-text-light">
            Affichage de {((pagination.page - 1) * pagination.limit) + 1} à {Math.min(pagination.page * pagination.limit, pagination.total)} sur {pagination.total} clients
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page === 1}
            >
              Précédent
            </Button>
            <span className="text-sm text-somba-text-light">
              Page {pagination.page} sur {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              disabled={pagination.page === pagination.totalPages}
            >
              Suivant
            </Button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && clients.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <Users className="h-12 w-12 text-somba-text-light mx-auto mb-4" />
            <h3 className="text-lg font-medium text-somba-primary mb-2">Aucun client trouvé</h3>
            <p className="text-somba-text-light mb-4">
              Aucun client ne correspond aux critères de recherche.
            </p>
            <Button 
              onClick={() => {
                setSearchQuery("");
                setSelectedType("Tous les types");
                setSelectedStore("Toutes les boutiques");
              }}
              className="bg-somba-accent hover:bg-somba-accent/90"
            >
              Réinitialiser les filtres
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );

  const renderAnalytics = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Top 5 meilleurs clients */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Top 5 meilleurs clients</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {clients
              .sort((a, b) => {
                const aSpent = parseInt(a.totalSpent.replace(/[^0-9]/g, '')) || 0;
                const bSpent = parseInt(b.totalSpent.replace(/[^0-9]/g, '')) || 0;
                return bSpent - aSpent;
              })
              .slice(0, 5)
              .map((client, index) => (
                <div key={client.id} className="flex items-center justify-between p-3 border border-somba-primary/10 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-somba-accent text-white rounded-full flex items-center justify-center text-sm font-semibold">
                      {index + 1}
                    </div>
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={client.avatar} alt={client.name} />
                      <AvatarFallback className="bg-somba-accent text-white">
                        {client.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold text-somba-primary">{client.name}</p>
                      <p className="text-sm text-somba-text-light">{client.totalOrders} commandes</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-somba-primary">{client.totalSpent}</p>
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Clients par boutique */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Clients par boutique</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {uniqueShops.map((shop) => {
              const shopClients = clients.filter(client => client.preferredStore === shop);
              // Utiliser totalSpent des clients pour cette boutique
              const totalRevenue = shopClients.reduce((sum, client: any) => {
                const amount = parseInt(String(client.totalSpent).replace(/[^0-9]/g, '')) || 0;
                return sum + amount;
              }, 0);
              
              return (
                <div key={shop} className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
                  <div>
                    <p className="font-semibold text-somba-primary">{shop}</p>
                    <p className="text-sm text-somba-text-light">{shopClients.length} clients</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-somba-primary">{totalRevenue.toLocaleString()} F CFA</p>
                    <p className="text-sm text-somba-text-light">Revenue</p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderSegmentation = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Clients VIP */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary flex items-center">
            <Crown className="h-5 w-5 mr-2 text-yellow-600" />
            Clients VIP
          </CardTitle>
          <CardDescription>
            Clients avec plus de 20 commandes ou 400 000 F CFA dépensés
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {clients
              .filter(client => client.status === 'VIP')
              .map(client => (
                <div key={client.id} className="flex items-center space-x-3 p-2 border border-somba-primary/10 rounded-lg">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={client.avatar} alt={client.name} />
                    <AvatarFallback className="bg-somba-accent text-white text-sm">
                      {client.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium text-somba-primary text-sm">{client.name}</p>
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Clients réguliers */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Clients réguliers</CardTitle>
          <CardDescription>
            Clients avec 5-20 commandes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {clients
              .filter(client => client.status === 'Régulier')
              .map(client => (
                <div key={client.id} className="flex items-center space-x-3 p-2 border border-somba-primary/10 rounded-lg">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={client.avatar} alt={client.name} />
                    <AvatarFallback className="bg-somba-accent text-white text-sm">
                      {client.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium text-somba-primary text-sm">{client.name}</p>
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Nouveaux clients */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Nouveaux clients</CardTitle>
          <CardDescription>
            Clients avec moins de 5 commandes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {clients
              .filter(client => client.status === 'Nouveau')
              .map(client => (
                <div key={client.id} className="flex items-center space-x-3 p-2 border border-somba-primary/10 rounded-lg">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={client.avatar} alt={client.name} />
                    <AvatarFallback className="bg-somba-accent text-white text-sm">
                      {client.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium text-somba-primary text-sm">{client.name}</p>
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderInsights = () => (
    <div className="space-y-6">
      {/* Insights principaux */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-800 flex items-center">
              <Zap className="h-5 w-5 mr-2" />
              Actions recommandées
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {clients
                .filter(client => client.riskLevel === 'High')
                .map(client => (
                  <div key={client.id} className="bg-white/70 rounded-lg p-3 border border-blue-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-blue-800">{client.name}</p>
                        <p className="text-sm text-blue-600">{client.nextBestAction}</p>
                      </div>
                      <Badge className="bg-red-100 text-red-800">Urgent</Badge>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardHeader>
            <CardTitle className="text-green-800 flex items-center">
              <TrendingUp className="h-5 w-5 mr-2" />
              Opportunités de croissance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="bg-white/70 rounded-lg p-3 border border-green-200">
                <p className="font-medium text-green-800">Clients VIP sans Prime</p>
                <p className="text-sm text-green-600">
                  {clients.filter(c => c.status === 'VIP' && !c.isPrime).length} clients éligibles
                </p>
              </div>
              <div className="bg-white/70 rounded-lg p-3 border border-green-200">
                <p className="font-medium text-green-800">Parrainage</p>
                <p className="text-sm text-green-600">
                  {clients.filter(c => c.referralCount > 0).length} clients actifs
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Graphiques de performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-somba-primary">Évolution de la satisfaction</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center bg-somba-light/30 rounded-lg">
              <div className="text-center">
                <BarChart3 className="h-12 w-12 text-somba-text-light mx-auto mb-2" />
                <p className="text-somba-text-light">Graphique de satisfaction</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-somba-primary">Répartition des clients</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center bg-somba-light/30 rounded-lg">
              <div className="text-center">
                <PieChart className="h-12 w-12 text-somba-text-light mx-auto mb-2" />
                <p className="text-somba-text-light">Graphique de répartition</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderTestimonials = () => (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-somba-primary mb-2">Témoignages clients</h2>
        <p className="text-somba-text-light">Découvrez ce que nos clients disent de nous</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {clients
          .filter(client => client.testimonials.length > 0)
          .map(client => (
            <Card key={client.id} className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <CardContent className="p-6">
                <div className="flex items-start space-x-3 mb-4">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={client.avatar} alt={client.name} />
                    <AvatarFallback className="bg-somba-accent text-white">
                      {client.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h4 className="font-semibold text-somba-primary">{client.name}</h4>
                    <div className="flex items-center space-x-1">
                      {[...Array(5)].map((_, i) => (
                        <Star 
                          key={i} 
                          className={`h-4 w-4 ${i < Math.floor(client.rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                        />
                      ))}
                      <span className="text-sm text-somba-text-light ml-2">({client.rating}/5)</span>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-3">
                  {client.testimonials.map((testimonial, idx) => (
                    <div key={idx} className="bg-white/70 rounded-lg p-3 border border-green-200">
                      <p className="text-sm text-somba-text-light italic">"{testimonial}"</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-4 border-t border-green-200">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-somba-text-light">{client.totalOrders} commandes</span>
                    <span className="text-somba-text-light">{client.preferredStore}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
      </div>

      {clients.filter(client => client.testimonials.length > 0).length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <Heart className="h-12 w-12 text-somba-text-light mx-auto mb-4" />
            <h3 className="text-lg font-medium text-somba-primary mb-2">Aucun témoignage disponible</h3>
            <p className="text-somba-text-light">
              Encouragez vos clients à laisser des avis pour enrichir cette section.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );

  const renderProfileModal = () => {
    if (!selectedClient) return null;

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={selectedClient.avatar} alt={selectedClient.name} />
                  <AvatarFallback className="bg-somba-accent text-white text-xl">
                    {selectedClient.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="text-2xl font-bold text-somba-primary">{selectedClient.name}</h2>
                  <div className="flex items-center space-x-2 mt-1">
                    {getStatusBadge(selectedClient.status)}
                    {getRiskBadge(selectedClient.riskLevel)}
                    {selectedClient.isPrime && (
                      <Badge className="bg-yellow-100 text-yellow-800">
                        <Crown className="h-3 w-3 mr-1" />
                        Prime
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => setShowProfileModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </Button>
            </div>

            {/* Informations détaillées */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Informations personnelles */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-somba-primary">Informations personnelles</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <User className="h-4 w-4 text-somba-text-light" />
                    <span className="text-sm font-medium">{selectedClient.name}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">
                      {selectedClient.avatar ? (
                        <img 
                          src={selectedClient.avatar} 
                          alt={selectedClient.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-4 h-4 text-gray-500" />
                      )}
                    </div>
                    <span className="text-sm text-gray-600">Photo de profil</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <MapPin className="h-4 w-4 text-somba-text-light" />
                    <span className="text-sm">{selectedClient.location}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Clock className="h-4 w-4 text-somba-text-light" />
                    <span className="text-sm">Actif {selectedClient.lastActivity}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Métriques avancées */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-somba-primary">Métriques avancées</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-somba-light/50 rounded-lg">
                      <p className="text-2xl font-bold text-somba-primary">{selectedClient.satisfactionScore}%</p>
                      <p className="text-xs text-somba-text-light">Satisfaction</p>
                    </div>
                    <div className="text-center p-3 bg-somba-light/50 rounded-lg">
                      <p className="text-2xl font-bold text-somba-primary">{selectedClient.retentionRate}%</p>
                      <p className="text-xs text-somba-text-light">Rétention</p>
                    </div>
                    <div className="text-center p-3 bg-somba-light/50 rounded-lg">
                      <p className="text-2xl font-bold text-somba-primary">{selectedClient.loyaltyPoints}</p>
                      <p className="text-xs text-somba-text-light">Points fidélité</p>
                    </div>
                    <div className="text-center p-3 bg-somba-light/50 rounded-lg">
                      <p className="text-2xl font-bold text-somba-primary">{selectedClient.referralCount}</p>
                      <p className="text-xs text-somba-text-light">Parrainages</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Catégories préférées */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-somba-primary">Catégories préférées</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {selectedClient.preferredCategories.map((category, idx) => (
                      <Badge key={idx} variant="outline" className="text-sm">
                        {category}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Témoignages */}
              {selectedClient.testimonials.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-somba-primary">Témoignages</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {selectedClient.testimonials.map((testimonial, idx) => (
                        <div key={idx} className="bg-green-50 border border-green-200 rounded-lg p-3">
                          <div className="flex items-start space-x-2">
                            <Heart className="h-4 w-4 text-green-600 mt-0.5" />
                            <p className="text-sm text-green-800 italic">"{testimonial}"</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Action recommandée */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-somba-primary">Action recommandée</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center space-x-3">
                      <Zap className="h-5 w-5 text-blue-600" />
                      <p className="text-blue-800 font-medium">{selectedClient.nextBestAction}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-3 mt-6 pt-6 border-t">
              <Button
                variant="outline"
                onClick={() => setShowProfileModal(false)}
              >
                Fermer
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderReportModal = () => {
    if (!selectedClient) return null;

    const reportReasons = [
      "Comportement inapproprié",
      "Spam ou messages répétitifs",
      "Non-respect des conditions d'utilisation",
      "Fausse identité",
      "Harcèlement",
      "Contenu offensant",
      "Autre"
    ];

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-red-100 rounded-full">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-somba-primary">Signaler un client</h2>
                  <p className="text-sm text-somba-text-light">Signaler {selectedClient.name}</p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setShowReportModal(false);
                  setReportReason("");
                  setReportDescription("");
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </Button>
            </div>

            {/* Informations du client */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <div className="flex items-center space-x-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={selectedClient.avatar} alt={selectedClient.name} />
                  <AvatarFallback className="bg-somba-accent text-white">
                    {selectedClient.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-somba-primary">{selectedClient.name}</p>
                  <p className="text-sm text-somba-text-light">Client</p>
                </div>
              </div>
            </div>

            {/* Formulaire de signalement */}
            <div className="space-y-6">
              {/* Motif du signalement */}
              <div>
                <label className="block text-sm font-medium text-somba-primary mb-3">
                  Motif du signalement *
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {reportReasons.map((reason) => (
                    <button
                      key={reason}
                      onClick={() => setReportReason(reason)}
                      className={`p-3 text-left rounded-lg border transition-all ${
                        reportReason === reason
                          ? 'border-red-500 bg-red-50 text-red-700'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <div className={`w-4 h-4 rounded-full border-2 ${
                          reportReason === reason
                            ? 'border-red-500 bg-red-500'
                            : 'border-gray-300'
                        }`}>
                          {reportReason === reason && (
                            <div className="w-2 h-2 bg-white rounded-full m-0.5" />
                          )}
                        </div>
                        <span className="text-sm">{reason}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Description détaillée */}
              <div>
                <label className="block text-sm font-medium text-somba-primary mb-3">
                  Description détaillée *
                </label>
                <textarea
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  placeholder="Décrivez en détail le problème rencontré avec ce client..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
                  rows={4}
                />
                <p className="text-xs text-somba-text-light mt-2">
                  Plus de détails nous aideront à traiter votre signalement plus efficacement.
                </p>
              </div>

              {/* Avertissement */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-yellow-800">Important</p>
                    <p className="text-xs text-yellow-700 mt-1">
                      Les signalements abusifs peuvent entraîner la suspension de votre compte. 
                      Assurez-vous que votre signalement est justifié.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-3 mt-8 pt-6 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setShowReportModal(false);
                  setReportReason("");
                  setReportDescription("");
                }}
              >
                Annuler
              </Button>
              <Button
                className="text-white bg-red-500 hover:bg-red-700"
                onClick={handleReportSubmit}
                disabled={!reportReason || !reportDescription}
              >
                <AlertTriangle className="h-4 w-4 mr-2" />
                Envoyer le signalement
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Calcul mémorisé de la satisfaction moyenne
  const averageSatisfaction = useMemo(() => {
    if (clients.length === 0) return 0;
    return Math.round(clients.reduce((sum, client) => sum + client.satisfactionScore, 0) / clients.length);
  }, [clients]);

  return (
    <div className="space-y-6">
      <div className="flex items-center">
        <div>
          <h1 className="text-2xl font-semibold text-somba-primary">Gestion des clients</h1>
          <p className="text-somba-text-light">Gérez vos relations clients et analysez leurs comportements</p>
        </div>
      </div>

      {/* Metrics Cards - Inspirées d'Amazon */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Total clients</p>
                <p className="text-2xl font-bold text-blue-800">{pagination.total}</p>
                <div className="flex items-center mt-1">
                  <TrendingUp className="h-3 w-3 text-green-600 mr-1" />
                  <span className="text-xs text-green-600">Clients actifs</span>
                </div>
              </div>
              <div className="h-12 w-12 bg-blue-500 rounded-xl flex items-center justify-center shadow-lg">
                <Users className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Revenus total</p>
                <p className="text-2xl font-bold text-green-800">
                  {isRevenueLoading ? (
                    <span className="text-gray-400">Chargement...</span>
                  ) : (
                    `${totalRevenue.toLocaleString('fr-FR')} F CFA`
                  )}
                </p>
                <div className="flex items-center mt-1">
                  <TrendingUp className="h-3 w-3 text-green-600 mr-1" />
                  <span className="text-xs text-green-600">Tous les clients</span>
                </div>
              </div>
              <div className="h-12 w-12 bg-green-500 rounded-xl flex items-center justify-center shadow-lg">
                <TrendingUp className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 font-medium">Satisfaction</p>
                <p className="text-2xl font-bold text-purple-800">
                  {averageSatisfaction}%
                </p>
                <div className="flex items-center mt-1">
                  <ThumbsUp className="h-3 w-3 text-purple-600 mr-1" />
                  <span className="text-xs text-purple-600">Score moyen</span>
                </div>
              </div>
              <div className="h-12 w-12 bg-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Heart className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-pink-50 to-pink-100 border-pink-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-pink-600 font-medium">Points fidélité</p>
                <p className="text-2xl font-bold text-pink-800">
                  {clients.reduce((sum, client) => sum + client.loyaltyPoints, 0).toLocaleString()}
                </p>
                <div className="flex items-center mt-1">
                  <Gift className="h-3 w-3 text-pink-600 mr-1" />
                  <span className="text-xs text-pink-600">Total points</span>
                </div>
              </div>
              <div className="h-12 w-12 bg-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                <Gift className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs - Design moderne et responsive */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-1">
          <TabsList className="grid w-full grid-cols-3 bg-transparent p-0 h-auto gap-1">
            <TabsTrigger 
              value="clients" 
              className="flex flex-col items-center space-y-2 p-4 rounded-xl transition-all duration-300 hover:bg-gray-50 group relative overflow-hidden data-[state=active]:bg-somba-accent data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:scale-105 data-[state=active]:ring-2 data-[state=active]:ring-somba-accent/40"
            >
              <div className="relative z-10 p-2 rounded-full bg-blue-100 group-data-[state=active]:bg-white/20 transition-all duration-300">
                <Users className="h-5 w-5 text-blue-600 group-data-[state=active]:text-white" />
              </div>
              <div className="relative z-10 text-center">
                <p className="font-semibold text-sm group-data-[state=active]:text-white">Tous les clients</p>
                <p className="text-xs text-gray-500 group-data-[state=active]:text-blue-100 mt-1">
                  {pagination.total} clients
                </p>
              </div>
            </TabsTrigger>
            
            <TabsTrigger 
              value="analytics"
              className="flex flex-col items-center space-y-2 p-4 rounded-xl transition-all duration-300 hover:bg-gray-50 group relative overflow-hidden data-[state=active]:bg-somba-accent data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:scale-105 data-[state=active]:ring-2 data-[state=active]:ring-somba-accent/40"
            >
              <div className="relative z-10 p-2 rounded-full bg-green-100 group-data-[state=active]:bg-white/20 transition-all duration-300">
                <BarChart3 className="h-5 w-5 text-green-600 group-data-[state=active]:text-white" />
              </div>
              <div className="relative z-10 text-center">
                <p className="font-semibold text-sm group-data-[state=active]:text-white">Analyses</p>
                <p className="text-xs text-gray-500 group-data-[state=active]:text-green-100 mt-1">
                  Performance
                </p>
              </div>
            </TabsTrigger>
            
            <TabsTrigger 
              value="testimonials"
              className="flex flex-col items-center space-y-2 p-4 rounded-xl transition-all duration-300 hover:bg-gray-50 group relative overflow-hidden data-[state=active]:bg-somba-accent data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:scale-105 data-[state=active]:ring-2 data-[state=active]:ring-somba-accent/40"
            >
              <div className="relative z-10 p-2 rounded-full bg-pink-100 group-data-[state=active]:bg-white/20 transition-all duration-300">
                <Heart className="h-5 w-5 text-pink-600 group-data-[state=active]:text-white" />
              </div>
              <div className="relative z-10 text-center">
                <p className="font-semibold text-sm group-data-[state=active]:text-white">Témoignages</p>
                <p className="text-xs text-gray-500 group-data-[state=active]:text-pink-100 mt-1">
                  {clients.filter(c => c.testimonials.length > 0).length} avis
                </p>
              </div>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="clients" className="space-y-6">
          {renderClientsList()}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          {renderAnalytics()}
        </TabsContent>

        <TabsContent value="testimonials" className="space-y-6">
          {renderTestimonials()}
        </TabsContent>
      </Tabs>

      {/* Modal de profil */}
      {showProfileModal && renderProfileModal()}
      
      {/* Modal de signalement */}
      {showReportModal && renderReportModal()}
    </div>
  );
}