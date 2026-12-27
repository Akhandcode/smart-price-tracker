import { useQuery } from '@tanstack/react-query';
import client from '../api/client';
import {
  getProductById,
  getProducts,
  getSavingsReport,
  getPublicProductBySlug,
} from '../api/product';
import { getNotificationChannels } from '../api/notifications';

export function useProducts(params = { page: 1, limit: 12, search: '' }, options = {}) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => getProducts(params),
    ...options,
  });
}

export function useProduct(id, options = {}) {
  return useQuery({
    queryKey: ['product', id],
    queryFn: () => getProductById(id),
    enabled: Boolean(id),
    ...options,
  });
}

export function useTrendingProducts() {
  return useQuery({
    queryKey: ['trending-products'],
    queryFn: async () => {
      const res = await client.get('/api/trending');
      return res.data;
    },
  });
}

export function useSavingsReport() {
  return useQuery({
    queryKey: ['savings-report'],
    queryFn: getSavingsReport,
  });
}

export function useNotificationChannels() {
  return useQuery({
    queryKey: ['notification-channels'],
    queryFn: getNotificationChannels,
  });
}

export function usePublicProduct(slug) {
  return useQuery({
    queryKey: ['public-product', slug],
    queryFn: () => getPublicProductBySlug(slug),
    enabled: Boolean(slug),
  });
}