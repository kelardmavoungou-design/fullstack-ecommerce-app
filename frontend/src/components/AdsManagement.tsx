import React, { useState, useEffect } from 'react';
import sellerService from '../services/sellerService';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Progress } from './ui/progress';
import { 
  Megaphone, 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  Pause, 
  Play, 
  TrendingUp, 
  DollarSign, 
  Target, 
  Calendar,
  BarChart3,
  Filter,
  Search,
  AlertCircle,
  CheckCircle,
  Clock,
  Users,
  MousePointer,
  Zap
} from 'lucide-react';

interface AdCampaign {
  id: string;
  name: string;
  status: 'active' | 'paused' | 'draft' | 'ended' | 'pending_approval';
  type: 'sponsored_products' | 'sponsored_brands' | 'sponsored_display';
  budget: number;
  spent: number;
  impressions: number;
  clicks: number;
  conversions: number;
  ctr: number;
  cpc: number;
  roas: number;
  startDate: string;
  endDate: string;
  targetAudience: string;
  keywords: string[];
  products: string[];
  shopId?: string;
  paymentMethod?: string;
  createdAt: string;
}

const AdsManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'campaigns' | 'keywords' | 'reports'>('overview');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<AdCampaign | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [shops, setShops] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [selectedShop, setSelectedShop] = useState<string>('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Charger les boutiques et produits du vendeur
  useEffect(() => {
    loadSellerData();
  }, []);

  const loadSellerData = async () => {
    try {
      setLoading(true);
      // Charger les boutiques du vendeur
      const shopsResponse = await sellerService.getShops();
      if (shopsResponse.success && shopsResponse.data) {
        setShops(shopsResponse.data);
      }

      // Pour les produits, on peut utiliser getProducts pour chaque boutique
      // ou créer une logique pour récupérer tous les produits du vendeur
      const allProducts: any[] = [];
      if (shopsResponse.success && shopsResponse.data) {
        for (const shop of shopsResponse.data) {
          const productsResponse = await sellerService.getProducts(shop.id.toString());
          if (productsResponse.success && productsResponse.data?.products) {
            // Ajouter l'ID de la boutique à chaque produit
            const productsWithShopId = productsResponse.data.products.map(product => ({
              ...product,
              shopId: shop.id
            }));
            allProducts.push(...productsWithShopId);
          }
        }
      }
      setProducts(allProducts);
    } catch (error) {
      console.error('Erreur lors du chargement des données vendeur:', error);
    } finally {
      setLoading(false);
    }
  };

  // Données simulées inspirées d'Amazon Advertising
  const [campaigns, setCampaigns] = useState<AdCampaign[]>([
    {
      id: '1',
      name: 'Campagne Produits Phares',
      status: 'active',
      type: 'sponsored_products',
      budget: 500,
      spent: 234.50,
      impressions: 12500,
      clicks: 312,
      conversions: 18,
      ctr: 2.5,
      cpc: 0.75,
      roas: 3.2,
      startDate: '2024-01-15',
      endDate: '2024-02-15',
      targetAudience: 'Tous les clients',
      keywords: ['smartphone', 'téléphone', 'mobile'],
      products: ['iPhone 15', 'Samsung Galaxy S24'],
      createdAt: '2024-01-10'
    },
    {
      id: '2',
      name: 'Promotion Marque',
      status: 'paused',
      type: 'sponsored_brands',
      budget: 300,
      spent: 89.20,
      impressions: 8500,
      clicks: 156,
      conversions: 8,
      ctr: 1.8,
      cpc: 0.57,
      roas: 2.8,
      startDate: '2024-01-20',
      endDate: '2024-02-20',
      targetAudience: 'Clients intéressés par l\'électronique',
      keywords: ['électronique', 'gadgets', 'tech'],
      products: ['Tous les produits électroniques'],
      createdAt: '2024-01-18'
    },
    {
      id: '3',
      name: 'Affichage Display',
      status: 'draft',
      type: 'sponsored_display',
      budget: 200,
      spent: 0,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      ctr: 0,
      cpc: 0,
      roas: 0,
      startDate: '2024-02-01',
      endDate: '2024-03-01',
      targetAudience: 'Clients similaires',
      keywords: [],
      products: ['Collection Printemps'],
      createdAt: '2024-01-25'
    },
    {
      id: '4',
      name: 'Campagne Produits Électroniques',
      status: 'pending_approval',
      type: 'sponsored_products',
      budget: 1500,
      spent: 0,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      ctr: 0,
      cpc: 0,
      roas: 0,
      startDate: '2024-01-20',
      endDate: '2024-02-20',
      targetAudience: 'Tous les clients',
      keywords: ['smartphone', 'téléphone', 'mobile'],
      products: ['iPhone 15', 'Samsung Galaxy S24'],
      shopId: 'shop1',
      paymentMethod: 'mtn_money',
      createdAt: '2024-01-18'
    }
  ]);

  const filteredCampaigns = campaigns.filter(campaign => {
    const matchesSearch = campaign.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         campaign.type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || campaign.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'ended': return 'bg-red-100 text-red-800';
      case 'pending_approval': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <Play className="h-3 w-3" />;
      case 'paused': return <Pause className="h-3 w-3" />;
      case 'draft': return <Edit className="h-3 w-3" />;
      case 'ended': return <Clock className="h-3 w-3" />;
      case 'pending_approval': return <Clock className="h-3 w-3" />;
      default: return <Clock className="h-3 w-3" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'sponsored_products': return 'Produits Sponsorisés';
      case 'sponsored_brands': return 'Marques Sponsorisées';
      case 'sponsored_display': return 'Affichage Display';
      default: return type;
    }
  };

  const handleCreateCampaign = async () => {
    try {
      // Validation des champs requis
      if (!selectedShop) {
        toast.error("Veuillez sélectionner une boutique");
        return;
      }

      if (!selectedPaymentMethod) {
        toast.error("Veuillez sélectionner une méthode de paiement");
        return;
      }

      // Collecter les données du formulaire (pour l'instant simulées)
      const campaignData = {
        name: 'Nouvelle Campagne Publicitaire', // Valeur par défaut
        type: 'sponsored_products', // Valeur par défaut
        budget: 1000, // Valeur par défaut
        targetAudience: 'all',
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 jours
        keywords: ['promotion', 'offre'],
        shopId: selectedShop,
        products: ['all'], // Tous les produits de la boutique
        paymentMethod: selectedPaymentMethod,
        status: 'pending_approval' // Statut en attente d'approbation
      };

      // TODO: Appeler l'API pour créer la campagne
      console.log('Création de campagne:', campaignData);

      // Simulation de succès - Ajouter la campagne à la liste locale
      const newCampaign: AdCampaign = {
        id: Date.now().toString(),
        name: campaignData.name,
        status: 'pending_approval',
        type: campaignData.type as any,
        budget: campaignData.budget,
        spent: 0,
        impressions: 0,
        clicks: 0,
        conversions: 0,
        ctr: 0,
        cpc: 0,
        roas: 0,
        startDate: campaignData.startDate,
        endDate: campaignData.endDate,
        targetAudience: campaignData.targetAudience,
        keywords: campaignData.keywords,
        products: campaignData.products,
        shopId: campaignData.shopId,
        paymentMethod: campaignData.paymentMethod,
        createdAt: new Date().toISOString()
      };

      // Ajouter la nouvelle campagne à la liste existante
      setCampaigns(prev => [newCampaign, ...prev]);

      toast.success("Campagne créée avec succès !", {
        description: "Votre campagne est en attente d'approbation par l'administrateur. Vous serez notifié une fois approuvée."
      });

      setIsCreateModalOpen(false);

    } catch (error) {
      console.error('Erreur lors de la création de la campagne:', error);
      toast.error("Erreur lors de la création de la campagne");
    }
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Métriques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Dépensé ce mois</p>
                <p className="text-2xl font-bold text-gray-900">323,70 F CFA</p>
                <p className="text-sm text-green-600 flex items-center mt-1">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +12.5% vs mois dernier
                </p>
              </div>
              <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Impressions</p>
                <p className="text-2xl font-bold text-gray-900">21,000</p>
                <p className="text-sm text-green-600 flex items-center mt-1">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +8.2% vs mois dernier
                </p>
              </div>
              <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Eye className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Clics</p>
                <p className="text-2xl font-bold text-gray-900">468</p>
                <p className="text-sm text-green-600 flex items-center mt-1">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +15.3% vs mois dernier
                </p>
              </div>
              <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                <MousePointer className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">ROAS</p>
                <p className="text-2xl font-bold text-gray-900">3.1x</p>
                <p className="text-sm text-green-600 flex items-center mt-1">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +0.3x vs mois dernier
                </p>
              </div>
              <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Target className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Graphique de performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BarChart3 className="h-5 w-5 mr-2" />
            Performance des Campagnes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
            <p className="text-gray-500">Graphique de performance (intégration future)</p>
          </div>
        </CardContent>
      </Card>

      {/* Campagnes récentes */}
      <Card>
        <CardHeader>
          <CardTitle>Campagnes Récentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {campaigns.slice(0, 3).map((campaign) => (
              <div key={campaign.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Megaphone className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">{campaign.name}</h3>
                    <p className="text-sm text-gray-500">{getTypeLabel(campaign.type)}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <Badge className={getStatusColor(campaign.status)}>
                    {getStatusIcon(campaign.status)}
                    <span className="ml-1 capitalize">{campaign.status}</span>
                  </Badge>
                  <div className="text-right">
                    <p className="text-sm font-medium">{campaign.spent.toFixed(2).replace('.', ',')} F CFA</p>
                    <p className="text-xs text-gray-500">sur {campaign.budget} F CFA</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderCampaigns = () => (
    <div className="space-y-6">
      {/* Filtres et actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Rechercher des campagnes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filtrer par statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="active">Actives</SelectItem>
              <SelectItem value="paused">En pause</SelectItem>
              <SelectItem value="draft">Brouillons</SelectItem>
              <SelectItem value="ended">Terminées</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4 mr-2" />
          Nouvelle Campagne
        </Button>
      </div>

      {/* Liste des campagnes */}
      <div className="space-y-4">
        {filteredCampaigns.map((campaign) => (
          <Card key={campaign.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{campaign.name}</h3>
                    <Badge className={getStatusColor(campaign.status)}>
                      {getStatusIcon(campaign.status)}
                      <span className="ml-1 capitalize">{campaign.status}</span>
                    </Badge>
                    <Badge variant="outline">{getTypeLabel(campaign.type)}</Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                    <div>
                      <p className="text-sm text-gray-500">Budget</p>
                      <p className="font-medium">{campaign.budget} F CFA</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Dépensé</p>
                      <p className="font-medium">{campaign.spent.toFixed(2).replace('.', ',')} F CFA</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Impressions</p>
                      <p className="font-medium">{campaign.impressions.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Clics</p>
                      <p className="font-medium">{campaign.clicks}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">CTR</p>
                      <p className="font-medium">{campaign.ctr}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">CPC</p>
                      <p className="font-medium">{campaign.cpc} F CFA</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Conversions</p>
                      <p className="font-medium">{campaign.conversions}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">ROAS</p>
                      <p className="font-medium">{campaign.roas}x</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-sm text-gray-500 mb-1">
                      <span>Progression du budget</span>
                      <span>{((campaign.spent / campaign.budget) * 100).toFixed(1)}%</span>
                    </div>
                    <Progress value={(campaign.spent / campaign.budget) * 100} className="h-2" />
                  </div>
                </div>

                <div className="flex items-center space-x-2 ml-4">
                  <Button variant="outline" size="sm" onClick={() => {
                    setEditingCampaign(campaign);
                    setIsEditModalOpen(true);
                  }}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderCreateModal = () => (
    <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Créer une Nouvelle Campagne</DialogTitle>
          <DialogDescription>
            Configurez votre campagne publicitaire pour maximiser la visibilité de vos produits.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="campaign-name">Nom de la campagne</Label>
              <Input id="campaign-name" placeholder="Ex: Campagne Printemps 2024" />
            </div>
            <div>
              <Label htmlFor="campaign-type">Type de campagne</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sponsored_products">Produits Sponsorisés</SelectItem>
                  <SelectItem value="sponsored_brands">Marques Sponsorisées</SelectItem>
                  <SelectItem value="sponsored_display">Affichage Display</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="budget">Budget quotidien (F CFA)</Label>
              <Input id="budget" type="number" placeholder="50" />
            </div>
            <div>
              <Label htmlFor="target-audience">Audience cible</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une audience" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les clients</SelectItem>
                  <SelectItem value="electronics">Clients intéressés par l'électronique</SelectItem>
                  <SelectItem value="similar">Clients similaires</SelectItem>
                  <SelectItem value="custom">Audience personnalisée</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="start-date">Date de début</Label>
              <Input id="start-date" type="date" />
            </div>
            <div>
              <Label htmlFor="end-date">Date de fin</Label>
              <Input id="end-date" type="date" />
            </div>
          </div>

          <div>
            <Label htmlFor="keywords">Mots-clés (séparés par des virgules)</Label>
            <Input id="keywords" placeholder="smartphone, téléphone, mobile" />
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="shop">Boutique</Label>
              <Select value={selectedShop} onValueChange={setSelectedShop}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une boutique" />
                </SelectTrigger>
                <SelectContent>
                  {shops.map((shop) => (
                    <SelectItem key={shop.id} value={shop.id}>
                      {shop.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="products">Produits à promouvoir</Label>
              <Select disabled={!selectedShop}>
                <SelectTrigger>
                  <SelectValue placeholder={selectedShop ? "Sélectionner des produits" : "Sélectionnez d'abord une boutique"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les produits de la boutique</SelectItem>
                  <SelectItem value="featured">Produits phares</SelectItem>
                  <SelectItem value="custom">Sélection personnalisée</SelectItem>
                  {products
                    .filter(product => !selectedShop || product.shopId === selectedShop)
                    .map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name} - {product.price} F CFA
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 mt-1">
                Sélectionnez les produits spécifiques que vous souhaitez promouvoir dans votre campagne
              </p>
            </div>

            <div>
              <Label htmlFor="payment-method">Méthode de paiement</Label>
              <Select value={selectedPaymentMethod} onValueChange={setSelectedPaymentMethod}>
                <SelectTrigger>
                  <SelectValue placeholder="Choisissez une méthode de paiement" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mtn_money">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🟡</span>
                      <span>MTN Mobile Money</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="airtel_money">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🔴</span>
                      <span>Airtel Money</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="wallet">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">💰</span>
                      <span>Portefeuille Digital</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 mt-1">
                Choisissez comment payer pour votre campagne publicitaire
              </p>
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Annuler
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700"
              onClick={handleCreateCampaign}
              disabled={!selectedShop || !selectedPaymentMethod}
            >
              Créer la Campagne
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Publicités</h1>
          <p className="text-gray-600 mt-1">Créez et gérez vos campagnes publicitaires pour maximiser vos ventes</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" />
            Filtres
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            Nouvelle Campagne
          </Button>
        </div>
      </div>

      {/* Onglets */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', label: 'Vue d\'ensemble', icon: BarChart3 },
            { id: 'campaigns', label: 'Campagnes', icon: Megaphone },
            { id: 'keywords', label: 'Mots-clés', icon: Target },
            { id: 'reports', label: 'Rapports', icon: TrendingUp }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-4 w-4 inline mr-2" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Contenu des onglets */}
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'campaigns' && renderCampaigns()}
      {activeTab === 'keywords' && (
        <div className="text-center py-12">
          <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Gestion des Mots-clés</h3>
          <p className="text-gray-500">Fonctionnalité en cours de développement</p>
        </div>
      )}
      {activeTab === 'reports' && (
        <div className="text-center py-12">
          <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Rapports Détaillés</h3>
          <p className="text-gray-500">Fonctionnalité en cours de développement</p>
        </div>
      )}

      {/* Modales */}
      {renderCreateModal()}
    </div>
  );
};

export default AdsManagement;
