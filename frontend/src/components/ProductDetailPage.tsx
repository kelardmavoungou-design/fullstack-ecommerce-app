import React, { useState, useEffect } from "react";
import { ArrowLeft, Star, Heart, Share2, ShoppingCart, Shield, Truck, RotateCcw, MessageCircle, Plus, Minus, Store, Loader2, AlertCircle, CheckCircle, ShoppingBag, CreditCard } from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Card, CardContent } from "./ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Textarea } from "./ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { CartDrawer } from "./CartDrawer";
import { useCart } from "./CartContext";
import { useAuth } from "./AuthContext";
import { toast } from 'sonner';
import productService from '../services/productService';
import cartService from '../services/cartService';
import wishlistService from '../services/wishlistService';
import { Product, Review, getImageUrl } from '../services/api';

interface ProductDetailPageProps {
  productId: string;
  onBack: () => void;
  onProductClick: (product: any) => void;
  onNavigateToCheckout?: () => void;
  onNavigateToLogin?: () => void;
  onNavigateToRegister?: () => void;
}

export function ProductDetailPage({
  productId,
  onBack,
  onProductClick,
  onNavigateToCheckout,
  onNavigateToLogin,
  onNavigateToRegister
}: ProductDetailPageProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  // Review interaction states
  const [reviewInteractions, setReviewInteractions] = useState<{[reviewId: number]: {helpful: boolean, reported: boolean}}>({});
  const [showReplyDialog, setShowReplyDialog] = useState(false);
  const [replyingToReview, setReplyingToReview] = useState<Review | null>(null);
  const [replyComment, setReplyComment] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportingReview, setReportingReview] = useState<Review | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  const { addToCart, items, refreshCart } = useCart();
  const { isAuthenticated, user } = useAuth();


  // Vérifier si l'utilisateur est un vendeur
  const isSeller = user?.role === 'seller';
  const canPurchase = isAuthenticated && !isSeller;

  // Fonction utilitaire pour formater le prix
  const formatPrice = (price: any): string => {
    if (price === undefined || price === null) return 'Prix non disponible';
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    if (isNaN(numPrice)) return 'Prix non disponible';
    return numPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
  };

  // Recharger le panier au montage pour avoir les données à jour après actualisation
  useEffect(() => {
    if (isAuthenticated) {
      refreshCart();
    }
  }, [isAuthenticated, refreshCart]);

  // Charger les données du produit
  useEffect(() => {
    const loadProductData = async () => {
      let productCategory: string | undefined;
      try {
        setLoading(true);
        setError(null);

        console.log('🔎 ProductDetailPage: Chargement du produit ID:', productId);

        // Charger les détails du produit
        const productResponse = await productService.getProductById(productId);
        console.log('🔎 ProductDetailPage: Réponse API produit:', productResponse);

        if (productResponse.success && productResponse.data) {
          console.log('🔎 ProductDetailPage: Données du produit:', productResponse.data);
          // Handle both direct product object and wrapped {product: ...} format
          const productData = (productResponse.data as any).product || productResponse.data;
          productCategory = productData.category;

          // S'assurer que le stock est correctement défini
          if (productData.stock === undefined || productData.stock === null) {
            console.warn('⚠️ ProductDetailPage: Stock manquant dans les données du produit:', productData);
            productData.stock = 0;
          } else {
            console.log('✅ ProductDetailPage: Stock du produit chargé:', productData.stock);
          }

          // S'assurer que la note est 0 par défaut si absente ou si valeur par défaut du backend (4.5) sans avis réels
          if (productData.rating === undefined || productData.rating === null) {
            productData.rating = 0;
          } else if (productData.rating === 4.5 && (!productData.reviews_count || productData.reviews_count === 0)) {
            // Si la note est 4.5 (valeur par défaut du backend) mais qu'il n'y a pas d'avis, mettre à 0
            productData.rating = 0;
          }

          // Image is already processed by backend, no need to convert again
          // if (productData.image) {
          //   productData.image = getImageUrl(productData.image);
          // }

          setProduct(productData);

          // Vérifier si le produit est dans les favoris (seulement si l'utilisateur est connecté)
          if (isAuthenticated && productData.id) {
            try {
              const wishlistCheck = await wishlistService.isInWishlist(productData.id);
              if (wishlistCheck.success && wishlistCheck.data) {
                setIsFavorite(wishlistCheck.data.inWishlist);
              }
            } catch (err) {
              console.error('Erreur lors de la vérification des favoris:', err);
              // Ne pas afficher d'erreur, juste laisser isFavorite à false par défaut
            }
          }
        } else {
          setError(productResponse.error || 'Produit non trouvé');
          return;
        }

        // Charger les avis
        const reviewsResponse = await productService.getProductReviews(productId, 1, 5);
        console.log('🔎 Reviews response:', reviewsResponse);
        if (reviewsResponse.success && reviewsResponse.data) {
          console.log('🔎 Reviews data:', reviewsResponse.data);
          console.log('🔎 Reviews array:', reviewsResponse.data.reviews);
          setReviews(reviewsResponse.data.reviews);
        } else {
          console.log('🔎 No reviews data');
        }

        // Charger les produits similaires (même catégorie)
        if (productCategory) {
          const relatedResponse = await productService.getProductsByCategory(productCategory, { limit: 4 });
          if (relatedResponse.success && relatedResponse.data) {
            const relatedProductsWithImages = relatedResponse.data.products
              .filter(p => p.id !== parseInt(productId))
              .map(p => ({
                ...p,
                image: p.image || undefined
              })).filter(p => p.image);
            setRelatedProducts(relatedProductsWithImages);
          }
        }

      } catch (err) {
        console.error('Erreur lors du chargement du produit:', err);
        setError('Erreur lors du chargement du produit');
      } finally {
        setLoading(false);
      }
    };

    if (productId) {
      loadProductData();
    }
  }, [productId, isAuthenticated]);

  const handleAddToCart = async () => {
    if (!product || isAddingToCart) return;

    // Vérifier si l'utilisateur est un vendeur (les vendeurs ne peuvent pas acheter)
    if (isSeller) {
      toast.info("Mode vendeur", {
        description: "Vous êtes en mode vendeur. Utilisez un compte acheteur pour faire des achats.",
        duration: 3000,
      });
      return;
    }

    // Validation des options requises
    if (product.stock <= 0) {
      toast.error("Produit en rupture de stock", {
        description: "Ce produit n'est plus disponible",
        duration: 3000,
      });
      return;
    }

    // Recharger le panier depuis l'API pour avoir les quantités à jour
    // (en cas d'actualisation de page ou de changement depuis un autre onglet)
    let currentCartItems = items;
    if (isAuthenticated) {
      try {
        // Récupérer directement le panier depuis l'API pour avoir les données les plus récentes
        const cartResponse = await cartService.getCart();
        if (cartResponse.success && cartResponse.data) {
          // Convertir les items de l'API au format CartItem
          currentCartItems = cartResponse.data.items.map((apiItem: any) => ({
            id: apiItem.id || apiItem.product_id, // ID du cart_item
            productId: apiItem.product_id || undefined, // ID du produit pour identifier les produits identiques
            name: apiItem.name,
            price: typeof apiItem.price === 'number' ? apiItem.price.toString() : apiItem.price,
            image: apiItem.image || '',
            boutique: apiItem.shop_name || '',
            quantity: apiItem.quantity,
            unitPrice: typeof apiItem.price === 'number' ? apiItem.price : parseFloat(apiItem.price),
            stock: apiItem.stock || 0,
            selectedSize: undefined,
            selectedColor: undefined
          }));
          console.log('✅ Panier rechargé depuis l\'API:', currentCartItems);
        }
      } catch (error) {
        console.error('Erreur lors du rechargement du panier:', error);
        // Continuer avec les items actuels en cas d'erreur
      }
    }

    // Vérifier le stock disponible par rapport à ce qui est déjà dans le panier
    // Chercher par productId si disponible, sinon par id
    const existingItem = currentCartItems.find(item => 
      (item.productId && item.productId === product.id) || 
      (!item.productId && item.id === product.id)
    );
    const quantityToAdd = quantity || 1;
    const currentQuantityInCart = existingItem ? existingItem.quantity : 0;
    const totalQuantityAfterAdd = currentQuantityInCart + quantityToAdd;

    console.log('📦 Vérification stock:', {
      productId: product.id,
      productStock: product.stock,
      currentQuantityInCart,
      quantityToAdd,
      totalQuantityAfterAdd,
      itemsInCart: currentCartItems.length,
      allItems: currentCartItems.map(i => ({ id: i.id, qty: i.quantity }))
    });

    if (totalQuantityAfterAdd > product.stock) {
      const maxCanAdd = product.stock - currentQuantityInCart;
      if (maxCanAdd <= 0) {
        toast.warning("Stock limité", {
          description: `Vous avez déjà ${currentQuantityInCart} unité(s) dans le panier. Maximum ${product.stock} unité(s) disponible(s).`,
          duration: 4000,
        });
        return;
      } else {
        toast.warning("Stock limité", {
          description: `Vous pouvez ajouter maximum ${maxCanAdd} unité(s) supplémentaire(s). ${currentQuantityInCart} déjà dans le panier sur ${product.stock} disponibles.`,
          duration: 4000,
        });
        // Ajuster la quantité à ce qui peut être ajouté
        const adjustedQuantity = maxCanAdd;
        setIsAddingToCart(true);
        try {
          // ✅ Déterminer le prix promotionnel si disponible
          // PRIORITÉ 1: Lire depuis product.promotionalPrice (champ direct)
          let priceToUse = product.price;
          const directPromotionalPrice = (product as any).promotionalPrice;
          
          if (directPromotionalPrice) {
            const promoPrice = parseFloat(String(directPromotionalPrice));
            const normalPrice = parseFloat(String(product.price));
            if (!isNaN(promoPrice) && promoPrice > 0 && promoPrice < normalPrice) {
              priceToUse = promoPrice;
            }
          } else {
            // PRIORITÉ 2: Fallback sur variants.promotionalPrice (compatibilité)
            let variants: any = {};
            if (product.variants) {
              if (typeof product.variants === 'string') {
                try {
                  variants = JSON.parse(product.variants);
                } catch {
                  variants = {};
                }
              } else {
                variants = product.variants;
              }
            }
            if (variants.promotionalPrice) {
              const promoPrice = parseFloat(String(variants.promotionalPrice));
              const normalPrice = parseFloat(String(product.price));
              if (!isNaN(promoPrice) && promoPrice > 0 && promoPrice < normalPrice) {
                priceToUse = promoPrice;
              }
            }
          }

          const productWithOptions = {
            ...product,
            price: priceToUse, // Utiliser le prix promotionnel si disponible
            selectedSize,
            selectedColor,
            quantity: adjustedQuantity
          };
          await addToCart(productWithOptions);
        } catch (error) {
          console.error('Erreur lors de l\'ajout au panier:', error);
          toast.error("Erreur lors de l'ajout au panier", {
            description: "Veuillez réessayer",
            duration: 3000,
          });
        } finally {
          setIsAddingToCart(false);
        }
        return;
      }
    }

    setIsAddingToCart(true);

    // ✅ Déterminer le prix à utiliser : promotionnel si disponible, sinon prix normal
    // PRIORITÉ 1: Lire depuis product.promotionalPrice (champ direct)
    let priceToUse = product.price;
    const directPromotionalPrice = (product as any).promotionalPrice;
    
    if (directPromotionalPrice) {
      const promoPrice = parseFloat(String(directPromotionalPrice));
      const normalPrice = parseFloat(String(product.price));
      if (!isNaN(promoPrice) && promoPrice > 0 && promoPrice < normalPrice) {
        priceToUse = promoPrice;
        console.log(`💰 Utilisation du prix promotionnel direct pour le panier: ${promoPrice} (au lieu de ${normalPrice})`);
      }
    } else {
      // PRIORITÉ 2: Fallback sur variants.promotionalPrice (compatibilité)
      let variants: any = {};
      if (product.variants) {
        if (typeof product.variants === 'string') {
          try {
            variants = JSON.parse(product.variants);
          } catch {
            variants = {};
          }
        } else {
          variants = product.variants;
        }
      }
      
      // Utiliser le prix promotionnel si disponible et valide
      if (variants.promotionalPrice) {
        const promoPrice = parseFloat(String(variants.promotionalPrice));
        const normalPrice = parseFloat(String(product.price));
        if (!isNaN(promoPrice) && promoPrice > 0 && promoPrice < normalPrice) {
          priceToUse = promoPrice;
          console.log(`💰 Utilisation du prix promotionnel (variants) pour le panier: ${promoPrice} (au lieu de ${normalPrice})`);
        }
      }
    }

    // Créer un produit temporaire avec les options sélectionnées pour l'ajout au panier
    // S'assurer que le stock est inclus explicitement
    const productWithOptions = {
      ...product,
      price: priceToUse, // Utiliser le prix promotionnel si disponible
      selectedSize,
      selectedColor,
      quantity, // Ajouter la quantité sélectionnée
      stock: product.stock !== undefined && product.stock !== null ? product.stock : 0 // S'assurer que le stock est présent
    };

    try {
      // Ajouter au panier avec la quantité sélectionnée en une seule fois
      await addToCart(productWithOptions);

      // Le toast est déjà géré par le CartContext avec les détails appropriés
    } catch (error) {
      console.error('Erreur lors de l\'ajout au panier:', error);
      toast.error("Erreur lors de l'ajout au panier", {
        description: "Veuillez réessayer",
        duration: 3000,
      });
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = () => {
    if (!isAuthenticated) {
      toast.info("Veuillez vous inscrire pour finaliser votre commande");
      if (onNavigateToRegister) {
        onNavigateToRegister();
      } else if (onNavigateToLogin) {
        // Fallback to login if register navigation is not provided
        onNavigateToLogin();
      }
    } else {
      if (onNavigateToCheckout) {
        onNavigateToCheckout();
      }
    }
  };

  const handleToggleFavorite = async () => {
    if (!product || !isAuthenticated) {
      toast.info("Veuillez vous connecter pour ajouter des favoris", {
        description: "Créez un compte pour sauvegarder vos produits favoris",
        duration: 3000,
      });
      if (onNavigateToLogin) {
        onNavigateToLogin();
      }
      return;
    }

    try {
      if (isFavorite) {
        // Retirer des favoris
        const response = await wishlistService.removeFromWishlist(product.id);
        if (response.success) {
          setIsFavorite(false);
          toast.success(`${product.name} retiré des favoris`, {
            duration: 2000,
          });
        } else {
          toast.error(response.error || "Erreur lors de la suppression du favori");
        }
      } else {
        // Ajouter aux favoris
        const response = await wishlistService.addToWishlist(product.id);
        if (response.success) {
          setIsFavorite(true);
          toast.success(`${product.name} ajouté aux favoris`, {
            description: "Retrouvez ce produit dans votre dashboard",
            duration: 2000,
          });
        } else {
          toast.error(response.error || "Erreur lors de l'ajout aux favoris");
        }
      }
    } catch (error) {
      console.error('Erreur lors de la gestion des favoris:', error);
      toast.error("Erreur lors de la gestion des favoris");
    }
  };

  const handleShare = () => {
    if (!product) return;

    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: `Découvrez ${product.name} chez ${product.shop_name} sur SOMBA`,
        url: window.location.href,
      });
    } else {
      // Fallback pour copier l'URL
      navigator.clipboard.writeText(window.location.href);
      toast.success("Lien copié dans le presse-papier", {
        description: "Vous pouvez maintenant partager ce produit",
        duration: 2000,
      });
    }
  };

  const handleSubmitReview = async () => {
    if (!product || !isAuthenticated) return;

    if (reviewRating < 1 || reviewRating > 5) {
      toast.error("Veuillez sélectionner une note valide");
      return;
    }

    // Le commentaire est maintenant optionnel
    setSubmittingReview(true);
    try {
      const response = await productService.addProductReview(product.id.toString(), {
        rating: reviewRating,
        comment: reviewComment.trim() || undefined // Commentaire optionnel
      });

      toast.success("Avis ajouté avec succès", {
        description: "Merci pour votre retour !",
        duration: 3000,
      });

      // Refresh reviews
      const reviewsResponse = await productService.getProductReviews(product.id.toString(), 1, 5);
      console.log('🔎 After adding review - response:', reviewsResponse);
      if (reviewsResponse.success && reviewsResponse.data) {
        console.log('🔎 After adding review - reviews:', reviewsResponse.data.reviews);
        setReviews(reviewsResponse.data.reviews);
      }

      // Reset form
      setReviewRating(5);
      setReviewComment("");
      setShowReviewDialog(false);
    } catch (error) {
      console.error('Error submitting review:', error);
      toast.error("Erreur lors de l'ajout de l'avis");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleMarkHelpful = async (reviewId: number) => {
    if (!isAuthenticated) {
      toast.info("Connexion requise", {
        description: "Veuillez vous connecter pour marquer un avis comme utile",
        duration: 3000,
      });
      if (onNavigateToLogin) onNavigateToLogin();
      return;
    }

    // Check if already marked as helpful
    if (reviewInteractions[reviewId]?.helpful) {
      toast.info("Vous avez déjà marqué cet avis comme utile");
      return;
    }

    try {
      const response = await productService.markReviewHelpful(reviewId);
      if (response.success) {
        setReviewInteractions(prev => ({
          ...prev,
          [reviewId]: { ...prev[reviewId], helpful: true }
        }));
        toast.success("Avis marqué comme utile", {
          description: "Merci pour votre retour !",
          duration: 2000,
        });
      } else {
        toast.error(response.error || "Erreur lors du marquage");
      }
    } catch (error) {
      console.error('Error marking review as helpful:', error);
      toast.error("Erreur lors du marquage de l'avis");
    }
  };

  const handleReplyToReview = async () => {
    if (!replyingToReview || !isAuthenticated) return;

    if (!replyComment.trim()) {
      toast.error("Veuillez écrire une réponse");
      return;
    }

    setSubmittingReply(true);
    try {
      const response = await productService.replyToReview(replyingToReview.id, {
        comment: replyComment.trim()
      });

      if (response.success) {
        toast.success("Réponse envoyée avec succès", {
          description: "Votre réponse a été publiée",
          duration: 3000,
        });

        // Refresh reviews to show the new reply
        const reviewsResponse = await productService.getProductReviews(product!.id.toString(), 1, 5);
        if (reviewsResponse.success && reviewsResponse.data) {
          setReviews(reviewsResponse.data.reviews);
        }

        // Reset form
        setReplyComment("");
        setReplyingToReview(null);
        setShowReplyDialog(false);
      } else {
        toast.error(response.error || "Erreur lors de l'envoi de la réponse");
      }
    } catch (error) {
      console.error('Error submitting reply:', error);
      toast.error("Erreur lors de l'envoi de la réponse");
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleReportReview = async () => {
    if (!reportingReview || !isAuthenticated) return;

    if (!reportReason.trim()) {
      toast.error("Veuillez indiquer la raison du signalement");
      return;
    }

    setSubmittingReport(true);
    try {
      const response = await productService.reportReview(reportingReview.id, {
        reason: reportReason.trim()
      });

      if (response.success) {
        setReviewInteractions(prev => ({
          ...prev,
          [reportingReview.id]: { ...prev[reportingReview.id], reported: true }
        }));
        toast.success("Avis signalé", {
          description: "Nous examinerons votre signalement",
          duration: 3000,
        });

        // Reset form
        setReportReason("");
        setReportingReview(null);
        setShowReportDialog(false);
      } else {
        toast.error(response.error || "Erreur lors du signalement");
      }
    } catch (error) {
      console.error('Error reporting review:', error);
      toast.error("Erreur lors du signalement de l'avis");
    } finally {
      setSubmittingReport(false);
    }
  };

  // État de chargement
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Chargement du produit...</p>
        </div>
      </div>
    );
  }

  // État d'erreur
  if (error || !product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Erreur de chargement</h2>
          <p className="text-gray-600 mb-4">{error || 'Produit non trouvé'}</p>
          <Button onClick={onBack} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour aux produits
          </Button>
        </div>
      </div>
    );
  }

  // Vérification supplémentaire des données essentielles
  console.log('🔎 ProductDetailPage: Vérification des données complètes:', {
    name: product.name,
    nameType: typeof product.name,
    price: product.price,
    priceType: typeof product.price,
    hasName: !!product.name,
    hasPrice: product.price !== undefined && product.price !== null,
    fullProduct: product
  });

  // Vérification plus permissive - seulement si vraiment critique
  if (!product.name || product.name.trim() === '') {
    console.error('🔎 ProductDetailPage: Nom du produit manquant:', product);
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Données incomplètes</h2>
          <p className="text-gray-600 mb-4">Le nom du produit est manquant.</p>
          <Button onClick={onBack} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour aux produits
          </Button>
        </div>
      </div>
    );
  }

  // Supporte à la fois [{ color, image }] et ["img1.jpg", ...]
  const colorImageVariants = (() => {
    let variants = [];
    if (product.images) {
      try {
        const parsed = typeof product.images === 'string' ? JSON.parse(product.images) : product.images;
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (parsed[0].color && parsed[0].image) {
            // Nouveau format [{ color, image }]
            variants = parsed;
          } else if (typeof parsed[0] === 'string') {
            // Ancien format ["img1.jpg", ...]
            variants = parsed.map((img, idx) => ({ color: `Couleur ${idx + 1}`, image: img }));
          }
        }
      } catch {
        // fallback: do nothing
      }
    }
    return variants;
  })();

  // Fonction pour obtenir la couleur CSS d'un nom de couleur
  const getColorValue = (colorName: string): string => {
    const colorMap: { [key: string]: string } = {
      'Rouge': '#dc2626',
      'Bleu': '#2563eb',
      'Noir': '#000000',
      'Blanc': '#ffffff',
      'Vert': '#16a34a',
      'Gris': '#6b7280',
      'Jaune': '#eab308',
      'Rose': '#ec4899',
      'Violet': '#9333ea',
      'Orange': '#ea580c',
      'Marron': '#92400e',
      'Beige': '#d4a574'
    };
    return colorMap[colorName] || '#6b7280'; // Gris par défaut
  };

  // Pour la galerie principale, on prend l'image de la couleur sélectionnée ou toutes les images disponibles
  const productImages = (() => {
    // Récupérer toutes les images disponibles (principale + supplémentaires)
    let allImages = [];

    // Image principale
    if (product.image) {
      allImages.push(product.image);
    }

    // Images supplémentaires depuis le champ additionalImages
    if (product.additionalImages && Array.isArray(product.additionalImages)) {
      product.additionalImages.forEach(img => {
        if (img && typeof img === 'string' && !allImages.includes(img)) {
          allImages.push(img);
        }
      });
    }

    // Log pour debug
    console.log('Images disponibles:', {
      mainImage: product.image,
      additionalImages: product.additionalImages,
      allImages: allImages
    });

        // Images supplémentaires depuis le champ images (ancien format)
        if (product.images) {
          try {
            const parsedImages = typeof product.images === 'string' ? JSON.parse(product.images) : product.images;
            if (Array.isArray(parsedImages)) {
              parsedImages.forEach(img => {
                if (img && typeof img === 'string' && !allImages.includes(img)) {
                  allImages.push(img);
                }
              });
            }
          } catch (e) {
            console.error('Erreur parsing images:', e);
          }
        }

        // Images depuis les variants
        if (product.variants && typeof product.variants === 'object') {
          const variantsData = product.variants;
          if (variantsData.images && Array.isArray(variantsData.images)) {
            variantsData.images.forEach((img: any) => {
              if (img && typeof img === 'string' && !allImages.includes(img)) {
                allImages.push(img);
              }
            });
          }
        }

        return allImages.length > 0 ? allImages : [];
      })();

  // Pour la sélection de variantes de couleur
  const additionalProductImages = colorImageVariants.length > 0
    ? colorImageVariants.map((variant, idx) => ({
        id: `color-variant-${idx}`,
        src: variant.image,
        color: variant.color,
        colorValue: getColorValue(variant.color)
      })).filter(item => item.src)
    : [];

  // Debug: Afficher les données du produit
  console.log('🔎 ProductDetailPage: Produit rendu:', product);

  return (
    <div className="min-h-screen bg-white">
      {/* Header professionnel */}
      <header className="sticky top-0 bg-white border-b border-gray-200 z-50 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={onBack}
              className="text-gray-700 hover:bg-somba-primary font-medium px-4 py-2 transition-all duration-200"
            >
              <ArrowLeft className="h-5 w-5 mr-2" />
              Retour aux produits
            </Button>

            <nav className="flex items-center space-x-2" role="navigation" aria-label="Actions produit">
              <CartDrawer
                onNavigateToLogin={onNavigateToLogin}
                onNavigateToRegister={onNavigateToRegister}
                onNavigateToCheckout={onNavigateToCheckout}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-600 hover:bg-green-50 hover:text-green-600 px-3 py-2 transition-all duration-200 relative"
                  title="Voir le panier"
                  aria-label="Voir votre panier d'achats"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {items.length > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-somba-accent">
                      {items.length}
                    </Badge>
                  )}
                </Button>
              </CartDrawer>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleToggleFavorite}
                className="text-gray-600 hover:bg-red-50 hover:text-red-600 px-3 py-2 transition-all duration-200"
                title={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                aria-label={isFavorite ? "Retirer ce produit des favoris" : "Ajouter ce produit aux favoris"}
                aria-pressed={isFavorite}
              >
                <Heart className={`h-4 w-4 ${isFavorite ? 'fill-red-500 text-red-500' : ''}`} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleShare}
                className="text-gray-600 hover:bg-blue-50 hover:text-blue-600 px-3 py-2 transition-all duration-200"
                title="Partager ce produit"
                aria-label="Partager ce produit sur les réseaux sociaux"
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </nav>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Galerie d'images professionnelle */}
          <section className="space-y-4" aria-labelledby="product-gallery">
            <h2 id="product-gallery" className="sr-only">Galerie d'images du produit</h2>

            {/* Image principale */}
            <div className="relative group">
              <div className="relative aspect-square bg-gray-100 border border-gray-200 rounded-lg overflow-hidden">
                <ImageWithFallback
                  src={productImages[selectedImage]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />

                {/* Overlay avec icône zoom */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="bg-white rounded-full p-3 shadow-lg">
                    <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                    </svg>
                  </div>
                </div>

                {/* Badge stock */}
                {product.stock > 0 ? (
                  <div className="absolute top-4 left-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                    ✓ En stock ({product.stock})
                  </div>
                ) : (
                  <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    Rupture de stock
                  </div>
                )}
              </div>
            </div>

            {/* Miniatures */}
            <div className="mt-4">
              <div className="flex flex-wrap gap-2">
                {product.image && (
                  <button
                    onClick={() => setSelectedImage(0)}
                    className={`relative w-20 h-20 border-2 rounded-md overflow-hidden ${
                      selectedImage === 0 ? 'border-blue-500' : 'border-gray-200'
                    }`}
                  >
                    <ImageWithFallback
                      src={product.image}
                      alt={`${product.name} - Image principale`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                )}
                {product.additionalImages && Array.isArray(product.additionalImages) && 
                  product.additionalImages.map((img, index) => (
                    <button
                      key={index + 1}
                      onClick={() => setSelectedImage(index + 1)}
                      className={`relative w-20 h-20 border-2 rounded-md overflow-hidden ${
                        selectedImage === index + 1 ? 'border-blue-500' : 'border-gray-200'
                      }`}
                    >
                      <ImageWithFallback
                        src={img}
                        alt={`${product.name} - Image ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))
                }
              </div>
            </div>

          </section>

          {/* Informations produit professionnelles */}
          <section className="space-y-6" aria-labelledby="product-info">
            <h2 id="product-info" className="sr-only">Informations du produit</h2>

            {/* Catégorie et titre */}
            <div>
              <div className="text-sm text-blue-600 font-medium mb-2">{product.category}</div>
              <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-4 leading-tight">
                {product.name}
              </h1>

              {/* Rating et avis */}
              <div className="flex items-center gap-3 mb-4">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.floor(product.rating || 0)
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-600 font-medium">
                  {(product.rating || 0).toFixed(1)} ({product.reviews_count || 0} avis)
                </span>
              </div>
            </div>

            {/* Prix professionnel */}
            {(() => {
              // PRIORITÉ 1: Lire depuis product.promotionalPrice (champ direct - nouveau système)
              const directPromotionalPrice = (product as any).promotionalPrice;
              const normalPrice = product.price;
              
              // PRIORITÉ 2: Fallback sur variants.promotionalPrice (compatibilité anciens produits)
              let variants: any = {};
              let promotionalPrice = directPromotionalPrice;
              let originalPrice: any = null;
              
              // Si pas de prix promotionnel direct, chercher dans variants
              if (!promotionalPrice && product.variants) {
                if (typeof product.variants === 'string') {
                  try {
                    variants = JSON.parse(product.variants);
                  } catch {
                    variants = {};
                  }
                } else {
                  variants = product.variants;
                }
                promotionalPrice = variants.promotionalPrice;
                originalPrice = variants.originalPrice;
              }
              
              // Déterminer le prix original de référence pour le calcul
              // Si prix promotionnel direct, le prix original est le prix normal
              // Sinon, utiliser originalPrice des variants ou le prix normal
              const referencePrice = directPromotionalPrice 
                ? normalPrice 
                : (originalPrice || normalPrice);
              
              // Vérifier si une promotion est active
              const hasPromotion = promotionalPrice && 
                                   parseFloat(String(promotionalPrice)) > 0 && 
                                   parseFloat(String(referencePrice)) > 0 &&
                                   parseFloat(String(promotionalPrice)) < parseFloat(String(referencePrice));

              if (hasPromotion) {
                // Calculer le pourcentage de réduction
                const reductionPercent = Math.round(
                  ((parseFloat(String(referencePrice)) - parseFloat(String(promotionalPrice))) / parseFloat(String(referencePrice))) * 100
                );

                return (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="text-2xl font-bold text-red-600">
                        {formatPrice(promotionalPrice)}
                      </div>
                      <div className="text-lg text-gray-500 line-through">
                        {formatPrice(referencePrice)}
                      </div>
                      <div className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-semibold">
                        PROMO -{reductionPercent}%
                      </div>
                    </div>
                    <div className="text-sm text-green-600 font-medium flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Livraison gratuite
                    </div>
                  </div>
                );
              } else {
                // Pas de promotion - afficher le prix normal
                return (
                  <div className="space-y-2">
                    <div className="text-3xl font-bold text-gray-900">
                      {formatPrice(normalPrice)}
                    </div>
                    {originalPrice && parseFloat(String(originalPrice)) > parseFloat(String(normalPrice)) && (
                      <div className="text-sm text-gray-500 line-through">
                        Ancien prix: {formatPrice(originalPrice)}
                      </div>
                    )}
                    <div className="text-sm text-green-600 font-medium flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Livraison gratuite
                    </div>
                  </div>
                );
              }
            })()}

            {/* Options (si disponibles) */}
            <div className="space-y-4">
              {/* Tailles disponibles */}
              {product.sizes && product.sizes.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Taille
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((size) => (
                      <button
                        key={size}
                        onClick={() => setSelectedSize(size)}
                        className={`px-4 py-2 border rounded-md text-sm font-medium transition-all duration-200 ${
                          selectedSize === size
                            ? 'border-orange-500 bg-orange-50 text-orange-700'
                            : 'border-gray-300 text-gray-700 hover:border-gray-400'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Couleurs disponibles */}
              {product.colors && product.colors.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Couleur
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((color) => (
                      <button
                        key={color}
                        onClick={() => setSelectedColor(color)}
                        className={`px-4 py-2 border rounded-md text-sm font-medium transition-all duration-200 ${
                          selectedColor === color
                            ? 'border-orange-500 bg-orange-50 text-orange-700'
                            : 'border-gray-300 text-gray-700 hover:border-gray-400'
                        }`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantité */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quantité
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-8 h-8 border border-gray-300 rounded flex items-center justify-center text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                    disabled={quantity <= 1}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-3 py-1 border border-gray-300 rounded text-center min-w-[3rem]">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-8 h-8 border border-gray-300 rounded flex items-center justify-center text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                    disabled={quantity >= product.stock}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {product.stock} unités disponibles
                </div>
              </div>
            </div>

            {/* Message de rupture de stock */}
            {product.stock <= 0 && (
              <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-semibold text-red-900 mb-1">Article en rupture de stock</h3>
                  <p className="text-sm text-red-700">
                    Ce produit n'est actuellement pas disponible. Nous vous informerons dès qu'il sera de nouveau en stock.
                  </p>
                </div>
              </div>
            )}

            {/* Boutons d'action professionnels */}
            <div className="space-y-3">
              <Button
                onClick={handleBuyNow}
                className="w-full bg-somba-primary hover:bg-somba-accent text-white flex items-center justify-center gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
                size="lg"
                disabled={product.stock <= 0 || items.length === 0}
              >
                <CreditCard className="h-4 w-4" />
                {items.length === 0 ? 'Panier vide' : (isAuthenticated ? 'Procéder au paiement' : 'S\'inscrire pour commander')}
              </Button>

              <Button
                onClick={handleAddToCart}
                variant="outline"
                className="w-full border-2 border-orange-500 text-orange-500 hover:bg-somba-accent font-bold py-3 px-6 rounded-lg transition-all duration-200 disabled:border-gray-300 disabled:text-gray-400"
                disabled={product.stock <= 0 || isAddingToCart}
                size="lg"
              >
                {isAddingToCart ? (
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                ) : (
                  <Plus className="h-5 w-5 mr-2" />
                )}
                {product.stock <= 0 ? 'Rupture de stock' : (isAddingToCart ? 'Ajout en cours...' : 'Ajouter au panier')}
              </Button>
            </div>

            {/* Informations de livraison et garanties */}
            <div className="space-y-3 border-t pt-6">
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <Truck className="h-5 w-5 text-green-600" />
                <span>Livraison gratuite • Expédition sous 24h</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <Shield className="h-5 w-5 text-blue-600" />
                <span>Garantie vendeur • Retour sous 30 jours</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <RotateCcw className="h-5 w-5 text-purple-600" />
                <span>Retour gratuit • Service client 24/7</span>
              </div>
            </div>

            {/* Informations sur la boutique */}
            <div className="border-t pt-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 bg-gray-200 rounded-lg overflow-hidden">
                  {product.shop_logo ? (
                    <ImageWithFallback
                      src={getImageUrl(product.shop_logo)}
                      alt={product.shop_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Store className="h-8 w-8 text-gray-400" />
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="font-semibold text-gray-900 text-lg">{product.shop_name}</div>
                    {(product as any).shop_is_certified && (
                      <div 
                        className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-500" 
                        title="Boutique certifiée"
                        aria-label="Boutique certifiée"
                      >
                        <CheckCircle className="h-3 w-3 text-white fill-white" />
                      </div>
                    )}
                  </div>
                  {(product as any).shop_is_certified && (
                    <div className="text-sm text-gray-600 mb-2">Boutique vérifiée</div>
                  )}
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 text-yellow-400 fill-current" />
                      <span className="font-medium">{(product.rating || 0).toFixed(1)}</span>
                    </div>
                    <span className="text-gray-400">•</span>
                    <span>{product.reviews_count || 0} avis</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Onglets d'information améliorés */}
        <section className="border-t pt-8">
          <Tabs defaultValue="description" className="w-full">
            <TabsList className="flex w-full bg-transparent border-b border-gray-300 mb-8 p-0">
              <TabsTrigger
                value="description"
                className="data-[state=active]:border-b-2 data-[state=active]:border-orange-500 data-[state=active]:text-orange-500 bg-transparent border-b-2 border-transparent py-3 px-4 text-sm font-medium text-gray-600 hover:text-gray-900 transition-all duration-200"
              >
                Description du produit
              </TabsTrigger>
              <TabsTrigger
                value="specifications"
                className="data-[state=active]:border-b-2 data-[state=active]:border-orange-500 data-[state=active]:text-orange-500 bg-transparent border-b-2 border-transparent py-3 px-4 text-sm font-medium text-gray-600 hover:text-gray-900 transition-all duration-200"
              >
                Caractéristiques
              </TabsTrigger>
              <TabsTrigger
                value="reviews"
                className="data-[state=active]:border-b-2 data-[state=active]:border-orange-500 data-[state=active]:text-orange-500 bg-transparent border-b-2 border-transparent py-3 px-4 text-sm font-medium text-gray-600 hover:text-gray-900 transition-all duration-200"
              >
                Avis clients ({product.reviews_count})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="description" className="mt-6">
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">À propos de cet article</h3>
                <div className="prose max-w-none">
                  <p className="text-gray-700 leading-relaxed whitespace-pre-line text-sm">
                    {product.description}
                  </p>
                </div>
                
                {/* Informations supplémentaires */}
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-2">Points forts</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Qualité premium garantie</li>
                      <li>• Matériaux durables</li>
                      <li>• Design moderne et élégant</li>
                      <li>• Facile à utiliser</li>
                    </ul>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-2">Utilisation recommandée</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Usage quotidien</li>
                      <li>• Environnement intérieur</li>
                      <li>• Tous types d'utilisateurs</li>
                      <li>• Longue durée de vie</li>
                    </ul>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="specifications" className="mt-6">
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-6">Caractéristiques et spécifications</h3>
                
                {/* Informations principales */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="font-medium text-gray-900">Catégorie</span>
                      <span className="text-gray-700">{product.category}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="font-medium text-gray-900">Stock disponible</span>
                      <span className="text-gray-700">{product.stock} unités</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="font-medium text-gray-900">Évaluation</span>
                      <span className="text-gray-700">{(product.rating || 0).toFixed(1)}/5</span>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="font-medium text-gray-900">Prix</span>
                      <span className="text-gray-700 font-semibold">{formatPrice(product.price)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="font-medium text-gray-900">Disponibilité</span>
                      <span className={`font-medium ${product.stock > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {product.stock > 0 ? 'En stock' : 'Rupture de stock'}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="font-medium text-gray-900">Avis clients</span>
                      <span className="text-gray-700">{product.reviews_count || 0} évaluations</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="font-medium text-gray-900">Vendeur</span>
                      <span className="text-gray-700">{product.shop_name}</span>
                    </div>
                  </div>
                </div>

                {/* Informations avancées (Options avancées) */}
                {(() => {
                  // Parser variants si c'est une chaîne JSON
                  let variants: any = {};
                  if (product.variants) {
                    if (typeof product.variants === 'string') {
                      try {
                        variants = JSON.parse(product.variants);
                      } catch {
                        variants = {};
                      }
                    } else {
                      variants = product.variants;
                    }
                  }
                  
                  const productAny = product as any;
                  const brand = variants.brand || productAny.brand;
                  const model = variants.model || productAny.model;
                  
                  // Extraire tailles : depuis product.sizes OU variants.sizes
                  let sizes: string[] = [];
                  if (product.sizes && Array.isArray(product.sizes) && product.sizes.length > 0) {
                    sizes = product.sizes;
                  } else if (variants.sizes) {
                    if (Array.isArray(variants.sizes)) {
                      sizes = variants.sizes.filter((s: any) => s && String(s).trim() !== '');
                    } else if (typeof variants.sizes === 'string') {
                      // Si c'est une chaîne, essayer de la parser
                      try {
                        const parsed = JSON.parse(variants.sizes);
                        sizes = Array.isArray(parsed) ? parsed.filter((s: any) => s && String(s).trim() !== '') : [];
                      } catch {
                        // Si ce n'est pas du JSON, traiter comme une chaîne simple
                        sizes = variants.sizes.split(',').map((s: string) => s.trim()).filter((s: string) => s !== '');
                      }
                    }
                  }
                  
                  // Extraire couleurs : depuis product.colors OU variants.colors
                  let colors: string[] = [];
                  if (product.colors && Array.isArray(product.colors) && product.colors.length > 0) {
                    colors = product.colors;
                  } else if (variants.colors) {
                    if (Array.isArray(variants.colors)) {
                      colors = variants.colors.filter((c: any) => c && String(c).trim() !== '');
                    } else if (typeof variants.colors === 'string') {
                      // Si c'est une chaîne, essayer de la parser
                      try {
                        const parsed = JSON.parse(variants.colors);
                        colors = Array.isArray(parsed) ? parsed.filter((c: any) => c && String(c).trim() !== '') : [];
                      } catch {
                        // Si ce n'est pas du JSON, traiter comme une chaîne simple
                        colors = variants.colors.split(',').map((c: string) => c.trim()).filter((c: string) => c !== '');
                      }
                    }
                  }
                  
                  // Parser les spécifications
                  let specifications: { id?: string; name: string; value: string }[] = [];
                  if (variants.specifications) {
                    if (typeof variants.specifications === 'string') {
                      try {
                        const parsed = JSON.parse(variants.specifications);
                        specifications = Array.isArray(parsed) ? parsed.filter((s: any) => s && s.name && s.value) : [];
                      } catch {
                        specifications = [];
                      }
                    } else if (Array.isArray(variants.specifications)) {
                      specifications = variants.specifications.filter((s: any) => s && s.name && s.value);
                    }
                  }
                  
                  console.log('🔍 ProductDetailPage - Variants data:', {
                    variants,
                    sizes,
                    colors,
                    specifications,
                    brand,
                    model
                  });

                  // Vérifier s'il y a des informations avancées à afficher
                  const hasAdvancedInfo = brand || model || sizes.length > 0 || colors.length > 0 || specifications.length > 0;

                  if (!hasAdvancedInfo) {
                    return null;
                  }

                  return (
                    <div className="space-y-6 border-t pt-6">
                      <h4 className="text-md font-semibold text-gray-900 mb-4">Informations détaillées</h4>
                      
                      {/* Marque et Modèle */}
                      {(brand || model) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                          {brand && (
                            <div className="bg-blue-50 rounded-lg p-4">
                              <div className="text-sm font-medium text-blue-900 mb-1">Marque</div>
                              <div className="text-lg font-semibold text-blue-700">{brand}</div>
                            </div>
                          )}
                          {model && (
                            <div className="bg-blue-50 rounded-lg p-4">
                              <div className="text-sm font-medium text-blue-900 mb-1">Modèle</div>
                              <div className="text-lg font-semibold text-blue-700">{model}</div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Tailles et Couleurs disponibles */}
                      {(sizes.length > 0 || colors.length > 0) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                          {sizes.length > 0 && (
                            <div>
                              <div className="text-sm font-medium text-gray-700 mb-2">Tailles disponibles</div>
                              <div className="flex flex-wrap gap-2">
                                {sizes.map((size: string, index: number) => (
                                  <span
                                    key={`size-${index}`}
                                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded-md text-sm font-medium border border-gray-200"
                                  >
                                    {size}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          {colors.length > 0 && (
                            <div>
                              <div className="text-sm font-medium text-gray-700 mb-2">Couleurs disponibles</div>
                              <div className="flex flex-wrap gap-2">
                                {colors.map((color: string, index: number) => (
                                  <span
                                    key={`color-${index}`}
                                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded-md text-sm font-medium border border-gray-200"
                                  >
                                    {color}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Spécifications techniques */}
                      {specifications.length > 0 && (
                        <div>
                          <div className="text-md font-semibold text-gray-900 mb-4">Spécifications techniques</div>
                          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                            {specifications.map((spec, index) => (
                              <div
                                key={spec.id || `spec-${index}`}
                                className="flex justify-between items-start py-2 border-b border-gray-200 last:border-0"
                              >
                                <span className="font-medium text-gray-900 pr-4">{spec.name}</span>
                                <span className="text-gray-700 text-right flex-1">{spec.value}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </TabsContent>

            <TabsContent value="reviews" className="mt-6">
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-medium text-gray-900">Avis clients</h3>
                  <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white"
                        onClick={() => {
                          if (!isAuthenticated) {
                            toast.info("Connexion requise", {
                              description: "Veuillez vous connecter pour donner votre avis",
                              duration: 3000,
                            });
                            if (onNavigateToLogin) onNavigateToLogin();
                            return;
                          }
                          setShowReviewDialog(true);
                        }}
                      >
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Écrire un avis
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Donner votre avis sur {product.name}</DialogTitle>
                        <DialogDescription>
                          Partagez votre expérience avec ce produit en donnant une note et un commentaire
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Note (1-5 étoiles)
                          </label>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                onClick={() => setReviewRating(star)}
                                className="focus:outline-none"
                              >
                                <Star
                                  className={`h-6 w-6 ${
                                    star <= reviewRating
                                      ? 'text-yellow-400 fill-current'
                                      : 'text-gray-300'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Votre commentaire
                          </label>
                          <Textarea
                            placeholder="Partagez votre expérience avec ce produit... (optionnel)"
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            rows={4}
                            className="resize-none"
                          />
                        </div>
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="outline"
                            onClick={() => setShowReviewDialog(false)}
                          >
                            Annuler
                          </Button>
                          <Button
                            onClick={handleSubmitReview}
                            disabled={submittingReview}
                            className="bg-somba-primary hover:bg-somba-primary/90"
                          >
                            {submittingReview ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : null}
                            Publier l'avis
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>

                  {/* Reply Dialog */}
                  <Dialog open={showReplyDialog} onOpenChange={setShowReplyDialog}>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Répondre à l'avis</DialogTitle>
                        <DialogDescription>
                          Répondez à l'avis de {replyingToReview?.reviewer_name}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Votre réponse
                          </label>
                          <Textarea
                            placeholder="Écrivez votre réponse..."
                            value={replyComment}
                            onChange={(e) => setReplyComment(e.target.value)}
                            rows={4}
                            className="resize-none"
                          />
                        </div>
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="outline"
                            onClick={() => {
                              setShowReplyDialog(false);
                              setReplyingToReview(null);
                              setReplyComment("");
                            }}
                          >
                            Annuler
                          </Button>
                          <Button
                            onClick={handleReplyToReview}
                            disabled={submittingReply}
                            className="bg-somba-primary hover:bg-somba-primary/90"
                          >
                            {submittingReply ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : null}
                            Envoyer la réponse
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>

                  {/* Report Dialog */}
                  <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Signaler cet avis</DialogTitle>
                        <DialogDescription>
                          Signalez cet avis s'il ne respecte pas nos règles de communauté
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Raison du signalement
                          </label>
                          <Textarea
                            placeholder="Expliquez pourquoi vous signalez cet avis..."
                            value={reportReason}
                            onChange={(e) => setReportReason(e.target.value)}
                            rows={3}
                            className="resize-none"
                          />
                        </div>
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="outline"
                            onClick={() => {
                              setShowReportDialog(false);
                              setReportingReview(null);
                              setReportReason("");
                            }}
                          >
                            Annuler
                          </Button>
                          <Button
                            onClick={handleReportReview}
                            disabled={submittingReport}
                            className="bg-red-500 hover:bg-red-600 text-white"
                          >
                            {submittingReport ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : null}
                            Signaler
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                  </div>

                  {/* Résumé des avis amélioré */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg p-6 text-center">
                      <div className="text-4xl font-bold text-orange-600 mb-2">{(product.rating || 0).toFixed(1)}</div>
                      <div className="flex items-center justify-center gap-1 mb-2">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`h-4 w-4 ${i < Math.floor(product.rating || 0) ? 'text-orange-400 fill-current' : 'text-gray-300'}`} />
                        ))}
                      </div>
                      <div className="text-sm text-gray-600">Note moyenne</div>
                    </div>
                    
                    <div className="bg-gray-50 rounded-lg p-6">
                      <div className="text-2xl font-bold text-gray-900 mb-2">{product.reviews_count || 0}</div>
                      <div className="text-sm text-gray-600">Avis clients</div>
                    </div>
                    
                    <div className="bg-gray-50 rounded-lg p-6">
                      <div className="text-2xl font-bold text-gray-900 mb-2">
                        {(product.reviews_count || 0) > 0 ? Math.round(((product.reviews_count || 0) / 10) * 100) : 0}%
                      </div>
                      <div className="text-sm text-gray-600">Clients satisfaits</div>
                    </div>
                  </div>

                  {/* Liste des avis améliorée */}
                  <div className="space-y-6">
                    {reviews.length > 0 ? (
                      reviews.map((review) => (
                        <div key={review.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-somba-primary from-orange-500 to-orange-600 rounded-full flex items-center justify-center flex-shrink-0">
                              <span className="text-white font-bold text-sm">
                                {review.reviewer_name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-gray-900">{review.reviewer_name}</span>
                                  <div className="flex items-center">
                                    {[...Array(5)].map((_, i) => (
                                      <Star
                                        key={i}
                                        className={`h-4 w-4 ${
                                          i < review.rating
                                            ? 'text-orange-400 fill-current'
                                            : 'text-gray-300'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                </div>
                                <div className="text-xs text-gray-500">
                                  {review.created_at ? new Date(review.created_at).toLocaleDateString('fr-FR') : 'Date inconnue'}
                                </div>
                              </div>
                              <p className="text-gray-700 text-sm leading-relaxed">{review.comment}</p>
                              
                              {/* Actions sur l'avis */}
                              <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                                <button
                                  onClick={() => handleMarkHelpful(review.id)}
                                  className={`hover:text-orange-500 transition-colors ${
                                    reviewInteractions[review.id]?.helpful ? 'text-orange-500 font-medium' : ''
                                  }`}
                                >
                                  👍 {reviewInteractions[review.id]?.helpful ? 'Utile' : 'Utile'}
                                </button>
                                <button
                                  onClick={() => {
                                    if (!isAuthenticated) {
                                      toast.info("Connexion requise", {
                                        description: "Veuillez vous connecter pour répondre",
                                        duration: 3000,
                                      });
                                      if (onNavigateToLogin) onNavigateToLogin();
                                      return;
                                    }
                                    setReplyingToReview(review);
                                    setShowReplyDialog(true);
                                  }}
                                  className="hover:text-orange-500 transition-colors"
                                >
                                  💬 Répondre
                                </button>
                                <button
                                  onClick={() => {
                                    if (!isAuthenticated) {
                                      toast.info("Connexion requise", {
                                        description: "Veuillez vous connecter pour signaler",
                                        duration: 3000,
                                      });
                                      if (onNavigateToLogin) onNavigateToLogin();
                                      return;
                                    }
                                    if (reviewInteractions[review.id]?.reported) {
                                      toast.info("Vous avez déjà signalé cet avis");
                                      return;
                                    }
                                    setReportingReview(review);
                                    setShowReportDialog(true);
                                  }}
                                  className={`hover:text-orange-500 transition-colors ${
                                    reviewInteractions[review.id]?.reported ? 'text-orange-500 font-medium' : ''
                                  }`}
                                >
                                  🚩 {reviewInteractions[review.id]?.reported ? 'Signalé' : 'Signaler'}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                        <MessageCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <h4 className="text-lg font-medium text-gray-900 mb-2">Aucun avis pour le moment</h4>
                        <p className="text-gray-500 mb-4">Soyez le premier à donner votre avis sur ce produit !</p>
                        <Button
                          onClick={() => {
                            if (!isAuthenticated) {
                              toast.info("Connexion requise", {
                                description: "Veuillez vous connecter pour donner votre avis",
                                duration: 3000,
                              });
                              if (onNavigateToLogin) onNavigateToLogin();
                              return;
                            }
                            setShowReviewDialog(true);
                          }}
                          className="bg-orange-500 hover:bg-orange-600 text-white"
                        >
                          <MessageCircle className="h-4 w-4 mr-2" />
                          Écrire le premier avis
                        </Button>
                      </div>
                    )}
                  </div>
              </div>
            </TabsContent>
          </Tabs>
        </section>

        {/* Produits similaires professionnels */}
        {relatedProducts.length > 0 && (
          <section className="mt-12">
            <div className="border-b border-gray-300 pb-4 mb-6">
              <h2 className="text-xl font-bold text-gray-900">
                Produits similaires dans {product.category}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((relatedProduct) => (
                <Card
                  key={relatedProduct.id}
                  className="cursor-pointer hover:shadow-lg transition-all duration-300 border border-gray-200"
                  onClick={() => onProductClick(relatedProduct)}
                >
                  <div className="aspect-square overflow-hidden rounded-t-lg">
                    <ImageWithFallback
                      src={relatedProduct.image}
                      alt={relatedProduct.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-medium text-gray-900 mb-2 line-clamp-2 hover:text-blue-600 transition-colors">
                      {relatedProduct.name}
                    </h3>
                    <div className="flex items-center gap-2 mb-2">
                      {relatedProduct.rating !== undefined && relatedProduct.rating !== null && relatedProduct.rating > 0 ? (
                        <>
                          <div className="flex text-yellow-400">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`h-3 w-3 ${
                                  i < Math.floor(typeof relatedProduct.rating === 'number' ? relatedProduct.rating : (parseFloat(relatedProduct.rating || '0') || 0))
                                    ? 'fill-current'
                                    : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-gray-600 font-medium">{typeof relatedProduct.rating === 'number' ? relatedProduct.rating.toFixed(1) : (parseFloat(relatedProduct.rating || '0') || 0).toFixed(1)}</span>
                          {(relatedProduct as any).reviews_count !== undefined && (relatedProduct as any).reviews_count !== null ? (
                            <span className="text-xs text-gray-500">({(relatedProduct as any).reviews_count})</span>
                          ) : null}
                        </>
                      ) : (
                        <span className="text-xs text-gray-500 italic">Pas encore noté</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-gray-900">
                        {formatPrice(relatedProduct.price)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {relatedProduct.reviews_count} avis
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}