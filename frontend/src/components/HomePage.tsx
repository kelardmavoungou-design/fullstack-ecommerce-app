import { useEffect, useState, useMemo, useCallback } from "react";
import { ArrowRight, Star, ChevronRight, Zap, Heart, Eye, ChevronLeft } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { FeaturedShops } from "./FeaturedShops";
import { VerticalSlider } from "./VerticalSlider";
import { toast } from "sonner";
import { adminService } from "../services/adminService";
import { adService, Ad } from "../services/adService";
import { useAuth } from "./AuthContext";

interface Product {
  id: number;
  name: string;
  price: string | number;
  originalPrice?: string | number;
  promotionalPrice?: string | number;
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

interface HomePageProps {
  onCategoryClick: (category: string) => void;
  onProductClick: (product: Product) => void;
  onViewAllProducts: () => void;
  onNavigateToStores: () => void;
  products: Product[];
}

const categories = [
  {
    name: "Électronique",
    icon: "📱",
    image: "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8ZWxlY3Ryb25pY3N8ZW58MHx8MHx8fDA%3D",
    count: "2,500+",
    subcategories: ["Smartphones", "Laptops", "Audio", "Accessoires"]
  },
  {
    name: "Mode",
    icon: "👗",
    image: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bW9kZXxlbnwwfHwwfHx8MA%3D%3D",
    count: "1,800+",
    subcategories: ["Homme", "Femme", "Enfant", "Chaussures"]
  },
  {
    name: "Électroménager",
    icon: "🏠",
    image: "https://images.unsplash.com/photo-1601121141499-17ae80afc03a?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8JUVDJUE5JUEzbGVjdHJvbSVDMyVBOW5hZ2VyfGVufDB8fDB8fHww",
    count: "3,200+",
    subcategories: ["Cuisine", "Ménage", "Climatisation", "Sécurité"]
  },
  {
    name: "Sport",
    icon: "⚽",
    image: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?q=80&w=1935&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    count: "900+",
    subcategories: ["Fitness", "Foot", "Basket", "Running"]
  },
  {
    name: "Gaming",
    icon: "🎮",
    image: "https://images.unsplash.com/photo-1580327344181-c1163234e5a0?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8OHx8Z2FtaW5nfGVufDB8fDB8fHww",
    count: "1,100+",
    subcategories: ["Consoles", "PC Gaming", "Accessoires", "Jeux"]
  },
  {
    name: "Beauté",
    icon: "💄",
    image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8YmVhdXRlfGVufDB8fDB8fHww",
    count: "750+",
    subcategories: ["Maquillage", "Soins", "Parfums", "Cheveux"]
  }
];

const deals = [
  {
    id: 1,
    title: "Promotion Flash",
    subtitle: "Jusqu'à 70% de réduction",
    description: "Offres limitées dans toutes les catégories",
    image: "https://images.unsplash.com/photo-1607082349566-187342175e2f?w=400&auto=format&fit=crop&q=60",
    badge: "LIMITÉ",
    badgeColor: "bg-red-500"
  },
  {
    id: 2,
    title: "Livraison 24h/24",
    subtitle: "Sur toutes commandes",
    description: "Aucun minimum d'achat requis",
    image: "https://images.unsplash.com/photo-1607082349566-187342175e2f?w=400&auto=format&fit=crop&q=60",
    badge: "NOUVEAU",
    badgeColor: "bg-green-500"
  },
  {
    id: 3,
    title: "Retours Faciles",
    subtitle: "30 jours pour changer d'avis",
    description: "Retour gratuit et remboursement rapide",
    image: "https://images.unsplash.com/photo-1607082349566-187342175e2f?w=400&auto=format&fit=crop&q=60",
    badge: "SÉCURISÉ",
    badgeColor: "bg-blue-500"
  }
];

const horizontalCarouselImages = [
  {
    id: 1,
    src: "https://images.unsplash.com/photo-1548484352-ea579e5233a8?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1170",
    alt: "Promotion spéciale",
    title: "Promotion Flash",
    subtitle: "Jusqu'à 70% de réduction",
    description: "Offres limitées dans toutes les catégories",
    buttonText: "Découvrir les offres",
    buttonLink: "/promotions",
    badge: "LIMITÉ",
    badgeColor: "bg-red-500"
  },
  {
    id: 2,
    src: "https://images.unsplash.com/photo-1582401656474-b65e06392a03?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1935",
    alt: "Livraison gratuite",
    title: "Livraison 24h/24",
    subtitle: "Sur toutes commandes",
    description: "Aucun minimum d'achat requis",
    buttonText: "Commander maintenant",
    buttonLink: "/articles",
    badge: "NOUVEAU",
    badgeColor: "bg-green-500"
  }
];

const heroCarouselImages = [
  {
    id: 1,
    src: "https://images.unsplash.com/photo-1660840042045-e1a24d860810?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1170",
    alt: "SOMBAGO Shopping",
    title: "Bienvenue sur SOMBAGO",
    subtitle: "Votre marketplace de confiance"
  },
  {
    id: 2,
    src: "https://images.unsplash.com/photo-1681369738126-239570a02be9?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1631",
    alt: "Shopping en ligne",
    title: "Achats sécurisés",
    subtitle: "Découvrez des milliers de produits"
  },
  {
    id: 3,
    src: "https://images.unsplash.com/photo-1556742111-a301076d9d18?w=600&auto=format&fit=crop&q=60",
    alt: "Livraison rapide",
    title: "Livraison rapide",
    subtitle: "Recevez vos commandes sous 24h"
  }
];


// Type pour les slides du carrousel horizontal (statiques ou publicités)
interface CarouselSlide {
  id: string | number;
  src: string;
  alt: string;
  title: string;
  subtitle: string;
  description: string;
  buttonText: string;
  buttonLink?: string;
  badge?: string;
  badgeColor?: string;
  isAd?: boolean; // Pour identifier les publicités
  adId?: number; // ID de la publicité pour le tracking
  campaignId?: number; // ID de la campagne pour le tracking
}

// Type pour les slides du hero carousel (statiques ou publicités)
interface HeroCarouselSlide {
  id: string | number;
  src: string;
  alt: string;
  title: string;
  subtitle: string;
  isAd?: boolean; // Pour identifier les publicités
  adId?: number; // ID de la publicité pour le tracking
  campaignId?: number; // ID de la campagne pour le tracking
  targetUrl?: string; // URL cible pour les publicités
}

export function HomePage({
  onCategoryClick,
  onProductClick,
  onViewAllProducts,
  onNavigateToStores,
  products
}: HomePageProps) {
  const { user } = useAuth();
  const [currentHorizontalSlide, setCurrentHorizontalSlide] = useState(0);
  const [currentHeroSlide, setCurrentHeroSlide] = useState(0);
  const [featuredDeals, setFeaturedDeals] = useState<Product[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [heroAds, setHeroAds] = useState<Ad[]>([]);
  const [horizontalCarouselSlides, setHorizontalCarouselSlides] = useState<CarouselSlide[]>([]);
  const [heroCarouselSlides, setHeroCarouselSlides] = useState<HeroCarouselSlide[]>([]);
  const [refreshRecommendedKey, setRefreshRecommendedKey] = useState(0);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('confirmed') === 'true') {
      toast.success("🎉 Email confirmé avec succès ! Bienvenue sur SOMBA !");
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Fonction helper pour parser les variants (peut être une string JSON ou un objet)
  const parseVariants = useCallback((variants: any): any => {
    if (!variants) return {};
    if (typeof variants === 'string') {
      try {
        return JSON.parse(variants);
      } catch {
        return {};
      }
    }
    return variants;
  }, []);

  // Fonction helper pour obtenir les informations de prix promotionnel d'un produit
  // PRIORITÉ: Lire depuis product.promotionalPrice (champ direct) puis fallback sur variants
  const getPromotionalPriceInfo = useCallback((product: Product): {
    hasPromotion: boolean;
    promotionalPrice: string | number | null;
    originalPrice: string | number | null;
  } => {
    // Convertir product.price en nombre pour la comparaison
    const normalPriceNum = typeof product.price === 'number' 
      ? product.price 
      : parseFloat(String(product.price).replace(/[^\d.,]/g, '').replace(',', '.'));
    
    // PRIORITÉ 1: Lire depuis product.promotionalPrice (champ direct - nouveau système)
    if (product.promotionalPrice !== undefined && product.promotionalPrice !== null) {
      const promoPriceNum = typeof product.promotionalPrice === 'number'
        ? product.promotionalPrice
        : parseFloat(String(product.promotionalPrice).replace(/[^\d.,]/g, '').replace(',', '.'));
      
      if (!isNaN(promoPriceNum) && promoPriceNum > 0 && !isNaN(normalPriceNum) && normalPriceNum > 0 && promoPriceNum < normalPriceNum) {
        return {
          hasPromotion: true,
          promotionalPrice: product.promotionalPrice, // Garder le format original
          originalPrice: product.originalPrice || product.price // Le prix original
        };
      }
    }
    
    // PRIORITÉ 2: Fallback sur variants.promotionalPrice (compatibilité anciens produits)
    const variants = parseVariants(product.variants);
    const variantsPromoPrice = variants?.promotionalPrice;
    const originalPriceFromVariants = variants?.originalPrice;
    
    if (variantsPromoPrice !== undefined && variantsPromoPrice !== null) {
      const promoPriceNum = typeof variantsPromoPrice === 'number'
        ? variantsPromoPrice
        : parseFloat(String(variantsPromoPrice).replace(/[^\d.,]/g, '').replace(',', '.'));
      
      // Déterminer le prix original de référence
      const referencePrice = originalPriceFromVariants || product.originalPrice || product.price;
      const referencePriceNum = typeof referencePrice === 'number'
        ? referencePrice
        : parseFloat(String(referencePrice).replace(/[^\d.,]/g, '').replace(',', '.'));
      
      // Vérifier si une promotion est active dans variants
      if (!isNaN(promoPriceNum) && promoPriceNum > 0 && !isNaN(referencePriceNum) && referencePriceNum > 0 && promoPriceNum < referencePriceNum) {
        return {
          hasPromotion: true,
          promotionalPrice: variantsPromoPrice,
          originalPrice: referencePrice
        };
      }
    }
    
    return {
      hasPromotion: false,
      promotionalPrice: null,
      originalPrice: null
    };
  }, [parseVariants]);

  // Fonction helper pour vérifier si un produit a un prix promotionnel
  const hasPromotionalPrice = useCallback((product: Product): boolean => {
    const priceInfo = getPromotionalPriceInfo(product);
    return priceInfo.hasPromotion || !!(
      product.isOnSale || 
      (product.originalPrice && product.price !== product.originalPrice)
    );
  }, [getPromotionalPriceInfo]);

  // Fonction pour filtrer et trier les produits promotionnels
  const getPromotionalProducts = useCallback((productsList: Product[], limit?: number): Product[] => {
    const promotionalProducts = productsList.filter(p => 
      p.name && p.name.trim() !== '' && hasPromotionalPrice(p)
    );
    const regularProducts = productsList.filter(p => 
      p.name && p.name.trim() !== '' && !hasPromotionalPrice(p)
    );
    
    // Combiner : d'abord les promotions, puis les réguliers
    const combined = [...promotionalProducts, ...regularProducts];
    
    return limit ? combined.slice(0, limit) : combined;
  }, [hasPromotionalPrice]);

  // Fonction pour mélanger un tableau (algorithme Fisher-Yates)
  const shuffleArray = useCallback(<T,>(array: T[]): T[] => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }, []);

  const featuredProducts = useMemo(() => {
    const promotionalProducts = getPromotionalProducts(products, 8)
      .map(product => ({
        ...product,
        // Ne pas forcer rating à 0 si undefined/null, garder la valeur originale
        rating: product.rating,
        reviews: product.reviews || 0
      }));

    // Mélanger les produits à chaque rafraîchissement
    return shuffleArray(promotionalProducts);
  }, [products, getPromotionalProducts, refreshRecommendedKey, shuffleArray]);

  // Fonction pour rafraîchir les produits recommandés
  const handleRefreshRecommended = useCallback(() => {
    setRefreshRecommendedKey(prev => prev + 1);
    toast.success("🔄 Produits recommandés rafraîchis !");
  }, []);

  // Calculer les compteurs dynamiques de produits par catégorie
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    categories.forEach(category => {
      const count = products.filter(p => 
        p.category && p.category.toLowerCase() === category.name.toLowerCase()
      ).length;
      counts[category.name] = count;
    });
    return counts;
  }, [products]);

  // Load featured deals from admin selection - UNIQUEMENT les produits avec promotion
  useEffect(() => {
    if (products.length === 0) return;

    const loadFeaturedDeals = async () => {
      try {
        // Essayer de charger les offres du jour depuis l'API admin
        const response = await adminService.getFeaturedDeals();
        
        if (response.success && response.deals && response.deals.length > 0) {
          console.log('✅ Offres du jour chargées depuis l\'API:', response.deals.length);
          // Filtrer pour ne garder que les produits avec promotion active
          const promotionalDeals = response.deals.filter(p => hasPromotionalPrice(p));
          console.log(`✅ ${promotionalDeals.length} produit(s) promotionnel(s) parmi les offres de l'API`);
          
          if (promotionalDeals.length > 0) {
            setFeaturedDeals(promotionalDeals.map(p => ({
              ...p,
              // Ne pas forcer rating à 0 si undefined/null, garder la valeur originale
              rating: p.rating,
              reviews: p.reviews || 0
            })));
          } else {
            // Si l'API ne retourne pas de produits promotionnels, chercher dans tous les produits
            const promotionalProducts = products.filter(p => 
              p.name && p.name.trim() !== '' && hasPromotionalPrice(p)
            ).slice(0, 4);
            
            if (promotionalProducts.length > 0) {
              console.log(`✅ ${promotionalProducts.length} produit(s) promotionnel(s) trouvé(s) dans les produits`);
              setFeaturedDeals(promotionalProducts.map(p => ({
                ...p,
                rating: p.rating || 0,
                reviews: p.reviews || 0
              })));
            } else {
              console.log('⚠️ Aucun produit promotionnel trouvé');
              setFeaturedDeals([]);
            }
          }
        } else {
          // Fallback : chercher uniquement les produits avec prix promotionnel
          console.log('⚠️ Utilisation du fallback: recherche des produits promotionnels');
          const promotionalProducts = products.filter(p => 
            p.name && p.name.trim() !== '' && hasPromotionalPrice(p)
          ).slice(0, 4);
          
          if (promotionalProducts.length > 0) {
            console.log(`✅ ${promotionalProducts.length} produit(s) promotionnel(s) trouvé(s)`);
            setFeaturedDeals(promotionalProducts.map(p => ({
              ...p,
              rating: p.rating || 0,
              reviews: p.reviews || 0
            })));
          } else {
            console.log('⚠️ Aucun produit promotionnel trouvé');
            setFeaturedDeals([]);
          }
        }
      } catch (error) {
        console.error('❌ Erreur lors du chargement des offres du jour:', error);
        // Fallback en cas d'erreur : chercher uniquement les produits promotionnels
        const promotionalProducts = products.filter(p => 
          p.name && p.name.trim() !== '' && hasPromotionalPrice(p)
        ).slice(0, 4);
        
        if (promotionalProducts.length > 0) {
          setFeaturedDeals(promotionalProducts.map(p => ({
            ...p,
            // Ne pas forcer rating à 0 si undefined/null, garder la valeur originale
            rating: p.rating,
            reviews: p.reviews || 0
          })));
        } else {
          setFeaturedDeals([]);
        }
      }
    };

    loadFeaturedDeals();
  }, [products, hasPromotionalPrice]);

  // Charger les publicités pour les carrousels
  useEffect(() => {
    const loadAds = async () => {
      try {
        const userId = user?.id ? parseInt(user.id) : undefined;
        
        // Charger jusqu'à 3 publicités pour le carrousel horizontal
        const fetchedHorizontalAds = await adService.getAds('home', 3, userId);
        if (fetchedHorizontalAds && fetchedHorizontalAds.length > 0) {
          console.log(`✅ ${fetchedHorizontalAds.length} publicité(s) chargée(s) pour le carrousel horizontal`);
          setAds(fetchedHorizontalAds);
        } else {
          console.log('⚠️ Aucune publicité disponible pour le carrousel horizontal');
        }
        
        // Charger jusqu'à 3 publicités supplémentaires pour le hero carousel
        const fetchedHeroAds = await adService.getAds('home', 3, userId);
        if (fetchedHeroAds && fetchedHeroAds.length > 0) {
          console.log(`✅ ${fetchedHeroAds.length} publicité(s) chargée(s) pour le hero carousel`);
          setHeroAds(fetchedHeroAds);
        } else {
          console.log('⚠️ Aucune publicité disponible pour le hero carousel');
        }
      } catch (error) {
        console.error('❌ Erreur lors du chargement des publicités:', error);
      }
    };

    loadAds();
  }, [user]);

  // Combiner les slides statiques avec les publicités pour le carrousel horizontal
  useEffect(() => {
    const staticSlides: CarouselSlide[] = horizontalCarouselImages.map(img => ({
      id: img.id,
      src: img.src,
      alt: img.alt,
      title: img.title,
      subtitle: img.subtitle,
      description: img.description,
      buttonText: img.buttonText,
      buttonLink: img.buttonLink,
      badge: img.badge,
      badgeColor: img.badgeColor,
      isAd: false
    }));

    const adSlides: CarouselSlide[] = ads.map(ad => ({
      id: `ad-${ad.id}`,
      src: ad.image || "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=500&auto=format&fit=crop&q=60",
      alt: ad.title,
      title: ad.title,
      subtitle: ad.content.substring(0, 60) + (ad.content.length > 60 ? '...' : ''),
      description: ad.content,
      buttonText: "En savoir plus",
      buttonLink: ad.target_url,
      badge: "PUBLICITÉ",
      badgeColor: "bg-blue-500",
      isAd: true,
      adId: ad.id,
      campaignId: ad.campaign_id
    }));

    // Mélanger les slides: commencer par les statiques, puis intercaler les publicités
    const combined: CarouselSlide[] = [...staticSlides];
    
    // Ajouter les publicités après les slides statiques
    combined.push(...adSlides);
    
    setHorizontalCarouselSlides(combined);
  }, [ads]);

  // Combiner les slides statiques avec les publicités pour le hero carousel
  useEffect(() => {
    const staticHeroSlides: HeroCarouselSlide[] = heroCarouselImages.map(img => ({
      id: img.id,
      src: img.src,
      alt: img.alt,
      title: img.title,
      subtitle: img.subtitle,
      isAd: false
    }));

    const heroAdSlides: HeroCarouselSlide[] = heroAds.map(ad => ({
      id: `hero-ad-${ad.id}`,
      src: ad.image || "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=500&auto=format&fit=crop&q=60",
      alt: ad.title,
      title: ad.title,
      subtitle: ad.content.substring(0, 80) + (ad.content.length > 80 ? '...' : ''),
      isAd: true,
      adId: ad.id,
      campaignId: ad.campaign_id,
      targetUrl: ad.target_url
    }));

    // Mélanger les slides: commencer par les statiques, puis ajouter les publicités
    const combined: HeroCarouselSlide[] = [...staticHeroSlides];
    combined.push(...heroAdSlides);
    
    setHeroCarouselSlides(combined);
  }, [heroAds]);



  // Auto-scroll horizontal carousel
  useEffect(() => {
    if (horizontalCarouselSlides.length === 0) return;

    const interval = setInterval(() => {
      setCurrentHorizontalSlide((prev) => (prev + 1) % horizontalCarouselSlides.length);
    }, 5000); // Change slide every 5 seconds

    return () => clearInterval(interval);
  }, [horizontalCarouselSlides.length]);

  // Auto-scroll hero carousel
  useEffect(() => {
    if (heroCarouselSlides.length === 0) return;

    const interval = setInterval(() => {
      setCurrentHeroSlide((prev) => (prev + 1) % heroCarouselSlides.length);
    }, 4000); // Change slide every 4 seconds

    return () => clearInterval(interval);
  }, [heroCarouselSlides.length]);

  const goToNextHorizontalSlide = () => {
    setCurrentHorizontalSlide((prev) => (prev + 1) % horizontalCarouselSlides.length);
  };

  const goToPreviousHorizontalSlide = () => {
    setCurrentHorizontalSlide((prev) => (prev - 1 + horizontalCarouselSlides.length) % horizontalCarouselSlides.length);
  };

  const goToHorizontalSlide = (index: number) => {
    setCurrentHorizontalSlide(index);
  };

  // Gérer le clic sur un bouton du carrousel (publicité ou slide statique)
  const handleCarouselButtonClick = async (slide: CarouselSlide) => {
    if (slide.isAd && slide.adId && slide.campaignId) {
      // C'est une publicité, tracker le clic
      try {
        const userId = user?.id ? parseInt(user.id) : undefined;
        const isValidClick = await adService.trackClick(slide.campaignId, slide.adId, userId);
        
        if (isValidClick && slide.buttonLink) {
          // Ouvrir l'URL cible dans un nouvel onglet
          window.open(slide.buttonLink, '_blank', 'noopener,noreferrer');
        } else {
          console.warn('Clic suspect détecté ou URL manquante');
        }
      } catch (error) {
        console.error('Erreur lors du tracking du clic publicitaire:', error);
        // En cas d'erreur, ouvrir quand même l'URL si disponible
        if (slide.buttonLink) {
          window.open(slide.buttonLink, '_blank', 'noopener,noreferrer');
        }
      }
    } else if (slide.buttonLink) {
      // Slide statique, navigation normale
      window.location.href = slide.buttonLink;
    }
  };

  const goToNextHeroSlide = () => {
    setCurrentHeroSlide((prev) => (prev + 1) % heroCarouselSlides.length);
  };

  const goToPreviousHeroSlide = () => {
    setCurrentHeroSlide((prev) => (prev - 1 + heroCarouselSlides.length) % heroCarouselSlides.length);
  };

  const goToHeroSlide = (index: number) => {
    setCurrentHeroSlide(index);
  };

  // Gérer le clic sur un slide du hero carousel (publicité ou slide statique)
  const handleHeroSlideClick = async (slide: HeroCarouselSlide) => {
    if (slide.isAd && slide.adId && slide.campaignId && slide.targetUrl) {
      // C'est une publicité, tracker le clic
      try {
        const userId = user?.id ? parseInt(user.id) : undefined;
        const isValidClick = await adService.trackClick(slide.campaignId, slide.adId, userId);
        
        if (isValidClick) {
          // Ouvrir l'URL cible dans un nouvel onglet
          window.open(slide.targetUrl, '_blank', 'noopener,noreferrer');
        } else {
          console.warn('Clic suspect détecté');
        }
      } catch (error) {
        console.error('Erreur lors du tracking du clic publicitaire:', error);
        // En cas d'erreur, ouvrir quand même l'URL
        if (slide.targetUrl) {
          window.open(slide.targetUrl, '_blank', 'noopener,noreferrer');
        }
      }
    }
    // Les slides statiques ne sont pas cliquables dans le hero carousel
  };

  // Générer les catégories dynamiquement basées sur les produits
  const categorySections = useMemo(() => {
    const categoryMap = new Map<string, Product[]>();

    // Grouper les produits par catégorie
    products.forEach(product => {
      if (product.category && product.category.trim() !== '') {
        if (!categoryMap.has(product.category)) {
          categoryMap.set(product.category, []);
        }
        categoryMap.get(product.category)!.push(product);
      }
    });

    // Créer les sections pour chaque catégorie qui a des produits et les trier par ordre alphabétique
    return Array.from(categoryMap.entries())
      .sort(([a], [b]) => a.localeCompare(b, 'fr'))
      .map(([categoryName, categoryProducts]) => {
      // Définir les couleurs et icônes pour chaque catégorie
      const categoryConfig = {
        'Électronique': { color: 'black', icon: '📱', bgColor: 'bg-gray-50' },
        'Mode': { color: 'gray', icon: '👗', bgColor: 'bg-white' },
        'Pâtisserie': { color: 'gray', icon: '🧁', bgColor: 'bg-gray-50' },
        'Électroménager': { color: 'gray', icon: '🏠', bgColor: 'bg-white' },
        'Sport': { color: 'gray', icon: '⚽', bgColor: 'bg-gray-50' },
        'Gaming': { color: 'gray', icon: '🎮', bgColor: 'bg-white' },
        'Beauté': { color: 'rose', icon: '💄', bgColor: 'bg-gray-50' },
        'Alimentation': { color: 'gray', icon: '🍎', bgColor: 'bg-white' },
        'Livres': { color: 'gray', icon: '📚', bgColor: 'bg-gray-50' },
        'Jouets': { color: 'gray', icon: '🧸', bgColor: 'bg-white' }
      };

      const config = categoryConfig[categoryName as keyof typeof categoryConfig] || { 
        color: 'gray', 
        icon: '📦', 
        bgColor: 'bg-gray-50' 
      };

      return {
        categoryName,
        products: categoryProducts,
        config
      };
    });
  }, [products]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section - Amazon Style */}
      <section className="bg-primary from-somba-primary to-somba-accent">
        <div className="container mx-auto px-4 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="text-white">
              <h1 className="text-4xl lg:text-2xl font-bold mb-6 leading-tight">
                Bienvenue sur <span className="text-somba-accent">SOMBANGO</span>
              </h1>
              <p className="text-2xl mb-8 text-white/90">
                Votre marketplace de confiance pour tous vos besoins quotidiens
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  size="lg" 
                  className="bg-white text-somba-primary hover:bg-gray-100 font-semibold"
                  onClick={onViewAllProducts}
                >
                  Commencer mes achats
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-white text-gray-800 hover:bg-white hover:text-somba-primary"
                  onClick={onNavigateToStores}
                >
                  Découvrir les boutiques
                </Button>
              </div>
            </div>
            <div className="relative">
              {/* Navigation Arrows */}
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-4 left-4 z-10 bg-white/20 hover:bg-white/30 text-white border-0"
                onClick={goToPreviousHeroSlide}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-4 right-4 z-10 bg-white/20 hover:bg-white/30 text-white border-0"
                onClick={goToNextHeroSlide}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>

              {/* Multi-items Carousel */}
              <div className="relative overflow-hidden rounded-2xl shadow-2xl">
                <div className="absolute inset-0 bg-gradient-to-r from-somba-accent/20 to-transparent rounded-2xl z-10"></div>
                <div className="relative h-96 lg:h-[28rem] xl:h-[32rem]">
                  <div 
                    className="flex transition-transform duration-1000 ease-in-out"
                    style={{ transform: `translateX(-${currentHeroSlide * 100}%)` }}
                  >
                    {heroCarouselSlides.length === 0 ? (
                      // Affichage de chargement
                      <div className="w-full flex-shrink-0 relative">
                        <div className="relative h-96 lg:h-[28rem] xl:h-[32rem] bg-gray-200 animate-pulse" />
                      </div>
                    ) : (
                      heroCarouselSlides.map((slide) => (
                        <div
                          key={slide.id}
                          className={`w-full flex-shrink-0 relative bg-gray-900 ${slide.isAd ? 'cursor-pointer' : ''}`}
                          onClick={() => slide.isAd && handleHeroSlideClick(slide)}
                        >
                          <ImageWithFallback
                            src={slide.src}
                            alt={slide.alt}
                            className="w-full h-full object-contain"
                          />
                          
                          {/* Content overlay */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent z-20"></div>
                          
                          {/* Badge pour les publicités */}
                          {slide.isAd && (
                            <div className="absolute top-4 right-4 z-30">
                              <span className="px-3 py-1 text-xs font-bold text-white rounded-full bg-blue-500">
                                PUBLICITÉ
                              </span>
                            </div>
                          )}
                          
                          {/* Content */}
                          <div className="absolute bottom-8 left-8 right-8 z-30 text-white">
                            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6">
                              <h3 className="text-2xl lg:text-3xl font-bold mb-3">{slide.title}</h3>
                              <p className="text-base lg:text-lg text-white/90">{slide.subtitle}</p>
                              {slide.isAd && (
                                <p className="text-sm text-white/70 mt-2">Cliquez pour en savoir plus</p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Slide Indicators */}
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2 z-10">
                {heroCarouselSlides.map((_, index) => (
                  <button
                    key={index}
                    className={`w-2 h-2 rounded-full transition-all duration-300 ${
                      index === currentHeroSlide 
                        ? 'bg-white w-8' 
                        : 'bg-white/50 hover:bg-white/70'
                    }`}
                    onClick={() => goToHeroSlide(index)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Horizontal Carousel Section - Amazon Style */}
      <section className="py-8 bg-white">
        <div className="container mx-auto px-4">
          <div className="relative">
            {/* Carousel Container */}
            <div className="relative overflow-hidden rounded-lg shadow-lg">
              <div className="flex transition-transform duration-1000 ease-in-out"
                   style={{ transform: `translateX(-${currentHorizontalSlide * 100}%)` }}>
                {horizontalCarouselSlides.length === 0 ? (
                  // Affichage de chargement
                  <div className="w-full flex-shrink-0 relative">
                    <div className="relative h-96 lg:h-[28rem] xl:h-[32rem] bg-gray-200 animate-pulse" />
                  </div>
                ) : (
                  horizontalCarouselSlides.map((slide) => (
                    <div key={slide.id} className="w-full flex-shrink-0 relative">
                      <div className="relative h-96 lg:h-[28rem] xl:h-[32rem] bg-gray-900">
                        <ImageWithFallback
                          src={slide.src}
                          alt={slide.alt}
                          className="w-full h-full object-cover object-center"
                        />
                        
                        {/* Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent" />
                        
                        {/* Content */}
                        <div className="absolute inset-0 flex items-center">
                          <div className="container mx-auto px-6">
                            <div className="max-w-2xl text-white">
                              {slide.badge && (
                                <div className="inline-block mb-4">
                                  <span className={`px-3 py-1 text-sm font-bold text-white rounded-full ${slide.badgeColor || 'bg-gray-500'}`}>
                                    {slide.badge}
                                  </span>
                                </div>
                              )}
                              
                              <h2 className="text-3xl lg:text-5xl font-bold mb-3">
                                {slide.title}
                              </h2>
                              
                              <h3 className="text-xl lg:text-2xl font-semibold mb-4 text-somba-accent">
                                {slide.subtitle}
                              </h3>
                              
                              <p className="text-lg mb-6 text-white/90">
                                {slide.description}
                              </p>
                              
                              <Button 
                                size="lg"
                                className="bg-somba-accent hover:bg-somba-accent/90 text-white font-semibold"
                                onClick={() => handleCarouselButtonClick(slide)}
                              >
                                {slide.buttonText}
                                <ArrowRight className="ml-2 h-5 w-5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Navigation Arrows */}
            <Button
              variant="ghost"
              size="lg"
              className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10 bg-white/20 hover:bg-white/30 text-white border-0 w-12 h-12"
              onClick={goToPreviousHorizontalSlide}
            >
              <ChevronLeft className="h-6 w-6" />
            </Button>
            
            <Button
              variant="ghost"
              size="lg"
              className="absolute right-4 top-1/2 transform -translate-y-1/2 z-10 bg-white/20 hover:bg-white/30 text-white border-0 w-12 h-12"
              onClick={goToNextHorizontalSlide}
            >
              <ChevronRight className="h-6 w-6" />
            </Button>

            {/* Slide Indicators */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-3 z-10">
              {horizontalCarouselSlides.map((_, index) => (
                <button
                  key={index}
                  className={`h-3 rounded-full transition-all duration-300 ${
                    index === currentHorizontalSlide 
                      ? 'bg-white w-10' 
                      : 'bg-white/50 hover:bg-white/70 w-3'
                  }`}
                  onClick={() => goToHorizontalSlide(index)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Quick Deals Section - Amazon Style */}
      <section className="py-8 bg-white border-b">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {deals.map((deal) => (
              <Card key={deal.id} className="group hover:shadow-lg transition-all duration-300 border-2 hover:border-somba-accent/50">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <ImageWithFallback
                        src={deal.image}
                        alt={deal.title}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <Badge className={`absolute -top-2 -right-2 text-xs px-2 py-1 ${deal.badgeColor} text-white`}>
                        {deal.badge}
                      </Badge>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-somba-primary text-lg">{deal.title}</h3>
                      <p className="text-somba-accent font-semibold">{deal.subtitle}</p>
                      <p className="text-gray-600 text-sm">{deal.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section - Amazon Style */}
      <section className="py-12 bg-white" aria-labelledby="categories-heading">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 id="categories-heading" className="text-2xl font-bold text-somba-primary">
              Shop par catégorie
            </h2>
            <Button 
              variant="ghost" 
              className="text-somba-accent hover:text-somba-primary"
              onClick={onViewAllProducts}
              aria-label="Voir toutes les catégories"
            >
              Voir tout <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
          
          <div className="grid grid-cols-3 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((category) => {
              const productCount = categoryCounts[category.name] || 0;
              const displayCount = productCount > 0 
                ? `${productCount.toLocaleString('fr-FR')}+` 
                : '0';
              
              return (
                <Card 
                  key={category.name} 
                  className="group cursor-pointer hover:shadow-md transition-all duration-300 border hover:border-somba-accent/50 overflow-hidden"
                  onClick={() => onCategoryClick(category.name)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Voir les produits de la catégorie ${category.name}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onCategoryClick(category.name);
                    }
                  }}
                >
                  <div className="relative w-full h-32 overflow-hidden">
                    <ImageWithFallback
                      src={category.image}
                      alt={`Image de la catégorie ${category.name}`}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <CardContent className="p-4 text-center">
                    <h3 className="font-semibold text-somba-primary text-sm group-hover:text-somba-accent">
                      {category.name}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">{displayCount} articles</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Today's Deals Section - Amazon Style */}
      <section className="py-12 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <Zap className="h-6 w-6 text-red-500" />
              <h2 className="text-2xl font-bold text-somba-primary">Offres du jour</h2>
              <Badge className="bg-red-500 text-white">LIMITÉ</Badge>
            </div>
            <Button 
              variant="ghost" 
              className="text-somba-accent hover:text-white"
              onClick={() => window.location.href = "/promotions"}
            >
              Voir toutes les offres{" "}
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredDeals.length === 0 ? (
              <div className="col-span-4 text-center py-12">
                <p className="text-gray-500">
                  {products.length === 0 
                    ? "Chargement des offres du jour..." 
                    : "Aucune promotion disponible pour le moment. Revenez bientôt pour découvrir nos offres !"}
                </p>
              </div>
            ) : (
              featuredDeals.map((product) => (
              <Card 
                key={product.id} 
                className="group hover:shadow-lg transition-all duration-300 border-2 hover:border-red-200 cursor-pointer"
                onClick={() => onProductClick(product)}
              >
                <CardContent className="p-4">
                  <div className="relative mb-4">
                    <ImageWithFallback
                      src={product.image}
                      alt={product.name}
                      className="w-full h-48 object-cover rounded-lg"
                    />
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="absolute top-2 right-2 bg-white/80 hover:bg-white"
                      onClick={(e) => e.stopPropagation()}
                    >
                    
                    </Button>
                  </div>
                  <h3 className="font-semibold text-somba-primary text-sm mb-2 line-clamp-2">
                    {product.name}
                  </h3>
                  <div className="flex items-center gap-2 mb-2">
                    {product.rating !== undefined && product.rating !== null && product.rating > 0 ? (
                      <>
                        <div className="flex text-yellow-400">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${
                                i < Math.floor(typeof product.rating === 'number' ? product.rating : (parseFloat(product.rating || '0') || 0))
                                  ? 'fill-current'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-gray-600 font-medium">{typeof product.rating === 'number' ? product.rating.toFixed(1) : (parseFloat(product.rating || '0') || 0).toFixed(1)}</span>
                        <span className="text-xs text-gray-500">({product.reviews || 0})</span>
                      </>
                    ) : (
                      <span className="text-xs text-gray-500 italic">Pas encore noté</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mb-3">
                    {(() => {
                      const priceInfo = getPromotionalPriceInfo(product);
                      if (priceInfo.hasPromotion && priceInfo.promotionalPrice !== null && priceInfo.originalPrice !== null) {
                        return (
                          <>
                            <span className="font-bold text-red-600">
                              {typeof priceInfo.promotionalPrice === 'number' 
                                ? priceInfo.promotionalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                                : priceInfo.promotionalPrice}
                            </span>
                            <Badge className="bg-red-500 text-white text-xs px-1.5 py-0.5">
                              PROMO
                            </Badge>
                            <span className="text-sm text-gray-500 line-through">
                              {typeof priceInfo.originalPrice === 'number' 
                                ? priceInfo.originalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                                : priceInfo.originalPrice}
                            </span>
                          </>
                        );
                      } else {
                        return (
                          <>
                            <span className="font-bold text-red-500">
                              {typeof product.price === 'number' ? product.price.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) : product.price}
                            </span>
                            {product.originalPrice && (
                              <span className="text-sm text-gray-500 line-through">
                                {typeof product.originalPrice === 'number' ? product.originalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) : product.originalPrice}
                              </span>
                            )}
                          </>
                        );
                      }
                    })()}
                  </div>
                  <Button 
                    className="w-full bg-somba-accent hover:bg-somba-accent/90 text-white font-medium"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onProductClick(product);
                    }}
                  >
                    Acheter maintenant
                  </Button>
                </CardContent>
              </Card>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Vertical Slider Section - Amazon Style */}
      <section className="py-12 bg-teal-700 text-white shadow-lg">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-white">Publicités spéciales</h2>
          </div>
          
          <div className="max-w-4xl mx-auto">
            <VerticalSlider className="w-full" />
          </div>
        </div>
      </section>

      {/* Recommended for You */}
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-somba-primary">Recommandés pour vous</h2>
            <Button 
              variant="ghost" 
              className="text-somba-accent hover:text-somba-primary"
              onClick={handleRefreshRecommended}
            >
              Rafraîchir{" "}
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.filter(product => !hasPromotionalPrice(product)).slice(0, 4).map((product) => (
              <Card 
                key={product.id} 
                className="group hover:shadow-lg transition-all duration-300 border hover:border-somba-accent/50 cursor-pointer"
                onClick={() => onProductClick(product)}
              >
                <CardContent className="p-4">
                  <div className="relative mb-4">
                    <ImageWithFallback
                      src={product.image}
                      alt={product.name}
                      className="w-full h-48 object-cover rounded-lg"
                    />
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="absolute top-2 right-2 bg-white/80 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                  <h3 className="font-semibold text-somba-primary text-sm mb-2 line-clamp-2">
                    {product.name}
                  </h3>
                  <div className="flex items-center gap-2 mb-2">
                    {product.rating && product.rating > 0 ? (
                      <>
                        <div className="flex text-yellow-400">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${
                                i < Math.floor(typeof product.rating === 'number' ? product.rating : (parseFloat(product.rating || '0') || 0))
                                  ? 'fill-current'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-gray-600 font-medium">{typeof product.rating === 'number' ? product.rating.toFixed(1) : (parseFloat(product.rating || '0') || 0).toFixed(1)}</span>
                        <span className="text-xs text-gray-500">({product.reviews || 0})</span>
                      </>
                    ) : (
                      <span className="text-xs text-gray-500 italic">Pas encore noté</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    {(() => {
                      const priceInfo = getPromotionalPriceInfo(product);
                      if (priceInfo.hasPromotion && priceInfo.promotionalPrice !== null && priceInfo.originalPrice !== null) {
                        return (
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-red-600">
                                {typeof priceInfo.promotionalPrice === 'number' 
                                  ? priceInfo.promotionalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                                  : priceInfo.promotionalPrice}
                              </span>
                              <Badge className="bg-red-500 text-white text-xs px-1 py-0">
                                PROMO
                              </Badge>
                            </div>
                            <span className="text-xs text-gray-500 line-through">
                              {typeof priceInfo.originalPrice === 'number' 
                                ? priceInfo.originalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                                : priceInfo.originalPrice}
                            </span>
                          </div>
                        );
                      } else {
                        return (
                          <span className="font-bold text-somba-primary">
                            {typeof product.price === 'number' ? product.price.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) : product.price}
                          </span>
                        );
                      }
                    })()}
                    <Badge variant="outline" className="text-xs">{product.boutique}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Shops */}
      <FeaturedShops 
        limit={6} 
        onViewAll={onNavigateToStores}
      />



      {/* Dynamic Category Sections */}
      {categorySections.map(({ categoryName, products: categoryProducts, config }) => (
        <section key={categoryName} className={`py-12 ${config.bgColor}`}>
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 bg-${config.color}-500 rounded-lg flex items-center justify-center`}>
                  <span className="text-white font-bold text-sm">{config.icon}</span>
                </div>
                <h2 className="text-2xl font-bold text-somba-primary">{categoryName}</h2>
                <Badge variant="outline" className={`text-xs border-${config.color}-300 text-${config.color}-600`}>
                  {categoryProducts.length} articles
                </Badge>
              </div>
              <Button 
                className={`bg-${config.color}-500 hover:bg-${config.color}-600 text-white`}
                onClick={() => onCategoryClick(categoryName)}
              >
                Voir tout <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {categoryProducts.slice(0, 6).map((product, index) => (
                <Card 
                  key={product.id} 
                  className={`group hover:shadow-lg transition-all duration-300 border hover:border-${config.color}-200 cursor-pointer`}
                  onClick={() => onProductClick(product)}
                >
                  <CardContent className="p-3" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <div className={`relative mb-3 overflow-hidden rounded-lg bg-gradient-to-br from-${config.color}-50 to-${config.color}-100`} style={{ aspectRatio: '1 / 1' }}>
                      <div className={`absolute -top-1 -left-1 bg-${config.color}-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold z-10 shadow-lg`}>
                        #{index + 1}
                      </div>
                      <ImageWithFallback
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-300 ease-out"
                      />
                      {/* Overlay subtil au hover */}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-all duration-300 rounded-lg"></div>
                      {/* Bordure colorée au hover */}
                      <div className={`absolute inset-0 rounded-lg border-2 border-transparent group-hover:border-${config.color}-300/30 transition-all duration-300`}></div>
                    </div>
                    
                    {/* Informations du produit - toujours en bas */}
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', flexGrow: 1 }}>
                      <h3 className="font-semibold text-somba-primary text-sm mb-2 line-clamp-2">
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-2 mb-2">
                        {product.rating !== undefined && product.rating !== null && product.rating > 0 ? (
                          <>
                            <div className="flex text-yellow-400">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-3 w-3 ${i < Math.floor(typeof product.rating === 'number' ? product.rating : (parseFloat(product.rating || '0') || 0)) ? 'fill-current' : 'text-gray-300'}`}
                                />
                              ))}
                            </div>
                            <span className="text-xs text-gray-600 font-medium">{typeof product.rating === 'number' ? product.rating.toFixed(1) : (parseFloat(product.rating || '0') || 0).toFixed(1)}</span>
                            <span className="text-xs text-gray-500">({product.reviews || 0})</span>
                          </>
                        ) : (
                          <span className="text-xs text-gray-500 italic">Pas encore noté</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        {(() => {
                          const priceInfo = getPromotionalPriceInfo(product);
                          if (priceInfo.hasPromotion && priceInfo.promotionalPrice !== null && priceInfo.originalPrice !== null) {
                            return (
                              <div className="flex flex-col">
                                <div className="flex items-center gap-1">
                                  <span className="font-bold text-red-600">
                                    {typeof priceInfo.promotionalPrice === 'number' 
                                      ? priceInfo.promotionalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                                      : priceInfo.promotionalPrice}
                                  </span>
                                  <Badge className="bg-red-500 text-white text-xs px-1 py-0">
                                    PROMO
                                  </Badge>
                                </div>
                                <span className="text-xs text-gray-500 line-through">
                                  {typeof priceInfo.originalPrice === 'number' 
                                    ? priceInfo.originalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                                    : priceInfo.originalPrice}
                                </span>
                              </div>
                            );
                          } else {
                            return (
                              <span className="font-bold text-somba-primary">
                                {typeof product.price === 'number' ? product.price.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) : product.price}
                              </span>
                            );
                          }
                        })()}
                        <Badge variant="outline" className={`text-xs border-${config.color}-300 text-${config.color}-600`}>
                          {categoryName}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* Footer CTA */}
      <section className="py-16 bg-somba-primary">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Prêt à commencer vos achats ?
          </h2>
          <p className="text-white/90 mb-8 max-w-2xl mx-auto">
            Découvrez des milliers de produits de qualité à des prix imbattables
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              className="bg-somba-accent hover:bg-somba-accent/90 text-white"
              onClick={onViewAllProducts}
            >
              Explorer le catalogue
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="border-white text-somba-primary hover:bg-white hover:text-somba-primary"
              onClick={onNavigateToStores}
            >
              Découvrir les boutiques
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}