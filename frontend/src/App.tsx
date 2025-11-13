import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation, useParams } from "react-router-dom";
import { NavigationHeader } from "./components/NavigationHeader";
import { FilterBar } from "./components/FilterBar";
import { ProductCard } from "./components/ProductCard";
import { ProductDetailPage } from "./components/ProductDetailPage";
import { StoresPage } from "./components/StoresPage";
import { ShopPage } from "./components/ShopPage";
import { HomePage } from "./components/HomePage";
import { DashboardPage } from "./components/DashboardPage";
import { LoginPage } from "./components/LoginPage";
import { RegisterPage } from "./components/RegisterPage";
import { OTPVerificationPage } from "./components/OTPVerificationPage";
import { EmailWaitingPage } from "./components/EmailWaitingPage";
import { EmailConfirmationSuccess } from "./components/EmailConfirmationSuccess";
import { CheckoutPage } from "./components/CheckoutPage";
import { SellerDashboard } from "./components/SellerDashboard";
import { StoreProductsPage } from "./components/StoreProductsPage";
import { AdminDashboard } from "./components/AdminDashboard";
import { FacebookPasswordRecovery } from "./components/FacebookPasswordRecovery";
import { ResetPasswordPage } from "./components/ResetPasswordPage";
import DeliveryDashboard from "./components/DeliveryDashboard";
import { DeliveryNotificationHistory } from "./components/DeliveryNotificationHistory";
import { Footer } from "./components/Footer";
import { CartProvider } from "./components/CartContext";
import { AuthProvider, useAuth } from "./components/AuthContext";
import { ShopsProvider, useShops } from "./contexts/ShopsContext";
import { StoresProvider } from "./components/StoresContext";
import { ProductsProvider } from "./components/ProductsContext";
import { Toaster } from "./components/ui/sonner";
import productService from "./services/productService";
import { getImageUrl } from "./services/api";
import { toast } from "sonner";

// Type pour les produits de l'API
interface ApiProduct {
  id: number;
  name: string;
  price: number | string;
  promotionalPrice?: number | string;
  originalPrice?: number | string;
  image?: string;
  shop_name?: string;
  isOnSale?: boolean;
  category?: string;
  description?: string;
  rating?: number;
  reviews_count?: number;
  stock?: number;
  variants?: any;
}

// Updated Product interface to match API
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

