export type DeliveryMethodId = "accra_dispatch" | "nationwide_courier" | "boutique_pickup";

export interface DeliveryMethodOption {
  id: DeliveryMethodId;
  label: string;
  eta: string;
  description: string;
  baseFee: number;
}

export const DELIVERY_METHODS: DeliveryMethodOption[] = [
  {
    id: "accra_dispatch",
    label: "Accra Rider Dispatch",
    eta: "Same day / 24h",
    description: "Hand-delivered across Accra & Tema with digital receipt.",
    baseFee: 50,
  },
  {
    id: "nationwide_courier",
    label: "Nationwide Express Courier",
    eta: "24 – 48h",
    description: "Insured courier parcel delivery across all Ghana regions.",
    baseFee: 100,
  },
  {
    id: "boutique_pickup",
    label: "East Legon Boutique Pickup",
    eta: "Ready in 2h",
    description: "Collect in person at East Legon, Accra (Tue – Sat, 10am – 7pm).",
    baseFee: 0,
  },
];

export const GHANA_REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Central",
  "Eastern",
  "Western",
  "Western North",
  "Volta",
  "Oti",
  "Northern",
  "Savannah",
  "North East",
  "Upper East",
  "Upper West",
  "Bono",
  "Bono East",
  "Ahafo",
] as const;

export interface DeliveryFeeConfig {
  standardDeliveryFee?: number;
  expressDeliveryFee?: number;
  freeDeliveryThreshold?: number;
}

/**
 * Authoritative delivery fee calculation shared by UI preview and /api/checkout.
 */
export function calculateDeliveryFee(
  method: DeliveryMethodId,
  subtotal: number,
  config?: DeliveryFeeConfig,
): number {
  if (method === "boutique_pickup") return 0;

  const threshold = config?.freeDeliveryThreshold ?? 1500;
  if (subtotal >= threshold && threshold > 0) {
    return 0;
  }

  if (method === "accra_dispatch") {
    return config?.standardDeliveryFee ?? 50;
  }

  return config?.expressDeliveryFee ?? 100;
}

export function getDeliveryMethodLabel(method: string): string {
  return DELIVERY_METHODS.find((m) => m.id === method)?.label ?? method;
}
