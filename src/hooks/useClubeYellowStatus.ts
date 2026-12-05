import { useCallback, useEffect, useRef, useState } from 'react';
import { GenericApiService } from '@/services/GenericApiService';
import type { ClubeYellowLinkResponse, ClubeYellowStatus, ClubeYellowStatusResponse } from '@/types/clients';

const clubeYellowService = new GenericApiService('/clube-yellow');

/**
 * Consulta ao vivo a situação do cliente no Clube Yellow Antena+.
 * Retorna estado (ativa/bloqueada/cancelada), plano, coberturas etc.
 */
export function useClubeYellowStatus(clientId?: string) {
  const [status, setStatus] = useState<ClubeYellowStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpeningClube, setIsOpeningClube] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refetch = useCallback(async () => {
    if (!clientId) {
      setStatus(null);
      setError(null);
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);

    try {
      const response = await clubeYellowService.customGet<ClubeYellowStatusResponse>(`/client/${clientId}`);

      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      if (response?.exec && response.clube_yellow) {
        setStatus(response.clube_yellow);
      } else {
        setStatus(null);
        setError(response?.message || 'Não foi possível consultar o Clube Yellow.');
      }
    } catch (err) {
      console.error('Erro ao consultar status do Clube Yellow:', err);
      if (mountedRef.current && requestId === requestIdRef.current) {
        setStatus(null);
        setError('Não foi possível consultar o Clube Yellow agora. Tente novamente.');
      }
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [clientId]);

  useEffect(() => {
    if (clientId) {
      refetch();
    }
  }, [clientId, refetch]);

  const openClube = useCallback(async () => {
    if (!clientId) {
      setLinkError('Cliente sem identificador para abrir o clube.');
      return;
    }

    setLinkError(null);
    setIsOpeningClube(true);

    // Abre a aba antes da requisição para não ser bloqueada como pop-up.
    const newTab = window.open('about:blank', '_blank');

    try {
      const response = await clubeYellowService.customGet<ClubeYellowLinkResponse>(`/client/${clientId}/link`);
      const url = response?.data?.web_smart_link?.trim();

      if (response?.exec && url) {
        if (newTab) {
          newTab.opener = null;
          newTab.location.href = url;
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      } else {
        newTab?.close();
        if (mountedRef.current) {
          setLinkError(response?.message || 'Clube indisponível entre em contato com o suporte!');
        }
      }
    } catch (err) {
      console.error('Erro ao solicitar link do Clube Yellow:', err);
      newTab?.close();
      if (mountedRef.current) {
        setLinkError('Clube indisponível entre em contato com o suporte!');
      }
    } finally {
      if (mountedRef.current) {
        setIsOpeningClube(false);
      }
    }
  }, [clientId]);

  return { status, isLoading, error, refetch, openClube, isOpeningClube, linkError };
}
