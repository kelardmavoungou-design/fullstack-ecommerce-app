import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Checkbox } from './ui/checkbox';
import { toast } from 'sonner';
import { X, Package, Upload, Image as ImageIcon, Trash2, DollarSign, Info, Settings, Plus, Loader2, CheckCircle } from 'lucide-react';
import { useStores } from './StoresContext';
import sellerService from '../services/sellerService';
import { getImageUrl } from '../services/api';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (product: any) => void;
  onDelete?: (productId: number) => void;
  product?: any | null;
  sellerId: number;
  storeId?: number; // ID de la boutique spécifique
}

interface ProductFormData {
   // Basic Information
   name: string;
   description: string;
   category: string;
   brand: string;
   model: string;
   keywords: string;
   images: string[];
   mainImage: string;
   additionalImages: string[];
   // Pricing
   price: string;
   promotionalPrice: string;
   bulkPricing: any[];
   // Inventory & Variations
   stock: string;
   trackInventory: boolean;
   variations: any[];
   sizes: string;
   colors: string;
   // Shipping
   weight: string;
   weightUnit: string;
   dimensions: { length: string; width: string; height: string };
   dimensionUnit: string;
   shippingMethods: string[];
  // Specifications
  specifications: { id?: string; name: string; value: string }[];
   // Store
   boutique: string;
   // Status
   inStock: boolean;
   isOnSale: boolean;
   isActive: boolean;
 }

const categories = [
  "Électronique",
  "Mode", 
  "Gaming",
  "Électroménager",
  "Sport",
  "Beauté",
  "Maison",
  "Auto",
  "Livres",
  "Jouets",
  "Aliment",
  "Pâtisserie"
];

