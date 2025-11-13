import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import cartService from '../services/cartService';
import { CartItem as ApiCartItem } from '../services/api';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';

export interface CartItem {
  id: number; // ID du cart_item (pour les mises à jour)
  productId?: number; // ID du produit (pour identifier les produits identiques)
  name: string;
  price: string;
  image: string;
  boutique: string;
  quantity: number;
  unitPrice: number; // Prix en nombre pour les calculs
  stock: number; // Stock disponible
  selectedSize?: string;
  selectedColor?: string;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (product: any) => Promise<void>;
  removeFromCart: (id: number) => Promise<void>;
  updateQuantity: (id: number, quantity: number) => Promise<void>;
  clearCart: (silent?: boolean) => Promise<void>;
  getTotalItems: () => number;
  getTotalPrice: () => number;
  loading: boolean;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [cartClearedManually, setCartClearedManually] = useState(false);
  const [apiFailed, setApiFailed] = useState(false); // Flag pour détecter les échecs API

  let isAuthenticated = false;
  try {
    const auth = useAuth();
    isAuthenticated = auth.isAuthenticated;
  } catch (error) {
    // AuthProvider not available during hot reload
    console.warn('AuthProvider not available, using default cart state');
  }

  // Convert API cart item to frontend cart item
  const convertApiCartItem = (apiItem: ApiCartItem): CartItem => {
    // Normaliser le prix : convertir en entier si les décimales sont nulles (.00)
    const priceNumber = typeof apiItem.price === 'number' 
      ? apiItem.price 
      : parseFloat(String(apiItem.price));
    const normalizedPrice = priceNumber % 1 === 0 ? Math.floor(priceNumber) : priceNumber;
    
    // L'ID doit être l'ID du cart_item (pas le product_id) pour pouvoir mettre à jour correctement
    // Si apiItem.id n'existe pas, utiliser product_id comme fallback (mais ce ne devrait pas arriver)
    const cartItemId = apiItem.id || (apiItem as any).product_id;
    
    return {
      id: cartItemId, // Utiliser l'ID du cart_item pour pouvoir le mettre à jour
      productId: (apiItem as any).product_id || undefined, // Stocker aussi l'ID du produit pour identifier les produits identiques
      name: apiItem.name,
      price: normalizedPrice.toString(),
      image: apiItem.image || '',
      boutique: apiItem.shop_name || '',
      quantity: apiItem.quantity,
      unitPrice: normalizedPrice,
      stock: apiItem.stock || 0,
      selectedSize: undefined,
      selectedColor: undefined
    };
  };

