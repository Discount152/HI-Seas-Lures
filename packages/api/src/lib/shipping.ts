/**
 * Shipping calculation
 * PostNL domestic rates for NL; flat international for others.
 */
const INTERNATIONAL_FLAT_CENTS = 1500;
const FREE_SHIPPING_THRESHOLD_CENTS = 5000;
const DUTCH_POSTCODE_REGEX = /^[1-9][0-9]{3}\s?[A-Za-z]{2}$/i;

const SHIPPING_RATES: [number, number, string][] = [
  [2000, 450, "Letterbox packet"],
  [5000, 725, "Small parcel"],
  [10000, 800, "Medium parcel"],
  [20000, 1200, "Large parcel"],
  [30000, 1750, "Extra large parcel"],
];

export function validateDutchPostcode(postcode: string): boolean {
  return Boolean(postcode && DUTCH_POSTCODE_REGEX.test(postcode.trim()));
}

export type ShippingOption = {
  carrier: string;
  label: string;
  price_cents: number;
  eta_days: number | null;
};

export function getShippingOptions(
  totalWeightGrams: number,
  subtotalCents: number,
  countryCode: string,
  postcode = ""
): ShippingOption[] {
  const country = (countryCode || "").trim().toUpperCase().slice(0, 2);
  const options: ShippingOption[] = [];

  if (country === "NL") {
    if (!validateDutchPostcode(postcode)) {
      throw new Error("For Netherlands, use postcode format: 4 digits, 2 letters (e.g. 1234 AB).");
    }
    if (FREE_SHIPPING_THRESHOLD_CENTS > 0 && subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS) {
      options.push({
        carrier: "postnl",
        label: "PostNL (free shipping)",
        price_cents: 0,
        eta_days: 2,
      });
    } else {
      let found = false;
      for (const [maxWeight, priceCents, desc] of SHIPPING_RATES) {
        if (totalWeightGrams <= maxWeight) {
          options.push({
            carrier: "postnl",
            label: `PostNL — ${desc}`,
            price_cents: priceCents,
            eta_days: 2,
          });
          found = true;
          break;
        }
      }
      if (!found) {
        const [, priceCents, desc] = SHIPPING_RATES[SHIPPING_RATES.length - 1];
        options.push({
          carrier: "postnl",
          label: `PostNL — ${desc}`,
          price_cents: priceCents,
          eta_days: 2,
        });
      }
    }
    options.push({
      carrier: "dhl",
      label: "DHL Express (1–2 business days)",
      price_cents: options[0].price_cents > 0 ? options[0].price_cents + 350 : 590,
      eta_days: 1,
    });
  } else {
    options.push({
      carrier: "international",
      label: "International delivery",
      price_cents: INTERNATIONAL_FLAT_CENTS,
      eta_days: 5,
    });
  }
  return options;
}
