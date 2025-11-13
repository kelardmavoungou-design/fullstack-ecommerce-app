import { useNavigate, useLocation } from 'react-router-dom';
import { useCallback } from 'react';

/**
 * Hook personnalisé pour une navigation stable
 * Évite les problèmes d'URL instables et les redirections en boucle
 */
export const useStableNavigation = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const stableNavigate = useCallback((
    path: string, 
    options?: { 
      replace?: boolean; 
      state?: any; 
      preventDuplicates?: boolean;
      force?: boolean;
    }
  ) => {
    try {
      // Éviter les navigations vers la même URL si preventDuplicates est true
      if (options?.preventDuplicates && location.pathname === path) {
        console.log('Navigation évitée - même URL:', path);
        return;
      }

      // Navigation normale avec gestion d'erreur
      navigate(path, { 
        replace: options?.replace || false,
        state: options?.state
      });

      console.log('Navigation stable vers:', path);
    } catch (error) {
      console.error('Erreur de navigation React Router:', error);
      
      // Fallback seulement si force est true
      if (options?.force) {
        console.log('Fallback vers window.location.href:', path);
        window.location.href = path;
      }
    }
  }, [navigate, location.pathname]);

  const navigateWithSearch = useCallback((
    basePath: string,
    searchParams: Record<string, string | number | boolean>,
    options?: { replace?: boolean }
  ) => {
    try {
      const params = new URLSearchParams();
      
      Object.entries(searchParams).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.set(key, String(value));
        }
      });

      const queryString = params.toString();
      const fullPath = queryString ? `${basePath}?${queryString}` : basePath;
      
      stableNavigate(fullPath, options);
    } catch (error) {
      console.error('Erreur lors de la construction de l\'URL:', error);
    }
  }, [stableNavigate]);

  const navigateToCategory = useCallback((category: string) => {
    navigateWithSearch('/articles', { category }, { replace: false });
  }, [navigateWithSearch]);

  const navigateToStore = useCallback((storeId: string) => {
    stableNavigate(`/stores/${storeId}`, { replace: false });
  }, [stableNavigate]);

  const navigateToSearch = useCallback((query: string, category?: string) => {
    const params: Record<string, string> = { search: query };
    if (category) {
      params.category = category;
    }
    navigateWithSearch('/articles', params, { replace: false });
  }, [navigateWithSearch]);

  return {
    stableNavigate,
    navigateWithSearch,
    navigateToCategory,
    navigateToStore,
    navigateToSearch,
    currentPath: location.pathname,
    currentSearch: location.search
  };
};
