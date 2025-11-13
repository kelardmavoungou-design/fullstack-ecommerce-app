import React, { useState } from 'react';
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
  Percent, 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  Pause, 
  Play, 
  TrendingUp, 
  DollarSign, 
  Tag, 
  Calendar,
  BarChart3,
  Filter,
  Search,
  AlertCircle,
  CheckCircle,
  Clock,
  Users,
  ShoppingCart,
  Zap,
  Gift,
  Timer,
  Star,
  Target
} from 'lucide-react';

interface Promotion {
  id: string;
  name: string;
  status: 'active' | 'paused' | 'draft' | 'ended' | 'scheduled';
  type: 'percentage' | 'fixed_amount' | 'buy_x_get_y' | 'free_shipping' | 'bundle';
  value: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  usedCount: number;
  startDate: string;
  endDate: string;
  applicableProducts: string[];
  customerSegments: string[];
  conditions: string;
  description: string;
  createdAt: string;
  totalOrders: number;
  totalRevenue: number;
  conversionRate: number;
}

const PromotionsManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'promotions' | 'coupons' | 'reports'>('overview');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  // Données simulées inspirées d'Amazon
  const [promotions] = useState<Promotion[]>([
    {
      id: '1',
      name: 'Réduction Printemps 2024',
      status: 'active',
      type: 'percentage',
      value: 20,
      minOrderAmount: 50,
      maxDiscountAmount: 100,
      usageLimit: 1000,
      usedCount: 234,
      startDate: '2024-03-01',
      endDate: '2024-03-31',
      applicableProducts: ['Tous les produits'],
      customerSegments: ['Tous les clients'],
      conditions: 'Commande minimum de 50 F CFA',
      description: 'Profitez de 20% de réduction sur tous vos achats ce printemps',
      createdAt: '2024-02-25',
      totalOrders: 234,
      totalRevenue: 12500,
      conversionRate: 12.5
    },
    {
      id: '2',
      name: 'Achetez 2, Obtenez 1 Gratuit',
      status: 'active',
      type: 'buy_x_get_y',
      value: 1,
      minOrderAmount: 0,
      usageLimit: 500,
      usedCount: 89,
      startDate: '2024-03-15',
      endDate: '2024-04-15',
      applicableProducts: ['Collection Vêtements'],
      customerSegments: ['Clients VIP'],
      conditions: 'Achat de 2 articles minimum',
      description: 'Achetez 2 articles de la collection vêtements et obtenez le 3ème gratuit',
      createdAt: '2024-03-10',
      totalOrders: 89,
      totalRevenue: 8900,
      conversionRate: 8.2
    },
    {
      id: '3',
      name: 'Livraison Gratuite',
      status: 'scheduled',
      type: 'free_shipping',
      value: 0,
      minOrderAmount: 30,
      usageLimit: 2000,
      usedCount: 0,
      startDate: '2024-04-01',
      endDate: '2024-04-30',
      applicableProducts: ['Tous les produits'],
      customerSegments: ['Tous les clients'],
      conditions: 'Commande minimum de 30 F CFA',
      description: 'Livraison gratuite sur toutes les commandes de plus de 30 F CFA',
      createdAt: '2024-03-20',
      totalOrders: 0,
      totalRevenue: 0,
      conversionRate: 0
    },
    {
      id: '4',
      name: 'Pack Électronique',
      status: 'paused',
      type: 'bundle',
      value: 15,
      minOrderAmount: 0,
      usageLimit: 100,
      usedCount: 45,
      startDate: '2024-02-01',
      endDate: '2024-02-28',
      applicableProducts: ['Smartphone + Casque'],
      customerSegments: ['Clients intéressés par l\'électronique'],
      conditions: 'Achat du pack complet',
      description: 'Économisez 15 F CFA en achetant le pack smartphone + casque',
      createdAt: '2024-01-25',
      totalOrders: 45,
      totalRevenue: 6750,
      conversionRate: 15.8
    }
  ]);

  const filteredPromotions = promotions.filter(promotion => {
    const matchesSearch = promotion.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         promotion.type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || promotion.status === statusFilter;
    const matchesType = typeFilter === 'all' || promotion.type === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'ended': return 'bg-red-100 text-red-800';
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <Play className="h-3 w-3" />;
      case 'paused': return <Pause className="h-3 w-3" />;
      case 'draft': return <Edit className="h-3 w-3" />;
      case 'ended': return <Clock className="h-3 w-3" />;
      case 'scheduled': return <Timer className="h-3 w-3" />;
      default: return <Clock className="h-3 w-3" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'percentage': return 'Pourcentage';
      case 'fixed_amount': return 'Montant Fixe';
      case 'buy_x_get_y': return 'Achetez X, Obtenez Y';
      case 'free_shipping': return 'Livraison Gratuite';
      case 'bundle': return 'Pack/Bundle';
      default: return type;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'percentage': return <Percent className="h-4 w-4" />;
      case 'fixed_amount': return <DollarSign className="h-4 w-4" />;
      case 'buy_x_get_y': return <Gift className="h-4 w-4" />;
      case 'free_shipping': return <ShoppingCart className="h-4 w-4" />;
      case 'bundle': return <Tag className="h-4 w-4" />;
      default: return <Tag className="h-4 w-4" />;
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
                <p className="text-sm font-medium text-gray-600">Promotions Actives</p>
                <p className="text-2xl font-bold text-gray-900">3</p>
                <p className="text-sm text-green-600 flex items-center mt-1">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +1 cette semaine
                </p>
              </div>
              <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Percent className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Commandes avec Promo</p>
                <p className="text-2xl font-bold text-gray-900">368</p>
                <p className="text-sm text-green-600 flex items-center mt-1">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +23% vs mois dernier
                </p>
              </div>
              <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <ShoppingCart className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Revenus Générés</p>
                <p className="text-2xl font-bold text-gray-900">28 150 F CFA</p>
                <p className="text-sm text-green-600 flex items-center mt-1">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +18% vs mois dernier
                </p>
              </div>
              <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Taux de Conversion</p>
                <p className="text-2xl font-bold text-gray-900">12.1%</p>
                <p className="text-sm text-green-600 flex items-center mt-1">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +2.3% vs mois dernier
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
            Performance des Promotions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
            <p className="text-gray-500">Graphique de performance (intégration future)</p>
          </div>
        </CardContent>
      </Card>

      {/* Promotions récentes */}
      <Card>
        <CardHeader>
          <CardTitle>Promotions Récentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {promotions.slice(0, 3).map((promotion) => (
              <div key={promotion.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="h-10 w-10 bg-orange-100 rounded-lg flex items-center justify-center">
                    {getTypeIcon(promotion.type)}
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">{promotion.name}</h3>
                    <p className="text-sm text-gray-500">{getTypeLabel(promotion.type)}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <Badge className={getStatusColor(promotion.status)}>
                    {getStatusIcon(promotion.status)}
                    <span className="ml-1 capitalize">{promotion.status}</span>
                  </Badge>
                  <div className="text-right">
                    <p className="text-sm font-medium">{promotion.usedCount} utilisations</p>
                    <p className="text-xs text-gray-500">sur {promotion.usageLimit || '∞'}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderPromotions = () => (
    <div className="space-y-6">
      {/* Filtres et actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Rechercher des promotions..."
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
              <SelectItem value="scheduled">Programmées</SelectItem>
              <SelectItem value="ended">Terminées</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filtrer par type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les types</SelectItem>
              <SelectItem value="percentage">Pourcentage</SelectItem>
              <SelectItem value="fixed_amount">Montant Fixe</SelectItem>
              <SelectItem value="buy_x_get_y">Achetez X, Obtenez Y</SelectItem>
              <SelectItem value="free_shipping">Livraison Gratuite</SelectItem>
              <SelectItem value="bundle">Pack/Bundle</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)} className="bg-orange-600 hover:bg-orange-700">
          <Plus className="h-4 w-4 mr-2" />
          Nouvelle Promotion
        </Button>
      </div>

      {/* Liste des promotions */}
      <div className="space-y-4">
        {filteredPromotions.map((promotion) => (
          <Card key={promotion.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{promotion.name}</h3>
                    <Badge className={getStatusColor(promotion.status)}>
                      {getStatusIcon(promotion.status)}
                      <span className="ml-1 capitalize">{promotion.status}</span>
                    </Badge>
                    <Badge variant="outline" className="flex items-center">
                      {getTypeIcon(promotion.type)}
                      <span className="ml-1">{getTypeLabel(promotion.type)}</span>
                    </Badge>
                  </div>
                  
                  <p className="text-gray-600 mb-4">{promotion.description}</p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                    <div>
                      <p className="text-sm text-gray-500">Valeur</p>
                      <p className="font-medium">
                        {promotion.type === 'percentage' ? `${promotion.value}%` : 
                         promotion.type === 'fixed_amount' ? `${promotion.value} F CFA` :
                         promotion.type === 'free_shipping' ? 'Gratuit' :
                         `${promotion.value} F CFA`}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Utilisations</p>
                      <p className="font-medium">{promotion.usedCount} / {promotion.usageLimit || '∞'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Commandes</p>
                      <p className="font-medium">{promotion.totalOrders}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Revenus</p>
                      <p className="font-medium">{promotion.totalRevenue.toLocaleString()} F CFA</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Taux de Conversion</p>
                      <p className="font-medium">{promotion.conversionRate}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Période</p>
                      <p className="font-medium text-sm">
                        {new Date(promotion.startDate).toLocaleDateString()} - {new Date(promotion.endDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Produits</p>
                      <p className="font-medium text-sm">{promotion.applicableProducts.join(', ')}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Audience</p>
                      <p className="font-medium text-sm">{promotion.customerSegments.join(', ')}</p>
                    </div>
                  </div>

                  {promotion.usageLimit && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-sm text-gray-500 mb-1">
                        <span>Progression des utilisations</span>
                        <span>{((promotion.usedCount / promotion.usageLimit) * 100).toFixed(1)}%</span>
                      </div>
                      <Progress value={(promotion.usedCount / promotion.usageLimit) * 100} className="h-2" />
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2 ml-4">
                  <Button variant="outline" size="sm" onClick={() => {
                    setEditingPromotion(promotion);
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
          <DialogTitle>Créer une Nouvelle Promotion</DialogTitle>
          <DialogDescription>
            Configurez votre promotion pour attirer plus de clients et augmenter vos ventes.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="promotion-name">Nom de la promotion</Label>
              <Input id="promotion-name" placeholder="Ex: Soldes d'Été 2024" />
            </div>
            <div>
              <Label htmlFor="promotion-type">Type de promotion</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Pourcentage de réduction</SelectItem>
                  <SelectItem value="fixed_amount">Montant fixe de réduction</SelectItem>
                  <SelectItem value="buy_x_get_y">Achetez X, Obtenez Y</SelectItem>
                  <SelectItem value="free_shipping">Livraison gratuite</SelectItem>
                  <SelectItem value="bundle">Pack/Bundle</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="promotion-value">Valeur de la promotion</Label>
              <Input id="promotion-value" type="number" placeholder="20" />
            </div>
            <div>
              <Label htmlFor="min-order">Montant minimum de commande (F CFA)</Label>
              <Input id="min-order" type="number" placeholder="50" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="max-discount">Réduction maximale (F CFA)</Label>
              <Input id="max-discount" type="number" placeholder="100" />
            </div>
            <div>
              <Label htmlFor="usage-limit">Limite d'utilisation</Label>
              <Input id="usage-limit" type="number" placeholder="1000" />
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
            <Label htmlFor="products">Produits applicables</Label>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner des produits" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les produits</SelectItem>
                <SelectItem value="category">Par catégorie</SelectItem>
                <SelectItem value="specific">Produits spécifiques</SelectItem>
                <SelectItem value="featured">Produits phares</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="audience">Segments de clients</Label>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner une audience" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les clients</SelectItem>
                <SelectItem value="new">Nouveaux clients</SelectItem>
                <SelectItem value="vip">Clients VIP</SelectItem>
                <SelectItem value="returning">Clients de retour</SelectItem>
                <SelectItem value="custom">Segment personnalisé</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="description">Description de la promotion</Label>
            <Textarea 
              id="description" 
              placeholder="Décrivez votre promotion pour vos clients..."
              rows={3}
            />
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Annuler
            </Button>
            <Button className="bg-orange-600 hover:bg-orange-700">
              Créer la Promotion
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
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Promotions</h1>
          <p className="text-gray-600 mt-1">Créez et gérez vos promotions pour attirer plus de clients et augmenter vos ventes</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" />
            Filtres
          </Button>
          <Button className="bg-orange-600 hover:bg-orange-700">
            <Plus className="h-4 w-4 mr-2" />
            Nouvelle Promotion
          </Button>
        </div>
      </div>

      {/* Onglets */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', label: 'Vue d\'ensemble', icon: BarChart3 },
            { id: 'promotions', label: 'Promotions', icon: Percent },
            { id: 'coupons', label: 'Codes Promo', icon: Tag },
            { id: 'reports', label: 'Rapports', icon: TrendingUp }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-orange-500 text-orange-600'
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
      {activeTab === 'promotions' && renderPromotions()}
      {activeTab === 'coupons' && (
        <div className="text-center py-12">
          <Tag className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Gestion des Codes Promo</h3>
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

export default PromotionsManagement;
