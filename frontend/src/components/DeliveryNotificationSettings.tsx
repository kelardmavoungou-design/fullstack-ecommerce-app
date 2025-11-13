import React from 'react';
import { Bell, Volume2, Vibrate, Clock, Settings, RotateCcw, X } from 'lucide-react';
import { useDeliveryNotificationSettings } from '../hooks/useDeliveryNotificationSettings';

interface DeliveryNotificationSettingsProps {
  onClose?: () => void;
}

export const DeliveryNotificationSettings: React.FC<DeliveryNotificationSettingsProps> = ({ onClose }) => {
  const {
    settings,
    toggleSound,
    toggleVibration,
    toggleToasts,
    toggleAutoClose,
    setMaxNotifications,
    setSoundVolume,
    setDuration,
    resetSettings
  } = useDeliveryNotificationSettings();

  return (
    <div className="bg-white rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.3)] border border-gray-200 p-6 max-w-2xl w-full mx-auto max-h-[85vh] flex flex-col">
      {/* En-tête */}
      <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Settings className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Paramètres des notifications</h2>
            <p className="text-sm text-gray-600">Personnalisez vos préférences</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        )}
      </div>

      {/* Paramètres généraux avec scroll */}
      <div className="flex-1 overflow-y-auto pr-2 space-y-4">
        {/* Activation des toasts */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-3">
            <Bell className={`w-5 h-5 ${settings.showToasts ? 'text-blue-600' : 'text-gray-400'}`} />
            <div>
              <h3 className="font-medium text-sm text-gray-900">Afficher les notifications</h3>
              <p className="text-xs text-gray-600">Activer ou désactiver les toasts</p>
            </div>
          </div>
          <button
            onClick={toggleToasts}
            className={`relative w-14 h-7 rounded-full transition-colors ${
              settings.showToasts ? 'bg-blue-600' : 'bg-gray-300'
            }`}
          >
            <div
              className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${
                settings.showToasts ? 'translate-x-7' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Son */}
        <div className="space-y-2">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Volume2 className={`w-5 h-5 ${settings.soundEnabled ? 'text-green-600' : 'text-gray-400'}`} />
              <div>
                <h3 className="font-medium text-sm text-gray-900">Son des notifications</h3>
                <p className="text-xs text-gray-600">Émettre un son lors de nouvelles notifications</p>
              </div>
            </div>
            <button
              onClick={toggleSound}
              className={`relative w-14 h-7 rounded-full transition-colors ${
                settings.soundEnabled ? 'bg-green-600' : 'bg-gray-300'
              }`}
            >
              <div
                className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${
                  settings.soundEnabled ? 'translate-x-7' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Volume du son */}
          {settings.soundEnabled && (
            <div className="pl-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Volume: {Math.round(settings.soundVolume * 100)}%
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.soundVolume * 100}
                onChange={(e) => setSoundVolume(parseInt(e.target.value) / 100)}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
              />
            </div>
          )}
        </div>

        {/* Vibration */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-3">
            <Vibrate className={`w-5 h-5 ${settings.vibrationEnabled ? 'text-purple-600' : 'text-gray-400'}`} />
            <div>
              <h3 className="font-medium text-sm text-gray-900">Vibration</h3>
              <p className="text-xs text-gray-600">Vibrer pour les notifications urgentes</p>
            </div>
          </div>
          <button
            onClick={toggleVibration}
            className={`relative w-14 h-7 rounded-full transition-colors ${
              settings.vibrationEnabled ? 'bg-purple-600' : 'bg-gray-300'
            }`}
          >
            <div
              className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${
                settings.vibrationEnabled ? 'translate-x-7' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Fermeture automatique */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-3">
            <Clock className={`w-5 h-5 ${settings.autoClose ? 'text-orange-600' : 'text-gray-400'}`} />
            <div>
              <h3 className="font-medium text-sm text-gray-900">Fermeture automatique</h3>
              <p className="text-xs text-gray-600">Fermer automatiquement après la durée définie</p>
            </div>
          </div>
          <button
            onClick={toggleAutoClose}
            className={`relative w-14 h-7 rounded-full transition-colors ${
              settings.autoClose ? 'bg-orange-600' : 'bg-gray-300'
            }`}
          >
            <div
              className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${
                settings.autoClose ? 'translate-x-7' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Durée d'affichage unique */}
        {settings.autoClose && (
          <div className="p-3 bg-gray-50 rounded-lg">
            <h3 className="font-medium text-sm text-gray-900 mb-2">Durée d'affichage</h3>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Durée: {settings.durations.medium}ms ({(settings.durations.medium / 1000).toFixed(1)}s)
            </label>
            <input
              type="range"
              min="2000"
              max="15000"
              step="1000"
              value={settings.durations.medium}
              onChange={(e) => setDuration('medium', parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
          </div>
        )}

        {/* Nombre maximum de notifications */}
        <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
          <h3 className="font-medium text-sm text-gray-900">Nombre maximum de notifications</h3>
          <p className="text-xs text-gray-600 mb-2">
            Limiter le nombre: {settings.maxNotifications}
          </p>
          <input
            type="range"
            min="10"
            max="100"
            step="10"
            value={settings.maxNotifications}
            onChange={(e) => setMaxNotifications(parseInt(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>10</span>
            <span>50</span>
            <span>100</span>
          </div>
        </div>
      </div>

      {/* Footer fixe */}
      <div className="mt-4 pt-4 border-t border-gray-200 flex-shrink-0">
        {/* Informations */}
        <div className="mb-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-xs text-blue-800">
            <strong>💡 Astuce:</strong> Les paramètres sont sauvegardés automatiquement.
          </p>
        </div>

        {/* Bouton de réinitialisation */}
        <button
          onClick={resetSettings}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-colors text-sm"
        >
          <RotateCcw className="w-4 h-4" />
          Réinitialiser
        </button>
      </div>
    </div>
  );
};