export function ProductModal({ isOpen, onClose, onSave, onDelete, product, sellerId, storeId }: ProductModalProps) {
  const { getStoresBySeller } = useStores();
  const sellerStores = useMemo(() => getStoresBySeller(sellerId), [getStoresBySeller, sellerId]);

  // Trouver la boutique spécifique si storeId est fourni - memoized to prevent re-renders
  const selectedStore = useMemo(() => {
    return storeId ? sellerStores.find(store => store.id === storeId) : null;
  }, [storeId, sellerStores]);
  
  const [formData, setFormData] = useState<ProductFormData>({
    // Basic Information
    name: '',
    description: '',
    category: '',
    brand: '',
    model: '',
    keywords: '',
    images: [],
    mainImage: '',
    additionalImages: [] as string[],
    // Pricing
    price: '',
    promotionalPrice: '',
    bulkPricing: [],
    // Inventory & Variations
    stock: '',
    trackInventory: true,
    variations: [],
    sizes: '',
    colors: '',
    // Shipping
    weight: '',
    weightUnit: 'kg',
    dimensions: { length: '', width: '', height: '' },
    dimensionUnit: 'cm',
    shippingMethods: [],
    // Specifications
    specifications: [],
    // Store
    boutique: '',
    // Status
    inStock: true,
    isOnSale: false,
    isActive: true
  });

  // Gestion des variantes couleur+image (hooks séparés)
  const [colorImageVariants] = useState<{ color: string; image: string; colorHex?: string }[]>([]);
  const [additionalImages] = useState<string[]>([]);

  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const [imagePreview, setImagePreview] = useState<string>('');
  const [activeTab, setActiveTab] = useState('essential');
  const [updatingPriceStock, setUpdatingPriceStock] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const additionalFileInputRef = useRef<HTMLInputElement>(null);

  const handleAdditionalImageSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const maxImages = 8;
    const currentImages = formData.additionalImages || [];
    const remainingSlots = maxImages - currentImages.length;

    if (remainingSlots <= 0) {
      toast.error("Vous avez atteint le nombre maximum d'images supplémentaires");
      return;
    }

    const filesToProcess = Array.from(files).slice(0, remainingSlots);
    const newImages: string[] = [];

    for (const file of filesToProcess) {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} n'est pas une image valide`);
        continue;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} dépasse la taille limite de 5MB`);
        continue;
      }

      try {
        const imageDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        newImages.push(imageDataUrl);
      } catch (error) {
        console.error('Erreur lors du chargement de l\'image:', error);
        toast.error(`Erreur lors du chargement de ${file.name}`);
      }
    }

    if (newImages.length > 0) {
      setFormData(prev => ({
        ...prev,
        additionalImages: [...(prev.additionalImages || []), ...newImages]
      }));

      console.log('Images ajoutées:', {
        nombreImages: newImages.length,
        totalImages: currentImages.length + newImages.length
      });

      toast.success(`${newImages.length} image(s) ajoutée(s) avec succès`);
    }

    // Réinitialiser l'input pour permettre la sélection du même fichier
    if (event.target) {
      event.target.value = '';
    }
  };

  const handleRemoveAdditionalImage = (index: number) => {
    console.log('🗑️ Removing additional image at index:', index);
    console.log('📸 Additional images before removal:', formData.additionalImages);

    setFormData(prev => {
      const updatedImages = prev.additionalImages.filter((_, i) => i !== index);
      console.log('📸 Additional images after removal:', updatedImages);
      return {
        ...prev,
        additionalImages: updatedImages
      };
    });

    toast.success('Image supprimée avec succès');
  };

  // Function to load fresh product data from database
  const loadFreshProductData = async (productId: number) => {
    if (!productId || !selectedStore) return;

    try {
      // Use getProducts without limit to get all products, then find the specific one
      const response = await sellerService.getProducts(selectedStore.id.toString());

      if (response.success && response.data?.products) {
        // Find the specific product by ID
        const freshProduct = response.data.products.find(p => p.id === productId);
        if (freshProduct) {
          // Parse specifications safely et ajouter des IDs uniques
          let specs: { id?: string; name: string; value: string }[] = [];
          if (freshProduct.variants?.specifications) {
            if (typeof freshProduct.variants.specifications === 'string') {
              try {
                const parsed = JSON.parse(freshProduct.variants.specifications);
                specs = Array.isArray(parsed) ? parsed : [];
              } catch {
                specs = [];
              }
            } else if (Array.isArray(freshProduct.variants.specifications)) {
              specs = freshProduct.variants.specifications;
            }
            // Ajouter des IDs uniques aux spécifications qui n'en ont pas
            specs = specs.map((spec, idx) => ({
              ...spec,
              id: spec.id || `spec-${freshProduct.id}-${idx}-${Date.now()}`
            }));
          }

          setFormData({
            name: freshProduct.name || '',
            description: freshProduct.description || '',
            category: freshProduct.category || '',
            brand: freshProduct.variants?.brand || '',
            model: freshProduct.variants?.model || '',
            keywords: freshProduct.variants?.keywords || '',
            images: freshProduct.variants?.images || [freshProduct.image].filter(Boolean) as string[],
            additionalImages: (freshProduct.variants?.additionalImages || []).map((img: string) => getImageUrl(img)).filter((img: string): img is string => img !== undefined),
            mainImage: freshProduct.variants?.mainImage || freshProduct.image || '',
            // Handle price fields correctly: price is the selling price, promotionalPrice is the promotional price
            // Charger depuis product.promotionalPrice (champ direct) au lieu de variants.promotionalPrice
            price: freshProduct.price ? freshProduct.price.toString() : '',
            promotionalPrice: (freshProduct as any).promotionalPrice ? (freshProduct as any).promotionalPrice.toString() : '',
            bulkPricing: freshProduct.variants?.bulkPricing || [],
            stock: freshProduct.stock ? freshProduct.stock.toString() : '',
            trackInventory: freshProduct.variants?.trackInventory !== false,
            variations: freshProduct.variants?.variations || [],
            sizes: Array.isArray(freshProduct.variants?.sizes) ? freshProduct.variants.sizes.join(', ') : '',
            colors: Array.isArray(freshProduct.variants?.colors) ? freshProduct.variants.colors.join(', ') : '',
            weight: freshProduct.variants?.weight || '',
            weightUnit: freshProduct.variants?.weightUnit || 'kg',
            dimensions: freshProduct.variants?.dimensions || { length: '', width: '', height: '' },
            dimensionUnit: freshProduct.variants?.dimensionUnit || 'cm',
            shippingMethods: freshProduct.variants?.shippingMethods || [],
            specifications: specs,
            boutique: freshProduct.shop_name || '',
            inStock: freshProduct.stock > 0,
            isOnSale: !!(freshProduct as any).promotionalPrice,
            isActive: freshProduct.variants?.isActive !== false
          });
          setImagePreview(freshProduct.variants?.mainImage || freshProduct.image || '');
        }
      }
    } catch (error) {
      console.error('Error loading fresh product data:', error);
    }
  };

  useEffect(() => {
    if (product && product.id) {
      // When editing an existing product, load fresh data from server
      loadFreshProductData(product.id);
    } else if (product) {
      // Fallback: load from prop if no ID (shouldn't happen in normal flow)
      // Parse specifications safely
      let specs: { name: string; value: string }[] = [];
      if (product.specifications) {
        if (typeof product.specifications === 'string') {
          try {
            const parsed = JSON.parse(product.specifications);
            specs = Array.isArray(parsed) ? parsed : [];
          } catch {
            specs = [];
          }
        } else if (Array.isArray(product.specifications)) {
          specs = product.specifications;
        }
      }

      setFormData({
        name: product.name || '',
        description: product.description || '',
        category: product.category || '',
        brand: product.brand || '',
        model: product.model || '',
        keywords: product.keywords || '',
        images: product.images || [product.image].filter(Boolean),
        additionalImages: product.additionalImages || [],
        mainImage: product.mainImage || product.image || '',
        // Correctly set price and promotionalPrice: price is the selling price, promotionalPrice is the promotional price
        price: product.price ? product.price.replace(/[^\d.,]/g, '').replace(',', '.') : '',
        promotionalPrice: (product as any).promotionalPrice ? (product as any).promotionalPrice.replace(/[^\d.,]/g, '').replace(',', '.') : '',
        bulkPricing: product.bulkPricing || [],
        stock: product.stock || '',
        trackInventory: product.trackInventory !== false,
        variations: product.variations || [],
        sizes: Array.isArray(product.sizes) ? product.sizes.join(', ') : '',
        colors: Array.isArray(product.colors) ? product.colors.join(', ') : '',
        weight: product.weight || '',
        weightUnit: product.weightUnit || 'kg',
        dimensions: product.dimensions || { length: '', width: '', height: '' },
        dimensionUnit: product.dimensionUnit || 'cm',
        shippingMethods: product.shippingMethods || [],
        specifications: specs,
        boutique: product.boutique || '',
        inStock: product.inStock !== false,
        isOnSale: product.isOnSale || false,
        isActive: product.isActive !== false
      });
      setImagePreview(product.mainImage || product.image || '');
    } else {
      // New product - reset form
      setFormData({
        name: '',
        description: '',
        category: '',
        brand: '',
        model: '',
        keywords: '',
        images: [],
        mainImage: '',
        additionalImages: [],
        price: '',
        promotionalPrice: '',
        bulkPricing: [],
        stock: '',
        trackInventory: true,
        variations: [],
        sizes: '',
        colors: '',
        weight: '',
        weightUnit: 'kg',
        dimensions: { length: '', width: '', height: '' },
        dimensionUnit: 'cm',
        shippingMethods: [] as string[],
        specifications: [] as { name: string; value: string }[],
        boutique: selectedStore ? selectedStore.name : '',
        inStock: true,
        isOnSale: false,
        isActive: true
      });
      setImagePreview('');
    }
    setErrors({});
  }, [product?.id, selectedStore]);

  // Set default store when not editing and stores are available
  useEffect(() => {
    if (!product && sellerStores.length > 0 && !formData.boutique) {
      setFormData(prev => ({ ...prev, boutique: sellerStores[0].name }));
    }
  }, [product, sellerStores]);

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};

    // Validation simplifiée - seulement le nom est requis
    if (!formData.name.trim()) {
      newErrors.name = "Le nom du produit est requis";
    }

    // Validation optionnelle pour les autres champs
    if (formData.price && formData.price.trim() && isNaN(parseFloat(formData.price))) {
      newErrors.price = "Le prix doit être un nombre valide";
    }

    if (formData.promotionalPrice && formData.promotionalPrice.trim()) {
      const promoPrice = parseFloat(formData.promotionalPrice);
      const normalPrice = parseFloat(formData.price) || 0;
      
      if (isNaN(promoPrice)) {
        newErrors.promotionalPrice = "Le prix promotionnel doit être un nombre valide";
      } else if (promoPrice <= 0) {
        newErrors.promotionalPrice = "Le prix promotionnel doit être supérieur à 0";
      } else if (normalPrice > 0 && promoPrice >= normalPrice) {
        newErrors.promotionalPrice = `Le prix promotionnel doit être inférieur au prix normal (${normalPrice.toLocaleString('fr-FR')} F CFA)`;
      }
    }

    // Validation améliorée du stock
    if (formData.stock && formData.stock.trim()) {
      const stockNum = parseInt(formData.stock);
      if (isNaN(stockNum)) {
        newErrors.stock = "Le stock doit être un nombre valide";
      } else if (stockNum < 0) {
        newErrors.stock = "Le stock ne peut pas être négatif";
      } else if (stockNum !== parseFloat(formData.stock)) {
        newErrors.stock = "Le stock doit être un nombre entier";
      } else if (stockNum > 1000000) {
        newErrors.stock = "Le stock ne peut pas dépasser 1 000 000";
      }
    } else if (formData.stock && formData.stock.trim() === '') {
      // Stock vide est autorisé, mais on le traite comme 0
      // Pas d'erreur dans ce cas
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Veuillez remplir les champs obligatoires");
      return;
    }

    // Check if selectedStore exists
    if (!selectedStore) {
      toast.error("Boutique non trouvée. Veuillez sélectionner une boutique valide.");
      return;
    }

    try {
      // Format the data - simplified
      // Préparation des images pour la sauvegarde
      const allImages = [imagePreview, ...formData.additionalImages].filter(Boolean);

      // Filtrer les spécifications valides (avec nom ET valeur)
      const validSpecifications = formData.specifications
        .filter(spec => spec.name?.trim() && spec.value?.trim())
        .map(spec => ({ name: spec.name.trim(), value: spec.value.trim() }));

      // Préparer les variants avec toutes les données avancées (SANS le prix promotionnel)
      const sizesArray = formData.sizes?.trim() 
        ? formData.sizes.split(',').map(s => s.trim()).filter(s => s) 
        : undefined;
      const colorsArray = formData.colors?.trim() 
        ? formData.colors.split(',').map(c => c.trim()).filter(c => c) 
        : undefined;
      
      // Extraire le prix promotionnel pour le stocker dans le champ direct promotionalPrice
      const promotionalPriceValue = formData.promotionalPrice && formData.promotionalPrice.trim() !== '' 
        ? parseFloat(formData.promotionalPrice) 
        : null; // Utiliser null au lieu de undefined pour bien effacer si vide

      // Retirer promotionalPrice des variants existants s'il y en a
      const existingVariants = product?.variants || {};
      if (existingVariants && typeof existingVariants === 'object') {
        const { promotionalPrice: _, originalPrice: __, ...restVariants } = existingVariants;
        Object.assign(existingVariants, restVariants);
      }

      const variantsData = {
        ...(existingVariants),
        // Ne mettre que si une valeur est fournie, sinon garder undefined pour préserver les valeurs existantes
        ...(formData.brand?.trim() ? { brand: formData.brand.trim() } : {}),
        ...(formData.model?.trim() ? { model: formData.model.trim() } : {}),
        ...(sizesArray && sizesArray.length > 0 ? { sizes: sizesArray } : {}),
        ...(colorsArray && colorsArray.length > 0 ? { colors: colorsArray } : {}),
        ...(validSpecifications.length > 0 ? { specifications: validSpecifications } : {})
        // NE PLUS inclure promotionalPrice dans variants - il est maintenant dans le champ direct
      };

      // Gérer le stock explicitement - préserver la valeur (même si 0)
      const stockValue = formData.stock !== undefined && formData.stock !== null && formData.stock !== '' 
        ? (parseInt(formData.stock) || 0) 
        : (product?.stock !== undefined ? product.stock : 0);

      const productData = {
        ...formData,
        id: product?.id || Date.now(),
        storeId: selectedStore.id,
        mainImage: imagePreview || formData.mainImage,
        images: allImages, // Toutes les images (principale + miniatures)
        additionalImages: formData.additionalImages || [], // Images miniatures uniquement
        // Send raw numeric values - backend will handle formatting
        price: formData.price ? parseFloat(formData.price) : undefined,
        // Stocker le prix promotionnel dans le champ direct promotionalPrice (pas dans variants)
        promotionalPrice: promotionalPriceValue && promotionalPriceValue > 0 ? promotionalPriceValue : null,
        // Stock explicite pour préserver la valeur (même 0)
        stock: stockValue,
        // Données avancées
        brand: formData.brand?.trim() || undefined,
        model: formData.model?.trim() || undefined,
        keywords: formData.keywords?.trim() || undefined,
        sizes: formData.sizes ? formData.sizes.split(',').map(s => s.trim()).filter(s => s) : undefined,
        colors: formData.colors ? formData.colors.split(',').map(c => c.trim()).filter(c => c) : undefined,
        variants: variantsData,
        rating: product?.rating || (Math.random() * 1.5 + 3.5).toFixed(1),
        reviews: product?.reviews || Math.floor(Math.random() * 200) + 10
      };

      console.log('🔥🔥🔥 ProductModal: Final productData being sent to onSave:', JSON.stringify(productData, null, 2));

      await onSave(productData);
      toast.success(product ? "Produit modifié avec succès" : "Produit créé avec succès");
      onClose();
    } catch (error) {
      console.error('Error saving product:', error);
      toast.error("Erreur lors de la sauvegarde du produit");
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => {
      const newData = { ...prev, [field]: value };
      
      // Synchronisation automatique : si le stock passe à 0, décocher "En stock"
      if (field === 'stock') {
        const stockNum = parseInt(value) || 0;
        if (stockNum === 0 && newData.inStock) {
          newData.inStock = false;
        } else if (stockNum > 0 && !newData.inStock) {
          newData.inStock = true;
        }
      }
      
      // Synchronisation inverse : si "En stock" est décoché, mettre le stock à 0
      if (field === 'inStock' && value === false) {
        const stockNum = parseInt(newData.stock) || 0;
        if (stockNum > 0) {
          newData.stock = '0';
        }
      }

      // Synchronisation automatique : prix promotionnel et checkbox "En promotion"
      if (field === 'promotionalPrice') {
        const promoPrice = typeof value === 'string' ? value.trim() : String(value || '').trim();
        const promoPriceNum = promoPrice ? parseFloat(promoPrice) : 0;
        const normalPrice = parseFloat(newData.price) || 0;
        
        // Si un prix promotionnel est entré et valide, cocher "En promotion"
        if (promoPriceNum > 0 && promoPriceNum < normalPrice) {
          newData.isOnSale = true;
        } else if (promoPriceNum === 0 || promoPrice === '') {
          // Si le champ est vidé ou à 0, décocher "En promotion"
          newData.isOnSale = false;
        }
      }

      // Synchronisation inverse : si "En promotion" est décoché, vider le prix promotionnel
      if (field === 'isOnSale' && value === false) {
        newData.promotionalPrice = '';
      } else if (field === 'isOnSale' && value === true) {
        // Si on coche "En promotion" mais qu'il n'y a pas de prix promotionnel, on ne force rien
        // L'utilisateur devra saisir le prix promotionnel
      }
      
      // For price/stock/status fields, trigger real-time update with new data
      if (product && selectedStore) {
        if (field === 'price' && typeof value === 'string' && value.trim() !== '') {
          updatePriceStockInRealTime('price', value, newData);
        } else if (field === 'stock') {
          // Mettre à jour même si vide ou 0
          const stockValue = (typeof value === 'string' && value.trim() === '') ? '0' : String(value);
          updatePriceStockInRealTime('stock', stockValue, newData);
        } else if (field === 'promotionalPrice') {
          updatePriceStockInRealTime('promotionalPrice', value, newData);
        } else if (field === 'isOnSale') {
          updatePriceStockInRealTime('isOnSale', value, newData);
        } else if (field === 'inStock') {
          updatePriceStockInRealTime('inStock', value, newData);
        }
      }
      return newData;
    });
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  // Function to update price and stock in real-time
  const updatePriceStockInRealTime = async (field: string, value: string | boolean, currentFormData?: ProductFormData) => {
    if (!product || !selectedStore) return;

    // Update for price, stock, promotionalPrice, and status fields
    if (field === 'price' || field === 'stock' || field === 'promotionalPrice' || field === 'isOnSale' || field === 'inStock') {
      setUpdatingPriceStock(true);
      try {
        const updateData: any = {};

        // Use provided currentFormData or fallback to formData
        const currentData = currentFormData || formData;

        if (field === 'price') updateData.price = value;
        if (field === 'stock') updateData.stock = value;
        if (field === 'promotionalPrice') updateData.promotionalPrice = value;
        if (field === 'isOnSale') updateData.isOnSale = value;
        if (field === 'inStock') updateData.inStock = value;

        // Include current values for other fields
        if (field !== 'price') updateData.price = currentData.price;
        if (field !== 'stock') updateData.stock = currentData.stock;
        if (field !== 'promotionalPrice') updateData.promotionalPrice = currentData.promotionalPrice;
        if (field !== 'isOnSale') updateData.isOnSale = currentData.isOnSale;
        if (field !== 'inStock') updateData.inStock = currentData.inStock;

        const response = await sellerService.updateProductPriceStock(
          selectedStore.id.toString(),
          product.id.toString(),
          updateData
        );

        if (response.success) {
          // Only show toast for non-checkbox changes to avoid spam
          if (field !== 'isOnSale' && field !== 'inStock') {
            toast.success('Prix et stock mis à jour automatiquement');
          }
        } else {
          toast.error(response.error || 'Erreur lors de la mise à jour');
        }
      } catch (error) {
        console.error('Error updating price/stock:', error);
        toast.error('Erreur lors de la mise à jour automatique');
      } finally {
        setUpdatingPriceStock(false);
      }
    }
  };


  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Vérifier le type de fichier
      if (!file.type.startsWith('image/')) {
        toast.error("Veuillez sélectionner un fichier image valide");
        return;
      }

      // Vérifier la taille du fichier (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("L'image ne doit pas dépasser 5MB");
        return;
      }

      // Créer un aperçu de l'image
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setImagePreview(result);
        setFormData(prev => ({ ...prev, image: result }));
        
        // Clear image error if exists
        if (errors.image) {
          setErrors(prev => ({ ...prev, image: '' }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageRemove = () => {
    setImagePreview('');
    setFormData(prev => ({
      ...prev,
      image: '',
      mainImage: '' // Also clear the mainImage field
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImageUploadClick = () => {
    fileInputRef.current?.click();
  };

  const tabs = [
    {
      id: 'essential',
      label: 'Essentiel',
      icon: Info,
      required: true
    },
    {
      id: 'pricing',
      label: 'Prix & Stock',
      icon: DollarSign,
      required: false
    },
    {
      id: 'images',
      label: 'Images',
      icon: ImageIcon,
      required: false
    },
    {
      id: 'advanced',
      label: 'Avancé',
      icon: Settings,
      required: false
    }
  ];

  const TabButton = ({ tab, isActive, onClick }: {
    tab: typeof tabs[0];
    isActive: boolean;
    onClick: () => void;
  }) => {
    const Icon = tab.icon;
    return (
      <button
        type="button"
        onClick={onClick}
        className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
          isActive 
            ? 'border-orange-500 text-orange-600 bg-orange-50' 
            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
        }`}
      >
        <Icon className="h-4 w-4" />
        {tab.label}
        {tab.required && <span className="text-red-500 text-xs">*</span>}
      </button>
    );
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
          .product-modal-scroll::-webkit-scrollbar {
            width: 8px;
          }
          .product-modal-scroll::-webkit-scrollbar-track {
            background: #f3f4f6;
            border-radius: 4px;
          }
          .product-modal-scroll::-webkit-scrollbar-thumb {
            background: #d1d5db;
            border-radius: 4px;
            transition: background-color 0.2s ease;
          }
          .product-modal-scroll::-webkit-scrollbar-thumb:hover {
            background: #9ca3af;
          }
          .product-modal-scroll::-webkit-scrollbar-thumb:active {
            background: #6b7280;
          }
        `
      }} />
      <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="fixed top-[50%] left-[50%] z-50 grid w-full max-w-4xl translate-x-[-50%] translate-y-[-50%] gap-4 bg-white rounded-xl shadow-2xl border-0 p-0 overflow-hidden max-h-[95vh] flex flex-col">
        <DialogHeader>
          <VisuallyHidden>
            <DialogTitle>{product ? 'Modifier le produit' : 'Ajouter un produit'}</DialogTitle>
          </VisuallyHidden>
          <DialogDescription>Formulaire simplifié d'ajout de produit</DialogDescription>
        </DialogHeader>

        {/* Header - Amazon style */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center">
                <Package className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  {product ? 'Modifier le produit' : 'Ajouter un produit'}
                </h1>
                <p className="text-gray-600 text-sm">
                  Remplissez les informations essentielles pour commencer
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {product && onDelete && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (window.confirm(`Êtes-vous sûr de vouloir supprimer le produit "${product.name}" ?`)) {
                      onDelete(product.id);
                      onClose();
                    }
                  }}
                  className="border-red-300 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Supprimer
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Navigation par onglets */}
        <div className="border-b border-gray-200 bg-white">
          <div className="flex">
            {tabs.map((tab) => (
              <TabButton
                key={tab.id}
                tab={tab}
                isActive={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
              />
            ))}
          </div>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div 
            className="flex-1 overflow-y-auto p-6 product-modal-scroll"
            style={{
              scrollbarWidth: 'thin',
              scrollbarColor: '#d1d5db #f3f4f6'
            }}
          >
            {/* Onglet Essentiel */}
            {activeTab === 'essential' && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Info className="h-5 w-5 text-orange-600" />
                    Informations essentielles
                    <span className="text-red-500 text-sm">*</span>
                  </h3>
                  
                  <div className="p-6 bg-gray-50 border border-gray-200 rounded-lg space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="name" className="text-sm font-medium text-gray-900">
                          Nom du produit <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => handleInputChange('name', e.target.value)}
                          className={`h-11 border-gray-300 focus:border-orange-500 focus:ring-orange-500/20 ${errors.name ? 'border-red-500' : ''}`}
                          placeholder="Ex: Smartphone Samsung Galaxy S23"
                        />
                        {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="category" className="text-sm font-medium text-gray-900">
                          Catégorie
                        </Label>
                        <Select value={formData.category} onValueChange={(value) => handleInputChange('category', value)}>
                          <SelectTrigger className={`h-11 border-gray-300 focus:border-orange-500 focus:ring-orange-500/20 ${errors.category ? 'border-red-500' : ''}`}>
                            <SelectValue placeholder="Sélectionner une catégorie" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((category) => (
                              <SelectItem key={category} value={category}>
                                {category}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category}</p>}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="boutique" className="text-sm font-medium text-gray-900">
                        Boutique
                      </Label>
                      {selectedStore ? (
                        <div className="h-11 px-3 py-2 bg-gray-50 border border-gray-300 rounded-md flex items-center">
                          <Package className="h-4 w-4 text-gray-500 mr-2" />
                          <span className="text-gray-900 font-medium">{selectedStore.name}</span>
                          <span className="ml-2 text-xs text-gray-500 bg-gray-200 px-2 py-1 rounded">
                            {selectedStore.category}
                          </span>
                        </div>
                      ) : (
                        <div className="h-11 px-3 py-2 bg-gray-50 border border-gray-300 rounded-md flex items-center">
                          <Package className="h-4 w-4 text-gray-500 mr-2" />
                          <span className="text-gray-500">Aucune boutique sélectionnée</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description" className="text-sm font-medium text-gray-900">
                        Description
                      </Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => handleInputChange('description', e.target.value)}
                        className="min-h-[80px] border-gray-300 focus:border-orange-500 focus:ring-orange-500/20 resize-none"
                        placeholder="Décrivez brièvement votre produit..."
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Onglet Prix & Stock */}
            {activeTab === 'pricing' && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-orange-600" />
                    Prix et stock
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                      Sauvegarde automatique
                    </span>
                  </h3>
                  
                  <div className="p-6 bg-gray-50 border border-gray-200 rounded-lg space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="price" className="text-sm font-medium text-gray-900">
                          Prix de vente (F CFA)
                        </Label>
                        <div className="relative">
                          <Input
                            id="price"
                            type="number"
                            value={formData.price}
                            onChange={(e) => handleInputChange('price', e.target.value)}
                            className={`h-11 border-gray-300 focus:border-orange-500 focus:ring-orange-500/20 ${errors.price ? 'border-red-500' : ''}`}
                            placeholder="25000"
                          />
                          {updatingPriceStock && (
                            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                              <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
                            </div>
                          )}
                        </div>
                        {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price}</p>}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="promotionalPrice" className="text-sm font-medium text-gray-900">
                            Prix promotionnel (F CFA)
                          </Label>
                          {formData.promotionalPrice && formData.price && 
                           parseFloat(formData.promotionalPrice) > 0 && 
                           parseFloat(formData.price) > 0 &&
                           parseFloat(formData.promotionalPrice) < parseFloat(formData.price) && (
                            <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-1 rounded">
                              -{Math.round(((parseFloat(formData.price) - parseFloat(formData.promotionalPrice)) / parseFloat(formData.price)) * 100)}%
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <Input
                            id="promotionalPrice"
                            type="number"
                            min="0"
                            step="1"
                            value={formData.promotionalPrice}
                            onChange={(e) => handleInputChange('promotionalPrice', e.target.value)}
                            className={`h-11 border-gray-300 focus:border-orange-500 focus:ring-orange-500/20 ${errors.promotionalPrice ? 'border-red-500' : formData.isOnSale ? 'border-green-400 bg-green-50/30' : ''}`}
                            placeholder="20000"
                            disabled={!formData.price || parseFloat(formData.price) <= 0}
                          />
                          {updatingPriceStock && (
                            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                              <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-gray-500">
                          {!formData.price || parseFloat(formData.price) <= 0 
                            ? 'Saisissez d\'abord un prix normal'
                            : 'Laissez vide si pas de promotion'}
                        </p>
                        {errors.promotionalPrice && <p className="text-red-500 text-xs mt-1">{errors.promotionalPrice}</p>}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="stock" className="text-sm font-medium text-gray-900">
                        Stock disponible
                      </Label>
                      <div className="relative">
                        <Input
                          id="stock"
                          type="number"
                          min="0"
                          step="1"
                          value={formData.stock}
                          onChange={(e) => {
                            const value = e.target.value;
                            // Valider que c'est un entier positif ou vide
                            if (value === '' || (/^\d+$/.test(value) && parseInt(value) >= 0)) {
                              handleInputChange('stock', value);
                            }
                          }}
                          onBlur={(e) => {
                            const stockValue = e.target.value;
                            const stockNum = parseInt(stockValue) || 0;
                            
                            // Synchronisation automatique avec "En stock"
                            if (stockNum === 0 && formData.inStock) {
                              handleInputChange('inStock', false);
                            } else if (stockNum > 0 && !formData.inStock) {
                              handleInputChange('inStock', true);
                            }
                          }}
                          className={`h-11 border-gray-300 focus:border-orange-500 focus:ring-orange-500/20 ${errors.stock ? 'border-red-500' : ''}`}
                          placeholder="100"
                        />
                        {updatingPriceStock && (
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                            <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">Nombre d'unités disponibles (entier positif uniquement)</p>
                      {errors.stock && <p className="text-red-500 text-xs mt-1">{errors.stock}</p>}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="isOnSale"
                          checked={formData.isOnSale}
                          onCheckedChange={(checked) => handleInputChange('isOnSale', checked)}
                          disabled={!formData.price || parseFloat(formData.price) <= 0 || !formData.promotionalPrice || parseFloat(formData.promotionalPrice) <= 0}
                        />
                        <Label htmlFor="isOnSale" className={`text-sm ${formData.isOnSale ? 'text-green-700 font-medium' : 'text-gray-700'}`}>
                          En promotion
                          {formData.isOnSale && formData.promotionalPrice && formData.price && 
                           parseFloat(formData.promotionalPrice) > 0 && 
                           parseFloat(formData.price) > 0 && (
                            <span className="ml-2 text-xs text-red-600">
                              ({parseFloat(formData.promotionalPrice).toLocaleString('fr-FR')} F CFA)
                            </span>
                          )}
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="inStock"
                          checked={formData.inStock}
                          onCheckedChange={(checked) => handleInputChange('inStock', checked)}
                        />
                        <Label htmlFor="inStock" className="text-sm text-gray-700">
                          En stock
                        </Label>
                      </div>
                    </div>
                    {formData.isOnSale && formData.promotionalPrice && formData.price && 
                     parseFloat(formData.promotionalPrice) > 0 && 
                     parseFloat(formData.price) > 0 &&
                     parseFloat(formData.promotionalPrice) < parseFloat(formData.price) && (
                      <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span className="text-green-800 font-medium">
                            Promotion active : 
                          </span>
                          <span className="text-green-900">
                            Prix normal {parseFloat(formData.price).toLocaleString('fr-FR')} F CFA 
                            → Prix promotionnel {parseFloat(formData.promotionalPrice).toLocaleString('fr-FR')} F CFA
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Onglet Images */}
            {activeTab === 'images' && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-orange-600" />
                    Images du produit
                  </h3>
                  
                  <div className="p-6 bg-gray-50 border border-gray-200 rounded-lg space-y-6">
                    {/* Image principale */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <h4 className="text-base font-medium text-gray-900">Image principale</h4>
                      </div>

                      {imagePreview ? (
                        <div className="relative inline-block">
                          <div className="w-32 h-32 border-2 border-gray-200 rounded-lg overflow-hidden bg-gray-50">
                            <img
                              src={imagePreview}
                              alt="Image principale du produit"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="absolute -top-2 -right-2 flex gap-1">
                            <Button
                              type="button"
                              size="sm"
                              onClick={handleImageUploadClick}
                              className="bg-white text-gray-700 hover:bg-gray-100 h-6 w-6 p-0"
                            >
                              <Upload className="h-3 w-3" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              onClick={handleImageRemove}
                              className="bg-red-500 hover:bg-red-600 h-6 w-6 p-0"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={handleImageUploadClick}
                          className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-orange-400 hover:bg-orange-50 flex flex-col items-center justify-center bg-gray-50"
                        >
                          <ImageIcon className="h-6 w-6 text-gray-500 mb-2" />
                          <p className="text-xs text-gray-500 text-center">Ajouter image</p>
                        </div>
                      )}

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageSelect}
                        className="hidden"
                      />
                    </div>

                    {/* Images supplémentaires */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-base font-medium text-gray-900">Images supplémentaires</h4>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (additionalFileInputRef.current) {
                              additionalFileInputRef.current.click();
                            }
                          }}
                          className="text-orange-600 border-orange-200 hover:bg-orange-50"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Ajouter des images
                        </Button>
                      </div>

                      <div className="grid grid-cols-4 gap-4">
                        {formData.additionalImages && formData.additionalImages.map((img, index) => (
                          <div key={index} className="relative group">
                            <div className="w-24 h-24 border-2 border-gray-200 rounded-lg overflow-hidden bg-gray-50">
                              <img
                                src={img}
                                alt={`Image supplémentaire ${index + 1}`}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.src = 'placeholder-image-url'; // URL d'une image par défaut
                                }}
                              />
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              onClick={() => handleRemoveAdditionalImage(index)}
                              className="absolute -top-2 -right-2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>

                      <input
                        ref={additionalFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          handleAdditionalImageSelect(e);
                          console.log('Sélection d\'images:', e.target.files);
                        }}
                        className="hidden"
                        multiple
                      />
                      
                      {formData.additionalImages && formData.additionalImages.length > 0 && (
                        <p className="text-sm text-blue-600">
                          {formData.additionalImages.length} image(s) ajoutée(s)
                        </p>
                      )}

                      <p className="text-sm text-gray-500 mt-2">
                        Vous pouvez ajouter jusqu'à 8 images supplémentaires
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Onglet Avancé */}
            {activeTab === 'advanced' && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Settings className="h-5 w-5 text-orange-600" />
                    Options avancées
                  </h3>
                  
                  <div className="space-y-4">
                    {/* Détails du produit */}
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-4">
                      <h4 className="font-medium text-gray-900">Détails du produit</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="brand" className="text-sm font-medium text-gray-700">Marque</Label>
                          <Input
                            id="brand"
                            value={formData.brand}
                            onChange={(e) => handleInputChange('brand', e.target.value)}
                            className="h-10"
                            placeholder="Ex: Samsung"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="model" className="text-sm font-medium text-gray-700">Modèle</Label>
                          <Input
                            id="model"
                            value={formData.model}
                            onChange={(e) => handleInputChange('model', e.target.value)}
                            className="h-10"
                            placeholder="Ex: Galaxy S23"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="keywords" className="text-sm font-medium text-gray-700">Mots-clés SEO</Label>
                        <Input
                          id="keywords"
                          value={formData.keywords}
                          onChange={(e) => handleInputChange('keywords', e.target.value)}
                          className="h-10"
                          placeholder="smartphone, android, samsung"
                          maxLength={200}
                        />
                        <p className="text-xs text-gray-500">
                          Séparez les mots-clés par des virgules (max 200 caractères). Ex: smartphone, android, samsung
                        </p>
                      </div>
                    </div>


                    {/* Variations */}
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-4">
                      <h4 className="font-medium text-gray-900">Variations</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="sizes" className="text-sm font-medium text-gray-700">Tailles</Label>
                          <Input
                            id="sizes"
                            value={formData.sizes}
                            onChange={(e) => handleInputChange('sizes', e.target.value)}
                            className="h-10"
                            placeholder="S, M, L, XL"
                          />
                          <p className="text-xs text-gray-500">
                            Séparez les tailles par des virgules. Ex: S, M, L, XL
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="colors" className="text-sm font-medium text-gray-700">Couleurs</Label>
                          <Input
                            id="colors"
                            value={formData.colors}
                            onChange={(e) => handleInputChange('colors', e.target.value)}
                            className="h-10"
                            placeholder="Rouge, Bleu, Noir"
                          />
                          <p className="text-xs text-gray-500">
                            Séparez les couleurs par des virgules. Ex: Rouge, Bleu, Noir
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Spécifications personnalisées */}
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-4">
                      <h4 className="font-medium text-gray-900">Spécifications techniques</h4>
                      <p className="text-sm text-gray-600">Ajoutez des caractéristiques spécifiques qui seront visibles par les acheteurs</p>
                      
                      {formData.specifications.map((spec, index) => {
                        const specId = spec.id || `spec-${index}-${Date.now()}`;
                        return (
                          <div key={specId} className="flex gap-2">
                            <Input
                              placeholder="Nom de la caractéristique"
                              value={spec.name}
                              onChange={(e) => {
                                const newSpecs = [...formData.specifications];
                                newSpecs[index] = { ...spec, id: specId, name: e.target.value };
                                setFormData({ ...formData, specifications: newSpecs });
                              }}
                              className="h-10"
                            />
                            <Input
                              placeholder="Valeur"
                              value={spec.value}
                              onChange={(e) => {
                                const newSpecs = [...formData.specifications];
                                newSpecs[index] = { ...spec, id: specId, value: e.target.value };
                                setFormData({ ...formData, specifications: newSpecs });
                              }}
                              className="h-10"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const newSpecs = formData.specifications.filter((s, i) => {
                                  // Si la spec a un id, utiliser l'id, sinon utiliser l'index
                                  if (s.id) {
                                    return s.id !== specId;
                                  }
                                  return i !== index;
                                });
                                setFormData({ ...formData, specifications: newSpecs });
                              }}
                              className="h-10 px-3 text-red-600 hover:bg-red-50"
                              title="Supprimer cette spécification"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        );
                      })}
                      
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          const newSpec = { 
                            id: `spec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                            name: '', 
                            value: '' 
                          };
                          setFormData({
                            ...formData,
                            specifications: [...formData.specifications, newSpec]
                          });
                        }}
                        className="w-full h-10 border-dashed border-gray-300 text-gray-600 hover:bg-gray-50"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Ajouter une spécification
                      </Button>
                    </div>

                    {/* Aperçu des caractéristiques */}
                    {(formData.brand || formData.model || formData.sizes || formData.colors || formData.specifications.some(s => s.name && s.value)) && (
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-4">
                        <h4 className="font-medium text-blue-900 flex items-center gap-2">
                          <Info className="h-4 w-4" />
                          Aperçu des caractéristiques (visible par les acheteurs)
                        </h4>
                        <div className="space-y-2">
                          {formData.brand && (
                            <div className="flex justify-between py-1">
                              <span className="text-sm font-medium text-gray-700">Marque:</span>
                              <span className="text-sm text-gray-900">{formData.brand}</span>
                            </div>
                          )}
                          {formData.model && (
                            <div className="flex justify-between py-1">
                              <span className="text-sm font-medium text-gray-700">Modèle:</span>
                              <span className="text-sm text-gray-900">{formData.model}</span>
                            </div>
                          )}
                          {formData.sizes && (
                            <div className="flex justify-between py-1">
                              <span className="text-sm font-medium text-gray-700">Tailles:</span>
                              <span className="text-sm text-gray-900">{formData.sizes}</span>
                            </div>
                          )}
                          {formData.colors && (
                            <div className="flex justify-between py-1">
                              <span className="text-sm font-medium text-gray-700">Couleurs:</span>
                              <span className="text-sm text-gray-900">{formData.colors}</span>
                            </div>
                          )}
                          {formData.specifications
                            .filter(spec => spec.name && spec.value)
                            .map((spec) => (
                              <div key={spec.id || `preview-${spec.name}-${spec.value}`} className="flex justify-between py-1">
                                <span className="text-sm font-medium text-gray-700">{spec.name}:</span>
                                <span className="text-sm text-gray-900">{spec.value}</span>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons - Fixed at bottom */}
          <div className="flex gap-4 border-t border-gray-200 bg-white px-6 py-4 flex-shrink-0 shadow-lg">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex items-center gap-2 h-12 px-6 text-sm border-gray-300 text-gray-700 hover:bg-gray-100 font-medium"
            >
              <X className="h-4 w-4" />
              Annuler
            </Button>

            <div className="flex-1" />

            <Button
              type="submit"
              className="flex items-center gap-2 h-12 px-8 text-base bg-orange-500 hover:bg-orange-600 text-white font-semibold shadow-md hover:shadow-lg transition-all duration-200"
            >
              <Package className="h-5 w-5" />
              Sauvegarder
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
    </>
  );
}