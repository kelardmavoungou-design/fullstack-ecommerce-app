import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Star, 
  MapPin, 
  Clock, 
  Share2, 
  Heart, 
  Grid, 
  List,
  Package,
  Megaphone,
  Percent,
  Trophy,
  ShoppingBag,
  Award,
  ExternalLink,
  Store,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Search,
  Filter,
  X
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { ProductCard } from './ProductCard';
import { useShops } from '../contexts/ShopsContext';
import { getImageUrl } from '../services/api';
import { shopService } from '../services/shopService';
import { toast } from 'sonner';
import { CertificationBadge } from './CertificationBadge';

interface ShopData {
  id: number;
  name: string;
  description: string;
  logo: string;
  address: string;
  phone: string;
  email: string;
  openingHours: string;
  rating: number;
  reviewsCount: number;
  isVerified: boolean;
  isActive: boolean;
  stats: {
    totalProducts: number;
    totalSales: number;
    monthlyRevenue: number;
  };
  socialLinks: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    youtube?: string;
  };
}

interface Product {
  id: number;
  name: string;
  price: string | number;
  promotionalPrice?: string | number; // Prix promotionnel (champ direct)
  originalPrice?: string | number;
  image: string;
  boutique: string;
  isOnSale?: boolean;
  category: string;
  description?: string;
  rating?: number;
  reviews?: number;
  inStock?: boolean;
  sizes?: string[];
  colors?: string[];
  specifications?: { [key: string]: string };
  images?: string[];
  stock?: number;
  variants?: any;
}

interface AdCampaign {
  id: number;
  title: string;
  description: string;
  image: string;
  link: string;
  type: 'banner' | 'product' | 'promotion';
  isActive: boolean;
  startDate: string;
  endDate: string;
  shopId: number;
}

interface Promotion {
  id: number;
  title: string;
  description: string;
  discount: number;
  type: 'percentage' | 'fixed';
  minAmount?: number;
  validUntil: string;
  image: string;
  isActive: boolean;
  shopId: number;
}

