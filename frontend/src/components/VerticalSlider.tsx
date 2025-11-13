import React, { useState, useEffect } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { Button } from "./ui/button";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { adService, Ad } from "../services/adService";
import { toast } from "sonner";

interface VerticalSliderProps {
  className?: string;
}

export function VerticalSlider({ className = "" }: VerticalSliderProps) {
  const [ads, setAds] = useState<Ad[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Charger les publicités au montage du composant
  useEffect(() => {
    loadAds();
  }, []);

  const loadAds = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Récupérer jusqu'à 5 publicités pour la page d'accueil
      const fetchedAds = await adService.getAds('home', 5);
      
      if (fetchedAds && fetchedAds.length > 0) {
        setAds(fetchedAds);
        console.log(`✅ ${fetchedAds.length} publicité(s) chargée(s)`);
      } else {
        console.log('⚠️ Aucune publicité disponible');
        setError('Aucune publicité disponible pour le moment');
      }
    } catch (err) {
      console.error('Erreur lors du chargement des publicités:', err);
      setError('Erreur lors du chargement des publicités');
    } finally {
      setLoading(false);
    }
  };

  // Auto-play functionality
  useEffect(() => {
    if (!isAutoPlaying || ads.length === 0) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % ads.length);
    }, 5000); // Change slide every 5 seconds

    return () => clearInterval(interval);
  }, [isAutoPlaying, ads.length]);

  const goToNext = () => {
    setCurrentSlide((prev) => (prev + 1) % ads.length);
    setIsAutoPlaying(false);
  };

  const goToPrevious = () => {
    setCurrentSlide((prev) => (prev - 1 + ads.length) % ads.length);
    setIsAutoPlaying(false);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
    setIsAutoPlaying(false);
  };

  // Gérer le clic sur une publicité
  const handleAdClick = async (ad: Ad) => {
    try {
      // Tracker le clic
      const clickSuccess = await adService.trackClick(ad.campaign_id, ad.id);
      
      if (clickSuccess) {
        // Rediriger vers l'URL cible
        window.open(ad.target_url, '_blank');
      } else {
        toast.error('Erreur lors du traitement du clic');
      }
    } catch (error) {
      console.error('Erreur lors du clic sur la publicité:', error);
      toast.error('Erreur lors du traitement du clic');
    }
  };

  // Affichage pendant le chargement
  if (loading) {
    return (
      <div className={`relative bg-gray-100 rounded-lg shadow-lg overflow-hidden ${className}`}>
        <div className="h-96 lg:h-[500px] flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-somba-accent mx-auto mb-4"></div>
            <p className="text-gray-600">Chargement des publicités...</p>
          </div>
        </div>
      </div>
    );
  }

  // Affichage si aucune publicité
  if (error || ads.length === 0) {
    return (
      <div className={`relative bg-gradient-to-r from-gray-100 to-gray-200 rounded-lg shadow-lg overflow-hidden ${className}`}>
        <div className="h-96 lg:h-[500px] flex items-center justify-center">
          <div className="text-center px-6">
            <div className="text-6xl mb-4">💭</div>
            <h3 className="text-2xl font-bold text-gray-700 mb-2">Aucune publicité disponible</h3>
            <p className="text-gray-500">Revenez bientôt pour découvrir nos offres !</p>
          </div>
        </div>
      </div>
    );
  }

  const currentAd = ads[currentSlide];

  return (
    <div className={`relative bg-white rounded-lg shadow-lg overflow-hidden ${className}`}>
      {/* Main Slide Content */}
      <div className="relative h-96 lg:h-[500px] cursor-pointer" onClick={() => handleAdClick(currentAd)}>
        <ImageWithFallback
          src={currentAd.image || 'https://via.placeholder.com/1200x600?text=Publicit%C3%A9'}
          alt={currentAd.title}
          className="w-full h-full object-cover"
        />
        
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent" />
        
        {/* Content */}
        <div className="absolute inset-0 flex items-center">
          <div className="container mx-auto px-6">
            <div className="max-w-lg text-white">
              <div className="inline-block mb-4">
                <span className="px-3 py-1 text-xs font-bold text-white rounded-full bg-somba-accent">
                  PUBLICITÉ
                </span>
              </div>
              
              <h2 className="text-3xl lg:text-4xl font-bold mb-3">
                {currentAd.title}
              </h2>
              
              <p className="text-lg mb-6 text-white/90 line-clamp-3">
                {currentAd.content}
              </p>
              
              <Button 
                size="lg"
                className="bg-somba-accent hover:bg-somba-accent/90 text-white font-semibold"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAdClick(currentAd);
                }}
              >
                En savoir plus
              </Button>
            </div>
          </div>
        </div>

        {/* Navigation Arrows */}
        {ads.length > 1 && (
          <>
            <Button
              variant="ghost"
              size="sm"
              className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white border-0"
              onClick={(e) => {
                e.stopPropagation();
                goToPrevious();
              }}
            >
              <ChevronUp className="h-4 w-4" />
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              className="absolute bottom-4 right-4 bg-white/20 hover:bg-white/30 text-white border-0"
              onClick={(e) => {
                e.stopPropagation();
                goToNext();
              }}
            >
              <ChevronDown className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>

      {/* Slide Indicators */}
      {ads.length > 1 && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
          {ads.map((_, index) => (
            <button
              key={index}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                index === currentSlide 
                  ? 'bg-somba-accent w-8' 
                  : 'bg-white/50 hover:bg-white/70'
              }`}
              onClick={(e) => {
                e.stopPropagation();
                goToSlide(index);
              }}
            />
          ))}
        </div>
      )}

      {/* Pause/Play Button */}
      {ads.length > 1 && (
        <Button
          variant="ghost"
          size="sm"
          className="absolute top-4 left-4 bg-white/20 hover:bg-white/30 text-white border-0"
          onClick={(e) => {
            e.stopPropagation();
            setIsAutoPlaying(!isAutoPlaying);
          }}
        >
          {isAutoPlaying ? '⏸️' : '▶️'}
        </Button>
      )}
    </div>
  );
}
