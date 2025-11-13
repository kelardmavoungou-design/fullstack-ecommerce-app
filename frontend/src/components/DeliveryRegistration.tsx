import { useState } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Badge } from "./ui/badge";
import { toast } from "sonner";
import { 
  Truck, 
  UserPlus, 
  Mail, 
  Phone, 
  MapPin, 
  Save,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  Loader2
} from "lucide-react";
import { adminService } from "../services/adminService";

interface DeliveryRegistrationProps {}

interface DeliveryFormData {
  full_name: string;
  email: string;
  phone_number: string;
  password: string;
  confirm_password: string;
  delivery_index: string;
  address: string;
  vehicle_type: string;
  notes: string;
}

export function DeliveryRegistration({}: DeliveryRegistrationProps) {
  const [formData, setFormData] = useState<DeliveryFormData>({
    full_name: "",
    email: "",
    phone_number: "",
    password: "",
    confirm_password: "",
    delivery_index: "",
    address: "",
    vehicle_type: "",
    notes: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (field: keyof DeliveryFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.full_name.trim()) {
      toast.error("Le nom complet est requis");
      return false;
    }

    if (!formData.email.trim()) {
      toast.error("L'email est requis");
      return false;
    }

    if (!formData.phone_number.trim()) {
      toast.error("Le numéro de téléphone est requis");
      return false;
    }

    if (!formData.password.trim()) {
      toast.error("Le mot de passe est requis");
      return false;
    }

    if (formData.password.length < 6) {
      toast.error("Le mot de passe doit contenir au moins 6 caractères");
      return false;
    }

    if (formData.password !== formData.confirm_password) {
      toast.error("Les mots de passe ne correspondent pas");
      return false;
    }

    if (!formData.delivery_index.trim()) {
      toast.error("L'indice de livraison est requis");
      return false;
    }

    if (!formData.address.trim()) {
      toast.error("L'adresse est requise");
      return false;
    }

    if (!formData.vehicle_type.trim()) {
      toast.error("Le type de véhicule est requis");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const deliveryData = {
        full_name: formData.full_name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone_number: formData.phone_number.trim(),
        password: formData.password,
        delivery_index: formData.delivery_index.trim(),
        address: formData.address.trim(),
        vehicle_type: formData.vehicle_type,
        notes: formData.notes.trim(),
        role: 'delivery'
      };

      const result = await adminService.createDeliveryUser(deliveryData);
      
      if (result.success) {
        toast.success("Livreur créé avec succès !");
        
        // Reset form
        setFormData({
          full_name: "",
          email: "",
          phone_number: "",
          password: "",
          confirm_password: "",
          delivery_index: "",
          address: "",
          vehicle_type: "",
          notes: ""
        });
      } else {
        toast.error(result.message || "Erreur lors de la création du livreur");
      }
    } catch (error: any) {
      console.error("Erreur lors de la création du livreur:", error);
      toast.error(error.response?.data?.message || "Erreur lors de la création du livreur");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-orange-100 rounded-lg">
            <Truck className="h-6 w-6 text-orange-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Inscription des Livreurs</h2>
            <p className="text-gray-600">Créer de nouveaux comptes livreurs pour la plateforme</p>
          </div>
        </div>
      </div>

      {/* Registration Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <UserPlus className="h-5 w-5 text-orange-600" />
            <span>Nouveau Livreur</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="full_name" className="text-sm font-medium">
                  Nom complet *
                </Label>
                <Input
                  id="full_name"
                  type="text"
                  placeholder="Ex: Jean Kouassi"
                  value={formData.full_name}
                  onChange={(e) => handleInputChange('full_name', e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  Email *
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="Ex: jean.kouassi@sombango.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone_number" className="text-sm font-medium">
                  Numéro de téléphone *
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="phone_number"
                    type="tel"
                    placeholder="Ex: +2420701234567"
                    value={formData.phone_number}
                    onChange={(e) => handleInputChange('phone_number', e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="delivery_index" className="text-sm font-medium">
                  Indice de livraison *
                </Label>
                <Input
                  id="delivery_index"
                  type="text"
                  placeholder="Ex: 242"
                  value={formData.delivery_index}
                  onChange={(e) => handleInputChange('delivery_index', e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Password Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  Mot de passe *
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Minimum 6 caractères"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm_password" className="text-sm font-medium">
                  Confirmer le mot de passe *
                </Label>
                <div className="relative">
                  <Input
                    id="confirm_password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Répéter le mot de passe"
                    value={formData.confirm_password}
                    onChange={(e) => handleInputChange('confirm_password', e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Delivery Information */}
            <div className="space-y-6">
              <h3 className="text-lg font-medium text-gray-900">Informations de livraison</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="vehicle_type" className="text-sm font-medium">
                    Type de véhicule *
                  </Label>
                  <Select value={formData.vehicle_type} onValueChange={(value) => handleInputChange('vehicle_type', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un véhicule" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="moto">Moto</SelectItem>
                      <SelectItem value="velo">Vélo</SelectItem>
                      <SelectItem value="voiture">Voiture</SelectItem>
                      <SelectItem value="camionnette">Camionnette</SelectItem>
                      <SelectItem value="autre">Autre</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address" className="text-sm font-medium">
                    Adresse de base *
                  </Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="address"
                      type="text"
                      placeholder="Ex: Abidjan, Cocody"
                      value={formData.address}
                      onChange={(e) => handleInputChange('address', e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes" className="text-sm font-medium">
                  Notes supplémentaires (optionnel)
                </Label>
                <Textarea
                  id="notes"
                  placeholder="Informations supplémentaires sur le livreur..."
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  rows={3}
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-4 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormData({
                  full_name: "",
                  email: "",
                  phone_number: "",
                  password: "",
                  confirm_password: "",
                  delivery_index: "",
                  address: "",
                  vehicle_type: "",
                  notes: ""
                })}
                disabled={isSubmitting}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-orange-600 hover:bg-orange-700"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Création...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Créer le livreur
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Information Card */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-6">
          <div className="flex items-start space-x-3">
            <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h3 className="font-medium text-blue-900">Informations importantes</h3>
              <ul className="mt-2 text-sm text-blue-800 space-y-1">
                <li>• Le livreur recevra ses identifiants par email</li>
                <li>• L'indice de livraison doit être unique</li>
                <li>• Le compte sera automatiquement vérifié</li>
                <li>• Le livreur pourra se connecter immédiatement</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

