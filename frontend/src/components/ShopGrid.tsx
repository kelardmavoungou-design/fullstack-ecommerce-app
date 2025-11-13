import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Star, 
  MapPin, 
  Phone, 
  ShoppingBag, 
  ArrowRight,
  Heart,
  Share2,
  Award,
  Grid,
  List
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useShops } from '../contexts/ShopsContext';
import { Shop } from '../services/api';
import { getImageUrl } from '../services/api';
import { CertificationBadge } from './CertificationBadge';

interface ShopGridProps {
  shops?: Shop[];
  loading?: boolean;
  error?: string | null;
  viewMode?: 'grid' | 'list';
  onViewModeChange?: (mode: 'grid' | 'list') => void;
  onViewProducts?: (shopName: string) => void;
  onFollow?: (shopId: number) => void;
  following?: Set<number>;
  showActions?: boolean;
  showFilters?: boolean;
  showViewAll?: boolean;
  onViewAll?: () => void;
  limit?: number;
}

export function ShopGrid({ 
  shops: propShops,
  loading: propLoading,
  error: propError,
  viewMode = 'grid',
  onViewModeChange,
  onViewProducts,
  onFollow,
  following = new Set(),
  showActions = true,
  showFilters = true,
  showViewAll = true,
  onViewAll,
  limit
}: ShopGridProps) {
  const navigate = useNavigate();
  const { shops: contextShops, loading: contextLoading, error: contextError } = useShops();
  const [sortBy, setSortBy] = useState('popular');
  const [filterBy, setFilterBy] = useState('all');

  const shops = propShops || contextShops;
  const loading = propLoading !== undefined ? propLoading : contextLoading;
  const error = propError !== undefined ? propError : contextError;

  const handleShopClick = (shopId: number) => {
    navigate(`/shop/${shopId}`);
  };


  const handleFollow = (e: React.MouseEvent, shopId: number) => {
    e.stopPropagation();
    if (onFollow) {
      onFollow(shopId);
    }
  };

  const handleShare = (e: React.MouseEvent, shopId: number, shopName: string) => {
    e.stopPropagation();
    if (navigator.share) {
      navigator.share({
        title: shopName,
        text: `Découvrez ${shopName} sur SOMBA`,
        url: `${window.location.origin}/shop/${shopId}`
      });
    } else {
      navigator.clipboard.writeText(`${window.location.origin}/shop/${shopId}`);
    }
  };

  // Filtrer et trier les boutiques
  const filteredShops = shops
    .filter(shop => {
      if (filterBy === 'all') return true;
      if (filterBy === 'verified') return shop.is_active;
      if (filterBy === 'new') return shop.created_at && new Date(shop.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'rating':
          return (parseFloat(String(b.rating)) || 0) - (parseFloat(String(a.rating)) || 0); // Trier par note décroissante
        case 'products':
          return (b.product_count || 0) - (a.product_count || 0);
        case 'sales':
          return (b.order_count || 0) - (a.order_count || 0);
        default:
          return 0;
      }
    })
    .slice(0, limit || shops.length);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-somba-primary">Boutiques</h2>
          <div className="flex items-center space-x-2">
            <div className="h-10 w-32 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-10 w-20 bg-gray-200 rounded animate-pulse"></div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, index) => (
            <Card key={index} className="overflow-hidden">
              <div className="animate-pulse">
                <div className="h-48 bg-gray-200"></div>
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </CardContent>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-500 mb-4">
          <Award className="h-12 w-12 mx-auto" />
        </div>
        <h3 className="font-medium text-red-900 mb-2">Erreur de chargement</h3>
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec filtres et tri */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div className="flex items-center space-x-4">
          <h2 className="text-2xl font-bold text-somba-primary">
            Boutiques ({filteredShops.length})
          </h2>
        </div>
        
        <div className="flex items-center space-x-2">
          {showFilters && (
            <>
              <Select value={filterBy} onValueChange={setFilterBy}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filtrer par" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes</SelectItem>
                  <SelectItem value="verified">Vérifiées</SelectItem>
                  <SelectItem value="new">Nouvelles</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Trier par" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="popular">Populaire</SelectItem>
                  <SelectItem value="name">Nom</SelectItem>
                  <SelectItem value="rating">Note</SelectItem>
                  <SelectItem value="products">Produits</SelectItem>
                  <SelectItem value="sales">Ventes</SelectItem>
                </SelectContent>
              </Select>
            </>
          )}
          
          {onViewModeChange && (
            <div className="flex items-center border rounded-lg">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onViewModeChange('grid')}
                className="rounded-r-none"
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onViewModeChange('list')}
                className="rounded-l-none"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Grille des boutiques */}
      <div className={viewMode === 'grid' 
        ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        : "space-y-4"
      }>
        {filteredShops.map((shop) => (
          <Card 
            key={shop.id}
            className="overflow-hidden hover:shadow-lg transition-shadow duration-300 border-somba-primary/10 cursor-pointer group"
            onClick={() => handleShopClick(shop.id)}
          >
            {viewMode === 'list' ? (
              <div className="flex">
                <div className="w-48 flex-shrink-0">
                  <div className="relative h-48 w-full">
                    <ImageWithFallback
                      src={getImageUrl(shop.logo) || ''}
                      alt={shop.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {shop.is_active && (
                      <Badge className="absolute top-2 right-2 bg-green-500 text-white">
                        Vérifié
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex-1">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-somba-primary group-hover:text-somba-accent transition-colors text-xl">
                          {shop.name}
                        </h3>
                        <CertificationBadge isCertified={shop.is_certified || false} size="sm" />
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 text-yellow-400 fill-current" />
                        <span className="text-sm font-medium">{(parseFloat(String(shop.rating)) || 0).toFixed(1)}</span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{shop.description}</p>
                    
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin className="h-4 w-4 text-somba-accent" />
                        <span className="line-clamp-1">{shop.address}</span>
                      </div>
                      {shop.phone && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Phone className="h-4 w-4 text-somba-accent" />
                          <span className="line-clamp-1">{shop.phone}</span>
                        </div>
                      )}
                    </div>

                    {/* Statistiques de la boutique */}
                    <div className="grid grid-cols-3 gap-2 text-center mb-4">
                      <div className="bg-somba-light/50 rounded p-2">
                        <p className="text-xs text-gray-600">Produits</p>
                        <p className="font-semibold text-somba-primary">{shop.product_count || 0}</p>
                      </div>
                      <div className="bg-somba-light/50 rounded p-2">
                        <p className="text-xs text-gray-600">Ventes</p>
                        <p className="font-semibold text-somba-primary">{shop.order_count || 0}</p>
                      </div>
                      <div className="bg-somba-light/50 rounded p-2">
                        <p className="text-xs text-gray-600">Note</p>
                        <p className="font-semibold text-somba-primary">{(parseFloat(String(shop.rating)) || 0).toFixed(1)}</p>
                      </div>
                    </div>

                    {showActions && (
                      <div className="flex gap-2">
                        <Button
                          className="flex-1 bg-somba-accent hover:bg-somba-accent/90"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onViewProducts) {
                              onViewProducts(shop.name);
                            } else {
                              navigate(`/shop/${shop.id}`);
                            }
                          }}
                        >
                          <ShoppingBag className="h-4 w-4 mr-2" />
                          Voir les produits
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={(e) => handleFollow(e, shop.id)}
                          className={`border-somba-primary hover:bg-somba-primary hover:text-white ${
                            following.has(shop.id) ? 'bg-somba-primary text-white' : 'text-somba-primary'
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${following.has(shop.id) ? 'fill-current' : ''}`} />
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </div>
              </div>
            ) : (
              <>
                <div className="relative h-48 w-full">
                  <ImageWithFallback
                    src={getImageUrl(shop.logo) || ''}
                    alt={shop.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {shop.is_active && (
                    <Badge className="absolute top-2 right-2 bg-green-500 text-white">
                      Vérifié
                    </Badge>
                  )}
                  <div className="absolute top-2 left-2 flex gap-1">
                    {showActions && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-8 w-8 p-0 bg-white/90 hover:bg-white"
                          onClick={(e) => handleFollow(e, shop.id)}
                        >
                          <Heart className={`h-4 w-4 ${following.has(shop.id) ? 'fill-current text-red-500' : 'text-gray-600'}`} />
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-8 w-8 p-0 bg-white/90 hover:bg-white"
                          onClick={(e) => handleShare(e, shop.id, shop.name)}
                        >
                          <Share2 className="h-4 w-4 text-gray-600" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-somba-primary group-hover:text-somba-accent transition-colors line-clamp-1">
                        {shop.name}
                      </h3>
                      <CertificationBadge isCertified={shop.is_certified || false} size="sm" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 text-yellow-400 fill-current" />
                      <span className="text-sm font-medium">{(parseFloat(String(shop.rating)) || 0).toFixed(1)}</span>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">{shop.description}</p>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <MapPin className="h-4 w-4 text-somba-accent" />
                      <span className="line-clamp-1">{shop.address}</span>
                    </div>
                    {/* {shop.phone && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="h-4 w-4 text-somba-accent" />
                        <span className="line-clamp-1">{shop.phone}</span>
                      </div>
                    )} */}
                  </div>

                  {/* Statistiques de la boutique */}
                  <div className="grid grid-cols-3 gap-2 text-center mb-4">
                    <div className="bg-somba-light/50 rounded p-2">
                      <p className="text-xs text-gray-600">Produits</p>
                      <p className="font-semibold text-somba-primary">{shop.product_count || 0}</p>
                    </div>
                    <div className="bg-somba-light/50 rounded p-2">
                      <p className="text-xs text-gray-600">Ventes</p>
                      <p className="font-semibold text-somba-primary">{shop.order_count || 0}</p>
                    </div>
                    <div className="bg-somba-light/50 rounded p-2">
                      <p className="text-xs text-gray-600">Note</p>
                      <p className="font-semibold text-somba-primary">0</p>
                    </div>
                  </div>
                  

                  {showActions && (
                    <Button
                      className="w-full bg-somba-accent hover:bg-somba-accent/90"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onViewProducts) {
                          onViewProducts(shop.name);
                        } else {
                          navigate(`/shop/${shop.id}`);
                        }
                      }}
                    >
                      <ShoppingBag className="h-4 w-4 mr-2" />
                      Voir les produits
                    </Button>
                  )}
                </CardContent>
              </>
            )}
          </Card>
        ))}
      </div>

      {/* Message si aucune boutique */}
      {filteredShops.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Award className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="font-medium text-gray-900 mb-2">Aucune boutique trouvée</h3>
          <p className="text-gray-500">
            Essayez de modifier vos critères de recherche ou de naviguer dans toutes les catégories.
          </p>
        </div>
      )}

      {/* Bouton Voir tout */}
      {showViewAll && onViewAll && (
        <div className="text-center">
          <Button 
            className="bg-somba-accent hover:bg-somba-primary text-white"
            onClick={onViewAll}
          >
            Voir toutes les boutiques
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
