import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import sellerService from '../services/sellerService';
import { useAuth } from './AuthContext';
import { getImageUrl } from '../services/api';

export interface Product {
  id: number;
  name: string;
  description: string;
  category: string;
  price: string;
  originalPrice?: string;
  promotionalPrice?: string;
  image: string;
  boutique: string;
  isOnSale?: boolean;
  visible?: boolean;
  isAdvertising?: boolean;
  rating?: number;
  reviews?: number;
  inStock?: boolean;
  stock?: number;
  sizes?: string[];
  colors?: string[];
  specifications?: { [key: string]: string };
  images?: string[];
  additionalImages?: string[];
  sellerId: number;
  storeId?: number;
  region?: string;
  channel?: string;
  stats?: {
    totalSold: number;
  };
  createdAt: string;
  updatedAt: string;
}

interface ProductsContextType {
  products: Product[];
  loading: boolean;
  error: string | null;
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateProduct: (id: number, product: Partial<Product>) => Promise<void>;
  deleteProduct: (id: number) => Promise<void>;
  getProductsBySeller: (sellerId: number) => Product[];
  getProductsByStore: (storeName: string) => Product[];
  getAllProducts: () => Product[];
  refreshProducts: () => Promise<void>;
}

type ProviderProps = { children: ReactNode };

const ProductsContext = createContext<ProductsContextType | undefined>(undefined);

// Helper function to convert API product to frontend format
const convertApiProduct = (apiProduct: any): Product => {
  console.log('convertApiProduct: Input apiProduct:', apiProduct);
  try {
    // Extract additional images from variants.additionalImages
    let additionalImages: string[] = [];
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
      additionalImages = variants.additionalImages || [];
    }

    // PRIORITÉ 1: Lire depuis apiProduct.promotionalPrice (champ direct - nouveau système)
    // PRIORITÉ 2: Fallback sur variants.promotionalPrice (compatibilité anciens produits)
    const hasPromotionalPrice = !!(apiProduct.promotionalPrice || variants?.promotionalPrice);
    const promoPriceNum = apiProduct.promotionalPrice 
      ? (typeof apiProduct.promotionalPrice === 'string' ? parseFloat(apiProduct.promotionalPrice) : apiProduct.promotionalPrice)
      : (variants?.promotionalPrice 
          ? (typeof variants.promotionalPrice === 'string' ? parseFloat(variants.promotionalPrice) : variants.promotionalPrice)
          : null);
    
    const normalPriceNum = typeof apiProduct.price === 'string' ? parseFloat(apiProduct.price) : apiProduct.price;
    
    // Note: Dans sellerController.getProducts, price = prix normal (non transformé)
    // Dans productsRoutes.js, price peut être transformé en prix promotionnel
    // On utilise apiProduct.originalPrice si disponible pour déterminer si le backend a transformé
    const backendTransformedPrice = apiProduct.originalPrice && apiProduct.originalPrice !== apiProduct.price;
    
    const converted = {
      id: apiProduct.id,
      name: apiProduct.name,
      description: apiProduct.description || '',
      category: apiProduct.category || 'Non classé',
      // price: prix normal (toujours) pour StoreManagement
      price: (() => {
        if (normalPriceNum === undefined || normalPriceNum === null || isNaN(normalPriceNum)) {
          return 'Prix non disponible';
        }
        return normalPriceNum.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
      })(),
      // promotionalPrice: le prix promotionnel formaté
      promotionalPrice: (promoPriceNum && !isNaN(promoPriceNum) && promoPriceNum > 0) ? (() => {
        return promoPriceNum.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
      })() : undefined,
      // originalPrice: si promotion existe, utiliser apiProduct.originalPrice ou le prix normal
      originalPrice: (() => {
        if (hasPromotionalPrice) {
          // Si apiProduct.originalPrice existe (depuis productsRoutes.js), l'utiliser
          if (apiProduct.originalPrice) {
            const numPrice = typeof apiProduct.originalPrice === 'string' ? parseFloat(apiProduct.originalPrice) : apiProduct.originalPrice;
            if (!isNaN(numPrice)) {
              return numPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
            }
          }
          // Sinon, utiliser le prix normal comme prix original (cas sellerController)
          if (!isNaN(normalPriceNum)) {
            return normalPriceNum.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
          }
        }
        return undefined;
      })(),
      image: getImageUrl(apiProduct.image) || 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxlbGVjdHJvbmljcyUyMHNob3B8ZW58MXx8fHwxNzU1NTk0MzAwfDA&ixlib=rb-4.1.0&q=80&w=1080',
      boutique: apiProduct.shop_name || apiProduct.store_name || 'Boutique',
      // isOnSale est vrai si promotionalPrice existe (champ direct ou variants)
      isOnSale: !!(apiProduct.promotionalPrice || variants?.promotionalPrice),
      rating: apiProduct.rating || 0,
      reviews: apiProduct.reviews_count || 0,
      inStock: apiProduct.stock > 0,
      stock: apiProduct.stock !== undefined && apiProduct.stock !== null ? Number(apiProduct.stock) : 0,
      sizes: apiProduct.sizes || [],
      colors: apiProduct.colors || [],
      specifications: apiProduct.specifications || {},
      images: apiProduct.images?.map((img: string) => getImageUrl(img)) || [],
      additionalImages: additionalImages.map((img: string) => getImageUrl(img)).filter((img): img is string => img !== undefined),
      sellerId: apiProduct.sellerId || 0,
      storeId: apiProduct.storeId || apiProduct.sellerId || 0,
      region: apiProduct.region || 'République du Congo',
      channel: apiProduct.channel || 'Direct',
      stats: {
        totalSold: apiProduct.totalSold || 0  // Changed from random to 0 for consistency
      },
      createdAt: apiProduct.createdAt || new Date().toISOString().split('T')[0],
      updatedAt: apiProduct.updatedAt || new Date().toISOString().split('T')[0],
    };
    console.log('convertApiProduct: Converted product with additionalImages:', converted.additionalImages);
    return converted;
  } catch (error) {
    console.error('convertApiProduct: Error converting product:', error, 'Input:', apiProduct);
    throw error;
  }
};

