import React from 'react';
import { 
  Star, 
  MapPin, 
  Phone, 
  Clock, 
  ShoppingBag, 
  ArrowRight,
  Eye,
  Heart,
  Share2,
  Award,
  TrendingUp,
  Users,
  Package,
  DollarSign,
  Calendar,
  BarChart3
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface ShopStats {
  totalProducts: number;
  totalSales: number;
  monthlyRevenue: number;
  totalViews: number;
  conversionRate: number;
  averageRating: number;
  totalReviews: number;
  monthlyGrowth: number;
  topCategory: string;
  lastOrderDate: string;
}

interface ShopStatsProps {
  stats: ShopStats;
  shopName: string;
  shopLogo: string;
  variant?: 'default' | 'compact' | 'detailed';
  showActions?: boolean;
  onViewDetails?: () => void;
}

export function ShopStats({ 
  stats, 
  shopName, 
  shopLogo,
  variant = 'default',
  showActions = true,
  onViewDetails
}: ShopStatsProps) {
  if (variant === 'compact') {
    return (
      <Card className="overflow-hidden">
        <CardContent className="p-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
              <ImageWithFallback
                src={shopLogo}
                alt={shopName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-somba-primary truncate">{shopName}</h3>
              <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                <div className="flex items-center space-x-1">
                  <Package className="h-4 w-4 text-somba-accent" />
                  <span>{stats.totalProducts}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <TrendingUp className="h-4 w-4 text-somba-accent" />
                  <span>{stats.totalSales}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                  <span>{stats.averageRating}</span>
                </div>
              </div>
            </div>
            {showActions && onViewDetails && (
              <Button size="sm" variant="outline" onClick={onViewDetails}>
                <Eye className="h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (variant === 'detailed') {
    return (
      <div className="space-y-6">
        {/* En-tête de la boutique */}
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0">
            <ImageWithFallback
              src={shopLogo}
              alt={shopName}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-somba-primary">{shopName}</h2>
            <p className="text-gray-600">Statistiques détaillées de la boutique</p>
          </div>
        </div>

        {/* Statistiques principales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Produits</p>
                  <p className="text-3xl font-bold text-somba-primary">{stats.totalProducts}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-full">
                  <Package className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Ventes</p>
                  <p className="text-3xl font-bold text-somba-primary">{stats.totalSales}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-full">
                  <TrendingUp className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Revenus mensuels</p>
                  <p className="text-3xl font-bold text-somba-primary">
                    {stats.monthlyRevenue.toLocaleString()} F
                  </p>
                </div>
                <div className="p-3 bg-yellow-100 rounded-full">
                  <DollarSign className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Note moyenne</p>
                  <p className="text-3xl font-bold text-somba-primary">{stats.averageRating}</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-full">
                  <Star className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Statistiques secondaires */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Vues totales</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                <Eye className="h-5 w-5 text-somba-accent" />
                <span className="text-2xl font-bold text-somba-primary">{stats.totalViews}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Taux de conversion</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                <BarChart3 className="h-5 w-5 text-somba-accent" />
                <span className="text-2xl font-bold text-somba-primary">{stats.conversionRate}%</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Avis clients</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-somba-accent" />
                <span className="text-2xl font-bold text-somba-primary">{stats.totalReviews}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Informations supplémentaires */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-somba-primary">Performance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Croissance mensuelle</span>
                <Badge className={`${stats.monthlyGrowth >= 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {stats.monthlyGrowth >= 0 ? '+' : ''}{stats.monthlyGrowth}%
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Catégorie principale</span>
                <span className="text-sm font-medium text-somba-primary">{stats.topCategory}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Dernière commande</span>
                <span className="text-sm font-medium text-somba-primary">
                  {new Date(stats.lastOrderDate).toLocaleDateString('fr-FR')}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-somba-primary">Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {showActions && onViewDetails && (
                  <Button 
                    className="w-full bg-somba-accent hover:bg-somba-accent/90"
                    onClick={onViewDetails}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Voir les détails
                  </Button>
                )}
                <Button 
                  variant="outline" 
                  className="w-full border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                >
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Analyser les performances
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Variant par défaut
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
              <ImageWithFallback
                src={shopLogo}
                alt={shopName}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h3 className="font-semibold text-somba-primary">{shopName}</h3>
              <p className="text-sm text-gray-600">Statistiques de la boutique</p>
            </div>
          </div>
          {showActions && onViewDetails && (
            <Button size="sm" variant="outline" onClick={onViewDetails}>
              <Eye className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-somba-primary">{stats.totalProducts}</div>
            <div className="text-xs text-gray-600 flex items-center justify-center">
              <Package className="h-3 w-3 mr-1" />
              Produits
            </div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-somba-primary">{stats.totalSales}</div>
            <div className="text-xs text-gray-600 flex items-center justify-center">
              <TrendingUp className="h-3 w-3 mr-1" />
              Ventes
            </div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-somba-primary">{stats.averageRating}</div>
            <div className="text-xs text-gray-600 flex items-center justify-center">
              <Star className="h-3 w-3 mr-1" />
              Note
            </div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-somba-primary">{stats.totalReviews}</div>
            <div className="text-xs text-gray-600 flex items-center justify-center">
              <Users className="h-3 w-3 mr-1" />
              Avis
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
