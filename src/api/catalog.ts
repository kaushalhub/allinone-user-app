import { apiRequest } from '../config/api';

export type CatalogService = {
  name: string;
  slug: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  category: string;
  catClass: string;
  price: string;
  priceAmount: number;
  duration: string;
  durationMins: number;
  status: string;
  imageUrl: string | null;
  imageUrls: string[];
  description: string;
};

export type CatalogBanner = {
  id: string;
  title: string;
  targetUrl: string;
  imageUrl: string;
  tint: string;
  priority: string;
};

export type ServiceDetail = {
  slug: string;
  title: string;
  navTitle: string;
  description: string;
  price: number;
  priceFormatted: string;
  durationMins: number;
  durationLabel: string;
  scopeItems: string[];
  addons: { id: string; name: string; price: string }[];
  imageUrls: string[];
  icon: string;
  iconBg: string;
  iconColor: string;
  category: string;
};

export async function fetchCatalogServices() {
  return apiRequest<{ services: CatalogService[] }>('/catalog/services');
}

export async function fetchCatalogBanners() {
  return apiRequest<{ banners: CatalogBanner[] }>('/catalog/banners');
}

export async function fetchServiceDetail(slug: string) {
  return apiRequest<ServiceDetail>(`/catalog/services/${encodeURIComponent(slug)}`);
}
