import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import type {
  RegistroClienteRequest,
  RecargaBilleteraRequest,
  IniciarCompraRequest,
  ConfirmarCompraRequest,
} from '../types/api';

export const queryKeys = {
  saldo: (documento: string, telefono: string) => ['saldo', documento, telefono],
  health: ['health'],
} as const;

export const useRegistrarCliente = () => {
  return useMutation({
    mutationFn: (data: RegistroClienteRequest) => apiClient.registrarCliente(data),
    onSuccess: () => {
      console.log('✅ Cliente registrado exitosamente');
    },
    onError: (error) => {
      console.error('❌ Error al registrar cliente:', error);
    },
  });
};

export const useRecargarBilletera = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: RecargaBilleteraRequest) => apiClient.recargarBilletera(data),
    onSuccess: (_, variables) => {
      console.log('✅ Billetera recargada exitosamente');
      queryClient.invalidateQueries({
        queryKey: queryKeys.saldo(variables.documento, variables.telefono)
      });
    },
    onError: (error) => {
      console.error('❌ Error al recargar billetera:', error);
    },
  });
};

export const useIniciarCompra = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: IniciarCompraRequest) => apiClient.iniciarCompra(data),
    onSuccess: (_, variables) => {
      console.log('✅ Compra iniciada exitosamente');
      queryClient.invalidateQueries({
        queryKey: queryKeys.saldo(variables.documento, variables.telefono)
      });
    },
    onError: (error) => {
      console.error('❌ Error al iniciar compra:', error);
    },
  });
};

export const useConfirmarCompra = () => {
  return useMutation({
    mutationFn: (data: ConfirmarCompraRequest) => apiClient.confirmarCompra(data),
    onSuccess: () => {
      console.log('✅ Compra confirmada exitosamente');
    },
    onError: (error) => {
      console.error('❌ Error al confirmar compra:', error);
    },
  });
};

export const useConsultarSaldo = (documento: string, telefono: string, enabled = true) => {
  return useQuery({
    queryKey: queryKeys.saldo(documento, telefono),
    queryFn: () => apiClient.consultarSaldo({ documento, telefono }),
    enabled: enabled && !!documento && !!telefono,
    staleTime: 30000,
    retry: 2,
    refetchOnWindowFocus: false,
  });
};

export const useHealthCheck = () => {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: () => apiClient.healthCheck(),
    staleTime: 60000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
};