  // Load cart from API when user is authenticated
  const loadCartFromAPI = async () => {
    if (!isAuthenticated || cartClearedManually || apiFailed) {
      console.log('🔄 loadCartFromAPI ignoré:', { isAuthenticated, cartClearedManually, apiFailed });
      return;
    }

    console.log('📥 Chargement du panier depuis l\'API...');
    try {
      const response = await cartService.getCart();
      console.log('📡 Réponse API getCart:', response);
      
      if (response.success && response.data) {
        const convertedItems = response.data.items.map(convertApiCartItem);
        
        // Les items sont déjà regroupés côté backend grâce à la contrainte unique
        // Pas besoin de regrouper ici, on garde les items tels quels
        // Si jamais il y avait des doublons (ce qui ne devrait pas arriver avec la contrainte unique),
        // on les regroupe par ID de produit au cas où
        const groupedItems = convertedItems.reduce((acc: CartItem[], item: CartItem) => {
          // Vérifier si un produit avec le même ID (product_id) existe déjà
          // Note: On utilise l'ID tel quel car c'est l'ID du cart_item, pas le product_id
          // Avec la contrainte unique en base, il ne devrait pas y avoir de doublons
          const existing = acc.find(i => i.id === item.id);
          if (existing) {
            console.warn('⚠️ Item dupliqué trouvé avec même cart_item ID:', item.id);
            // Ne pas fusionner car ils ont le même ID de cart_item (ne devrait pas arriver)
            acc.push(item);
          } else {
            acc.push(item);
          }
          return acc;
        }, []);
        
        console.log('✅ Panier chargé:', groupedItems);
        setItems(groupedItems);
      } else {
        console.log('⚠️ Aucun article dans le panier ou erreur:', response);
        setItems([]);
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement du panier:', error);
      console.log('🔄 Basculement en mode local à cause de l\'échec API');
      setApiFailed(true); // Marquer l'API comme ayant échoué
    }
  };

  // Load cart on mount and when authentication changes
  useEffect(() => {
    setApiFailed(false); // Réinitialiser le flag d'échec API quand l'authentification change
    loadCartFromAPI();
  }, [isAuthenticated]);

  const parsePrice = (priceString: string | number): number => {
    // Si c'est déjà un nombre, le retourner directement
    if (typeof priceString === 'number') {
      return priceString;
    }
    
    // Si c'est une string, extraire le nombre
    // Gère "25.000 F CFA", "25 000,00 F CFA", "25000", etc.
    const cleaned = priceString.toString().replace(/[^\d.,]/g, '').replace(',', '.');
    const parsed = parseFloat(cleaned);
    
    // Retourner 0 si le parsing échoue
    return isNaN(parsed) ? 0 : parsed;
  };

  const addToCart = async (product: any) => {
    setLoading(true);
    setCartClearedManually(false); // Réinitialiser le flag pour permettre le rechargement normal
    try {
      if (isAuthenticated && !apiFailed) {
        console.log('🛒 Ajout au panier via API pour utilisateur connecté:', {
          productId: product.id,
          productName: product.name,
          quantity: product.quantity || 1
        });
        
        // Use API - send to backend
        const response = await cartService.addToCart({
          productId: product.id,
          quantity: product.quantity || 1
        });
        
        console.log('📡 Réponse API addToCart:', response);
        
        if (response.success) {
          // Mettre à jour l'état local immédiatement pour un feedback visuel rapide
          const unitPrice = parsePrice(product.price);
          // Utiliser le stock du produit, ou récupérer depuis l'item existant, ou utiliser 0 comme fallback
          let availableStock = product.stock;
          if (availableStock === undefined || availableStock === null) {
            // Si le stock n'est pas dans le produit, vérifier dans l'item existant du panier
            const existingItem = items.find(item => 
              (item.productId && item.productId === product.id) || 
              (!item.productId && item.id === product.id)
            );
            availableStock = existingItem ? existingItem.stock : 0;
          }
          if (availableStock === undefined || availableStock === null) {
            availableStock = 0;
          }
          
          setItems(currentItems => {
            const existingItem = currentItems.find(item => item.id === product.id);
            if (existingItem) {
              // Produit déjà dans le panier - vérifier le stock avant d'augmenter
              const quantityToAdd = product.quantity || 1;
              const newQuantity = existingItem.quantity + quantityToAdd;
              
              if (newQuantity > availableStock) {
                // Vérifier si la quantité actuelle dépasse déjà le stock
                const currentQuantity = existingItem.quantity;
                if (currentQuantity >= availableStock) {
                  toast.warning(`Stock limité ! Maximum ${availableStock} unité(s) disponible(s). Vous avez déjà ${currentQuantity} unité(s) dans le panier.`);
                  return currentItems; // Ne pas modifier la quantité si elle dépasse déjà le stock
                }
                // Limiter à la quantité disponible en stock
                const maxQuantity = availableStock;
                toast.warning(`Stock limité ! Maximum ${availableStock} unité(s) disponible(s). Quantité ajustée à ${maxQuantity}`);
                return currentItems.map(item => {
                  const isMatch = (item.productId && item.productId === product.id) || 
                                 (!item.productId && item.id === product.id);
                  return isMatch ? { ...item, quantity: maxQuantity } : item;
                });
              }
              
              toast.success(`Quantité de ${product.name} augmentée`);
              return currentItems.map(item => {
                const isMatch = (item.productId && item.productId === product.id) || 
                               (!item.productId && item.id === product.id);
                return isMatch ? { ...item, quantity: newQuantity } : item;
              });
            } else {
              // Nouveau produit ajouté au panier - vérifier le stock
              const requestedQuantity = product.quantity || 1;
              const finalQuantity = requestedQuantity > availableStock ? availableStock : requestedQuantity;
              
              if (requestedQuantity > availableStock) {
                toast.warning(`Stock limité ! Seulement ${availableStock} unité(s) disponible(s). Quantité ajustée à ${finalQuantity}`);
              } else {
                toast.success(`${product.name} ajouté au panier`);
              }
              
              // Pour un nouveau produit, on utilise temporairement product.id comme cart_item id
              // Le vrai cart_item id sera mis à jour quand on rechargera depuis l'API
              return [...currentItems, {
                id: product.id, // Temporaire, sera remplacé par le vrai cart_item id lors du rechargement
                productId: product.id, // Stocker l'ID du produit pour identifier les produits identiques
                name: product.name,
                price: product.price,
                image: product.image,
                boutique: product.boutique || product.shop_name,
                quantity: finalQuantity,
                unitPrice,
                stock: availableStock,
                selectedSize: product.selectedSize,
                selectedColor: product.selectedColor
              }];
            }
          });
          
          // Ne pas recharger depuis l'API immédiatement pour éviter d'écraser les vérifications de stock
          // Le panier sera synchronisé lors du prochain chargement ou modification
          // setTimeout(() => {
          //   loadCartFromAPI();
          // }, 500);
        } else {
          console.error('❌ Erreur API addToCart:', response.error);
          console.log('🔄 Basculement en mode local à cause de l\'échec API');
          setApiFailed(true); // Marquer l'API comme ayant échoué
          
          // Fallback en mode local
          const unitPrice = parsePrice(product.price);
          const availableStock = product.stock || 0;
          setItems(currentItems => {
            const existingItem = currentItems.find(item => 
              (item.productId && item.productId === product.id) || 
              (!item.productId && item.id === product.id)
            );
            if (existingItem) {
              // Produit déjà dans le panier - vérifier le stock avant d'augmenter
              const quantityToAdd = product.quantity || 1;
              const newQuantity = existingItem.quantity + quantityToAdd;
              
              if (newQuantity > availableStock) {
                // Limiter à la quantité disponible en stock
                const maxQuantity = Math.max(existingItem.quantity, availableStock);
                toast.warning(`Stock limité ! Maximum ${availableStock} unité(s) disponible(s). Quantité ajustée à ${maxQuantity} (mode local)`);
                return currentItems.map(item => {
                  const isMatch = (item.productId && item.productId === product.id) || 
                                 (!item.productId && item.id === product.id);
                  return isMatch ? { ...item, quantity: maxQuantity } : item;
                });
              }
              
              toast.success(`Quantité de ${product.name} augmentée (mode local)`);
              return currentItems.map(item => {
                const isMatch = (item.productId && item.productId === product.id) || 
                               (!item.productId && item.id === product.id);
                return isMatch ? { ...item, quantity: newQuantity } : item;
              });
            }
            
            // Nouveau produit ajouté au panier - vérifier le stock
            const requestedQuantity = product.quantity || 1;
            const finalQuantity = requestedQuantity > availableStock ? availableStock : requestedQuantity;
            
            if (requestedQuantity > availableStock) {
              toast.warning(`Stock limité ! Seulement ${availableStock} unité(s) disponible(s). Quantité ajustée à ${finalQuantity} (mode local)`);
            } else {
              toast.success(`${product.name} ajouté au panier (mode local)`);
            }
            
            return [...currentItems, {
              id: product.id, // Temporaire
              productId: product.id, // Stocker l'ID du produit
              name: product.name,
              price: product.price,
              image: product.image,
              boutique: product.boutique,
              quantity: finalQuantity,
              unitPrice,
              stock: availableStock,
              selectedSize: product.selectedSize,
              selectedColor: product.selectedColor
            }];
          });
        }
      } else {
        // Fallback to local storage for non-authenticated users
        const unitPrice = parsePrice(product.price);
        // Utiliser le stock du produit, ou récupérer depuis l'item existant, ou utiliser 0 comme fallback
        let availableStock = product.stock;
        if (availableStock === undefined || availableStock === null) {
          // Si le stock n'est pas dans le produit, vérifier dans l'item existant du panier
          const existingItem = items.find(item => 
            (item.productId && item.productId === product.id) || 
            (!item.productId && item.id === product.id)
          );
          availableStock = existingItem ? existingItem.stock : 0;
        }
        if (availableStock === undefined || availableStock === null) {
          availableStock = 0;
        }

        setItems(currentItems => {
          const existingItem = currentItems.find(item => 
            (item.productId && item.productId === product.id) || 
            (!item.productId && item.id === product.id)
          );

          if (existingItem) {
            // Produit déjà dans le panier - vérifier le stock avant d'augmenter
            const quantityToAdd = product.quantity || 1;
            const newQuantity = existingItem.quantity + quantityToAdd;
            
            if (newQuantity > availableStock) {
              // Limiter à la quantité disponible en stock
              const maxQuantity = Math.max(existingItem.quantity, availableStock);
              toast.warning(`Stock limité ! Maximum ${availableStock} unité(s) disponible(s). Quantité ajustée à ${maxQuantity}`);
              return currentItems.map(item => {
                const isMatch = (item.productId && item.productId === product.id) || 
                               (!item.productId && item.id === product.id);
                return isMatch ? { ...item, quantity: maxQuantity } : item;
              });
            }
            
            toast.success(`Quantité de ${product.name} augmentée`);
            return currentItems.map(item => {
              const isMatch = (item.productId && item.productId === product.id) || 
                             (!item.productId && item.id === product.id);
              return isMatch ? { ...item, quantity: newQuantity } : item;
            });
          }

          // Nouveau produit ajouté au panier - vérifier le stock
          const requestedQuantity = product.quantity || 1;
          const finalQuantity = requestedQuantity > availableStock ? availableStock : requestedQuantity;
          
          if (requestedQuantity > availableStock) {
            toast.warning(`Stock limité ! Seulement ${availableStock} unité(s) disponible(s). Quantité ajustée à ${finalQuantity}`);
          } else {
            toast.success(`${product.name} ajouté au panier`);
          }

          return [...currentItems, {
            id: product.id, // Temporaire
            productId: product.id, // Stocker l'ID du produit
            name: product.name,
            price: product.price,
            image: product.image,
            boutique: product.boutique,
            quantity: finalQuantity,
            unitPrice,
            stock: availableStock,
            selectedSize: product.selectedSize,
            selectedColor: product.selectedColor
          }];
        });
      }
    } catch (error) {
      console.error('Erreur lors de l\'ajout au panier:', error);
      toast.error('Erreur lors de l\'ajout au panier');
    } finally {
      setLoading(false);
    }
  };

  const removeFromCart = async (id: number) => {
    setLoading(true);
    setCartClearedManually(false); // Réinitialiser le flag pour permettre le rechargement normal
    try {
      if (isAuthenticated) {
        // Use API
        const response = await cartService.removeFromCart(id);
        if (response.success) {
          await loadCartFromAPI(); // Refresh cart
          toast.success('Article supprimé du panier');
        } else {
          // If cart item not found (404), refresh cart to sync with server
          if (response.error && (response.error.includes('not found') || response.error.includes('Cart item not found'))) {
            console.log('Cart item not found, refreshing cart from server...');
            await loadCartFromAPI();
            toast.error('Article déjà supprimé, panier synchronisé');
          } else {
            toast.error(response.error || 'Erreur lors de la suppression');
          }
        }
      } else {
        // Fallback to local state
        setItems(currentItems => currentItems.filter(item => item.id !== id));
        toast.success('Article supprimé du panier');
      }
    } catch (error: any) {
      console.error('Erreur lors de la suppression du panier:', error);
      // If it's a 404 error (cart item not found), refresh cart
      if (error.response?.status === 404 || error.response?.status === 400) {
        console.log('Cart item not found (404/400), refreshing cart from server...');
        await loadCartFromAPI();
        toast.error('Article déjà supprimé, panier synchronisé');
      } else {
        toast.error('Erreur lors de la suppression du panier');
      }
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (id: number, quantity: number) => {
    console.log('🔄 updateQuantity called with:', { id, quantity, currentItems: items.length });

    // Prevent multiple simultaneous operations
    if (loading) {
      console.log('⚠️ Update already in progress, ignoring...');
      return;
    }

    // Validate quantity - if 0 or less, remove item from cart
    if (quantity <= 0) {
      console.log('🔄 Quantity <= 0, removing item from cart:', id);
      await removeFromCart(id);
      return;
    }

    // Additional validation - ensure quantity is a valid number and at least 1
    if (!Number.isInteger(quantity) || quantity < 1) {
      console.error('❌ Invalid quantity:', quantity);
      toast.error('Quantité invalide. La quantité minimale est 1.');
      return;
    }

    setLoading(true);
    setCartClearedManually(false); // Réinitialiser le flag pour permettre le rechargement normal

    try {
      if (isAuthenticated) {
        console.log('📤 Updating cart item quantity:', { cartItemId: id, quantity });

        // Vérifier le stock avant de mettre à jour
        const currentItem = items.find(item => item.id === id);
        if (currentItem && currentItem.stock !== undefined && currentItem.stock !== null) {
          if (quantity > currentItem.stock) {
            toast.warning(`Stock limité ! Maximum ${currentItem.stock} unité(s) disponible(s).`);
            quantity = currentItem.stock;
          }
        }

        // Optimistic update - update UI immediately for better UX
        setItems(currentItems =>
          currentItems.map(item =>
            item.id === id ? { ...item, quantity } : item
          )
        );

        // Use API
        const response = await cartService.updateCartItem(id, { quantity });
        console.log('📡 Update cart item response:', response);

        if (response.success) {
          console.log('✅ Cart item updated successfully');
          // Ne pas recharger immédiatement pour éviter d'écraser la mise à jour optimiste
          // Le panier sera synchronisé lors du prochain chargement ou action
          // await loadCartFromAPI(); // Refresh cart to ensure sync
        } else {
          console.error('❌ Cart update failed:', response.error);

          // Revert optimistic update on failure
          await loadCartFromAPI();

          // If cart item not found (404), refresh cart to sync with server
          if (response.error && (response.error.includes('not found') || response.error.includes('Cart item not found'))) {
            console.log('Cart item not found, refreshing cart from server...');
            toast.error('Article non trouvé, panier synchronisé');
          } else {
            toast.error(response.error || 'Erreur lors de la mise à jour');
          }
        }
      } else {
        console.log('📱 Updating local cart quantity');
        // Fallback to local state
        setItems(currentItems =>
          currentItems.map(item =>
            item.id === id ? { ...item, quantity } : item
          )
        );
      }
    } catch (error: any) {
      console.error('Erreur lors de la mise à jour du panier:', error);

      // Revert optimistic update on error
      await loadCartFromAPI();

      // If it's a 404 error (cart item not found), refresh cart
      if (error.response?.status === 404 || error.response?.status === 400) {
        console.log('Cart item not found (404/400), refreshing cart from server...');
        toast.error('Article non trouvé, panier synchronisé');
      } else {
        toast.error('Erreur lors de la mise à jour du panier');
      }
    } finally {
      setLoading(false);
    }
  };

  const clearCart = async (silent = false) => {
    setLoading(true);
    try {
      if (isAuthenticated) {
        // Use API
        const response = await cartService.clearCart();
        if (response.success) {
          setItems([]);
          setCartClearedManually(true); // Marquer que le panier a été vidé manuellement
          if (!silent) {
            toast.success('Panier vidé');
          }
        } else {
          toast.error(response.error || 'Erreur lors de la suppression du panier');
        }
      } else {
        // Fallback to local state
        setItems([]);
        setCartClearedManually(true); // Marquer que le panier a été vidé manuellement
        if (!silent) {
          toast.success('Panier vidé');
        }
      }
    } catch (error) {
      console.error('Erreur lors de la suppression du panier:', error);
      toast.error('Erreur lors de la suppression du panier');
    } finally {
      setLoading(false);
    }
  };

  const getTotalItems = () => {
    // Compter le nombre d'articles uniques (pas la quantité totale)
    return items.length;
  };

  const getTotalPrice = () => {
    return items.reduce((total, item) => total + (item.unitPrice * item.quantity), 0);
  };

  const refreshCart = async () => {
    setCartClearedManually(false); // Réinitialiser le flag pour permettre le rechargement
    setApiFailed(false); // Réinitialiser le flag d'échec API pour retenter
    await loadCartFromAPI();
    // Retourner les items mis à jour pour permettre leur utilisation immédiate
    return items;
  };

  return (
    <CartContext.Provider value={{
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      getTotalItems,
      getTotalPrice,
      loading,
      refreshCart
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}