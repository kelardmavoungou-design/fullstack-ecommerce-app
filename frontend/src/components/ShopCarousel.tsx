import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Star, 
  MapPin, 
  Phone, 
  Clock, 
  ShoppingBag, 
  ArrowRight,
  ArrowLeft,
  Eye,
  Heart,
  Share2,
  Award,
  TrendingUp,
  Users,
  Package,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { useShops } from '../contexts/ShopsContext';
import { Shop } from '../services/api';
import { getImageUrl } from '../services/api';

interface ShopCarouselProps {
  shops?: Shop[];
  loading?: boolean;
  error?: string | null;
  title?: string;
  subtitle?: string;
  showViewAll?: boolean;
  onViewAll?: () => void;
  onViewProducts?: (shopName: string) => void;
  onFollow?: (shopId: number) => void;
  following?: Set<number>;
  showActions?: boolean;
  autoPlay?: boolean;
  autoPlayInterval?: number;
  itemsPerView?: number;
}

export function ShopCarousel({ 
  shops: propShops,
  loading: propLoading,
  error: propError,
  title = "Boutiques Partenaires",
  subtitle = "Découvrez nos boutiques partenaires de confiance",
  showViewAll = true,
  onViewAll,
  onViewProducts,
  onFollow,
  following = new Set(),
  showActions = true,
  autoPlay = true,
  autoPlayInterval = 5000,
  itemsPerView = 3
}: ShopCarouselProps) {
  const navigate = useNavigate();
  const { shops: contextShops, loading: contextLoading, error: contextError } = useShops();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const shops = propShops || contextShops;
  const loading = propLoading !== undefined ? propLoading : contextLoading;
  const error = propError !== undefined ? propError : contextError;

  const maxIndex = Math.max(0, shops.length - itemsPerView);

  useEffect(() => {
    if (autoPlay && !isHovered && shops.length > itemsPerView) {
      const interval = setInterval(() => {
        setCurrentIndex(prev => (prev >= maxIndex ? 0 : prev + 1));
      }, autoPlayInterval);

      return () => clearInterval(interval);
    }
  }, [autoPlay, isHovered, shops.length, itemsPerView, maxIndex, autoPlayInterval]);

  const handleShopClick = (shopId: number) => {
    navigate(`/shop/${shopId}`);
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

  const nextSlide = () => {
    setCurrentIndex(prev => (prev >= maxIndex ? 0 : prev + 1));
  };

  const prevSlide = () => {
    setCurrentIndex(prev => (prev <= 0 ? maxIndex : prev - 1));
  };

  if (loading) {
    return (
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-somba-primary mb-4">{title}</h2>
            <p className="text-gray-600">{subtitle}</p>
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
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="text-red-500 mb-4">
              <Award className="h-12 w-12 mx-auto" />
            </div>
            <h3 className="font-medium text-red-900 mb-2">Erreur de chargement</h3>
            <p className="text-red-600">{error}</p>
          </div>
        </div>
      </section>
    );
  }

  if (shops.length === 0) {
    return (
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="text-gray-400 mb-4">
              <Award className="h-12 w-12 mx-auto" />
            </div>
            <h3 className="font-medium text-gray-900 mb-2">Aucune boutique disponible</h3>
            <p className="text-gray-500">Aucune boutique n'est actuellement disponible.</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-somba-primary mb-4">{title}</h2>
          <p className="text-gray-600">{subtitle}</p>
        </div>
        
        <div 
          className="relative"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Boutons de navigation */}
          {shops.length > itemsPerView && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="absolute left-0 top-1/2 transform -translate-y-1/2 z-10 bg-white shadow-lg hover:bg-gray-50"
                onClick={prevSlide}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="absolute right-0 top-1/2 transform -translate-y-1/2 z-10 bg-white shadow-lg hover:bg-gray-50"
                onClick={nextSlide}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          )}

          {/* Conteneur du carousel */}
          <div className="overflow-hidden">
            <div 
              className="flex transition-transform duration-500 ease-in-out"
              style={{ transform: `translateX(-${currentIndex * (100 / itemsPerView)}%)` }}
            >
              {shops.map((shop) => (
                <div 
                  key={shop.id}
                  className="flex-shrink-0 px-3"
                  style={{ width: `${100 / itemsPerView}%` }}
                >
                  <Card 
                    className="overflow-hidden hover:shadow-lg transition-shadow duration-300 border-somba-primary/10 cursor-pointer group h-full"
                    onClick={() => handleShopClick(shop.id)}
                  >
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
                          <span className="text-sm font-medium">4.5</span>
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
                  </Card>
                </div>
              ))}
            </div>
          </div>

          {/* Indicateurs de pagination */}
          {shops.length > itemsPerView && (
            <div className="flex justify-center space-x-2 mt-6">
              {Array.from({ length: maxIndex + 1 }, (_, index) => (
                <button
                  key={index}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentIndex ? 'bg-somba-accent' : 'bg-gray-300'
                  }`}
                  onClick={() => setCurrentIndex(index)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Bouton Voir tout */}
        {showViewAll && onViewAll && (
          <div className="text-center mt-8">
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
    </section>
  );
}
