import React, { useState } from 'react';
import { 
  Filter, 
  X, 
  MapPin, 
  Star, 
  Package, 
  TrendingUp,
  Clock,
  Award,
  Search,
  SlidersHorizontal
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Checkbox } from './ui/checkbox';
import { Slider } from './ui/slider';

interface ShopFiltersProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (filters: ShopFilters) => void;
  onClearFilters: () => void;
  currentFilters: ShopFilters;
}

export interface ShopFilters {
  search: string;
  zone: string;
  category: string;
  rating: number;
  minProducts: number;
  maxProducts: number;
  minSales: number;
  maxSales: number;
  isVerified: boolean;
  isActive: boolean;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

const zones = [
  { value: 'all', label: 'Toutes les zones' },
  { value: 'Cocody', label: 'Cocody' },
  { value: 'Plateau', label: 'Plateau' },
  { value: 'Marcory', label: 'Marcory' },
  { value: 'Treichville', label: 'Treichville' },
  { value: 'Adjamé', label: 'Adjamé' },
  { value: 'Yopougon', label: 'Yopougon' }
];

const categories = [
  { value: 'all', label: 'Toutes les catégories' },
  { value: 'Électronique', label: 'Électronique' },
  { value: 'Mode', label: 'Mode' },
  { value: 'Gaming', label: 'Gaming' },
  { value: 'Alimentaire', label: 'Alimentaire' },
  { value: 'Électroménager', label: 'Électroménager' }
];

const sortOptions = [
  { value: 'popular', label: 'Populaire' },
  { value: 'name', label: 'Nom' },
  { value: 'rating', label: 'Note' },
  { value: 'products', label: 'Nombre de produits' },
  { value: 'sales', label: 'Nombre de ventes' },
  { value: 'created', label: 'Date de création' }
];

export function ShopFilters({ 
  isOpen, 
  onClose, 
  onApplyFilters, 
  onClearFilters,
  currentFilters 
}: ShopFiltersProps) {
  const [filters, setFilters] = useState<ShopFilters>(currentFilters);

  const handleFilterChange = (key: keyof ShopFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleApply = () => {
    onApplyFilters(filters);
    onClose();
  };

  const handleClear = () => {
    const defaultFilters: ShopFilters = {
      search: '',
      zone: 'all',
      category: 'all',
      rating: 0,
      minProducts: 0,
      maxProducts: 1000,
      minSales: 0,
      maxSales: 10000,
      isVerified: false,
      isActive: false,
      sortBy: 'popular',
      sortOrder: 'desc'
    };
    setFilters(defaultFilters);
    onClearFilters();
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
        <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <div className="flex items-center space-x-2">
              <SlidersHorizontal className="h-6 w-6 text-somba-accent" />
              <h2 className="text-2xl font-bold text-somba-primary">Filtres et tri</h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="p-6 max-h-96 overflow-y-auto">
            <div className="space-y-6">
              
              {/* Recherche */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Recherche</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Rechercher par nom, adresse..."
                    value={filters.search}
                    onChange={(e) => handleFilterChange('search', e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Zone et Catégorie */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Zone</label>
                  <Select value={filters.zone} onValueChange={(value) => handleFilterChange('zone', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner une zone" />
                    </SelectTrigger>
                    <SelectContent>
                      {zones.map(zone => (
                        <SelectItem key={zone.value} value={zone.value}>
                          {zone.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Catégorie</label>
                  <Select value={filters.category} onValueChange={(value) => handleFilterChange('category', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner une catégorie" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Note minimum */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Note minimum: {filters.rating} ⭐
                </label>
                <Slider
                  value={[filters.rating]}
                  onValueChange={(value) => handleFilterChange('rating', value[0])}
                  max={5}
                  min={0}
                  step={0.5}
                  className="w-full"
                />
              </div>

              {/* Nombre de produits */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Nombre de produits: {filters.minProducts} - {filters.maxProducts}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="Min"
                    value={filters.minProducts}
                    onChange={(e) => handleFilterChange('minProducts', parseInt(e.target.value) || 0)}
                  />
                  <Input
                    type="number"
                    placeholder="Max"
                    value={filters.maxProducts}
                    onChange={(e) => handleFilterChange('maxProducts', parseInt(e.target.value) || 1000)}
                  />
                </div>
              </div>

              {/* Nombre de ventes */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Nombre de ventes: {filters.minSales} - {filters.maxSales}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="Min"
                    value={filters.minSales}
                    onChange={(e) => handleFilterChange('minSales', parseInt(e.target.value) || 0)}
                  />
                  <Input
                    type="number"
                    placeholder="Max"
                    value={filters.maxSales}
                    onChange={(e) => handleFilterChange('maxSales', parseInt(e.target.value) || 10000)}
                  />
                </div>
              </div>

              {/* Options */}
              <div className="space-y-3">
                <label className="text-sm font-medium text-gray-700">Options</label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="verified"
                      checked={filters.isVerified}
                      onCheckedChange={(checked) => handleFilterChange('isVerified', checked)}
                    />
                    <label htmlFor="verified" className="text-sm text-gray-700">
                      Boutiques vérifiées uniquement
                    </label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="active"
                      checked={filters.isActive}
                      onCheckedChange={(checked) => handleFilterChange('isActive', checked)}
                    />
                    <label htmlFor="active" className="text-sm text-gray-700">
                      Boutiques actives uniquement
                    </label>
                  </div>
                </div>
              </div>

              {/* Tri */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Trier par</label>
                  <Select value={filters.sortBy} onValueChange={(value) => handleFilterChange('sortBy', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un critère" />
                    </SelectTrigger>
                    <SelectContent>
                      {sortOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Ordre</label>
                  <Select value={filters.sortOrder} onValueChange={(value) => handleFilterChange('sortOrder', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un ordre" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="desc">Décroissant</SelectItem>
                      <SelectItem value="asc">Croissant</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t">
            <Button
              variant="outline"
              onClick={handleClear}
              className="border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Effacer tout
            </Button>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                onClick={onClose}
                className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
              >
                Annuler
              </Button>
              <Button
                onClick={handleApply}
                className="bg-somba-accent hover:bg-somba-accent/90"
              >
                Appliquer les filtres
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
