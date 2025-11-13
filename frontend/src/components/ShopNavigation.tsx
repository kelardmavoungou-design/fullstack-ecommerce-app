import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Store, 
  Star, 
  ChevronDown,
  Laptop,
  Shirt,
  Home as HomeIcon,
  Dumbbell
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { useShops } from '../contexts/ShopsContext';
import { Shop } from '../services/api';
import { getImageUrl } from '../services/api';
import { CertificationBadge } from './CertificationBadge';

interface ShopNavigationProps {
  onNavigateToStores?: () => void;
}

// Type pour les boutiques affichées avec propriétés optionnelles supplémentaires
type DisplayStore = Shop & {
  badge?: string;
  products?: string;
  category?: string;
  icon?: React.ReactElement;
};

export function ShopNavigation({ onNavigateToStores }: ShopNavigationProps) {
  const navigate = useNavigate();
  const { shops } = useShops();
  const [featuredShops, setFeaturedShops] = useState<Shop[]>([]);

  useEffect(() => {
    // Prendre les 4 premières boutiques comme boutiques populaires
    setFeaturedShops(shops.slice(0, 4));
  }, [shops]);

  const handleShopClick = (shopId: number) => {
    navigate(`/shop/${shopId}`);
  };

  const handleViewAllStores = () => {
    if (onNavigateToStores) {
      onNavigateToStores();
    } else {
      navigate('/stores');
    }
  };

  // Boutiques populaires par défaut si aucune boutique n'est chargée
  const defaultStores: DisplayStore[] = [
    {
      id: 1,
      seller_id: 1,
      name: 'TechZone Pro',
      category: 'Électronique',
      rating: 4.8,
      products: '15,000+',
      icon: <Laptop className="h-4 w-4" />,
      badge: 'Top Vendeur',
      logo: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=100&h=100&auto=format&fit=crop&q=60',
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      seller_id: 2,
      name: 'Fashion Hub',
      category: 'Mode',
      rating: 4.6,
      products: '8,500+',
      icon: <Shirt className="h-4 w-4" />,
      badge: 'Nouveau',
      logo: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=100&h=100&auto=format&fit=crop&q=60',
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      seller_id: 3,
      name: 'Home Center',
      category: 'Maison',
      rating: 4.7,
      products: '12,000+',
      icon: <HomeIcon className="h-4 w-4" />,
      badge: 'Populaire',
      logo: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=100&h=100&auto=format&fit=crop&q=60',
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 4,
      seller_id: 4,
      name: 'Sports World',
      category: 'Sports',
      rating: 4.5,
      products: '6,200+',
      icon: <Dumbbell className="h-4 w-4" />,
      badge: 'Premium',
      logo: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=100&h=100&auto=format&fit=crop&q=60',
      is_active: true,
      created_at: new Date().toISOString()
    }
  ];

  const displayStores: DisplayStore[] = featuredShops.length > 0 
    ? featuredShops.map(shop => ({
        ...shop,
        rating: shop.rating ?? 0, // S'assurer que la note est 0 par défaut
        badge: undefined, // Les shops réels n'ont pas de badge
        products: shop.product_count ? `${shop.product_count}+ produits` : undefined,
        category: undefined // Les shops réels n'ont pas de catégorie directement
      }))
    : defaultStores;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center space-x-1 px-4 py-2 rounded-lg transition-all duration-200 text-somba-primary hover:bg-somba-light hover:shadow-sm">
          <Store className="h-4 w-4" />
          <span className="font-medium">Boutiques</span>
          <ChevronDown className="h-3 w-3 ml-1" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[500px] p-4" align="start">
        <DropdownMenuLabel className="text-lg font-semibold text-somba-primary mb-4">
          Boutiques populaires
        </DropdownMenuLabel>
        <div className="space-y-3">
          {displayStores.map((store) => (
            <DropdownMenuItem
              key={store.id}
              className="flex items-center space-x-3 p-3 rounded-lg hover:bg-somba-light cursor-pointer"
              onClick={() => handleShopClick(store.id)}
            >
              <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                <ImageWithFallback
                  src={getImageUrl(store.logo) || store.logo || '/api/placeholder/100/100'}
                  alt={store.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="font-medium text-somba-primary truncate">{store.name}</span>
                  <CertificationBadge isCertified={store.is_certified || false} size="sm" />
                  {store.badge && (
                    <Badge 
                      className={`text-xs ${
                        store.badge === 'Top Vendeur' ? 'bg-orange-100 text-orange-800' :
                        store.badge === 'Nouveau' ? 'bg-green-100 text-green-800' :
                        store.badge === 'Populaire' ? 'bg-blue-100 text-blue-800' :
                        'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {store.badge}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <div className="flex items-center space-x-1">
                    <Star className="h-3 w-3 text-yellow-500 fill-current" />
                    <span>{(store.rating ?? 0).toFixed(1)}</span>
                  </div>
                  <span>{store.products || `${store.product_count || 0}+ produits`}</span>
                </div>
              </div>
            </DropdownMenuItem>
          ))}
        </div>
        <DropdownMenuSeparator className="my-4" />
        <Button
          onClick={handleViewAllStores}
          variant="outline"
          className="w-full border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
        >
          Toutes les boutiques
        </Button>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
