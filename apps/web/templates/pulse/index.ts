export { default as AnnouncementBar } from './sections/AnnouncementBar';
export { default as Navbar } from './sections/Navbar';
export { default as Hero } from './sections/Hero';
export { default as Categories } from './sections/Categories';
export { default as PromoBanner } from './sections/PromoBanner';
export { default as FeaturedProducts } from './sections/FeaturedProducts';
export { default as BentoFeatures } from './sections/BentoFeatures';
export { default as Statistics } from './sections/Statistics';
export { default as Testimonials } from './sections/Testimonials';
export { default as FAQ } from './sections/FAQ';
export { default as Newsletter } from './sections/Newsletter';
export { default as Footer } from './sections/Footer';
export { default as CartDrawer } from './sections/CartDrawer';
export { default as ProductCard } from './sections/ProductCard';

export { default as Home } from './pages/Home';
export { default as ProductsPage } from './pages/ProductsPage';
export { default as ProductDetailsView } from './pages/ProductDetailsView';
export { default as CheckoutPage } from './pages/CheckoutPage';
export { default as OrdersDashboard } from './pages/OrdersDashboard';

export type {
  Product,
  CartItem,
  Order,
  OrderStatus,
  Category,
  Variant,
  Review,
  ShippingAddress,
  OrderTimelineEvent,
  Testimonial,
  FAQItem,
  FeatureItem,
} from './types';
