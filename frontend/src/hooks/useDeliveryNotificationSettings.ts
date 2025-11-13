import { useState, useEffect, useCallback } from 'react';

export interface DeliveryNotificationSettings {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  showToasts: boolean;
  maxNotifications: number;
  durations: {
    low: number;
    medium: number;
    high: number;
  };
  soundVolume: number; // 0 à 1
  autoClose: boolean;
}

const DEFAULT_SETTINGS: DeliveryNotificationSettings = {
  soundEnabled: true,
  vibrationEnabled: true,
  showToasts: true,
  maxNotifications: 50,
  durations: {
    low: 5000,
    medium: 7000,
    high: 10000
  },
  soundVolume: 0.3,
  autoClose: true
};

const SETTINGS_KEY = 'delivery_notification_settings';

export const useDeliveryNotificationSettings = () => {
  const [settings, setSettings] = useState<DeliveryNotificationSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Fusionner avec les valeurs par défaut pour gérer les nouvelles propriétés
        return { ...DEFAULT_SETTINGS, ...parsed };
      }
      return DEFAULT_SETTINGS;
    } catch (error) {
      console.error('Erreur lors du chargement des paramètres de notification:', error);
      return DEFAULT_SETTINGS;
    }
  });

  // Sauvegarder automatiquement les paramètres dans localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des paramètres:', error);
    }
  }, [settings]);

  const updateSettings = useCallback((newSettings: Partial<DeliveryNotificationSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const toggleSound = useCallback(() => {
    setSettings(prev => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const toggleVibration = useCallback(() => {
    setSettings(prev => ({ ...prev, vibrationEnabled: !prev.vibrationEnabled }));
  }, []);

  const toggleToasts = useCallback(() => {
    setSettings(prev => ({ ...prev, showToasts: !prev.showToasts }));
  }, []);

  const toggleAutoClose = useCallback(() => {
    setSettings(prev => ({ ...prev, autoClose: !prev.autoClose }));
  }, []);

  const setMaxNotifications = useCallback((max: number) => {
    setSettings(prev => ({ ...prev, maxNotifications: Math.max(1, Math.min(100, max)) }));
  }, []);

  const setSoundVolume = useCallback((volume: number) => {
    setSettings(prev => ({ ...prev, soundVolume: Math.max(0, Math.min(1, volume)) }));
  }, []);

  const setDuration = useCallback((priority: 'low' | 'medium' | 'high', duration: number) => {
    setSettings(prev => ({
      ...prev,
      durations: {
        ...prev.durations,
        [priority]: Math.max(1000, Math.min(30000, duration))
      }
    }));
  }, []);

  return {
    settings,
    updateSettings,
    resetSettings,
    toggleSound,
    toggleVibration,
    toggleToasts,
    toggleAutoClose,
    setMaxNotifications,
    setSoundVolume,
    setDuration
  };
};

