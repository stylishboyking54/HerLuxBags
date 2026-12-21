export type DeliveryMethodId = "accra_dispatch" | "nationwide_courier" | "boutique_pickup";

export interface DeliveryMethodOption {
  id: DeliveryMethodId;
  label: string;
  eta: string;
  description: string;
}

/**
 * How the shop intends to get the bag to the customer.
 *
 * HerLuxBags takes purchase requests rather than card payments, so delivery is
 * arranged and priced by hand on WhatsApp once the request is in. These entries
 * describe the option and its turnaround and carry no price: nothing here
 * contributes to an order total, and orders store delivery_fee = 0 until an
 * admin records a negotiated figure against a confirmed order.
 */
export const DELIVERY_METHODS: DeliveryMethodOption[] = [
  {
    id: "accra_dispatch",
    label: "Accra Rider Dispatch",
    eta: "Same day / 24h",
    description: "Hand-delivered across Accra & Tema with digital receipt.",
  },
  {
    id: "nationwide_courier",
    label: "Nationwide Express Courier",
    eta: "24 – 48h",
    description: "Insured courier parcel delivery across all Ghana regions.",
  },
  {
    id: "boutique_pickup",
    label: "East Legon Boutique Pickup",
    eta: "Ready in 2h",
    description: "Collect in person at East Legon, Accra (Tue – Sat, 10am – 7pm).",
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

export function getDeliveryMethodLabel(method: string): string {
  return DELIVERY_METHODS.find((m) => m.id === method)?.label ?? method;
}
