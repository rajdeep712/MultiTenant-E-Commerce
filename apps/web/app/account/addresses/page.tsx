import type { Metadata } from "next";
import "leaflet/dist/leaflet.css";

import { AddressBookPage } from "@/components/address/address-book-page";

export const metadata: Metadata = {
  title: "Saved Addresses",
  description: "Manage your saved delivery addresses.",
};

export default function SavedAddressesPage() {
  return <AddressBookPage />;
}
