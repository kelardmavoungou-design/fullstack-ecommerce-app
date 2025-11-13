import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { toast } from 'sonner';
import { 
  Plus, 
  Eye, 
  Calendar, 
  DollarSign, 
  TrendingUp,
  Image as ImageIcon,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  BarChart3,
  Upload,
  Megaphone
} from 'lucide-react';
import { api } from '../services/api';

interface Shop {
  id: number;
  name: string;
}

interface Campaign {
  id: number;
  shop_id: number;
  title: string;
  description: string;
  image: string;
  target_url: string;
  status: 'draft' | 'pending' | 'approved' | 'active' | 'paused' | 'rejected' | 'expired' | 'completed' | 'cancelled';
  payment_status: 'unpaid' | 'paid' | 'refunded';
  total_budget: number;
  spent_budget: number;
  start_date: string;
  end_date: string;
  created_at: string;
  submitted_at?: string;
  approved_at?: string;
  rejection_reason?: string;
  stats?: {
    impressions: number;
    clicks: number;
    ctr: number;
  };
}

export function SellerAdvertisingManagement() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    shop_id: '',
    title: '',
    description: '',
    image: '',
    target_url: '',
    start_date: '',
    end_date: ''
  });
  const [calculatedPrice, setCalculatedPrice] = useState(0);
  const [durationDays, setDurationDays] = useState(0);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  // Calculer automatiquement le prix quand les dates changent
  useEffect(() => {
    if (formData.start_date && formData.end_date) {
      const start = new Date(formData.start_date);
      const end = new Date(formData.end_date);
      const diffTime = end.getTime() - start.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays >= 2) {
        setDurationDays(diffDays);
        const weeks = diffDays / 7;
        const price = Math.ceil(weeks * 1000);
        setCalculatedPrice(price);
      } else {
        setDurationDays(0);
        setCalculatedPrice(0);
      }
    }
  }, [formData.start_date, formData.end_date]);

  const loadData = async () => {
    try {
      setLoading(true);

      console.log('Loading data for SellerAdvertisingManagement...');

      // Charger les boutiques
      console.log('Fetching user shops...');
      const shopsResponse = await api.get('/ad-campaigns/user/shops');
      console.log('Shops response:', shopsResponse.data);
      setShops(shopsResponse.data.shops || []);

      // Charger les campagnes
      console.log('Fetching campaigns...');
      const campaignsResponse = await api.get('/ad-campaigns');
      console.log('Campaigns response:', campaignsResponse.data);
      setCampaigns(campaignsResponse.data.campaigns || []);

      console.log('Data loaded successfully');

    } catch (error: any) {
      console.error('Erreur lors du chargement des données:', error);
      console.error('Error details:', error.response?.data || error.message);
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validation
    if (!file.type.startsWith('image/')) {
      toast.error('Veuillez sélectionner une image');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('L\'image ne doit pas dépasser 5 MB');
      return;
    }

    setImageFile(file);
    
    // Preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('image', file);

      const response = await api.post('/ad-campaigns/upload-image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.image_url) {
        setFormData(prev => ({ ...prev, image: response.data.image_url }));
        toast.success('Image uploadée avec succès');
      }
    } catch (error) {
      console.error('Erreur lors de l\'upload:', error);
      toast.error('Erreur lors de l\'upload de l\'image');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateCampaign = async () => {
    try {
      // Validation
      if (!formData.shop_id || !formData.title || !formData.image || !formData.target_url || 
          !formData.start_date || !formData.end_date) {
        toast.error('Veuillez remplir tous les champs obligatoires');
        return;
      }

      if (durationDays < 2) {
        toast.error('La durée minimum est de 2 jours');
        return;
      }

      // Créer la campagne
      const response = await api.post('/ad-campaigns', formData);
      
      if (response.data.campaign) {
        toast.success('Campagne créée avec succès');
        setShowCreateModal(false);
        resetForm();
        loadData();
        
        // Afficher le prix
        toast.info(`Prix calculé : ${calculatedPrice} F CFA pour ${durationDays} jours`);
      }
    } catch (error: any) {
      console.error('Erreur lors de la création:', error);
      toast.error(error.response?.data?.message || 'Erreur lors de la création de la campagne');
    }
  };

  const handlePayCampaign = async (campaignId: number) => {
    try {
      const response = await api.post(`/ad-campaigns/${campaignId}/pay`);
      
      if (response.data.campaign) {
        toast.success('Paiement effectué avec succès ! Votre campagne est en attente d\'approbation.');
        loadData();
      }
    } catch (error: any) {
      console.error('Erreur lors du paiement:', error);
      toast.error(error.response?.data?.message || 'Erreur lors du paiement');
    }
  };

  const resetForm = () => {
    setFormData({
      shop_id: '',
      title: '',
      description: '',
      image: '',
      target_url: '',
      start_date: '',
      end_date: ''
    });
    setImageFile(null);
    setImagePreview('');
    setCalculatedPrice(0);
    setDurationDays(0);
  };

  const getStatusBadge = (status: string, paymentStatus?: string) => {
    const statusConfig = {
      draft: { label: 'Brouillon', color: 'bg-gray-500' },
      pending: { label: 'En attente d\'approbation', color: 'bg-yellow-500' },
      approved: { label: 'Approuvée', color: 'bg-blue-500' },
      active: { label: 'Active', color: 'bg-green-500' },
      paused: { label: 'Pausée', color: 'bg-blue-500' },
      rejected: { label: 'Rejetée', color: 'bg-red-500' },
      expired: { label: 'Expirée', color: 'bg-gray-400' },
      completed: { label: 'Terminée', color: 'bg-gray-600' },
      cancelled: { label: 'Annulée', color: 'bg-gray-500' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    
    return (
      <Badge className={`${config.color} text-white`}>
        {config.label}
        {paymentStatus === 'refunded' && ' (Remboursée)'}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-somba-accent mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestion des Publicités</h2>
          <p className="text-gray-600">Créez et gérez vos campagnes publicitaires</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)} className="bg-somba-accent">
          <Plus className="h-4 w-4 mr-2" />
          Nouvelle Campagne
        </Button>
      </div>

      {/* Info Card */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-blue-900 mb-1">Tarification</h3>
              <p className="text-sm text-blue-800">
                <strong>1000 F CFA par semaine</strong> - Vos publicités seront affichées sur la page d'accueil.
                <br />Durée minimum : 2 jours. Le prix est calculé automatiquement selon la durée choisie.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Campaigns List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {campaigns.map((campaign) => (
          <Card key={campaign.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex justify-between items-start mb-2">
                <CardTitle className="text-lg line-clamp-1">{campaign.title}</CardTitle>
                {getStatusBadge(campaign.status, campaign.payment_status)}
              </div>
            </CardHeader>
            <CardContent>
              {campaign.image && (
                <img 
                  src={campaign.image} 
                  alt={campaign.title}
                  className="w-full h-32 object-cover rounded-md mb-3"
                />
              )}
              
              <div className="space-y-2 text-sm">
                <div className="flex items-center text-gray-600">
                  <Calendar className="h-4 w-4 mr-2" />
                  Du {new Date(campaign.start_date).toLocaleDateString()} au {new Date(campaign.end_date).toLocaleDateString()}
                </div>
                
                <div className="flex items-center text-gray-600">
                  <DollarSign className="h-4 w-4 mr-2" />
                  Budget : {campaign.total_budget} F CFA
                </div>

                {campaign.stats && (
                  <div className="flex items-center text-gray-600">
                    <TrendingUp className="h-4 w-4 mr-2" />
                    {campaign.stats.impressions} impressions • {campaign.stats.clicks} clics
                  </div>
                )}

                {campaign.status === 'rejected' && campaign.rejection_reason && (
                  <div className="bg-red-50 border border-red-200 rounded p-2 mt-2">
                    <p className="text-xs text-red-800">
                      <strong>Raison du rejet :</strong> {campaign.rejection_reason}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 flex gap-2">
                {campaign.status === 'draft' && campaign.payment_status === 'unpaid' && (
                  <Button 
                    onClick={() => handlePayCampaign(campaign.id)}
                    className="flex-1 bg-somba-accent"
                    size="sm"
                  >
                    Payer & Soumettre
                  </Button>
                )}
                
                <Button 
                  onClick={() => setSelectedCampaign(campaign)}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  <Eye className="h-4 w-4 mr-1" />
                  Détails
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {campaigns.length === 0 && (
          <div className="col-span-full text-center py-12 text-gray-500">
            <Megaphone className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <p className="text-lg font-medium">Aucune campagne publicitaire</p>
            <p className="text-sm">Créez votre première campagne pour promouvoir vos produits !</p>
          </div>
        )}
      </div>

      {/* Create Campaign Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Créer une Campagne Publicitaire</DialogTitle>
            <DialogDescription>
              Remplissez les informations pour créer votre campagne. Le prix sera calculé automatiquement.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Shop Selection */}
            <div>
              <Label htmlFor="shop">Boutique *</Label>
              <select
                id="shop"
                className="w-full border border-gray-300 rounded-md px-3 py-2 mt-1"
                value={formData.shop_id}
                onChange={(e) => setFormData({ ...formData, shop_id: e.target.value })}
              >
                <option value="">Sélectionnez une boutique</option>
                {shops.map((shop) => (
                  <option key={shop.id} value={shop.id}>{shop.name}</option>
                ))}
              </select>
            </div>

            {/* Title */}
            <div>
              <Label htmlFor="title">Titre de la publicité * (5-100 caractères)</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ex: Grande Promotion sur nos produits"
                maxLength={100}
              />
              <p className="text-xs text-gray-500 mt-1">{formData.title.length}/100</p>
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="description">Description (10-500 caractères)</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Décrivez votre offre promotionnelle..."
                rows={3}
                maxLength={500}
              />
              <p className="text-xs text-gray-500 mt-1">{formData.description.length}/500</p>
            </div>

            {/* Image Upload */}
            <div>
              <Label htmlFor="image">Image de la publicité * (Max 5 MB)</Label>
              <div className="mt-2">
                <input
                  type="file"
                  id="image"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => document.getElementById('image')?.click()}
                  disabled={uploading}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  {uploading ? 'Upload en cours...' : 'Sélectionner une image'}
                </Button>
                
                {imagePreview && (
                  <div className="mt-3">
                    <img src={imagePreview} alt="Preview" className="w-full h-48 object-cover rounded-md" />
                  </div>
                )}
              </div>
            </div>

            {/* Target URL */}
            <div>
              <Label htmlFor="target_url">URL de destination *</Label>
              <Input
                id="target_url"
                value={formData.target_url}
                onChange={(e) => setFormData({ ...formData, target_url: e.target.value })}
                placeholder="https://example.com/produit"
              />
              <p className="text-xs text-gray-500 mt-1">L'URL vers laquelle les utilisateurs seront redirigés</p>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="start_date">Date de début *</Label>
                <Input
                  id="start_date"
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              
              <div>
                <Label htmlFor="end_date">Date de fin *</Label>
                <Input
                  id="end_date"
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  min={formData.start_date}
                />
              </div>
            </div>

            {/* Price Display */}
            {durationDays >= 2 && (
              <Card className="bg-green-50 border-green-200">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-green-800">Durée : <strong>{durationDays} jours</strong> ({(durationDays / 7).toFixed(1)} semaines)</p>
                      <p className="text-lg font-bold text-green-900 mt-1">Prix total : {calculatedPrice} F CFA</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                </CardContent>
              </Card>
            )}

            {formData.start_date && formData.end_date && durationDays < 2 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                <p className="text-sm text-yellow-800">
                  ⚠️ La durée minimum est de 2 jours. Veuillez ajuster vos dates.
                </p>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <Button onClick={() => setShowCreateModal(false)} variant="outline" className="flex-1">
              Annuler
            </Button>
            <Button 
              onClick={handleCreateCampaign} 
              className="flex-1 bg-somba-accent"
              disabled={durationDays < 2 || uploading}
            >
              Créer la campagne
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Campaign Details Modal */}
      {selectedCampaign && (
        <Dialog open={!!selectedCampaign} onOpenChange={() => setSelectedCampaign(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedCampaign.title}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {selectedCampaign.image && (
                <img 
                  src={selectedCampaign.image} 
                  alt={selectedCampaign.title}
                  className="w-full h-64 object-cover rounded-md"
                />
              )}
              
              <div>
                <h4 className="font-semibold mb-2">Statut</h4>
                {getStatusBadge(selectedCampaign.status, selectedCampaign.payment_status)}
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Description</h4>
                <p className="text-gray-600">{selectedCampaign.description || 'Aucune description'}</p>
              </div>
              
              {selectedCampaign.stats && (
                <div>
                  <h4 className="font-semibold mb-2">Statistiques</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <Card>
                      <CardContent className="pt-4">
                        <p className="text-2xl font-bold text-somba-accent">{selectedCampaign.stats.impressions}</p>
                        <p className="text-sm text-gray-600">Impressions</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-4">
                        <p className="text-2xl font-bold text-somba-accent">{selectedCampaign.stats.clicks}</p>
                        <p className="text-sm text-gray-600">Clics</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-4">
                        <p className="text-2xl font-bold text-somba-accent">{selectedCampaign.stats.ctr}%</p>
                        <p className="text-sm text-gray-600">CTR</p>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