export function ShopPage() {
  const { shopId } = useParams<{ shopId: string }>();
  const navigate = useNavigate();
  const { shops, loading: shopsLoading } = useShops();
  const [shop, setShop] = useState<ShopData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [adCampaigns, setAdCampaigns] = useState<AdCampaign[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [bestsellers, setBestsellers] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState('popular');
  const [isFollowing, setIsFollowing] = useState(false);
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [isAdPlaying, setIsAdPlaying] = useState(true);
  
  // États pour la recherche et les filtres
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);

  // Carousel automatique des publicités
  useEffect(() => {
    if (adCampaigns.length > 1 && isAdPlaying) {
      const interval = setInterval(() => {
        setCurrentAdIndex((prevIndex) => 
          prevIndex === adCampaigns.length - 1 ? 0 : prevIndex + 1
        );
      }, 5000); // Change toutes les 5 secondes

      return () => clearInterval(interval);
    }
  }, [adCampaigns.length, isAdPlaying]);

  // Logique de filtrage des produits
  useEffect(() => {
    let filtered = [...products];

    // Filtrage par recherche textuelle
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query)
      );
    }

    // Filtrage par catégorie
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(product => 
        product.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Filtrage par prix
    if (priceRange.min || priceRange.max) {
      filtered = filtered.filter(product => {
        const price = parseFloat(String(product.price).replace(/[^\d]/g, ''));
        const minPrice = priceRange.min ? parseFloat(priceRange.min) : 0;
        const maxPrice = priceRange.max ? parseFloat(priceRange.max) : Infinity;
        return price >= minPrice && price <= maxPrice;
      });
    }

    setFilteredProducts(filtered);
  }, [products, searchQuery, selectedCategory, priceRange]);

  // Obtenir les catégories uniques des produits
  const getUniqueCategories = () => {
    const categories = products.map(product => product.category);
    return Array.from(new Set(categories));
  };

  // Calculer si la boutique est vide
  const isShopEmpty = products.length === 0 && adCampaigns.length === 0 && promotions.length === 0 && bestsellers.length === 0;

  // Fonction helper pour obtenir les informations de prix promotionnel
  const getPromotionalPriceInfo = (product: Product): {
    hasPromotion: boolean;
    promotionalPrice: string | null;
    originalPrice: string | null;
  } => {
    // Debug log
    console.log('🔍 getPromotionalPriceInfo - Product:', {
      id: product.id,
      name: product.name,
      price: product.price,
      promotionalPrice: product.promotionalPrice,
      originalPrice: product.originalPrice,
      isOnSale: product.isOnSale,
      hasVariants: !!product.variants
    });

    // PRIORITÉ 1: Lire depuis product.promotionalPrice (champ direct - nouveau système)
    if (product.promotionalPrice) {
      // Extraire les nombres des prix formatés pour la comparaison
      const promoNum = parseFloat(String(product.promotionalPrice).replace(/[^\d.,]/g, '').replace(',', '.'));
      const normalNum = parseFloat(String(product.price).replace(/[^\d.,]/g, '').replace(',', '.'));

      console.log('🔍 Prix extraits:', { promoNum, normalNum });

      // Si le prix promotionnel est valide et inférieur au prix normal
      if (!isNaN(promoNum) && promoNum > 0 && !isNaN(normalNum) && normalNum > 0 && promoNum < normalNum) {
        console.log('✅ Promotion détectée depuis promotionalPrice direct');
        return {
          hasPromotion: true,
          promotionalPrice: String(product.promotionalPrice),
          originalPrice: String(product.originalPrice || product.price)
        };
      }
    }

    // PRIORITÉ 2: Fallback sur variants.promotionalPrice (compatibilité anciens produits)
    if (product.variants && typeof product.variants === 'object') {
      const variants = typeof product.variants === 'string' ? JSON.parse(product.variants) : product.variants;
      if (variants.promotionalPrice) {
        const promoNum = parseFloat(String(variants.promotionalPrice).replace(/[^\d.,]/g, '').replace(',', '.'));
        const normalNum = parseFloat(String(product.price).replace(/[^\d.,]/g, '').replace(',', '.'));
        const originalNum = variants.originalPrice 
          ? parseFloat(String(variants.originalPrice).replace(/[^\d.,]/g, '').replace(',', '.'))
          : normalNum;

        if (!isNaN(promoNum) && promoNum > 0 && !isNaN(originalNum) && originalNum > 0 && promoNum < originalNum) {
          return {
            hasPromotion: true,
            promotionalPrice: variants.promotionalPrice.toLocaleString ? 
              variants.promotionalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) :
              String(variants.promotionalPrice),
            originalPrice: variants.originalPrice ? 
              (variants.originalPrice.toLocaleString ? 
                variants.originalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) :
                String(variants.originalPrice)) :
              String(product.price)
          };
        }
      }
    }

    // Vérifier aussi isOnSale comme indicateur supplémentaire
    if (product.isOnSale && product.originalPrice) {
      return {
        hasPromotion: true,
        promotionalPrice: String(product.price), // Dans ce cas, price est le prix promotionnel
        originalPrice: String(product.originalPrice)
      };
    }

    return {
      hasPromotion: false,
      promotionalPrice: null,
      originalPrice: null
    };
  };

  // Charger les données de la boutique
  useEffect(() => {
    const loadShopData = async () => {
      if (!shopId) return;

      setLoading(true);
      try {
        // Trouver la boutique par ID
        const foundShop = shops.find(s => s.id === parseInt(shopId));
        if (!foundShop) {
          toast.error('Boutique non trouvée');
          navigate('/stores');
          return;
        }

        // Convertir les données de la boutique
        const shopData: ShopData = {
          id: foundShop.id,
          name: foundShop.name,
          description: foundShop.description || '',
          logo: getImageUrl(foundShop.logo) || '',
          address: foundShop.address || '',
          phone: foundShop.phone || '',
          email: foundShop.email || '',
          openingHours: foundShop.opening_hours || '9h - 18h',
          rating: foundShop.rating || 0, // Valeur par défaut à 0 si aucune note
          reviewsCount: 0,
          isVerified: foundShop.is_active,
          is_certified: foundShop.is_certified || false,
          isActive: foundShop.is_active,
          stats: {
            totalProducts: foundShop.product_count || 0,
            totalSales: foundShop.order_count || 0,
            monthlyRevenue: 0
          },
          socialLinks: {
            facebook: foundShop.facebook_url,
            twitter: foundShop.twitter_url,
            instagram: foundShop.instagram_url,
            youtube: foundShop.youtube_url
          }
        };

        setShop(shopData);

        // Charger les produits de la boutique
        await loadShopProducts(foundShop.id);
        
        // Charger les campagnes publicitaires
        await loadAdCampaigns(foundShop.id);
        
        // Charger les promotions
        await loadPromotions(foundShop.id);
        
        // Charger les meilleures ventes
        await loadBestsellers(foundShop.id);

        // Charger le statut de suivi
        await loadFollowStatus(foundShop.id);

      } catch (error) {
        console.error('Erreur lors du chargement de la boutique:', error);
        toast.error('Erreur lors du chargement de la boutique');
      } finally {
        setLoading(false);
      }
    };

    loadShopData();
  }, [shopId, shops, navigate]);

  const loadShopProducts = async (shopId: number) => {
    try {
      const response = await shopService.getShopProducts(shopId, {
        sortBy: sortBy,
        limit: 50
      });

      if (response.success && response.data) {
        // Convertir les produits de l'API vers le format frontend
        const convertedProducts: Product[] = response.data.products.map((apiProduct: any) => {
          // Debug: vérifier les données reçues
          if (apiProduct.promotionalPrice || (apiProduct.variants && typeof apiProduct.variants === 'object' && apiProduct.variants.promotionalPrice)) {
            console.log('🔍 ShopPage - Produit avec promotion:', {
              id: apiProduct.id,
              name: apiProduct.name,
              price: apiProduct.price,
              promotionalPrice: apiProduct.promotionalPrice,
              variants: apiProduct.variants
            });
          }
          // Parser variants si c'est une chaîne JSON
          let variants: any = {};
          if (apiProduct.variants) {
            if (typeof apiProduct.variants === 'string') {
              try {
                variants = JSON.parse(apiProduct.variants);
              } catch {
                variants = {};
              }
            } else {
              variants = apiProduct.variants;
            }
          }

          // PRIORITÉ 1: Lire depuis apiProduct.promotionalPrice (champ direct - nouveau système)
          // PRIORITÉ 2: Fallback sur variants.promotionalPrice (compatibilité anciens produits)
          const promotionalPrice = apiProduct.promotionalPrice 
            ? parseFloat(apiProduct.promotionalPrice).toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
            : (variants?.promotionalPrice 
                ? (typeof variants.promotionalPrice === 'number'
                    ? variants.promotionalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                    : parseFloat(variants.promotionalPrice).toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }))
                : undefined);

          // originalPrice: si promotionnel existe, utiliser apiProduct.originalPrice ou le prix normal
          const normalPriceNum = typeof apiProduct.price === 'string' ? parseFloat(apiProduct.price) : apiProduct.price;
          const originalPrice = (apiProduct.promotionalPrice || variants?.promotionalPrice)
            ? (apiProduct.originalPrice 
                ? parseFloat(apiProduct.originalPrice).toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                : (normalPriceNum ? normalPriceNum.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) : undefined))
            : undefined;

          // S'assurer que la note est 0 si absente ou si valeur par défaut (4.5) sans avis réels
          const productRating = (apiProduct.rating === 4.5 && (!apiProduct.reviews_count || apiProduct.reviews_count === 0)) 
            ? 0 
            : (apiProduct.rating || 0);

          return {
            id: apiProduct.id,
            name: apiProduct.name || 'Produit sans nom',
            price: normalPriceNum ? normalPriceNum.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) : 'Prix non disponible',
            promotionalPrice: promotionalPrice,
            originalPrice: originalPrice,
            image: getImageUrl(apiProduct.image) || '',
            boutique: shop?.name || '',
            isOnSale: !!(apiProduct.promotionalPrice || variants?.promotionalPrice),
            category: apiProduct.category || 'Non catégorisé',
            description: apiProduct.description || 'Aucune description disponible',
            rating: productRating,
            reviews: apiProduct.reviews || apiProduct.reviews_count || 0,
            inStock: apiProduct.stock ? apiProduct.stock > 0 : true,
            stock: apiProduct.stock || 0,
            sizes: apiProduct.sizes || variants?.sizes || [],
            colors: apiProduct.colors || variants?.colors || [],
            specifications: apiProduct.specifications || {},
            variants: variants // Inclure variants pour le fallback
          };
        });
        setProducts(convertedProducts);
      } else {
        // Fallback vers des données mock si l'API échoue
        const mockProducts: Product[] = [
          {
            id: 1,
            name: 'iPhone 15 Pro Max',
            price: '899 000 F',
            originalPrice: '999 000 F',
            image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=300&h=300&auto=format&fit=crop&q=60',
            boutique: shop?.name || '',
            isOnSale: true,
            category: 'Électronique',
            description: 'Le dernier iPhone avec des fonctionnalités avancées',
            rating: 4.8,
            reviews: 156,
            inStock: true,
            stock: 15
          },
          {
            id: 2,
            name: 'MacBook Air M2',
            price: '1 299 000 F',
            image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=300&h=300&auto=format&fit=crop&q=60',
            boutique: shop?.name || '',
            category: 'Électronique',
            description: 'Ordinateur portable ultra-fin et puissant',
            rating: 4.9,
            reviews: 89,
            inStock: true,
            stock: 8
          },
          {
            id: 3,
            name: 'AirPods Pro 2',
            price: '249 000 F',
            image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=300&h=300&auto=format&fit=crop&q=60',
            boutique: shop?.name || '',
            category: 'Électronique',
            description: 'Écouteurs sans fil avec réduction de bruit',
            rating: 4.7,
            reviews: 234,
            inStock: true,
            stock: 25
          }
        ];
        setProducts(mockProducts);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des produits:', error);
    }
  };

  const loadAdCampaigns = async (shopId: number) => {
    try {
      const response = await shopService.getShopAdCampaigns(shopId);
      
      if (response.success && response.data) {
        setAdCampaigns(response.data);
      } else {
        // Fallback vers des données mock
        const mockAds: AdCampaign[] = [
          {
            id: 1,
            title: 'Nouvelle Collection Automne',
            description: 'Découvrez notre nouvelle collection automne avec des réductions jusqu\'à -50%',
            image: '/api/placeholder/800/400',
            link: '#',
            type: 'banner',
            isActive: true,
            startDate: '2024-01-01',
            endDate: '2024-12-31',
            shopId: shopId
          },
          {
            id: 2,
            title: 'Promotion iPhone',
            description: 'iPhone 15 Pro Max avec réduction de 100 000 F',
            image: '/api/placeholder/400/300',
            link: '#',
            type: 'product',
            isActive: true,
            startDate: '2024-01-01',
            endDate: '2024-12-31',
            shopId: shopId
          }
        ];
        setAdCampaigns(mockAds);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des publicités:', error);
    }
  };

  const loadPromotions = async (shopId: number) => {
    try {
      const response = await shopService.getShopPromotions(shopId);
      
      if (response.success && response.data) {
        setPromotions(response.data);
      } else {
        // Fallback vers des données mock
        const mockPromotions: Promotion[] = [
          {
            id: 1,
            title: 'Réduction de 20%',
            description: 'Sur tous les produits électroniques',
            discount: 20,
            type: 'percentage',
            minAmount: 50000,
            validUntil: '2024-12-31',
            image: '/api/placeholder/300/200',
            isActive: true,
            shopId: shopId
          },
          {
            id: 2,
            title: 'Livraison gratuite',
            description: 'Pour toute commande supérieure à 100 000 F',
            discount: 0,
            type: 'fixed',
            minAmount: 100000,
            validUntil: '2024-12-31',
            image: '/api/placeholder/300/200',
            isActive: true,
            shopId: shopId
          }
        ];
        setPromotions(mockPromotions);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des promotions:', error);
    }
  };

  const loadBestsellers = async (shopId: number) => {
    try {
      const response = await shopService.getShopBestsellers(shopId, 10);
      
      if (response.success && response.data) {
        // Convertir les meilleures ventes de l'API vers le format frontend
        const convertedBestsellers: Product[] = response.data.map((apiProduct: any) => {
          // Parser variants si c'est une chaîne JSON
          let variants: any = {};
          if (apiProduct.variants) {
            if (typeof apiProduct.variants === 'string') {
              try {
                variants = JSON.parse(apiProduct.variants);
              } catch {
                variants = {};
              }
            } else {
              variants = apiProduct.variants;
            }
          }

          // PRIORITÉ 1: Lire depuis apiProduct.promotionalPrice (champ direct - nouveau système)
          // PRIORITÉ 2: Fallback sur variants.promotionalPrice (compatibilité anciens produits)
          const promotionalPrice = apiProduct.promotionalPrice 
            ? parseFloat(apiProduct.promotionalPrice).toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
            : (variants?.promotionalPrice 
                ? (typeof variants.promotionalPrice === 'number'
                    ? variants.promotionalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                    : parseFloat(variants.promotionalPrice).toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }))
                : undefined);

          // originalPrice: si promotionnel existe, utiliser apiProduct.originalPrice ou le prix normal
          const normalPriceNum = typeof apiProduct.price === 'string' ? parseFloat(apiProduct.price) : apiProduct.price;
          const originalPrice = (apiProduct.promotionalPrice || variants?.promotionalPrice)
            ? (apiProduct.originalPrice 
                ? parseFloat(apiProduct.originalPrice).toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                : (normalPriceNum ? normalPriceNum.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) : undefined))
            : undefined;

          // S'assurer que la note est 0 si absente ou si valeur par défaut (4.5) sans avis réels
          const productRating = (apiProduct.rating === 4.5 && (!apiProduct.reviews_count || apiProduct.reviews_count === 0)) 
            ? 0 
            : (apiProduct.rating || 0);

          return {
            id: apiProduct.id,
            name: apiProduct.name || 'Produit sans nom',
            price: normalPriceNum ? normalPriceNum.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) : 'Prix non disponible',
            promotionalPrice: promotionalPrice,
            originalPrice: originalPrice,
            image: getImageUrl(apiProduct.image) || '',
            boutique: shop?.name || '',
            isOnSale: !!(apiProduct.promotionalPrice || variants?.promotionalPrice),
            category: apiProduct.category || 'Non catégorisé',
            description: apiProduct.description || 'Aucune description disponible',
            rating: productRating,
            reviews: apiProduct.reviews || apiProduct.reviews_count || 0,
            inStock: apiProduct.stock ? apiProduct.stock > 0 : true,
            stock: apiProduct.stock || 0,
            sizes: apiProduct.sizes || variants?.sizes || [],
            colors: apiProduct.colors || variants?.colors || [],
            specifications: apiProduct.specifications || {},
            variants: variants // Inclure variants pour le fallback
          };
        });
        setBestsellers(convertedBestsellers);
      } else {
        // Fallback vers des données mock
        const mockBestsellers: Product[] = [
          {
            id: 4,
            name: 'Samsung Galaxy S24',
            price: '799 000 F',
            image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=300&h=300&auto=format&fit=crop&q=60',
            boutique: shop?.name || '',
            category: 'Électronique',
            description: 'Smartphone Android haut de gamme',
            rating: 4.6,
            reviews: 312,
            inStock: true,
            stock: 12
          },
          {
            id: 5,
            name: 'iPad Air',
            price: '599 000 F',
            image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=300&h=300&auto=format&fit=crop&q=60',
            boutique: shop?.name || '',
            category: 'Électronique',
            description: 'Tablette polyvalente et performante',
            rating: 4.8,
            reviews: 187,
            inStock: true,
            stock: 6
          }
        ];
        setBestsellers(mockBestsellers);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des meilleures ventes:', error);
    }
  };

  const handleProductClick = (product: Product) => {
    navigate(`/product/${product.id}`);
  };

  // Fonctions pour contrôler le carousel des publicités
  const nextAd = () => {
    setCurrentAdIndex((prevIndex) => 
      prevIndex === adCampaigns.length - 1 ? 0 : prevIndex + 1
    );
  };

  const prevAd = () => {
    setCurrentAdIndex((prevIndex) => 
      prevIndex === 0 ? adCampaigns.length - 1 : prevIndex - 1
    );
  };

  const toggleAdPlay = () => {
    setIsAdPlaying(!isAdPlaying);
  };

  const goToAd = (index: number) => {
    setCurrentAdIndex(index);
  };

  const handlePromotionClick = (promo: Promotion) => {
    // Naviguer vers les produits de la boutique avec filtre de promotion
    navigate(`/shop/${shopId}?promotion=${promo.id}`);
  };

  const loadFollowStatus = async (shopId: number) => {
    try {
      const response = await shopService.isFollowingShop(shopId);
      if (response.success && response.data) {
        setIsFollowing(response.data.isFollowing);
      }
    } catch (error) {
      console.error('Erreur lors du chargement du statut de suivi:', error);
    }
  };

  const handleFollow = async () => {
    if (!shop) return;
    
    try {
      const response = await shopService.followShop(shop.id);
      if (response.success && response.data) {
        setIsFollowing(response.data.isFollowing);
        toast.success(response.data.isFollowing ? 'Boutique suivie avec succès' : 'Boutique désabonnée');
      } else {
        toast.error(response.error || 'Erreur lors de l\'abonnement');
      }
    } catch (error) {
      console.error('Erreur lors de l\'abonnement:', error);
      toast.error('Erreur lors de l\'abonnement à la boutique');
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: shop?.name,
        text: `Découvrez ${shop?.name} sur SOMBA`,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Lien copié dans le presse-papiers');
    }
  };

  // Fonctions pour la recherche et les filtres
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
  };

  const handlePriceRangeChange = (field: 'min' | 'max', value: string) => {
    setPriceRange(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setPriceRange({ min: '', max: '' });
  };

  const toggleFilters = () => {
    setShowFilters(!showFilters);
  };

  if (loading || shopsLoading) {
    return (
      <div className="min-h-screen bg-somba-light flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-somba-accent mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement de la boutique...</p>
        </div>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="min-h-screen bg-somba-light flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">😞</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Boutique non trouvée</h2>
          <p className="text-gray-600 mb-6">La boutique que vous recherchez n'existe pas ou a été supprimée.</p>
          <Button onClick={() => navigate('/stores')} className="bg-somba-accent hover:bg-somba-accent/90">
            Retour aux boutiques
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-somba-light">
      {/* Header de la boutique */}
      <div className="bg-somba-primary text-white shadow-xl">
        <div className="container mx-auto px-6 py-12">
          <div className="flex items-start justify-between mb-8">
            <div className="flex items-start space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/stores')}
                className="text-white hover:text-gray-200 hover:bg-white/10"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Retour
              </Button>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleShare}
                className="border-white text-gray-800 hover:bg-somba-primary hover:text-white"
              >
                <Share2 className="h-4 w-4 mr-2" />
                Partager
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleFollow}
                className={`border-white hover:bg-somba-primary hover:text-white ${
                  isFollowing ? 'bg-white text-somba-primary' : 'text-gray-800'
                }`}
              >
                <Heart className={`h-4 w-4 mr-2 ${isFollowing ? 'fill-current' : ''}`} />
                {isFollowing ? 'Suivi' : 'Suivre'}
              </Button>
            </div>
          </div>

          {/* Statistiques de la boutique - déplacées plus haut */}
          <div className="flex justify-end mb-6">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-white rounded-lg p-3">
                <div className="text-2xl font-bold text-somba-primary">{shop.stats.totalProducts}</div>
                <div className="text-xs text-gray-600">Produits</div>
              </div>
              <div className="bg-somba-light rounded-lg p-3">
                <div className="text-2xl font-bold text-somba-primary">{shop.stats.totalSales}</div>
                <div className="text-xs text-gray-600">Ventes</div>
              </div>
              <div className="bg-somba-light rounded-lg p-3">
                <div className="text-2xl font-bold text-somba-primary">{shop.rating ? shop.rating.toFixed(1) : '0.0'}</div>
                <div className="text-xs text-gray-600">Note</div>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row items-start lg:items-center space-y-8 lg:space-y-0">
            {/* Logo de la boutique */}
            <div className="flex-shrink-0 w-48 h-48 lg:mr-32">
              <div className="relative w-48 h-48">
                <div className="w-48 h-48 rounded-3xl overflow-hidden border-6 border-white shadow-2xl bg-white">
                  <ImageWithFallback
                    src={shop.logo}
                    alt={shop.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                {shop.isVerified && (
                  <div className="absolute -bottom-3 -right-3 bg-green-500 rounded-full p-3 shadow-lg">
                    <Award className="h-6 w-6 text-white" />
                  </div>
                )}
              </div>
            </div>

            {/* Informations de la boutique */}
            <div className="flex-1 min-w-0 bg-white/5 backdrop-blur-sm rounded-3xl p-8 border border-white/10">
              <div className="flex items-center space-x-4 mb-6">
                <h1 className="text-4xl font-bold text-white">{shop.name}</h1>
                <CertificationBadge isCertified={shop.is_certified || shop.isVerified} size="lg" />
              </div>
              
              <p className="text-gray-100 text-xl mb-8 max-w-3xl leading-relaxed">{shop.description}</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="flex items-center space-x-3 bg-white/15 rounded-xl p-5 border border-white/20">
                  <Star className="h-6 w-6 text-yellow-400 fill-current" />
                  <div>
                    <div className="font-semibold text-white text-lg">{shop.rating ? shop.rating.toFixed(1) : '0.0'}</div>
                    <div className="text-sm text-gray-200">({shop.reviewsCount || 0} avis)</div>
                  </div>
                </div>
                <div className="flex items-center space-x-3 bg-white/15 rounded-xl p-5 border border-white/20">
                  <MapPin className="h-6 w-6 text-white" />
                  <div>
                    <div className="font-semibold text-white">Adresse</div>
                    <div className="text-sm text-gray-200">{shop.address}</div>
                  </div>
                </div>
                <div className="flex items-center space-x-3 bg-white/15 rounded-xl p-5 border border-white/20">
                  <Clock className="h-6 w-6 text-white" />
                  <div>
                    <div className="font-semibold text-white">Horaires</div>
                    <div className="text-sm text-gray-200">{shop.openingHours}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation avec barre de recherche */}
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="space-y-6">
            {/* Barre de recherche principale */}
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  <input
                    type="text"
                    placeholder="Rechercher des produits dans cette boutique..."
                    value={searchQuery}
                    onChange={handleSearchChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-somba-accent focus:border-transparent text-lg"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  )}
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  onClick={toggleFilters}
                  className={`flex items-center space-x-2 ${showFilters ? 'bg-somba-accent text-white' : ''}`}
                >
                  <Filter className="h-4 w-4" />
                  <span>Filtres</span>
                </Button>
                
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Trier par" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="popular">Populaire</SelectItem>
                    <SelectItem value="price-low">Prix croissant</SelectItem>
                    <SelectItem value="price-high">Prix décroissant</SelectItem>
                    <SelectItem value="newest">Plus récent</SelectItem>
                    <SelectItem value="rating">Mieux noté</SelectItem>
                  </SelectContent>
                </Select>
                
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
              </div>
            </div>

            {/* Panneau de filtres */}
            {showFilters && (
              <div className="bg-gray-50 rounded-lg p-6 border">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Filtres</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    Effacer tous les filtres
                  </Button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Filtre par catégorie */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Catégorie
                    </label>
                    <Select value={selectedCategory} onValueChange={handleCategoryChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Toutes les catégories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Toutes les catégories</SelectItem>
                        {getUniqueCategories().map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Filtre par prix minimum */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Prix minimum (F)
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={priceRange.min}
                      onChange={(e) => handlePriceRangeChange('min', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-somba-accent focus:border-transparent"
                    />
                  </div>

                  {/* Filtre par prix maximum */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Prix maximum (F)
                    </label>
                    <input
                      type="number"
                      placeholder="Aucune limite"
                      value={priceRange.max}
                      onChange={(e) => handlePriceRangeChange('max', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-somba-accent focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Résultats de recherche */}
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-somba-primary">
                {searchQuery || selectedCategory !== 'all' || priceRange.min || priceRange.max
                  ? `Résultats de recherche (${filteredProducts.length})`
                  : `Contenu de la boutique (${products.length})`
                }
              </h2>
              
              {(searchQuery || selectedCategory !== 'all' || priceRange.min || priceRange.max) && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-500">
                    {filteredProducts.length} produit{filteredProducts.length > 1 ? 's' : ''} trouvé{filteredProducts.length > 1 ? 's' : ''}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Effacer
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Contenu principal dans la boutique */}
      <div className="container mx-auto px-6 py-12">
        <div className="space-y-20">
          
          {/* Section Publicités - Carousel élégant */}
          {adCampaigns.length > 0 && (
            <section className="mb-16">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-somba-accent/10 rounded-lg">
                    <Megaphone className="h-6 w-6 text-somba-accent" />
                  </div>
                  <h2 className="text-3xl font-bold text-somba-primary">Publicités</h2>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={toggleAdPlay}
                    className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                  >
                    {isAdPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              
              <div className="relative">
                {/* Carousel principal */}
                <div className="relative overflow-hidden rounded-2xl shadow-2xl">
                  <div 
                    className="flex transition-transform duration-500 ease-in-out"
                    style={{ transform: `translateX(-${currentAdIndex * 100}%)` }}
                  >
                    {adCampaigns.map((ad) => (
                      <div key={ad.id} className="w-full flex-shrink-0">
                        <Card className="border-0 shadow-none rounded-2xl overflow-hidden">
                          <div className="relative h-80 md:h-96">
                            <ImageWithFallback
                              src={ad.image}
                              alt={ad.title}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                            
                            {/* Contenu de la publicité */}
                            <div className="absolute bottom-0 left-0 right-0 p-8 text-white">
                              <div className="max-w-2xl">
                                <Badge className="mb-4 bg-somba-accent text-white">
                                  {ad.type === 'banner' ? 'Bannière' : 'Produit'}
                                </Badge>
                                <h3 className="text-3xl md:text-4xl font-bold mb-4 leading-tight">
                                  {ad.title}
                                </h3>
                                <p className="text-lg mb-6 text-gray-200 leading-relaxed">
                                  {ad.description}
                                </p>
                                <Button 
                                  size="lg"
                                  className="bg-somba-accent hover:bg-somba-accent/90 text-white px-8 py-3 text-lg font-semibold"
                                  onClick={() => window.open(ad.link, '_blank')}
                                >
                                  <ExternalLink className="h-5 w-5 mr-2" />
                                  Découvrir maintenant
                                </Button>
                              </div>
                            </div>
                          </div>
                        </Card>
                      </div>
                    ))}
                  </div>
                  
                  {/* Boutons de navigation */}
                  {adCampaigns.length > 1 && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={prevAd}
                        className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/90 hover:bg-white border-0 shadow-lg"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={nextAd}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/90 hover:bg-white border-0 shadow-lg"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </Button>
                    </>
                  )}
                </div>
                
                {/* Indicateurs de pagination */}
                {adCampaigns.length > 1 && (
                  <div className="flex justify-center space-x-2 mt-6">
                    {adCampaigns.map((_, adIndex) => (
                      <button
                        key={adIndex}
                        onClick={() => goToAd(adIndex)}
                        className={`w-3 h-3 rounded-full transition-all duration-300 ${
                          adIndex === currentAdIndex 
                            ? 'bg-somba-accent w-8' 
                            : 'bg-gray-300 hover:bg-gray-400'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Section Promotions */}
          {promotions.length > 0 && (
            <section className="mb-16">
              <div className="flex items-center space-x-3 mb-8">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Percent className="h-6 w-6 text-orange-500" />
                </div>
                <h2 className="text-3xl font-bold text-somba-primary">Promotions en cours</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {promotions.map((promo) => (
                  <Card key={promo.id} className="overflow-hidden hover:shadow-xl transition-all duration-300 border-orange-200 group cursor-pointer transform hover:-translate-y-2">
                    <div className="relative">
                      <ImageWithFallback
                        src={promo.image}
                        alt={promo.title}
                        className="w-full h-40 object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                      <Badge className="absolute top-3 right-3 bg-orange-500 text-white text-sm px-3 py-1">
                        {promo.type === 'percentage' ? `-${promo.discount}%` : 'Offre spéciale'}
                      </Badge>
                    </div>
                    <CardContent className="p-6">
                      <h3 className="font-bold text-somba-primary mb-3 text-lg">{promo.title}</h3>
                      <p className="text-gray-600 mb-4 leading-relaxed">{promo.description}</p>
                      {promo.minAmount && (
                        <div className="bg-gray-50 rounded-lg p-3 mb-4">
                          <p className="text-sm text-gray-700 font-medium">
                            Commande minimum: {promo.minAmount.toLocaleString()} F
                          </p>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-orange-600 font-semibold">
                          Valide jusqu'au {new Date(promo.validUntil).toLocaleDateString('fr-FR')}
                        </p>
                        <Button 
                          size="sm"
                          className="bg-orange-500 hover:bg-orange-600 text-white"
                          onClick={() => handlePromotionClick(promo)}
                        >
                          Profiter
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Section Meilleures ventes */}
          {bestsellers.length > 0 && (
            <section className="mb-16">
              <div className="flex items-center space-x-3 mb-8">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Trophy className="h-6 w-6 text-yellow-500" />
                </div>
                <h2 className="text-3xl font-bold text-somba-primary">Meilleures ventes</h2>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {bestsellers.map((product, index) => (
                  <Card key={product.id} className="overflow-hidden hover:shadow-xl transition-all duration-300 relative group cursor-pointer transform hover:-translate-y-2">
                    {index < 3 && (
                      <Badge className="absolute top-3 left-3 z-10 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-sm px-3 py-1 shadow-lg">
                        <Trophy className="h-4 w-4 mr-1" />
                        #{index + 1}
                      </Badge>
                    )}
                    <div className="relative h-56">
                      <ImageWithFallback
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </div>
                    <CardContent className="p-6">
                      <h3 className="font-bold text-somba-primary mb-3 text-lg line-clamp-2 leading-tight">{product.name}</h3>
                      <div className="flex items-center space-x-2 mb-4">
                        <div className="flex items-center space-x-1">
                          <Star className="h-4 w-4 text-yellow-500 fill-current" />
                          <span className="text-sm font-semibold">{(product.rating || 0).toFixed(1)}</span>
                        </div>
                        <span className="text-xs text-gray-500">({product.reviews || 0} avis)</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          {(() => {
                            const priceInfo = getPromotionalPriceInfo(product);
                            if (priceInfo.hasPromotion && priceInfo.promotionalPrice && priceInfo.originalPrice) {
                              return (
                                <>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xl font-bold text-red-600">{priceInfo.promotionalPrice}</span>
                                    <Badge className="bg-red-500 text-white text-xs px-1.5 py-0.5">
                                      PROMO
                                    </Badge>
                                  </div>
                                  <span className="text-sm text-gray-500 line-through">{priceInfo.originalPrice}</span>
                                </>
                              );
                            } else {
                              return (
                                <span className="text-xl font-bold text-somba-primary">{product.price}</span>
                              );
                            }
                          })()}
                        </div>
                        <Button 
                          size="sm" 
                          className="bg-somba-accent hover:bg-somba-accent/90 text-white px-4 py-2"
                          onClick={() => handleProductClick(product)}
                        >
                          <ShoppingBag className="h-4 w-4 mr-2" />
                          Acheter
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Section Tous les produits */}
          <section className="mb-16">
            {/* Grille des produits */}
            <div className={viewMode === 'grid' 
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8"
              : "space-y-6"
            }>
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onProductClick={handleProductClick}
                  onNavigateToCheckout={() => navigate('/checkout')}
                />
              ))}
            </div>

            {filteredProducts.length === 0 && products.length > 0 && (
              <div className="text-center py-16">
                <div className="bg-gray-100 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
                  <Search className="h-12 w-12 text-gray-400" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-3">Aucun produit trouvé</h3>
                <p className="text-gray-500 text-lg mb-6">
                  Aucun produit ne correspond à vos critères de recherche.
                </p>
                <Button
                  onClick={clearFilters}
                  className="bg-somba-accent hover:bg-somba-accent/90 text-white"
                >
                  Effacer les filtres
                </Button>
              </div>
            )}

            {products.length === 0 && (
              <div className="text-center py-16">
                <div className="bg-gray-100 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
                  <Package className="h-12 w-12 text-gray-400" />
                </div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-3">Aucun produit trouvé</h3>
                <p className="text-gray-500 text-lg">Cette boutique n'a pas encore de produits disponibles.</p>
              </div>
            )}
          </section>

          {/* Message si aucune section n'a de contenu */}
          {isShopEmpty && (
            <div className="text-center py-20">
              <div className="bg-gray-100 rounded-full w-32 h-32 flex items-center justify-center mx-auto mb-8">
                <Store className="h-16 w-16 text-gray-400" />
              </div>
              <h3 className="text-3xl font-semibold text-gray-900 mb-4">Boutique vide</h3>
              <p className="text-gray-500 text-lg max-w-md mx-auto leading-relaxed">
                Cette boutique n'a pas encore de contenu disponible. Revenez plus tard pour découvrir de nouveaux produits.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
