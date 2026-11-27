export type Role = "customer" | "staff";

export interface SavedAddress {
  postcode: string;
  prefecture: string;
  city: string;
  street: string;
  building: string | null;
}

export interface AccountView {
  id: string;
  name: string;
  email: string;
  role: Role;
  savedAddress: SavedAddress | null;
}
