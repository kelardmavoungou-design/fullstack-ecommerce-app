import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  MapPin, 
  Filter, 
  Grid, 
  List,
  Star,
  Award,
  TrendingUp,
  Clock,
  Phone,
  ShoppingBag,
  Heart,
  Share2
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { useShops } from '../contexts/ShopsContext';
import { Shop } from '../services/api';
import { getImageUrl } from '../services/api';

interface ShopSearchProps {
  onShopClick?: (shopId: number) => void;
  onViewProducts?: (shopName: string) => void;
  onFollow?: (shopId: number) => void;
  following?: Set<number>;
  showActions?: boolean;
  showFilters?: boolean;
  showViewMode?: boolean;
  limit?: number;
  className?: string;
}

export function ShopSearch({ 
  onShopClick,
  onViewProducts,
  onFollow,
  following = new Set(),
  showActions = true,
  showFilters = true,
  showViewMode = true,
  limit,
  className = ""
}: ShopSearchProps) {
  const navigate = useNavigate();
  const { shops, loading, error } = useShops();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState('popular');
  const [filteredShops, setFilteredShops] = useState<Shop[]>([]);

  const zones = ["all", "Cocody", "Plateau", "Marcory", "Treichville", "Adjamé", "Yopougon"];
  const categories = ["all", "Électronique", "Mode", "Gaming", "Alimentaire", "Électroménager"];

  useEffect(() => {
    let filtered = shops.filter(shop => {
      const matchesSearch = shop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           shop.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           shop.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesZone = selectedZone === "all" || shop.address.includes(selectedZone);
      const matchesCategory = selectedCategory === "all" || 
                             shop.category === selectedCategory;

      return matchesSearch && matchesZone && matchesCategory;
    });

    // Trier les boutiques
    switch (sortBy) {
      case 'name':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'rating':
        filtered.sort((a, b) => (b.rating || 4.5) - (a.rating || 4.5));
        break;
      case 'products':
        filtered.sort((a, b) => (b.product_count || 0) - (a.product_count || 0));
        break;
      case 'sales':
        filtered.sort((a, b) => (b.order_count || 0) - (a.order_count || 0));
        break;
      default:
        // Tri par popularité (par défaut)
        filtered.sort((a, b) => (b.order_count || 0) - (a.order_count || 0));
    }

    // Limiter le nombre de résultats
    if (limit) {
      filtered = filtered.slice(0, limit);
    }

    setFilteredShops(filtered);
  }, [shops, searchQuery, selectedZone, selectedCategory, sortBy, limit]);

  const handleShopClick = (shopId: number) => {
    if (onShopClick) {
      onShopClick(shopId);
    } else {
      navigate(`/shop/${shopId}`);
    }
  };

  const handleViewProducts = (e: React.MouseEvent, shopName: string) => {
    e.stopPropagation();
    if (onViewProducts) {
      onViewProducts(shopName);
    } else {
      // Trouver l'ID de la boutique par son nom
      const shop = shops.find(s => s.name === shopName);
      if (shop) {
        navigate(`/shop/${shop.id}`);
      }
    }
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

  if (loading) {
    return (
      <div className={`space-y-6 ${className}`}>
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-somba-primary">Recherche de boutiques</h2>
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
      <div className={`text-center py-12 ${className}`}>
        <div className="text-red-500 mb-4">
          <Search className="h-12 w-12 mx-auto" />
        </div>
        <h3 className="font-medium text-red-900 mb-2">Erreur de chargement</h3>
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Barre de recherche et filtres */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Rechercher par nom de boutique, zone ou adresse..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          {showFilters && (
            <>
              <Select value={selectedZone} onValueChange={setSelectedZone}>
                <SelectTrigger className="md:w-48">
                  <SelectValue placeholder="Zone" />
                </SelectTrigger>
                <SelectContent>
                  {zones.map(zone => (
                    <SelectItem key={zone} value={zone}>
                      {zone === "all" ? "Toutes les zones" : zone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="md:w-48">
                  <SelectValue placeholder="Catégorie" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(category => (
                    <SelectItem key={category} value={category}>
                      {category === "all" ? "Toutes catégories" : category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
        </div>

        {/* Filtres et tri */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-4">
            <p className="text-somba-primary">
              <span className="font-semibold">{filteredShops.length}</span> boutique(s) trouvée(s)
            </p>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-500">Filtres actifs:</span>
              {selectedZone !== "all" && (
                <Badge variant="secondary" className="bg-somba-accent text-white">
                  {selectedZone}
                </Badge>
              )}
              {selectedCategory !== "all" && (
                <Badge variant="secondary" className="bg-somba-accent text-white">
                  {selectedCategory}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2">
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
            
            {showViewMode && (
              <div className="flex items-center border rounded-lg">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className="rounded-r-none"
                >
                  <Grid className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className="rounded-l-none"
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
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
                      <h3 className="font-bold text-somba-primary group-hover:text-somba-accent transition-colors text-xl">
                        {shop.name}
                      </h3>
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 text-yellow-400 fill-current" />
                        <span className="text-sm font-medium">0</span>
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
                        <p className="font-semibold text-somba-primary">4.5</p>
                      </div>
                    </div>

                    {showActions && (
                      <div className="flex gap-2">
                        <Button
                          className="flex-1 bg-somba-accent hover:bg-somba-accent/90"
                          onClick={(e) => handleViewProducts(e, shop.name)}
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
                    <h3 className="font-bold text-somba-primary group-hover:text-somba-accent transition-colors line-clamp-1">
                      {shop.name}
                    </h3>
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 text-yellow-400 fill-current" />
                      <span className="text-sm font-medium"></span>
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
                      <p className="font-semibold text-somba-primary">4.5</p>
                    </div>
                  </div>

                  {showActions && (
                    <Button
                      className="w-full bg-somba-accent hover:bg-somba-accent/90"
                      onClick={(e) => handleViewProducts(e, shop.name)}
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
            <Search className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="font-medium text-gray-900 mb-2">Aucune boutique trouvée</h3>
          <p className="text-gray-500">
            Essayez de modifier vos critères de recherche ou de naviguer dans toutes les catégories.
          </p>
        </div>
      )}
    </div>
  );
}
