import React, { useState, useEffect } from 'react';
import { 
  Star, 
  ThumbsUp, 
  ThumbsDown, 
  Flag, 
  MoreHorizontal,
  Filter,
  Search,
  Calendar,
  User,
  MessageCircle,
  Award,
  Shield,
  CheckCircle
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

interface Review {
  id: number;
  userId: number;
  userName: string;
  userAvatar: string;
  userVerified: boolean;
  rating: number;
  title: string;
  comment: string;
  date: string;
  helpful: number;
  notHelpful: number;
  isVerified: boolean;
  images?: string[];
  response?: {
    id: number;
    shopName: string;
    shopAvatar: string;
    comment: string;
    date: string;
  };
}

interface ShopReviewsProps {
  shopId: number;
  shopName: string;
  isOpen: boolean;
  onClose: () => void;
  onWriteReview?: (shopId: number) => void;
}

export function ShopReviews({ 
  shopId, 
  shopName, 
  isOpen, 
  onClose,
  onWriteReview
}: ShopReviewsProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [searchTerm, setSearchTerm] = useState('');
  const [showWriteReview, setShowWriteReview] = useState(false);
  const [newReview, setNewReview] = useState({
    rating: 5,
    title: '',
    comment: ''
  });

  useEffect(() => {
    if (isOpen) {
      loadReviews();
    }
  }, [isOpen, shopId, filter, sortBy, searchTerm]);

  const loadReviews = async () => {
    setLoading(true);
    try {
      // Simuler le chargement des avis
      const mockReviews: Review[] = [
        {
          id: 1,
          userId: 1,
          userName: 'Jean Kouassi',
          userAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&auto=format&fit=crop&q=60',
          userVerified: true,
          rating: 5,
          title: 'Excellent service et produits de qualité',
          comment: 'J\'ai acheté plusieurs produits dans cette boutique et je suis très satisfait. Le service client est excellent et les produits sont de très bonne qualité. Je recommande vivement cette boutique.',
          date: '2024-01-15',
          helpful: 12,
          notHelpful: 1,
          isVerified: true,
          images: ['https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=200&h=200&auto=format&fit=crop&q=60', 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=200&h=200&auto=format&fit=crop&q=60'],
          response: {
            id: 1,
            shopName: shopName,
            shopAvatar: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=40&h=40&auto=format&fit=crop&q=60',
            comment: 'Merci beaucoup pour votre avis positif ! Nous sommes ravis que vous soyez satisfait de nos produits et de notre service. N\'hésitez pas à revenir nous voir !',
            date: '2024-01-16'
          }
        },
        {
          id: 2,
          userId: 2,
          userName: 'Marie Traoré',
          userAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&auto=format&fit=crop&q=60',
          userVerified: false,
          rating: 4,
          title: 'Très bonne boutique',
          comment: 'Les produits sont de bonne qualité et le prix est raisonnable. La livraison était rapide. Je recommande cette boutique.',
          date: '2024-01-14',
          helpful: 8,
          notHelpful: 0,
          isVerified: true
        },
        {
          id: 3,
          userId: 3,
          userName: 'Paul Koné',
          userAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&auto=format&fit=crop&q=60',
          userVerified: true,
          rating: 3,
          title: 'Correct mais peut mieux faire',
          comment: 'Les produits sont corrects mais la livraison a pris plus de temps que prévu. Le service client a été réactif pour résoudre le problème.',
          date: '2024-01-13',
          helpful: 5,
          notHelpful: 2,
          isVerified: true
        },
        {
          id: 4,
          userId: 4,
          userName: 'Fatou Diallo',
          userAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&auto=format&fit=crop&q=60',
          userVerified: false,
          rating: 5,
          title: 'Parfait !',
          comment: 'Commande parfaite, livraison rapide, produits conformes à la description. Je recommande cette boutique sans hésitation.',
          date: '2024-01-12',
          helpful: 15,
          notHelpful: 0,
          isVerified: true
        },
        {
          id: 5,
          userId: 5,
          userName: 'Kouassi Yao',
          userAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&auto=format&fit=crop&q=60',
          userVerified: true,
          rating: 2,
          title: 'Déçu par la qualité',
          comment: 'Le produit reçu ne correspond pas à la description. La qualité est décevante pour le prix payé. Le service client a proposé un remboursement.',
          date: '2024-01-11',
          helpful: 3,
          notHelpful: 8,
          isVerified: true
        }
      ];

      // Filtrer et trier les avis
      let filteredReviews = mockReviews;

      if (filter !== 'all') {
        filteredReviews = filteredReviews.filter(review => {
          switch (filter) {
            case '5-stars':
              return review.rating === 5;
            case '4-stars':
              return review.rating === 4;
            case '3-stars':
              return review.rating === 3;
            case '2-stars':
              return review.rating === 2;
            case '1-star':
              return review.rating === 1;
            case 'verified':
              return review.isVerified;
            case 'with-images':
              return review.images && review.images.length > 0;
            default:
              return true;
          }
        });
      }

      if (searchTerm) {
        filteredReviews = filteredReviews.filter(review =>
          review.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          review.comment.toLowerCase().includes(searchTerm.toLowerCase()) ||
          review.userName.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }

      // Trier les avis
      filteredReviews.sort((a, b) => {
        switch (sortBy) {
          case 'newest':
            return new Date(b.date).getTime() - new Date(a.date).getTime();
          case 'oldest':
            return new Date(a.date).getTime() - new Date(b.date).getTime();
          case 'highest-rating':
            return b.rating - a.rating;
          case 'lowest-rating':
            return a.rating - b.rating;
          case 'most-helpful':
            return b.helpful - a.helpful;
          default:
            return 0;
        }
      });

      setReviews(filteredReviews);
    } catch (error) {
      console.error('Erreur lors du chargement des avis:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleWriteReview = () => {
    if (onWriteReview) {
      onWriteReview(shopId);
    } else {
      setShowWriteReview(true);
    }
  };

  const handleSubmitReview = () => {
    // Ici vous feriez un appel API pour soumettre l'avis
    console.log('Nouvel avis:', newReview);
    setShowWriteReview(false);
    setNewReview({ rating: 5, title: '', comment: '' });
    loadReviews(); // Recharger les avis
  };

  const handleHelpful = (reviewId: number, isHelpful: boolean) => {
    // Ici vous feriez un appel API pour marquer l'avis comme utile ou pas
    console.log(`Avis ${reviewId} marqué comme ${isHelpful ? 'utile' : 'pas utile'}`);
  };

  const handleReport = (reviewId: number) => {
    // Ici vous feriez un appel API pour signaler l'avis
    console.log(`Avis ${reviewId} signalé`);
  };

  if (!isOpen) return null;

  const averageRating = reviews.length > 0 
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length 
    : 0;

  const ratingDistribution = [5, 4, 3, 2, 1].map(rating => ({
    rating,
    count: reviews.filter(r => r.rating === rating).length,
    percentage: reviews.length > 0 
      ? (reviews.filter(r => r.rating === rating).length / reviews.length) * 100 
      : 0
  }));

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Overlay */}
        <div 
          className="fixed inset-0 bg-black/50 transition-opacity"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <div className="flex items-center space-x-3">
              <Star className="h-6 w-6 text-somba-accent" />
              <div>
                <h2 className="text-2xl font-bold text-somba-primary">Avis clients</h2>
                <p className="text-sm text-gray-600">{shopName}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                onClick={handleWriteReview}
                className="bg-somba-accent hover:bg-somba-accent/90"
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                Écrire un avis
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 max-h-96 overflow-y-auto">
            <Tabs defaultValue="reviews" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="reviews">Avis ({reviews.length})</TabsTrigger>
                <TabsTrigger value="write">Écrire un avis</TabsTrigger>
              </TabsList>

              {/* Liste des avis */}
              <TabsContent value="reviews" className="space-y-6">
                {/* Résumé des notes */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Note moyenne</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center">
                        <div className="text-4xl font-bold text-somba-primary mb-2">
                          {averageRating.toFixed(1)}
                        </div>
                        <div className="flex items-center justify-center space-x-1 mb-4">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-5 w-5 ${
                                star <= averageRating 
                                  ? 'text-yellow-400 fill-current' 
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-sm text-gray-600">
                          Basé sur {reviews.length} avis
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Répartition des notes</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {ratingDistribution.map(({ rating, count, percentage }) => (
                          <div key={rating} className="flex items-center space-x-2">
                            <span className="text-sm w-8">{rating} ⭐</span>
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-somba-accent h-2 rounded-full" 
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-gray-600 w-8">{count}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Filtres et tri */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        placeholder="Rechercher dans les avis..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <Select value={filter} onValueChange={setFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Filtrer" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les avis</SelectItem>
                      <SelectItem value="5-stars">5 étoiles</SelectItem>
                      <SelectItem value="4-stars">4 étoiles</SelectItem>
                      <SelectItem value="3-stars">3 étoiles</SelectItem>
                      <SelectItem value="2-stars">2 étoiles</SelectItem>
                      <SelectItem value="1-star">1 étoile</SelectItem>
                      <SelectItem value="verified">Avis vérifiés</SelectItem>
                      <SelectItem value="with-images">Avec images</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Trier" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Plus récent</SelectItem>
                      <SelectItem value="oldest">Plus ancien</SelectItem>
                      <SelectItem value="highest-rating">Note la plus haute</SelectItem>
                      <SelectItem value="lowest-rating">Note la plus basse</SelectItem>
                      <SelectItem value="most-helpful">Plus utile</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Liste des avis */}
                <div className="space-y-4">
                  {loading ? (
                    <div className="space-y-4">
                      {[...Array(3)].map((_, i) => (
                        <Card key={i} className="animate-pulse">
                          <CardContent className="p-4">
                            <div className="space-y-3">
                              <div className="flex items-center space-x-3">
                                <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
                                <div className="space-y-2">
                                  <div className="h-4 bg-gray-200 rounded w-24"></div>
                                  <div className="h-3 bg-gray-200 rounded w-16"></div>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : reviews.length === 0 ? (
                    <div className="text-center py-12">
                      <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun avis trouvé</h3>
                      <p className="text-gray-500">Aucun avis ne correspond à vos critères de recherche.</p>
                    </div>
                  ) : (
                    reviews.map((review) => (
                      <Card key={review.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start space-x-3">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={review.userAvatar} />
                              <AvatarFallback>{review.userName.charAt(0)}</AvatarFallback>
                            </Avatar>
                            
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center space-x-2">
                                  <span className="font-medium text-somba-primary">{review.userName}</span>
                                  {review.userVerified && (
                                    <Badge className="bg-green-500 text-white text-xs">
                                      <CheckCircle className="h-3 w-3 mr-1" />
                                      Vérifié
                                    </Badge>
                                  )}
                                  <div className="flex items-center space-x-1">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <Star
                                        key={star}
                                        className={`h-4 w-4 ${
                                          star <= review.rating 
                                            ? 'text-yellow-400 fill-current' 
                                            : 'text-gray-300'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                </div>
                                
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent>
                                    <DropdownMenuItem onClick={() => handleReport(review.id)}>
                                      <Flag className="h-4 w-4 mr-2" />
                                      Signaler
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                              
                              <h4 className="font-semibold text-gray-900 mb-2">{review.title}</h4>
                              <p className="text-gray-600 mb-3">{review.comment}</p>
                              
                              {review.images && review.images.length > 0 && (
                                <div className="flex space-x-2 mb-3">
                                  {review.images.map((image, index) => (
                                    <img
                                      key={index}
                                      src={image}
                                      alt={`Image ${index + 1}`}
                                      className="h-20 w-20 object-cover rounded border"
                                    />
                                  ))}
                                </div>
                              )}
                              
                              <div className="flex items-center justify-between text-sm text-gray-500">
                                <span>{new Date(review.date).toLocaleDateString('fr-FR')}</span>
                                <div className="flex items-center space-x-4">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleHelpful(review.id, true)}
                                    className="text-gray-500 hover:text-somba-accent"
                                  >
                                    <ThumbsUp className="h-4 w-4 mr-1" />
                                    Utile ({review.helpful})
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleHelpful(review.id, false)}
                                    className="text-gray-500 hover:text-red-500"
                                  >
                                    <ThumbsDown className="h-4 w-4 mr-1" />
                                    Pas utile ({review.notHelpful})
                                  </Button>
                                </div>
                              </div>
                              
                              {review.response && (
                                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                  <div className="flex items-center space-x-2 mb-2">
                                    <Avatar className="h-6 w-6">
                                      <AvatarImage src={review.response.shopAvatar} />
                                      <AvatarFallback>{review.response.shopName.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <span className="font-medium text-somba-primary">{review.response.shopName}</span>
                                    <Badge className="bg-somba-accent text-white text-xs">
                                      <Shield className="h-3 w-3 mr-1" />
                                      Boutique
                                    </Badge>
                                  </div>
                                  <p className="text-gray-700 text-sm">{review.response.comment}</p>
                                  <span className="text-xs text-gray-500">
                                    {new Date(review.response.date).toLocaleDateString('fr-FR')}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </TabsContent>

              {/* Écrire un avis */}
              <TabsContent value="write" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Écrire un avis</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block">
                        Note (obligatoire)
                      </label>
                      <div className="flex items-center space-x-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setNewReview(prev => ({ ...prev, rating: star }))}
                            className="focus:outline-none"
                          >
                            <Star
                              className={`h-8 w-8 ${
                                star <= newReview.rating 
                                  ? 'text-yellow-400 fill-current' 
                                  : 'text-gray-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block">
                        Titre de votre avis
                      </label>
                      <Input
                        placeholder="Résumez votre expérience en quelques mots"
                        value={newReview.title}
                        onChange={(e) => setNewReview(prev => ({ ...prev, title: e.target.value }))}
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block">
                        Votre avis
                      </label>
                      <Textarea
                        placeholder="Partagez votre expérience avec cette boutique..."
                        value={newReview.comment}
                        onChange={(e) => setNewReview(prev => ({ ...prev, comment: e.target.value }))}
                        rows={4}
                      />
                    </div>
                    
                    <div className="flex justify-end space-x-2">
                      <Button
                        variant="outline"
                        onClick={() => setShowWriteReview(false)}
                      >
                        Annuler
                      </Button>
                      <Button
                        onClick={handleSubmitReview}
                        className="bg-somba-accent hover:bg-somba-accent/90"
                        disabled={!newReview.title || !newReview.comment}
                      >
                        Publier l'avis
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}
