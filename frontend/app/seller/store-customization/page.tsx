import StoreCustomization from '@/components/seller/store-customization/store-customization';
import { Metadata } from 'next';


export const metadata: Metadata = {
  title: "Store Customization | Marketly",
  description:
    "Customize your store on Marketly to sell products online.",
  alternates: {
    canonical: "/seller/store-customization",
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function Page() {
  return <StoreCustomization />;
}