// Internal component that can use hooks
function ProductsProviderInner({ children }: ProviderProps) {
  let user = null;
  try {
    const auth = useAuth();
    user = auth.user;
  } catch (error) {
    // AuthProvider not available during hot reload
    console.warn('AuthProvider not available, skipping product loading');
  }
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load products from API on mount and when user changes
  useEffect(() => {
    const loadProducts = async () => {
      console.log('loadProducts: Starting product loading, user:', user);
      if (!user) {
        console.log('loadProducts: No user, setting empty products');
        setProducts([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        // Check if user has seller role before trying to load seller products
        const userRole = user.role;
        console.log('loadProducts: User role:', userRole);
        if (userRole !== 'seller' && userRole !== 'superadmin') {
          console.log('User is not a seller, skipping seller product loading');
          setProducts([]);
          setLoading(false);
          return;
        }

        // Get all stores for the current user first
        console.log('loadProducts: Calling sellerService.getShops()');
        const storesResponse = await sellerService.getShops();
        console.log('loadProducts: storesResponse:', storesResponse);
        if (!storesResponse.success) {
          // If we get a 403 error, user doesn't have seller permissions
          if (storesResponse.error?.includes('403') || storesResponse.error?.includes('vendeur') || storesResponse.error?.includes('seller')) {
            console.log('User does not have seller permissions, skipping product loading');
            setProducts([]);
            setLoading(false);
            return;
          }
          throw new Error(storesResponse.error);
        }

        const userStores = storesResponse.data || [];
        const allProducts: Product[] = [];

        // For each store, get its products
        for (const store of userStores) {
          console.log(`loadProducts: Loading products for store: ${store.name} (ID: ${store.id})`);
          try {
            console.log(`loadProducts: Calling sellerService.getProducts(${store.id.toString()})`);
            const productsResponse = await sellerService.getProducts(store.id.toString());
            console.log(`loadProducts: productsResponse for store ${store.id}:`, productsResponse);
            if (productsResponse.success && productsResponse.data) {
              const storeProducts = productsResponse.data.products || [];
              console.log(`loadProducts: Found ${storeProducts.length} products for store ${store.name}`);
              // Convert API response to frontend format and add store info
              const convertedProducts: Product[] = storeProducts.map((apiProduct: any) => {
                console.log(`loadProducts: Converting product:`, apiProduct);
                return {
                  ...convertApiProduct(apiProduct),
                  boutique: store.name,
                  sellerId: store.seller_id,
                  storeId: store.id
                };
              });
              allProducts.push(...convertedProducts);
            } else {
              console.warn(`loadProducts: Failed to get products for store ${store.id}:`, productsResponse.error);
            }
          } catch (error) {
            console.warn(`Error loading products for store ${store.id}:`, error);
          }
        }

        console.log(`loadProducts: Setting ${allProducts.length} products`);
        setProducts(allProducts);
      } catch (err) {
        console.error('Error loading products:', err);
        const error = err as any;
        console.error('Error details:', {
          message: error?.message,
          response: error?.response?.data,
          status: error?.response?.status,
          url: error?.config?.url
        });
        setError('Erreur de connexion au serveur');
      } finally {
        console.log('loadProducts: Finished loading, setting loading to false');
        setLoading(false);
      }
    };

    loadProducts();
  }, [user]);

  const refreshProducts = async () => {
    if (!user) {
      setProducts([]);
      return;
    }

    // Check if user has seller role before trying to load seller products
    const userRole = user.role;
    if (userRole !== 'seller' && userRole !== 'superadmin') {
      console.log('User is not a seller, skipping seller product refresh');
      setProducts([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // Get all stores for the current user first
      const storesResponse = await sellerService.getShops();
      if (!storesResponse.success) {
        // If we get a 403 error, user doesn't have seller permissions
        if (storesResponse.error?.includes('403') || storesResponse.error?.includes('vendeur') || storesResponse.error?.includes('seller')) {
          console.log('User does not have seller permissions, skipping product refresh');
          setProducts([]);
          return;
        }
        throw new Error(storesResponse.error);
      }

      const userStores = storesResponse.data || [];
      const allProducts: Product[] = [];

      // For each store, get its products
      for (const store of userStores) {
        console.log(`Loading products for store: ${store.name} (ID: ${store.id}, seller_id: ${store.seller_id})`);
        try {
          const productsResponse = await sellerService.getProducts(store.id.toString());
          console.log(`Products response for store ${store.id}:`, productsResponse);
          if (productsResponse.success && productsResponse.data) {
            const storeProducts = productsResponse.data.products || [];
            console.log(`Found ${storeProducts.length} products for store ${store.name}`);
            // Convert API response to frontend format and add store info
            const convertedProducts: Product[] = storeProducts.map((apiProduct: any) => ({
              ...convertApiProduct(apiProduct),
              boutique: store.name,
              sellerId: store.seller_id,
              storeId: store.id
            }));
            allProducts.push(...convertedProducts);
          } else {
            console.warn(`Failed to get products for store ${store.id}:`, productsResponse.error);
          }
        } catch (error) {
          console.warn(`Error loading products for store ${store.id}:`, error);
        }
      }
      console.log(`Total products loaded: ${allProducts.length}`);

      setProducts(allProducts);
      setError(null);
    } catch (err) {
      console.error('Error refreshing products:', err);
      setError('Erreur de connexion au serveur');
    } finally {
      setLoading(false);
    }
  };

  const addProduct = async (newProduct: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => {
    console.log('🔥🔥🔥 addProduct START - Full newProduct data:', JSON.stringify(newProduct, null, 2));
    try {
      // Check if user has seller role before trying to add products
      if (!user) {
        throw new Error('Vous devez être connecté pour ajouter un produit');
      }

      const userRole = user.role;
      if (userRole !== 'seller' && userRole !== 'superadmin') {
        throw new Error('Seuls les vendeurs peuvent ajouter des produits');
      }

      // Extract shopId from the product data
      const shopId = newProduct.storeId?.toString();
      console.log('🔥🔥🔥 Adding product with shopId:', shopId, 'storeId from product:', newProduct.storeId);
      console.log('🔥🔥🔥 newProduct.boutique:', newProduct.boutique);

      if (!shopId) {
        console.error('🔥🔥🔥 ShopId is missing! newProduct.storeId:', newProduct.storeId);
        throw new Error('ShopId is required to create a product');
      }

      // Prepare product data for API call - Alibaba Algorithm
      const priceValue = newProduct.price || 0;
      // Handle both string and number types
      const priceString = typeof priceValue === 'string' ? priceValue : priceValue.toString();
      const numericPrice = typeof priceValue === 'number' ? priceValue : parseFloat(priceString.replace(/[^\d.-]/g, ''));
      console.log('🔥🔥🔥 Price processing:', { priceValue, priceString, numericPrice, isNaN: isNaN(numericPrice) });

      // Extract sizes and colors from attributes for display compatibility
      const attributes = (newProduct as any).attributes || [];
      const sizes = attributes.find((attr: any) => attr.name?.toLowerCase() === 'taille' || attr.name?.toLowerCase() === 'size')?.values || [];
      const colors = attributes.find((attr: any) => attr.name?.toLowerCase() === 'couleur' || attr.name?.toLowerCase() === 'color')?.values || [];

      // S'assurer que le prix promotionnel est inclus dans variants
      const variantsData = (newProduct as any).variants || {};
      // Si promotionalPrice est fourni directement, l'ajouter à variants
      if ((newProduct as any).promotionalPrice !== undefined) {
        variantsData.promotionalPrice = typeof (newProduct as any).promotionalPrice === 'number' 
          ? (newProduct as any).promotionalPrice 
          : parseFloat((newProduct as any).promotionalPrice) || undefined;
      }

      // Include variants and other fields from ProductVariantModal
      const productData = {
        name: newProduct.name || 'Nouveau produit',
        description: newProduct.description || '',
        price: isNaN(numericPrice) ? 0 : numericPrice, // Default to 0 if invalid
        stock: parseInt((newProduct as any).stock) || 10, // Default stock, can be updated later
        category: newProduct.category || 'Non classé',
        image: newProduct.image || '',
        // Include variants data if present (from ProductVariantModal) avec promotionalPrice inclus
        variants: variantsData,
        attributes: attributes,
        sizes: sizes,
        colors: colors,
        brand: (newProduct as any).brand || '',
        mainImage: (newProduct as any).mainImage || '',
        images: (newProduct as any).images || [],
        additionalImages: (newProduct as any).additionalImages || [],
        isActive: (newProduct as any).isActive !== false,
        // Garder promotionalPrice pour compatibilité
        promotionalPrice: (newProduct as any).promotionalPrice ? parseFloat((newProduct as any).promotionalPrice) : undefined
      };

      console.log('🔥🔥🔥 Final productData being sent to API:', JSON.stringify(productData, null, 2));
      console.log('🔥🔥🔥 Calling createProduct with shopId:', shopId, 'and productData keys:', Object.keys(productData));

      // Call backend API to create product
      console.log('🔥🔥🔥 Creating product for shopId:', shopId, 'with productData:', productData);
      const response = await sellerService.createProduct(shopId, productData);
      console.log('🔥🔥🔥 Create product response:', response);

      if (response.success && response.data) {
        console.log('🔥🔥🔥 Product creation successful! Response data:', response.data);
        // Add the product locally to avoid disappearing if refresh fails
        const newProductData = {
          id: response.data.id || Date.now(),
          name: newProduct.name,
          description: newProduct.description || '',
          category: newProduct.category || 'Non classé',
          price: newProduct.price,
          originalPrice: newProduct.originalPrice,
          image: newProduct.image || 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxlbGVjdHJvbmljcyUyMHNob3B8ZW58MXx8fHwxNzU1NTk0MzAwfDA&ixlib=rb-4.1.0&q=80&w=1080',
          boutique: newProduct.boutique,
          isOnSale: newProduct.originalPrice !== undefined,
          rating: 4.5,
          reviews: 0,
          inStock: true,
          sizes: newProduct.sizes || [],
          colors: newProduct.colors || [],
          specifications: newProduct.specifications || {},
          images: newProduct.images || [],
          sellerId: newProduct.sellerId,
          storeId: newProduct.storeId,
          region: 'République du Congo',
          channel: 'Direct',
          stats: { totalSold: 0 },
          createdAt: new Date().toISOString().split('T')[0],
          updatedAt: new Date().toISOString().split('T')[0]
        };
        setProducts((prev: Product[]) => [...prev, newProductData]);

        // Also refresh global products for HomePage trending products
        if ((window as any).refreshGlobalProducts) {
          await (window as any).refreshGlobalProducts();
        }
      } else {
        console.error('🔥🔥🔥 Product creation failed! Response:', response);
        throw new Error(response.error || 'Erreur lors de la création du produit');
      }
    } catch (err) {
      console.error('🔥🔥🔥 Error adding product:', err);
      const error = err as any;
      console.error('🔥🔥🔥 Error details:', {
        message: error?.message,
        stack: error?.stack,
        name: error?.name,
        response: error?.response?.data,
        status: error?.response?.status
      });
      throw new Error('Erreur lors de l\'ajout du produit');
    }
  };

  const updateProduct = async (id: number, updatedProduct: Partial<Product>) => {
    console.log('🔥🔥🔥 updateProduct START - Product ID:', id, 'Data:', JSON.stringify(updatedProduct, null, 2));
    try {
      // Find the product to get its storeId
      const productToUpdate = products.find((product: Product) => product.id === id);
      if (!productToUpdate) {
        throw new Error('Produit non trouvé');
      }

      const shopId = productToUpdate.storeId?.toString();
      console.log('🔥🔥🔥 Updating product with shopId:', shopId, 'productId:', id);

      if (!shopId) {
        console.error('🔥🔥🔥 ShopId is missing! productToUpdate.storeId:', productToUpdate.storeId);
        throw new Error('ShopId is required to update a product');
      }

      // Prepare product data for API call - similar to addProduct
      const priceString = String(updatedProduct.price || productToUpdate.price || '0');
      const numericPrice = parseFloat(priceString.replace(/[^\d.-]/g, ''));
      console.log('🔥🔥🔥 Update Price processing:', { priceString, numericPrice, isNaN: isNaN(numericPrice) });

      // Extract sizes and colors from attributes for display compatibility
      const attributes = (updatedProduct as any).attributes || [];
      const sizes = attributes.find((attr: any) => attr.name?.toLowerCase() === 'taille' || attr.name?.toLowerCase() === 'size')?.values || [];
      const colors = attributes.find((attr: any) => attr.name?.toLowerCase() === 'couleur' || attr.name?.toLowerCase() === 'color')?.values || [];

      // Get stock value - need to handle the conversion from inStock boolean to stock number
      // Préserver le stock existant par défaut, pas 10
      let stockValue = productToUpdate.stock !== undefined ? productToUpdate.stock : 0;
      
      if ((updatedProduct as any).stock !== undefined && (updatedProduct as any).stock !== null) {
        const stockStr = String((updatedProduct as any).stock);
        // Si c'est une chaîne vide, considérer comme 0, sinon parser
        if (stockStr.trim() === '') {
          stockValue = 0;
        } else {
          const parsedStock = parseInt(stockStr);
          // Utiliser 0 si c'est valide (0 est falsy mais doit être accepté), seulement NaN devient le stock existant
          stockValue = isNaN(parsedStock) ? (productToUpdate.stock !== undefined ? productToUpdate.stock : 0) : parsedStock;
        }
      } else if (productToUpdate.inStock !== undefined) {
        // Si inStock est fourni mais pas stock, utiliser la logique inStock
        stockValue = productToUpdate.inStock ? (productToUpdate.stock !== undefined ? productToUpdate.stock : 10) : 0;
      }

      // S'assurer que le prix promotionnel est inclus dans variants
      const variantsData = (updatedProduct as any).variants || {};
      // Si promotionalPrice est fourni directement, l'ajouter à variants
      if ((updatedProduct as any).promotionalPrice !== undefined) {
        variantsData.promotionalPrice = typeof (updatedProduct as any).promotionalPrice === 'number' 
          ? (updatedProduct as any).promotionalPrice 
          : parseFloat((updatedProduct as any).promotionalPrice) || undefined;
      }

      // Include variants and other fields
      const productData = {
        name: updatedProduct.name || productToUpdate.name || 'Produit mis à jour',
        description: updatedProduct.description || productToUpdate.description || '',
        price: isNaN(numericPrice) ? 0 : numericPrice,
        stock: stockValue,
        category: updatedProduct.category || productToUpdate.category || 'Non classé',
        image: updatedProduct.image || productToUpdate.image || '',
        // Include variants data if present (avec promotionalPrice inclus)
        variants: variantsData,
        attributes: attributes,
        sizes: sizes,
        colors: colors,
        brand: (updatedProduct as any).brand || '',
        mainImage: (updatedProduct as any).mainImage || '',
        images: (updatedProduct as any).images || [],
        additionalImages: (updatedProduct as any).additionalImages || [],
        isActive: (updatedProduct as any).isActive !== false,
        // Garder promotionalPrice pour compatibilité
        promotionalPrice: (updatedProduct as any).promotionalPrice ? parseFloat((updatedProduct as any).promotionalPrice) : undefined
      };

      console.log('🔥🔥🔥 Update Final productData being sent to API:', JSON.stringify(productData, null, 2));

      // Call backend API to update product
      console.log('🔥🔥🔥 Updating product for shopId:', shopId, 'productId:', id);
      const response = await sellerService.updateProduct(shopId, id.toString(), productData);
      console.log('🔥🔥🔥 Update product response:', response);

      if (response.success) {
        console.log('🔥🔥🔥 Product update successful!');

        // Update local state immediately for better UX
        setProducts((prev: Product[]) => prev.map((product: Product) =>
          product.id === id
            ? { ...product, ...updatedProduct, updatedAt: new Date().toISOString().split('T')[0] }
            : product
        ));

        // Refresh from API to ensure synchronization
        await refreshProducts();
      } else {
        console.error('🔥🔥🔥 Product update failed! Response:', response);
        throw new Error(response.error || 'Erreur lors de la mise à jour du produit');
      }
    } catch (err) {
      console.error('🔥🔥🔥 Error updating product:', err);
      const error = err as any;
      console.error('🔥🔥🔥 Error details:', {
        message: error?.message,
        stack: error?.stack,
        name: error?.name,
        response: error?.response?.data,
        status: error?.response?.status
      });
      throw new Error('Erreur lors de la mise à jour du produit');
    }
  };

  const deleteProduct = async (id: number) => {
    try {
      // Find the product to get its storeId
      const productToDelete = products.find((product: Product) => product.id === id);
      if (!productToDelete) {
        throw new Error('Produit non trouvé');
      }

      // Call API to delete product from backend
      const deleteResponse = await sellerService.deleteProduct(productToDelete.storeId!.toString(), id.toString());
      if (!deleteResponse.success) {
        throw new Error(deleteResponse.error || 'Erreur lors de la suppression du produit');
      }

      // Refresh from API to ensure synchronization
      await refreshProducts();
    } catch (err: any) {
      console.error('Error deleting product:', err);
      // Preserve the original error message if it's a string, otherwise use generic message
      const errorMessage = typeof err?.message === 'string' ? err.message : 'Erreur lors de la suppression du produit';
      throw new Error(errorMessage);
    }
  };

  const getProductsBySeller = (sellerId: number) => {
    return products.filter((product: Product) => product.sellerId === sellerId);
  };

  const getProductsByStore = (storeName: string) => {
    return products.filter((product: Product) => product.boutique === storeName);
  };

  const getAllProducts = () => {
    return products;
  };

  return (
    <ProductsContext.Provider value={{
      products,
      loading,
      error,
      addProduct,
      updateProduct,
      deleteProduct,
      getProductsBySeller,
      getProductsByStore,
      getAllProducts,
      refreshProducts
    }}>
      {children}
    </ProductsContext.Provider>
  ) as ReactNode;
}

export function ProductsProvider({ children }: ProviderProps) {
  return (
    <ProductsProviderInner>
      {children}
    </ProductsProviderInner>
  );
}

export function useProducts() {
  const context = useContext(ProductsContext);
  if (context === undefined) {
    throw new Error('useProducts must be used within a ProductsProvider');
  }
  return context;
}