import { useQuery } from '@tanstack/react-query';
import { orderAPI } from '../services/api';


export const FREE_SHIPPING_THRESHOLD = 999;
export const STANDARD_SHIPPING_FEE = 79;

export const getShippingPrice = (subtotal = 0) => {
  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  if (safeSubtotal <= 0) return 0;
  return safeSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
};

export const useShippingConfig = () => useQuery({
  queryKey: ['commerce-shipping'],
  queryFn: async () => {
    const { data } = await orderAPI.getShipping();
    if (![data.freeShippingThreshold, data.standardShippingFee].every(v => Number.isFinite(v) && v >= 0))
      throw new Error('Shipping configuration unavailable');
    return data;
  },
  staleTime: 0,
  refetchOnMount: 'always',
  retry: 1,
});
export const liveShippingPrice = (subtotal, config) =>
  subtotal >= config.freeShippingThreshold ? 0 : config.standardShippingFee;
