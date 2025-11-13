import React, { useState } from 'react';
import { 
  Facebook, 
  Twitter, 
  Instagram, 
  Youtube, 
  Linkedin,
  Globe,
  Share2,
  Heart,
  MessageCircle,
  Users,
  Calendar,
  MapPin,
  Phone,
  Mail,
  ExternalLink,
  Copy,
  Check,
  X
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

interface ShopSocialProps {
  shopId: number;
  shopName: string;
  isOpen: boolean;
  onClose: () => void;
  socialLinks?: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    youtube?: string;
    linkedin?: string;
    website?: string;
  };
  onFollow?: (shopId: number) => void;
  onUnfollow?: (shopId: number) => void;
  isFollowing?: boolean;
  followersCount?: number;
  followingCount?: number;
}

interface Post {
  id: number;
  type: 'text' | 'image' | 'video' | 'event';
  content: string;
  image?: string;
  video?: string;
  date: string;
  likes: number;
  comments: number;
  shares: number;
  isLiked: boolean;
}

interface Event {
  id: number;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  image?: string;
  attendees: number;
  maxAttendees?: number;
  isAttending: boolean;
}

export function ShopSocial({ 
  shopId, 
  shopName, 
  isOpen, 
  onClose,
  socialLinks = {},
  onFollow,
  onUnfollow,
  isFollowing = false,
  followersCount = 0,
  followingCount = 0
}: ShopSocialProps) {
  const [activeTab, setActiveTab] = useState('posts');
  const [posts, setPosts] = useState<Post[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [newPost, setNewPost] = useState('');
  const [copied, setCopied] = useState(false);

  const handleFollow = () => {
    if (isFollowing && onUnfollow) {
      onUnfollow(shopId);
    } else if (!isFollowing && onFollow) {
      onFollow(shopId);
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/shop/${shopId}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: shopName,
          text: `Découvrez ${shopName} sur SOMBA`,
          url: url
        });
      } catch (error) {
        console.log('Erreur lors du partage:', error);
      }
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleLike = (postId: number) => {
    setPosts(prev => prev.map(post => 
      post.id === postId 
        ? { 
            ...post, 
            isLiked: !post.isLiked,
            likes: post.isLiked ? post.likes - 1 : post.likes + 1
          }
        : post
    ));
  };

  const handleAttendEvent = (eventId: number) => {
    setEvents(prev => prev.map(event => 
      event.id === eventId 
        ? { 
            ...event, 
            isAttending: !event.isAttending,
            attendees: event.isAttending ? event.attendees - 1 : event.attendees + 1
          }
        : event
    ));
  };

  const handleSubmitPost = () => {
    if (newPost.trim()) {
      const post: Post = {
        id: Date.now(),
        type: 'text',
        content: newPost,
        date: new Date().toISOString(),
        likes: 0,
        comments: 0,
        shares: 0,
        isLiked: false
      };
      setPosts(prev => [post, ...prev]);
      setNewPost('');
    }
  };

  if (!isOpen) return null;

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
              <div className="w-12 h-12 rounded-full bg-somba-accent flex items-center justify-center">
                <span className="text-white font-bold text-lg">
                  {shopName.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-somba-primary">{shopName}</h2>
                <p className="text-sm text-gray-600">Réseaux sociaux</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                onClick={handleShare}
                className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
              >
                {copied ? <Check className="h-4 w-4 mr-2" /> : <Share2 className="h-4 w-4 mr-2" />}
                {copied ? 'Copié !' : 'Partager'}
              </Button>
              <Button
                onClick={handleFollow}
                className={isFollowing 
                  ? "bg-gray-500 hover:bg-gray-600" 
                  : "bg-somba-accent hover:bg-somba-accent/90"
                }
              >
                <Heart className={`h-4 w-4 mr-2 ${isFollowing ? 'fill-current' : ''}`} />
                {isFollowing ? 'Suivi' : 'Suivre'}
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
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="posts">Publications</TabsTrigger>
                <TabsTrigger value="events">Événements</TabsTrigger>
                <TabsTrigger value="links">Liens</TabsTrigger>
                <TabsTrigger value="about">À propos</TabsTrigger>
              </TabsList>

              {/* Publications */}
              <TabsContent value="posts" className="space-y-6">
                {/* Nouvelle publication */}
                <Card>
                  <CardContent className="p-4">
                    <div className="flex space-x-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>{shopName.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <Textarea
                          placeholder="Partagez quelque chose avec vos followers..."
                          value={newPost}
                          onChange={(e) => setNewPost(e.target.value)}
                          rows={3}
                          className="resize-none"
                        />
                        <div className="flex justify-end mt-2">
                          <Button
                            onClick={handleSubmitPost}
                            disabled={!newPost.trim()}
                            className="bg-somba-accent hover:bg-somba-accent/90"
                          >
                            Publier
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Liste des publications */}
                <div className="space-y-4">
                  {posts.length === 0 ? (
                    <div className="text-center py-8">
                      <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune publication</h3>
                      <p className="text-gray-500">Cette boutique n'a pas encore publié de contenu.</p>
                    </div>
                  ) : (
                    posts.map((post) => (
                      <Card key={post.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex space-x-3">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback>{shopName.charAt(0).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center space-x-2">
                                  <span className="font-medium text-somba-primary">{shopName}</span>
                                  <Badge className="bg-somba-accent text-white text-xs">
                                    Boutique
                                  </Badge>
                                </div>
                                <span className="text-sm text-gray-500">
                                  {new Date(post.date).toLocaleDateString('fr-FR')}
                                </span>
                              </div>
                              
                              <p className="text-gray-700 mb-3">{post.content}</p>
                              
                              {post.image && (
                                <img
                                  src={post.image}
                                  alt="Publication"
                                  className="w-full h-64 object-cover rounded-lg mb-3"
                                />
                              )}
                              
                              <div className="flex items-center space-x-6 text-sm text-gray-500">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleLike(post.id)}
                                  className={`text-gray-500 hover:text-somba-accent ${
                                    post.isLiked ? 'text-somba-accent' : ''
                                  }`}
                                >
                                  <Heart className={`h-4 w-4 mr-1 ${post.isLiked ? 'fill-current' : ''}`} />
                                  {post.likes}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-gray-500 hover:text-somba-accent"
                                >
                                  <MessageCircle className="h-4 w-4 mr-1" />
                                  {post.comments}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-gray-500 hover:text-somba-accent"
                                >
                                  <Share2 className="h-4 w-4 mr-1" />
                                  {post.shares}
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </TabsContent>

              {/* Événements */}
              <TabsContent value="events" className="space-y-6">
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun événement</h3>
                  <p className="text-gray-500">Cette boutique n'a pas encore organisé d'événements.</p>
                </div>
              </TabsContent>

              {/* Liens */}
              <TabsContent value="links" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {socialLinks.facebook && (
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                            <Facebook className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-medium text-somba-primary">Facebook</h3>
                            <p className="text-sm text-gray-600">Page Facebook</p>
                          </div>
                          <ExternalLink className="h-4 w-4 text-gray-400 ml-auto" />
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {socialLinks.instagram && (
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                            <Instagram className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-medium text-somba-primary">Instagram</h3>
                            <p className="text-sm text-gray-600">Compte Instagram</p>
                          </div>
                          <ExternalLink className="h-4 w-4 text-gray-400 ml-auto" />
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {socialLinks.twitter && (
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-blue-400 rounded-full flex items-center justify-center">
                            <Twitter className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-medium text-somba-primary">Twitter</h3>
                            <p className="text-sm text-gray-600">Compte Twitter</p>
                          </div>
                          <ExternalLink className="h-4 w-4 text-gray-400 ml-auto" />
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {socialLinks.youtube && (
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center">
                            <Youtube className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-medium text-somba-primary">YouTube</h3>
                            <p className="text-sm text-gray-600">Chaîne YouTube</p>
                          </div>
                          <ExternalLink className="h-4 w-4 text-gray-400 ml-auto" />
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {socialLinks.linkedin && (
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-blue-700 rounded-full flex items-center justify-center">
                            <Linkedin className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-medium text-somba-primary">LinkedIn</h3>
                            <p className="text-sm text-gray-600">Page LinkedIn</p>
                          </div>
                          <ExternalLink className="h-4 w-4 text-gray-400 ml-auto" />
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {socialLinks.website && (
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
                            <Globe className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-medium text-somba-primary">Site web</h3>
                            <p className="text-sm text-gray-600">Site officiel</p>
                          </div>
                          <ExternalLink className="h-4 w-4 text-gray-400 ml-auto" />
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>

                {Object.keys(socialLinks).length === 0 && (
                  <div className="text-center py-8">
                    <Globe className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun lien</h3>
                    <p className="text-gray-500">Cette boutique n'a pas encore partagé ses liens sociaux.</p>
                  </div>
                )}
              </TabsContent>

              {/* À propos */}
              <TabsContent value="about" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Statistiques</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Followers</span>
                        <span className="font-semibold text-somba-primary">{followersCount}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Following</span>
                        <span className="font-semibold text-somba-primary">{followingCount}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Publications</span>
                        <span className="font-semibold text-somba-primary">{posts.length}</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Informations</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-somba-accent" />
                        <span className="text-sm text-gray-600">Pointe-Noire, République du Congo</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-somba-accent" />
                        <span className="text-sm text-gray-600">Membre depuis 2024</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Users className="h-4 w-4 text-somba-accent" />
                        <span className="text-sm text-gray-600">Boutique vérifiée</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}
