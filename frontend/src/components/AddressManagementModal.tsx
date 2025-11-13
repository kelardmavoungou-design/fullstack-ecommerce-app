import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { MapPin, Plus, Star } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from './AuthContext';


interface AddressFormData {
  city: string;
  district: string;
  street_address: string;
  additional_info: string;
  is_default: boolean;
}

interface AddressManagementModalProps {
  children?: React.ReactNode;
  onAddressAdded?: () => void;
}

const AddressManagementModal: React.FC<AddressManagementModalProps> = ({
  children,
  onAddressAdded
}) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [formData, setFormData] = useState<AddressFormData>({
    city: '',
    district: '',
    street_address: '',
    additional_info: '',
    is_default: false
  });

  // Load Congo cities on component mount
  useEffect(() => {
    loadCongoCities();
  }, []);

  // Fonction utilitaire pour nettoyer les noms
  const cleanName = (name: string): string => {
    return name
      .replace(/0+$/, '') // Supprimer les zéros à la fin
      .replace(/[^\w\s\-àâäéèêëïîôöùûüÿçÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇ]/g, '') // Garder seulement les caractères valides
      .trim(); // Supprimer les espaces en début/fin
  };

  // Load districts when city changes
  useEffect(() => {
    if (selectedCity) {
      loadCityDistricts(selectedCity);
    } else {
      setDistricts([]);
    }
  }, [selectedCity]);

  const loadCongoCities = async () => {
    try {
      const response = await fetch('http://localhost:4000/api/congo/cities');
      if (response.ok) {
        const data = await response.json();
        // Nettoyer les noms de villes
        const cleanedCities = data.cities.map((city: string) => cleanName(city));
        setCities(cleanedCities);
      } else {
        toast.error('Erreur lors du chargement des villes');
      }
    } catch (error) {
      console.error('Error loading cities:', error);
      toast.error('Erreur de connexion');
    }
  };

  const loadCityDistricts = async (city: string) => {
    try {
      const response = await fetch(`http://localhost:4000/api/congo/cities/${encodeURIComponent(city)}/districts`);
      if (response.ok) {
        const data = await response.json();
        // Nettoyer les noms de quartiers
        const cleanedDistricts = data.districts.map((district: string) => cleanName(district));
        setDistricts(cleanedDistricts);
      } else {
        toast.error('Erreur lors du chargement des quartiers');
      }
    } catch (error) {
      console.error('Error loading districts:', error);
      toast.error('Erreur de connexion');
    }
  };

  const handleInputChange = (field: keyof AddressFormData, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    if (field === 'city') {
      setSelectedCity(value as string);
      setFormData(prev => ({
        ...prev,
        city: value as string,
        district: '' // Reset district when city changes
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.city || !formData.district || !formData.street_address) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('somba_token') || sessionStorage.getItem('somba_token');
      if (!token) {
        toast.error('Veuillez vous connecter');
        return;
      }

      if (!user) {
        toast.error('Utilisateur non trouvé');
        return;
      }

      const addressData = {
        ...formData,
        full_name: user.full_name,
        phone: user.phone_number
      };

      const response = await fetch('http://localhost:4000/api/buyer/addresses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(addressData)
      });

      if (response.ok) {
        await response.json();
        toast.success('Adresse ajoutée avec succès');
        setIsOpen(false);
        resetForm();
        onAddressAdded?.();
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Erreur lors de l\'ajout de l\'adresse');
      }
    } catch (error) {
      console.error('Error creating address:', error);
      toast.error('Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      city: '',
      district: '',
      street_address: '',
      additional_info: '',
      is_default: false
    });
    setSelectedCity('');
    setDistricts([]);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button className="bg-orange-500 hover:bg-orange-600 text-white">
            <Plus className="h-4 w-4 mr-2" />
            Ajouter une adresse
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-orange-500" />
            Ajouter une nouvelle adresse
          </DialogTitle>
          <DialogDescription>
            Ajoutez une nouvelle adresse de livraison pour faciliter vos achats
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* City Selection */}
          <div className="space-y-2">
            <Label htmlFor="city">Ville *</Label>
            <Select value={formData.city} onValueChange={(value) => handleInputChange('city', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionnez une ville" />
              </SelectTrigger>
              <SelectContent>
                {cities.map((city) => (
                  <SelectItem key={city} value={city}>
                    {city}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* District Selection */}
          <div className="space-y-2">
            <Label htmlFor="district">Quartier *</Label>
            <Select
              value={formData.district}
              onValueChange={(value) => handleInputChange('district', value)}
              disabled={!formData.city}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionnez un quartier" />
              </SelectTrigger>
              <SelectContent>
                {districts.map((district) => (
                  <SelectItem key={district} value={district}>
                    {district}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Street Address */}
          <div className="space-y-2">
            <Label htmlFor="street_address">Adresse détaillée *</Label>
            <Input
              id="street_address"
              value={formData.street_address}
              onChange={(e) => handleInputChange('street_address', e.target.value)}
              placeholder="Ex: 123 Avenue des Palmiers, Appartement 4B"
              required
            />
          </div>

          {/* Additional Info */}
          <div className="space-y-2">
            <Label htmlFor="additional_info">Informations complémentaires</Label>
            <Input
              id="additional_info"
              value={formData.additional_info}
              onChange={(e) => handleInputChange('additional_info', e.target.value)}
              placeholder="Ex: Code porte, étage, etc."
            />
          </div>

          {/* Default Address Checkbox */}
          <div className="flex items-center space-x-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
            <input
              type="checkbox"
              id="is_default"
              checked={formData.is_default}
              onChange={(e) => handleInputChange('is_default', e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500 focus:ring-2 cursor-pointer"
            />
            <Label htmlFor="is_default" className="flex items-center gap-2 text-sm font-medium text-orange-800 cursor-pointer">
              <Star className={`h-4 w-4 ${formData.is_default ? 'text-orange-600 fill-current' : 'text-orange-400'}`} />
              Définir comme adresse par défaut
              {formData.is_default && (
                <span className="ml-2 text-xs bg-orange-200 text-orange-800 px-2 py-1 rounded-full font-semibold">
                  Par défaut
                </span>
              )}
            </Label>
          </div>

          {/* Submit Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
              className="flex-1"
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 bg-orange-500 hover:bg-orange-600 text-white"
            >
              {loading ? 'Sauvegarde en cours...' : 'Sauvegarder'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddressManagementModal;