export type AddressType = "HOME" | "WORK";

export interface Address {
  id: string;
  userId: string;
  name: string;
  phone: string;
  alternatePhone: string | null;
  line1: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  type: AddressType;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AddressFormValues {
  name: string;
  phone: string;
  alternatePhone: string;
  line1: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  type: AddressType;
  isDefault: boolean;
}

export interface LocationSuggestion {
  placeId: string;
  displayName: string;
  line1: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  latitude: number;
  longitude: number;
}

export const EMPTY_ADDRESS_FORM: AddressFormValues = {
  name: "",
  phone: "",
  alternatePhone: "",
  line1: "",
  area: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  latitude: null,
  longitude: null,
  type: "HOME",
  isDefault: false,
};

export function addressToFormValues(address: Address): AddressFormValues {
  return {
    name: address.name,
    phone: address.phone,
    alternatePhone: address.alternatePhone || "",
    line1: address.line1,
    area: address.area,
    city: address.city,
    state: address.state,
    pincode: address.pincode,
    country: address.country || "India",
    latitude: address.latitude,
    longitude: address.longitude,
    type: address.type,
    isDefault: address.isDefault,
  };
}

export function formatAddress(address: Address) {
  return [
    address.line1,
    address.area,
    address.city,
    address.state,
    address.pincode,
  ]
    .filter(Boolean)
    .join(", ");
}