// Component to handle product detail with ID fetching
function ProductDetailWrapper({ onProductClick, onNavigateToCheckout, onNavigateToRegister, products }: {
  onProductClick: (product: Product) => void;
  onNavigateToCheckout: () => void;
  onNavigateToRegister?: () => void;
  products: Product[];
}) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProduct = async () => {
      console.log('🔍 ProductDetailWrapper: useEffect triggered with id:', id);

      if (!id) {
        console.error('❌ ProductDetailWrapper: ID du produit manquant');
        setError('ID du produit manquant');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const productId = parseInt(id);
        console.log('🔍 ProductDetailWrapper: Parsed product ID:', productId);

        if (isNaN(productId)) {
          console.error('❌ ProductDetailWrapper: ID du produit invalide:', id);
          setError('ID du produit invalide');
          setLoading(false);
          return;
        }

        console.log('📡 ProductDetailWrapper: Calling productService.getProductById...');
        // Try to fetch product from API
        const response = await productService.getProductById(productId.toString());
        console.log('📡 ProductDetailWrapper: API Response received:', response);

        if (response.success && response.data) {
          console.log('✅ ProductDetailWrapper: Product found in API:', response.data);

          // Convert API product to frontend format
          const apiProduct = response.data as ApiProduct;
          console.log('🔄 Converting API product:', apiProduct);

          // Format price safely (handle string from API)
          const formatPrice = (price: any): string => {
            if (price === undefined || price === null) return 'Prix non disponible';
            const numPrice = typeof price === 'string' ? parseFloat(price) : price;
            if (isNaN(numPrice)) return 'Prix non disponible';
            return numPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
          };

          // Parse variants if they exist
          let variants: any = {};
          if (apiProduct.variants) {
            if (typeof apiProduct.variants === 'string') {
              try {
                variants = JSON.parse(apiProduct.variants);
              } catch (e) {
                console.warn('Failed to parse variants JSON:', e);
                variants = {};
              }
            } else if (typeof apiProduct.variants === 'object') {
              variants = apiProduct.variants;
            }
          }

          // PRIORITÉ 1: Lire depuis apiProduct.promotionalPrice (champ direct - nouveau système)
          // PRIORITÉ 2: Fallback sur variants.promotionalPrice (compatibilité anciens produits)
          const promotionalPrice = apiProduct.promotionalPrice 
            ? formatPrice(apiProduct.promotionalPrice)
            : (variants?.promotionalPrice 
                ? formatPrice(variants.promotionalPrice)
                : undefined);

          // originalPrice: si promotionnel existe, utiliser apiProduct.originalPrice ou le prix normal
          const originalPrice = (apiProduct.promotionalPrice || variants?.promotionalPrice)
            ? (apiProduct.originalPrice 
                ? formatPrice(apiProduct.originalPrice)
                : formatPrice(apiProduct.price))
            : undefined;

          const convertedProduct: Product = {
            id: apiProduct.id,
            name: apiProduct.name || 'Produit sans nom',
            price: formatPrice(apiProduct.price),
            promotionalPrice: promotionalPrice,
            originalPrice: originalPrice,
            image: getImageUrl(apiProduct.image) || '',
            boutique: apiProduct.shop_name || 'Boutique inconnue',
            isOnSale: !!(apiProduct.promotionalPrice || variants?.promotionalPrice),
            category: apiProduct.category || 'Non catégorisé',
            description: apiProduct.description || 'Aucune description disponible.',
            rating: 4.5,
            reviews: 0,
            inStock: (apiProduct.stock !== undefined) ? apiProduct.stock > 0 : true,
            stock: apiProduct.stock || 0,
            sizes: [],
            colors: [],
            specifications: {},
            variants: variants
          };

          console.log('✅ ProductDetailWrapper: Converted product:', convertedProduct);
          setProduct(convertedProduct);
          setRelatedProducts(products.filter(p => p.boutique === convertedProduct.boutique && p.id !== convertedProduct.id));
        } else {
          console.error('❌ ProductDetailWrapper: Product not found in API response');
          setError('Produit non trouvé');
        }
      } catch (err) {
        console.error('❌ ProductDetailWrapper: Error fetching product:', err);
        setError('Erreur lors du chargement du produit');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const handleBack = () => {
    navigate(-1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-somba-accent mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement du produit...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">😞</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Produit non trouvé</h2>
          <p className="text-gray-600 mb-6">{error || 'Le produit que vous recherchez n\'existe pas ou a été supprimé.'}</p>
          <button
            onClick={handleBack}
            className="bg-somba-accent hover:bg-somba-accent/90 text-white px-6 py-3 rounded-lg font-medium"
          >
            Retour aux produits
          </button>
        </div>
      </div>
    );
  }

  return (
    <ProductDetailPage
      productId={id || ''}
      onBack={handleBack}
      onProductClick={onProductClick}
      onNavigateToCheckout={onNavigateToCheckout}
      onNavigateToLogin={() => navigate('/register')}
      onNavigateToRegister={() => navigate('/register')}
    />
  );
}

// Composant séparé qui utilise useShops
function AppWithStores() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, user } = useAuth();
  const { shops } = useShops();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Tous");
  const [selectedStore, setSelectedStore] = useState("Tous");
  const [displayedProductsCount, setDisplayedProductsCount] = useState(12);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Gérer les paramètres URL pour les catégories et la recherche
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const categoryParam = urlParams.get('category');
    const storeParam = urlParams.get('store');
    const searchParam = urlParams.get('search');
    
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    }
    if (storeParam) {
      setSelectedStore(storeParam);
    }
    if (searchParam) {
      setSearchQuery(searchParam);
    } else if (location.pathname === '/articles' && !searchParam) {
      // Réinitialiser la recherche si on est sur /articles sans paramètre search
      setSearchQuery("");
    }
  }, [location.search, location.pathname]);
  const [dashboardTab] = useState('overview');
  const [productsLoading, setProductsLoading] = useState(true);
  const [otpEmail, setOtpEmail] = useState('');
  const [otpUserId, setOtpUserId] = useState('');

  // Load PUBLIC products from API - COMPLETELY INDEPENDENT of ProductsContext
  const loadProducts = async () => {
    console.log('🏠 App: Starting loadProducts function...');
    setProductsLoading(true);
    try {
      console.log('🏠 App: Loading public products for homepage...');

      // Use direct axios call to avoid any ProductsContext interference
      const axios = (await import('axios')).default;
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

      console.log('🏠 App: Making direct API call to:', `${apiUrl}/products`);
      const response = await axios.get(`${apiUrl}/products`, {
        headers: { 'Content-Type': 'application/json' }
      });

      console.log('🏠 App: Direct API response received:', response.data);

      if (response.data && response.data.products) {
        console.log('🏠 App: API products received:', response.data.products.length);
        console.log('🏠 App: First product sample:', response.data.products[0]);

        // Convert API products to frontend format (using same logic as ShopPage)
        const convertedProducts = response.data.products.map((apiProduct: ApiProduct) => {
          console.log('🏠 App: Converting product:', {
            id: apiProduct.id,
            name: apiProduct.name,
            price: apiProduct.price,
            promotionalPrice: apiProduct.promotionalPrice,
            shop_name: apiProduct.shop_name
          });

          // Format price safely (handle string from API)
          const formatPrice = (price: any): string => {
            if (price === undefined || price === null) return 'Prix non disponible';
            const numPrice = typeof price === 'string' ? parseFloat(price) : price;
            if (isNaN(numPrice)) return 'Prix non disponible';
            return numPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
          };

          // Parse variants if they exist
          let variants: any = {};
          if (apiProduct.variants) {
            if (typeof apiProduct.variants === 'string') {
              try {
                variants = JSON.parse(apiProduct.variants);
              } catch (e) {
                console.warn('Failed to parse variants JSON:', e);
                variants = {};
              }
            } else if (typeof apiProduct.variants === 'object') {
              variants = apiProduct.variants;
            }
          }

          // PRIORITÉ 1: Lire depuis apiProduct.promotionalPrice (champ direct - nouveau système)
          // PRIORITÉ 2: Fallback sur variants.promotionalPrice (compatibilité anciens produits)
          const promotionalPrice = apiProduct.promotionalPrice 
            ? formatPrice(apiProduct.promotionalPrice)
            : (variants?.promotionalPrice 
                ? formatPrice(variants.promotionalPrice)
                : undefined);

          // originalPrice: si promotionnel existe, utiliser apiProduct.originalPrice ou le prix normal
          const originalPrice = (apiProduct.promotionalPrice || variants?.promotionalPrice)
            ? (apiProduct.originalPrice 
                ? formatPrice(apiProduct.originalPrice)
                : formatPrice(apiProduct.price))
            : undefined;

          return {
            id: apiProduct.id,
            name: apiProduct.name || 'Produit sans nom',
            price: formatPrice(apiProduct.price),
            promotionalPrice: promotionalPrice,
            originalPrice: originalPrice,
            image: getImageUrl(apiProduct.image) || '',
            boutique: apiProduct.shop_name || 'Boutique inconnue',
            isOnSale: !!(apiProduct.promotionalPrice || variants?.promotionalPrice),
            category: apiProduct.category || 'Non catégorisé',
            description: apiProduct.description || 'Aucune description disponible.',
            rating: apiProduct.rating || 0,
            reviews: apiProduct.reviews_count || 0,
            inStock: (apiProduct.stock !== undefined) ? apiProduct.stock > 0 : true,
            stock: apiProduct.stock || 0,
            sizes: [], // Could be derived from variants
            colors: [], // Could be derived from variants
            specifications: {}, // Could be derived from variants
            variants: variants
          };
        });

        console.log('🏠 App: Converted products:', convertedProducts.length);
        console.log('🏠 App: Setting products in state...');
        setProducts(convertedProducts);
        console.log('🏠 App: Products set successfully');
      } else {
        console.error('🏠 App: No products in response');
        toast.error('Aucun produit trouvé');
        setProducts([]);
      }
    } catch (error: any) {
      console.error('🏠 App: Error loading products:', error);
      console.error('🏠 App: Error details:', error.response?.data || error.message);
      toast.error('Erreur lors du chargement des produits');
      setProducts([]);
    } finally {
      console.log('🏠 App: Setting loading to false');
      setProductsLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Expose loadProducts globally so it can be called from other components
  useEffect(() => {
    (window as any).refreshGlobalProducts = loadProducts;
  }, []);

  const handleProductClick = (product: Product) => {
    console.log('🔗 handleProductClick called with product:', {
      id: product.id,
      name: product.name,
      boutique: product.boutique,
      price: product.price,
      category: product.category
    });
    console.log('🔗 Navigating to URL:', `/product/${product.id}`);

    // Vérifier que l'ID est valide
    if (!product.id || product.id <= 0) {
      console.error('❌ handleProductClick: ID du produit invalide:', product.id);
      return;
    }

    // Vérifier que le nom existe
    if (!product.name || product.name.trim() === '') {
      console.error('❌ handleProductClick: Nom du produit manquant:', product);
      return;
    }

    console.log('✅ handleProductClick: Navigation vers le produit valide');
    navigate(`/product/${product.id}`);
  };

  const handleCategoryClick = (category: string) => {
    setSelectedCategory(category);
    setSelectedStore("Tous");
    navigate('/articles');
    setDisplayedProductsCount(12);
  };

  const handleStoreProductsView = (storeName: string) => {
    // Trouver l'ID de la boutique par son nom
    const shop = shops.find(s => s.name === storeName);
    if (shop) {
      navigate(`/shop/${shop.id}`);
    } else {
      // Fallback vers l'ancien comportement si la boutique n'est pas trouvée
      setSelectedStore(storeName);
      setSelectedCategory("Tous");
      navigate('/articles');
      setDisplayedProductsCount(12);
    }
  };

  const handleCategoryNavigation = (category: string) => {
    setSelectedCategory(category);
    setSelectedStore("Tous");
    navigate(`/articles?category=${encodeURIComponent(category)}`);
    setDisplayedProductsCount(12);
  };

  const handleLoadMore = () => {
    setDisplayedProductsCount(prev => prev + 8);
  };

  const handleViewAllProducts = () => {
    setSelectedCategory("Tous");
    setSelectedStore("Tous");
    setSearchQuery("");
    navigate('/articles');
    setDisplayedProductsCount(12);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      // Construire les paramètres de l'URL
      const params = new URLSearchParams();
      if (selectedCategory !== "Tous") {
        params.append('category', selectedCategory);
      }
      if (selectedStore !== "Tous") {
        params.append('store', selectedStore);
      }
      params.append('search', query);
      
      const queryString = params.toString();
      navigate(`/articles?${queryString}`);
      setDisplayedProductsCount(12);
    } else {
      // Si la recherche est vide, naviguer vers /articles sans paramètre search
      const params = new URLSearchParams();
      if (selectedCategory !== "Tous") {
        params.append('category', selectedCategory);
      }
      if (selectedStore !== "Tous") {
        params.append('store', selectedStore);
      }
      
      const queryString = params.toString();
      navigate(queryString ? `/articles?${queryString}` : '/articles');
      setDisplayedProductsCount(12);
    }
  };

  const handleNavigateToCheckout = () => {
    navigate('/checkout');
  };

  const handleOTPVerificationSuccess = () => {
    navigate('/login');
    setOtpEmail('');
    setOtpUserId('');
  };

  const handleNavigateToEmailWaiting = (email: string) => {
    setOtpEmail(email);
    navigate('/email-waiting');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Filtrer les produits selon la catégorie, la boutique et la recherche
  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === "Tous" || product.category === selectedCategory;
    const matchesStore = selectedStore === "Tous" || product.boutique === selectedStore;
    const matchesSearch = !searchQuery || 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.description && product.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesStore && matchesSearch;
  });

  // Filtrer les produits en promotion
  const productsOnSale = products.filter(product => {
    // Vérifier si le produit a un prix promotionnel
    const hasPromotionalPrice = product.promotionalPrice !== undefined && 
                                product.promotionalPrice !== null && 
                                product.promotionalPrice !== '';
    
    // Vérifier si isOnSale est true
    const isOnSale = product.isOnSale === true;
    
    // Vérifier dans les variants si promotion existe (pour compatibilité)
    let hasVariantPromotion = false;
    if (product.variants) {
      try {
        const variants = typeof product.variants === 'string' 
          ? JSON.parse(product.variants) 
          : product.variants;
        hasVariantPromotion = variants?.promotionalPrice !== undefined && 
                              variants?.promotionalPrice !== null &&
                              variants?.promotionalPrice !== '';
      } catch (e) {
        // Ignorer les erreurs de parsing
      }
    }
    
    return isOnSale || hasPromotionalPrice || hasVariantPromotion;
  });

  const displayedProducts = filteredProducts.slice(0, displayedProductsCount);

  // Vérifier si l'utilisateur vient de confirmer son email
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('email_confirmed') === 'true') {
      toast.success("🎉 Email confirmé avec succès ! Vous pouvez maintenant vous connecter.");
      // Nettoyer l'URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Redirection automatique pour les livreurs
  useEffect(() => {
    if (user?.role === 'delivery' && location.pathname === '/dashboard') {
      console.log('🚚 Livreur détecté sur /dashboard, redirection vers interface de livraison');
      navigate('/dashboard-delivery', { replace: true });
    }
  }, [user, location.pathname, navigate]);

  const showHeaderAndFooter = !['/otp-verification', '/email-waiting', '/email-confirmed', '/seller-dashboard', '/admin-dashboard', '/login', '/register', '/forgot-password', '/reset-password', '/dashboard-delivery', '/notifications/history'].includes(location.pathname) && !location.pathname.startsWith('/product') && !location.pathname.startsWith('/store/');

  return (
    <div className="min-h-screen bg-white">
      {showHeaderAndFooter && <NavigationHeader onNavigateToCategory={handleCategoryNavigation} />}

          <Routes>
            <Route path="/" element={
              <HomePage
                onCategoryClick={handleCategoryClick}
                onProductClick={handleProductClick}
                onViewAllProducts={handleViewAllProducts}
                onNavigateToStores={() => navigate('/stores')}
                products={products}
              />
            } />
            <Route path="/stores" element={<StoresPage onViewProducts={handleStoreProductsView} />} />
            <Route path="/shop/:shopId" element={<ShopPage />} />
            <Route path="/dashboard" element={<DashboardPage initialTab={dashboardTab} />} />
            <Route
              path="/dashboard-delivery"
              element={<DeliveryDashboard />}
            />
            <Route
              path="/notifications/history"
              element={<DeliveryNotificationHistory />}
            />
            <Route path="/product/:id" element={
              <ProductDetailWrapper
                onProductClick={handleProductClick}
                onNavigateToCheckout={handleNavigateToCheckout}
                onNavigateToRegister={() => navigate('/register')}
                products={products}
              />
            } />
            <Route path="/login" element={
              <LoginPage
                onNavigateToRegister={() => navigate('/register')}
                onNavigateHome={() => navigate('/')}
                onNavigateToSellerDashboard={() => navigate('/seller-dashboard')}
                onNavigateToAdminDashboard={() => navigate('/admin-dashboard')}
                onNavigateToLogin={() => navigate('/register')}
                onNavigateToForgotPassword={() => navigate('/forgot-password')}
              />
            } />
            <Route path="/register" element={
              <RegisterPage
                onNavigateToLogin={() => navigate('/login')}
                onNavigateToEmailWaiting={handleNavigateToEmailWaiting}
              />
            } />
            <Route path="/otp-verification" element={
              <OTPVerificationPage
                email={otpEmail}
                userId={otpUserId}
                onVerificationSuccess={handleOTPVerificationSuccess}
                onBackToRegister={() => navigate('/register')}
              />
            } />
            <Route path="/email-waiting" element={
              <EmailWaitingPage
                email={otpEmail}
                onNavigateToLogin={() => navigate('/login')}
                onNavigateToRegister={() => navigate('/register')}
              />
            } />
            <Route path="/email-confirmed" element={
              <EmailConfirmationSuccess
                onNavigateToLogin={() => navigate('/login')}
              />
            } />
            <Route path="/checkout" element={
              <CheckoutPage
                onNavigateHome={() => navigate('/')}
              />
            } />
            <Route path="/seller-dashboard" element={
              <SellerDashboard
                onLogout={handleLogout}
              />
            } />
            <Route path="/store/:storeId/products" element={
              <StoreProductsPage />
            } />
            <Route path="/admin-dashboard" element={
              <AdminDashboard
                onLogout={handleLogout}
              />
            } />
            <Route path="/forgot-password" element={
              <FacebookPasswordRecovery
                onNavigateToLogin={() => navigate('/login')}
              />
            } />
            <Route path="/reset-password" element={
              <ResetPasswordPage
                onNavigateToLogin={() => navigate('/login')}
              />
            } />
            <Route path="/promotions" element={
              <main className="min-h-screen bg-gray-50">
                {/* Hero Section */}
                <div 
                  className="text-white py-16"
                  style={{
                    background: 'linear-gradient(to right, #dc2626, #ec4899, #f97316)'
                  }}
                >
                  <div className="container mx-auto px-4">
                    <div className="max-w-4xl">
                      <div className="flex items-center mb-4">
                        <svg className="w-8 h-8 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                        </svg>
                        <h1 className="text-4xl font-black uppercase tracking-wider font-bold">PROMOTIONS</h1>
                      </div>
                      <p className="text-2xl text-gray-100 mb-4 font-bold">Découvrez nos offres exceptionnelles et économisez sur vos produits préférés</p>
                      <p className="text-lg text-gray-200">
                        {productsOnSale.length} {productsOnSale.length === 1 ? 'produit en promotion' : 'produits en promotion'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="container mx-auto px-4 py-8">
                  {productsLoading ? (
                    <div className="flex justify-center items-center py-20">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-somba-primary"></div>
                    </div>
                  ) : productsOnSale.length > 0 ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 mb-12">
                        {productsOnSale.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            onProductClick={handleProductClick}
                            onNavigateToCheckout={handleNavigateToCheckout}
                          />
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-16">
                      <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-12 max-w-lg mx-auto">
                        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                          <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                          </svg>
                        </div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucune promotion disponible</h3>
                        <p className="text-gray-600 mb-6">Il n'y a actuellement aucun produit en promotion.</p>
                        <button
                          onClick={() => navigate('/articles')}
                          className="px-6 py-3 bg-somba-primary text-white rounded-xl hover:bg-somba-primary/90 transition-colors"
                        >
                          Voir tous les produits
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </main>
            } />
            <Route path="/articles" element={
              <main className="min-h-screen bg-gray-50">
                {/* Hero Section */}
                <div className="bg-somba-primary text-white py-16">
                  <div className="container mx-auto px-4">
                    <div className="max-w-4xl">
                      <h1 className="text-4xl font-black mb-6 uppercase tracking-wider font-bold">CATALOGUE DES PRODUITS</h1>
                      <p className="text-2xl text-gray-100 mb-8 font-bold">Découvrez notre sélection exclusive de produits de qualité supérieure</p>
                      
                      {/* Search Bar */}
                      <form onSubmit={handleSearch} className="relative max-w-2xl">
                        <input
                          type="text"
                          placeholder="Rechercher des produits..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full px-6 py-4 pr-12 text-somba-primary bg-white/90 rounded-xl border-1 border-white shadow-lg focus:ring-2 focus:ring-white/30 focus:outline-none"
                        />
                        <button 
                          type="submit"
                          className="absolute right-2 top-2 bg-somba-accent hover:bg-somba-accent/90 text-white p-2 rounded-xl transition-colors"
                        >
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                          </svg>
                        </button>
                      </form>
                    </div>
                  </div>
                </div>

                <div className="container mx-auto px-4 py-8">
                {/* <FilterBar /> */}

                  {/* Professional Filters Section */}
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
                    {/* Active Filters Header */}
                    {(selectedCategory !== "Tous" || selectedStore !== "Tous" || searchQuery) && (
                      <div className="mb-6 pb-4 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                            <svg className="w-5 h-5 mr-2 text-somba-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.207A1 1 0 013 6.5V4z" />
                            </svg>
                            Filtres actifs
                          </h3>
                          <button
                            onClick={() => {
                              setSelectedCategory("Tous");
                              setSelectedStore("Tous");
                              setSearchQuery("");
                              navigate('/articles');
                            }}
                            className="text-sm text-gray-500 hover:text-gray-700 flex items-center space-x-1 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            <span>Effacer tout</span>
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-3">
                          {selectedCategory !== "Tous" && (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-somba-primary/10 text-somba-primary">
                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                              </svg>
                              {selectedCategory}
                            </span>
                          )}
                          {selectedStore !== "Tous" && (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-somba-accent/10 text-somba-accent">
                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                              </svg>
                              {selectedStore}
                            </span>
                          )}
                          {searchQuery && (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                              </svg>
                              Recherche: {searchQuery}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Categories Filter */}
                  <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                          <svg className="w-5 h-5 mr-2 text-somba-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                          </svg>
                          Catégories
                        </h3>
                        <div className="flex flex-wrap gap-3">
                      {['Tous', 'Électronique', 'Mode', 'Gaming', 'Électroménager', 'Sport'].map((category) => (
                        <button
                          key={category}
                          onClick={() => {
                            setSelectedCategory(category);
                                // Ne pas réinitialiser la boutique sélectionnée
                          }}
                              className={`px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 ${
                            selectedCategory === category
                                  ? 'bg-somba-primary text-white shadow-md transform scale-105'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm'
                          }`}
                        >
                          {category}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Stores Filter */}
                  <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                          <svg className="w-5 h-5 mr-2 text-somba-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                          </svg>
                          Boutiques
                        </h3>
                        <div className="flex flex-wrap gap-3">
                      {['Tous', ...shops.map(shop => shop.name)].map((store) => (
                        <button
                          key={store}
                          onClick={() => {
                            setSelectedStore(store);
                                // Ne pas réinitialiser la catégorie sélectionnée
                          }}
                              className={`px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 ${
                            selectedStore === store
                                  ? 'bg-somba-accent text-white shadow-md transform scale-105'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm'
                          }`}
                        >
                          {store}
                        </button>
                      ))}
                        </div>
                    </div>
                  </div>
                </div>

                  {/* Results info with professional styling */}
                  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-somba-primary rounded-full"></div>
                          <span className="text-lg font-semibold text-gray-900">
                            {filteredProducts.length} produit{filteredProducts.length > 1 ? 's' : ''}
                          </span>
                        </div>
                    {selectedCategory !== "Tous" && (
                          <div className="flex items-center space-x-2">
                            <span className="text-gray-500">dans</span>
                            <span className="px-3 py-1 bg-somba-primary/10 text-somba-primary rounded-full text-sm font-medium">
                              {selectedCategory}
                            </span>
                          </div>
                    )}
                    {selectedStore !== "Tous" && (
                          <div className="flex items-center space-x-2">
                            <span className="text-gray-500">chez</span>
                            <span className="px-3 py-1 bg-somba-accent/10 text-somba-accent rounded-full text-sm font-medium">
                              {selectedStore}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-500">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>Résultats filtrés</span>
                      </div>
                    </div>
                </div>

                  {/* Products Grid with professional styling */}
                {productsLoading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 mb-12">
                    {[...Array(8)].map((_, index) => (
                        <div key={index} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden animate-pulse">
                          <div className="bg-gray-200 h-64"></div>
                          <div className="p-6 space-y-4">
                          <div className="bg-gray-200 h-4 rounded w-3/4"></div>
                          <div className="bg-gray-200 h-4 rounded w-1/2"></div>
                            <div className="bg-gray-200 h-6 rounded w-1/4"></div>
                          </div>
                      </div>
                    ))}
                  </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 mb-12">
                    {displayedProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onProductClick={handleProductClick}
                        onNavigateToCheckout={handleNavigateToCheckout}
                      />
                    ))}
                  </div>
                )}

                  {/* Professional Load More Button */}
                {displayedProductsCount < filteredProducts.length && (
                    <div className="flex justify-center mb-12">
                    <button
                      onClick={handleLoadMore}
                        className="group relative px-8 py-4 bg-gradient-to-r from-somba-primary to-somba-accent text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 overflow-hidden"
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-somba-accent to-somba-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        <div className="relative flex items-center space-x-3">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                          </svg>
                          <span>Voir plus de produits</span>
                          <span className="bg-white/20 px-2 py-1 rounded-full text-sm">
                            {filteredProducts.length - displayedProductsCount}
                          </span>
                        </div>
                    </button>
                  </div>
                )}

                  {/* Professional completion message */}
                {displayedProductsCount >= filteredProducts.length && filteredProducts.length > 12 && (
                    <div className="text-center py-12">
                      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 max-w-md mx-auto">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                  </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Parcours terminé</h3>
                        <p className="text-gray-600">Tous les produits ont été affichés</p>
                      </div>
                    </div>
                  )}

                  {/* Professional empty state */}
                  {filteredProducts.length === 0 && !productsLoading && (
                    <div className="text-center py-16">
                      <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-12 max-w-lg mx-auto">
                        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                          <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                          </svg>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-900 mb-3">Aucun produit trouvé</h3>
                        <p className="text-gray-600 mb-8 leading-relaxed">
                          Nous n'avons trouvé aucun produit correspondant à vos critères. 
                          Essayez de modifier vos filtres ou de parcourir d'autres catégories.
                        </p>
                        <div className="space-y-4">
                    <button
                      onClick={() => {
                        setSelectedCategory("Tous");
                        setSelectedStore("Tous");
                      }}
                            className="w-full bg-gradient-to-r from-somba-primary to-somba-accent text-white font-semibold py-3 px-6 rounded-xl hover:shadow-lg transform hover:scale-105 transition-all duration-300"
                    >
                      Voir tous les produits
                    </button>
                          <button
                            onClick={() => {
                              setSelectedCategory("Tous");
                              setSelectedStore("Tous");
                            }}
                            className="w-full border border-gray-300 text-gray-700 font-medium py-3 px-6 rounded-xl hover:bg-gray-50 transition-colors duration-200"
                          >
                            Effacer les filtres
                          </button>
                        </div>
                      </div>
                  </div>
                )}
                </div>
              </main>
            } />
          </Routes>

          {showHeaderAndFooter && <Footer />}

          {/* Toast Notifications */}
          <Toaster position="top-right" />
        </div>
      );
    }

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <ProductsProvider>
          <CartProvider>
            <StoresProvider>
              <ShopsProvider>
                <AppWithStores />
              </ShopsProvider>
            </StoresProvider>
          </CartProvider>
        </ProductsProvider>
      </Router>
    </AuthProvider>
  );
}