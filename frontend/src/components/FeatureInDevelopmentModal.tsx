import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Construction, X, Clock, Sparkles } from "lucide-react";

interface FeatureInDevelopmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  featureName?: string;
}

export function FeatureInDevelopmentModal({
  isOpen,
  onClose,
  featureName = "Cette fonctionnalité"
}: FeatureInDevelopmentModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        <Card className="border-0 shadow-2xl">
          <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-t-lg relative">
            <Button
              onClick={onClose}
              variant="ghost"
              size="sm"
              className="absolute top-2 right-2 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </Button>
            <CardTitle className="text-center text-lg flex items-center justify-center gap-2">
              <Construction className="h-5 w-5" />
              Fonctionnalité en développement
            </CardTitle>
          </CardHeader>

          <CardContent className="p-6 text-center space-y-4">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto">
              <Sparkles className="h-8 w-8 text-blue-600" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-gray-900">
                Bientôt disponible !
              </h3>
              <p className="text-gray-600">
                {featureName} est actuellement en cours de développement.
                Nous travaillons dur pour vous offrir cette fonctionnalité très bientôt.
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-center gap-2 text-blue-800 mb-2">
                <Clock className="h-4 w-4" />
                <span className="font-medium">Temps estimé</span>
              </div>
              <p className="text-sm text-blue-700">
                Cette fonctionnalité sera disponible dans les prochaines semaines.
                Restez connecté pour découvrir les nouveautés !
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-gray-500">
                En attendant, vous pouvez continuer à utiliser toutes les autres fonctionnalités de votre compte.
              </p>
            </div>

            <Button
              onClick={onClose}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              Compris, merci !
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}