import { Product, Category, Testimonial, FAQItem, FeatureItem } from './types';

// ==========================================
// ELECTRONICS PRESET
// ==========================================
export const ELECTRONICS_CATEGORIES: Category[] = [
  { id: 'e-audio', name: 'Audio', description: 'Premium sound devices for the discerning listener.', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=600&fit=crop&auto=format' },
  { id: 'e-wearables', name: 'Wearables', description: 'Smart devices that keep you connected in style.', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&h=600&fit=crop&auto=format' },
  { id: 'e-accessories', name: 'Accessories', description: 'Essential tech accessories for everyday productivity.', image: 'https://images.unsplash.com/photo-1593642632559-e04e2d84e5b5?w=600&h=600&fit=crop&auto=format' },
];

export const ELECTRONICS_PRODUCTS: Product[] = [
  {
    id: 'e-1', name: 'Aero Noise-Cancelling Headphones', price: 299, originalPrice: 349, discount: 14,
    rating: 4.9, reviewCount: 1245, category: 'Audio', badge: 'Hot',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Experience the next level of immersive audio with our Aero headphones. Featuring adaptive active noise cancellation and spatial audio.',
    colors: ['#0F172A', '#F8FAFC'], sizes: ['One Size'], inStock: true,
    variants: [{ name: 'Color', options: ['Midnight', 'Pearl'] }],
    reviews: [
      { id: 'er-1', author: 'Alex Chen', rating: 5, date: 'June 2026', content: 'The noise cancellation is incredible. I can focus anywhere now.' },
      { id: 'er-2', author: 'Maria Santos', rating: 5, date: 'May 2026', content: 'Sound quality is exceptional. Worth every penny.' },
    ],
  },
  {
    id: 'e-2', name: 'Minimalist Smartwatch Series X', price: 199,
    rating: 4.7, reviewCount: 856, category: 'Wearables', badge: 'New',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Stay connected with style. The Series X combines classic watch aesthetics with advanced health and fitness tracking features.',
    colors: ['#1E293B', '#CBD5E1', '#F59E0B'], sizes: ['40mm', '44mm'], inStock: true,
    variants: [{ name: 'Size', options: ['40mm', '44mm'] }, { name: 'Color', options: ['Slate', 'Silver', 'Gold'] }],
    reviews: [],
  },
  {
    id: 'e-3', name: 'Lumina Wireless Charger', price: 49, originalPrice: 69, discount: 29,
    rating: 4.8, reviewCount: 432, category: 'Accessories', badge: 'Sale',
    image: 'https://images.unsplash.com/photo-1593642632559-e04e2d84e5b5?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1593642632559-e04e2d84e5b5?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Fast, elegant, and simple. The Lumina charger powers your devices seamlessly while looking great on your desk or nightstand.',
    colors: ['#000000', '#FFFFFF'], sizes: ['One Size'], inStock: true,
    variants: [{ name: 'Color', options: ['Black', 'White'] }],
    reviews: [],
  },
  {
    id: 'e-4', name: 'Mechanical Keyboard Pro', price: 159,
    rating: 4.8, reviewCount: 543, category: 'Accessories', badge: 'New',
    image: 'https://images.unsplash.com/photo-1595225476474-87563907a212?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1595225476474-87563907a212?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Precision-engineered mechanical switches, hot-swappable PCB, and customizable RGB lighting in a sleek aluminum case.',
    colors: ['#1E293B', '#FFFFFF'], sizes: ['65%', '75%', 'Full'], inStock: true,
    variants: [{ name: 'Size', options: ['65%', '75%', 'Full'] }, { name: 'Color', options: ['Slate', 'White'] }],
    reviews: [],
  },
  {
    id: 'e-5', name: 'Premium Wireless Earbuds', price: 129, originalPrice: 159, discount: 19,
    rating: 4.6, reviewCount: 678, category: 'Audio',
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1608156639585-b3a032ef9689?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1608156639585-b3a032ef9689?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Compact true wireless earbuds with rich sound, comfortable fit, and all-day battery life.',
    colors: ['#FFFFFF', '#000000'], sizes: ['One Size'], inStock: true,
    variants: [{ name: 'Color', options: ['White', 'Black'] }],
    reviews: [],
  },
  {
    id: 'e-6', name: 'Ultra-Thin Laptop Stand', price: 79,
    rating: 4.7, reviewCount: 312, category: 'Accessories',
    image: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Machined from a single block of aerospace-grade aluminum. Elevates your laptop for optimal ergonomics and airflow.',
    colors: ['#C0C0C0', '#1E293B'], sizes: ['One Size'], inStock: true,
    variants: [{ name: 'Color', options: ['Silver', 'Space Gray'] }],
    reviews: [],
  },
];

// ==========================================
// FASHION PRESET
// ==========================================
export const FASHION_CATEGORIES: Category[] = [
  { id: 'f-apparel', name: 'Apparel', description: 'Premium clothing crafted for style and comfort.', image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=600&h=600&fit=crop&auto=format' },
  { id: 'f-footwear', name: 'Footwear', description: 'Step out in style with our curated shoe collection.', image: 'https://images.unsplash.com/photo-1548036161-15b8a8434439?w=600&h=600&fit=crop&auto=format' },
  { id: 'f-accessories', name: 'Accessories', description: 'The perfect finishing touches for any outfit.', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&h=600&fit=crop&auto=format' },
];

export const FASHION_PRODUCTS: Product[] = [
  {
    id: 'f-1', name: 'Urban Explorer Backpack', price: 129,
    rating: 4.9, reviewCount: 3120, category: 'Accessories',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Built for the modern commuter. Weather-resistant materials, dedicated tech compartments, and ergonomic design.',
    colors: ['#EF4444', '#3B82F6', '#000000'], sizes: ['20L', '30L'], inStock: true,
    variants: [{ name: 'Size', options: ['20L', '30L'] }, { name: 'Color', options: ['Red', 'Blue', 'Black'] }],
    reviews: [
      { id: 'fr-1', author: 'Jamie L.', rating: 5, date: 'June 2026', content: 'Best backpack I have ever owned. So many thoughtful compartments.' },
    ],
  },
  {
    id: 'f-2', name: 'Classic Leather Sneakers', price: 149,
    rating: 4.6, reviewCount: 890, category: 'Footwear', badge: 'Limited',
    image: 'https://images.unsplash.com/photo-1548036161-15b8a8434439?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1548036161-15b8a8434439?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Handcrafted from premium Italian leather. A timeless silhouette that elevates any casual outfit.',
    colors: ['#FFFFFF', '#000000'], sizes: ['8', '9', '10', '11', '12'], inStock: true,
    variants: [{ name: 'Size', options: ['8', '9', '10', '11', '12'] }, { name: 'Color', options: ['White', 'Black'] }],
    reviews: [],
  },
  {
    id: 'f-3', name: 'Cashmere Turtleneck Sweater', price: 189, originalPrice: 250, discount: 24,
    rating: 4.8, reviewCount: 456, category: 'Apparel',
    image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1620799140188-3b2a02fd9a77?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1620799140188-3b2a02fd9a77?w=600&h=600&fit=crop&auto=format',
    ],
    description: '100% Grade A Mongolian cashmere. Incredibly soft, lightweight, and warm for those chilly evenings.',
    colors: ['#94A3B8', '#1E293B', '#FCD34D'], sizes: ['S', 'M', 'L', 'XL'], inStock: true,
    variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }, { name: 'Color', options: ['Gray', 'Slate', 'Gold'] }],
    reviews: [],
  },
  {
    id: 'f-4', name: 'Slim Fit Chino Pants', price: 89,
    rating: 4.5, reviewCount: 1234, category: 'Apparel',
    image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Versatile stretch-cotton chinos that transition effortlessly from office to weekend.',
    colors: ['#4A5568', '#2D3748', '#A0AEC0'], sizes: ['28', '30', '32', '34', '36'], inStock: true,
    variants: [{ name: 'Waist', options: ['28', '30', '32', '34', '36'] }, { name: 'Color', options: ['Charcoal', 'Navy', 'Gray'] }],
    reviews: [],
  },
  {
    id: 'f-5', name: 'Wool Blend Blazer', price: 259, originalPrice: 320, discount: 19,
    rating: 4.7, reviewCount: 234, category: 'Apparel', badge: 'Sale',
    image: 'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'A refined blazer cut from Italian wool blend. Features a natural shoulder and soft construction for effortless sophistication.',
    colors: ['#1A202C', '#4A5568'], sizes: ['S', 'M', 'L', 'XL'], inStock: true,
    variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }, { name: 'Color', options: ['Black', 'Charcoal'] }],
    reviews: [],
  },
  {
    id: 'f-6', name: 'Leather Crossbody Bag', price: 175,
    rating: 4.8, reviewCount: 567, category: 'Accessories', badge: 'Hot',
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1544816155-12df9643f363?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Genuine full-grain leather crossbody bag with adjustable strap and multiple interior pockets.',
    colors: ['#8B4513', '#000000', '#A0522D'], sizes: ['One Size'], inStock: true,
    variants: [{ name: 'Color', options: ['Tan', 'Black', 'Brown'] }],
    reviews: [],
  },
];

// ==========================================
// HOME & LIVING PRESET
// ==========================================
export const HOME_CATEGORIES: Category[] = [
  { id: 'h-furniture', name: 'Furniture', description: 'Statement pieces that define your space.', image: 'https://images.unsplash.com/photo-1541643600914-78b5901eef96?w=600&h=600&fit=crop&auto=format' },
  { id: 'h-kitchen', name: 'Kitchen', description: 'Elevate your culinary experience.', image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&h=600&fit=crop&auto=format' },
  { id: 'h-decor', name: 'Decor', description: 'Curated accents for every room.', image: 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=600&h=600&fit=crop&auto=format' },
];

export const HOME_PRODUCTS: Product[] = [
  {
    id: 'h-1', name: 'Nordic Lounge Chair', price: 499,
    rating: 4.7, reviewCount: 234, category: 'Furniture', badge: 'Hot',
    image: 'https://images.unsplash.com/photo-1541643600914-78b5901eef96?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1541643600914-78b5901eef96?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Minimalist Scandinavian design meets exceptional comfort. Solid ash wood frame with durable wool upholstery.',
    colors: ['#9CA3AF', '#FDE68A', '#6EE7B7'], sizes: ['One Size'], inStock: true,
    variants: [{ name: 'Color', options: ['Stone', 'Saffron', 'Mint'] }],
    reviews: [
      { id: 'hr-1', author: 'Olivia P.', rating: 5, date: 'May 2026', content: 'Stunning piece. The craftsmanship is evident in every detail.' },
    ],
  },
  {
    id: 'h-2', name: 'Ceramic Pour-Over Coffee Maker', price: 55,
    rating: 4.9, reviewCount: 1120, category: 'Kitchen',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1497935586351-b67a49e012bf?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1497935586351-b67a49e012bf?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1517701550927-30cfcb64db18?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Elevate your morning ritual. Hand-thrown ceramic design ensures optimal heat retention for the perfect brew.',
    colors: ['#FFFFFF', '#1E293B'], sizes: ['One Size'], inStock: true,
    variants: [{ name: 'Color', options: ['White', 'Slate'] }],
    reviews: [],
  },
  {
    id: 'h-3', name: 'Premium Yoga Mat', price: 75,
    rating: 4.7, reviewCount: 1890, category: 'Decor',
    image: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1592432678016-e910b452f9a2?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1592432678016-e910b452f9a2?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Extra thick, eco-friendly cork and natural rubber mat. Provides superior grip even during the most intense sessions.',
    colors: ['#D97706', '#4B5563'], sizes: ['Standard', 'Extra Long'], inStock: true,
    variants: [{ name: 'Size', options: ['Standard', 'Extra Long'] }, { name: 'Color', options: ['Amber', 'Charcoal'] }],
    reviews: [],
  },
  {
    id: 'h-4', name: 'Minimalist Table Lamp', price: 129,
    rating: 4.6, reviewCount: 456, category: 'Decor',
    image: 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Clean lines and warm illumination. Crafted from brushed brass with a linen shade that diffuses light beautifully.',
    colors: ['#D4AF37', '#1E293B'], sizes: ['One Size'], inStock: true,
    variants: [{ name: 'Finish', options: ['Brass', 'Matte Black'] }],
    reviews: [],
  },
  {
    id: 'h-5', name: 'Cotton Linen Throw Blanket', price: 89,
    rating: 4.8, reviewCount: 678, category: 'Decor',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1517701550927-30cfcb64db18?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1517701550927-30cfcb64db18?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Lightweight cotton-linen blend with a relaxed, fringed edge. Perfect for cozy evenings.',
    colors: ['#F5F5DC', '#A9A9A9', '#8FBC8F'], sizes: ['Standard', 'Oversized'], inStock: true,
    variants: [{ name: 'Size', options: ['Standard', 'Oversized'] }, { name: 'Color', options: ['Natural', 'Gray', 'Sage'] }],
    reviews: [],
  },
  {
    id: 'h-6', name: 'Scented Soy Candle Collection', price: 45,
    rating: 4.9, reviewCount: 2345, category: 'Decor', badge: 'Hot',
    image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1602523961358-f9c0f3f3e5b6?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1602523961358-f9c0f3f3e5b6?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Hand-poured soy wax candles in signature scents. Long-lasting, clean burn in elegant glass vessels.',
    colors: ['#FFF8DC'], sizes: ['Set of 3'], inStock: true,
    variants: [{ name: 'Scent Collection', options: ['Amber & Wood', 'Citrus & Herb', 'Lavender & Sage'] }],
    reviews: [],
  },
];

// ==========================================
// BEAUTY PRESET
// ==========================================
export const BEAUTY_CATEGORIES: Category[] = [
  { id: 'b-skincare', name: 'Skincare', description: 'Nourish your skin with premium formulations.', image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&h=600&fit=crop&auto=format' },
  { id: 'b-body', name: 'Body & Bath', description: 'Luxurious self-care for your daily ritual.', image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=600&h=600&fit=crop&auto=format' },
  { id: 'b-fragrance', name: 'Fragrance', description: 'Signature scents that leave a lasting impression.', image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?w=600&h=600&fit=crop&auto=format' },
];

export const BEAUTY_PRODUCTS: Product[] = [
  {
    id: 'b-1', name: 'Revitalizing Face Serum', price: 68, originalPrice: 85, discount: 20,
    rating: 4.9, reviewCount: 3450, category: 'Skincare', badge: 'Sale',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1570194065650-d60eff4ba364?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'A potent blend of Vitamin C and hyaluronic acid. Brightens skin tone and deeply hydrates for a youthful glow.',
    colors: ['#FFFFFF'], sizes: ['30ml', '50ml'], inStock: true,
    variants: [{ name: 'Size', options: ['30ml', '50ml'] }],
    reviews: [
      { id: 'br-1', author: 'Sophia W.', rating: 5, date: 'June 2026', content: 'My skin has never looked better. The glow is real!' },
      { id: 'br-2', author: 'Aisha M.', rating: 5, date: 'May 2026', content: 'Lightweight, absorbs quickly, and the results are amazing.' },
    ],
  },
  {
    id: 'b-2', name: 'Organic Body Wash Set', price: 45,
    rating: 4.6, reviewCount: 876, category: 'Body & Bath',
    image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1617897903246-719242758050?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Sustainably sourced botanical extracts. Three signature scents: Eucalyptus, Sandalwood, and Citrus.',
    colors: ['#FFFFFF'], sizes: ['Set of 3'], inStock: true,
    variants: [{ name: 'Scent', options: ['Eucalyptus', 'Sandalwood', 'Citrus'] }],
    reviews: [],
  },
  {
    id: 'b-3', name: 'Hydrating Face Moisturizer', price: 52,
    rating: 4.8, reviewCount: 1567, category: 'Skincare', badge: 'New',
    image: 'https://images.unsplash.com/photo-1615397323136-22a3e0c0cc00?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1615397323136-22a3e0c0cc00?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Lightweight daily moisturizer with ceramides and niacinamide. Strengthens the skin barrier while providing all-day hydration.',
    colors: ['#FFFFFF'], sizes: ['50ml', '100ml'], inStock: true,
    variants: [{ name: 'Size', options: ['50ml', '100ml'] }],
    reviews: [],
  },
  {
    id: 'b-4', name: 'Nicotine Recovery Lip Balm', price: 18,
    rating: 4.7, reviewCount: 2345, category: 'Skincare',
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Intensive lip treatment with shea butter and vitamin E. Restores moisture to dry, chapped lips.',
    colors: ['#FFF8DC'], sizes: ['One Size'], inStock: true,
    variants: [{ name: 'Flavor', options: ['Unscented', 'Mint', 'Vanilla'] }],
    reviews: [],
  },
  {
    id: 'b-5', name: 'Fine Fragrance Eau de Parfum', price: 95,
    rating: 4.9, reviewCount: 789, category: 'Fragrance', badge: 'Hot',
    image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1547887537-6158d64c35b3?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'A sophisticated blend of bergamot, jasmine, and sandalwood. Long-lasting and beautifully balanced.',
    colors: ['#FDF5E6'], sizes: ['50ml', '100ml'], inStock: true,
    variants: [{ name: 'Size', options: ['50ml', '100ml'] }],
    reviews: [],
  },
  {
    id: 'b-6', name: 'Exfoliating Face Scrub', price: 32,
    rating: 4.5, reviewCount: 1234, category: 'Skincare',
    image: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=600&h=600&fit=crop&auto=format',
    hoverImage: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&h=600&fit=crop&auto=format',
    images: [
      'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=600&h=600&fit=crop&auto=format',
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&h=600&fit=crop&auto=format',
    ],
    description: 'Gentle jojoba bead exfoliator with aloe vera. Removes dead skin cells without stripping natural moisture.',
    colors: ['#90EE90'], sizes: ['75ml', '150ml'], inStock: true,
    variants: [{ name: 'Size', options: ['75ml', '150ml'] }],
    reviews: [],
  },
];

// ==========================================
// PRESETS MAP
// ==========================================
export const PRESETS = {
  electronics: {
    categories: ELECTRONICS_CATEGORIES,
    products: ELECTRONICS_PRODUCTS,
    heroImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&h=800&fit=crop&auto=format',
    heroTagline: 'TECH REDEFINED',
    heroHeading: 'The Future of Shopping is Here.',
    heroDescription: 'Experience premium products with lightning-fast delivery and unparalleled customer service. Your next favorite item is just a click away.',
    bannerImage: 'https://images.unsplash.com/photo-1468495244123-6c6c332eeece?w=1800&h=600&fit=crop&auto=format',
    bannerHeading: 'Summer Sale Event',
    bannerText: 'Up to 50% off selected electronics. Upgrade your lifestyle with our premium tech collection.',
    brandStoryText: 'PULSE was born from a simple belief: that technology should enhance your life, not complicate it. We scour the globe for the most innovative products, curating a collection that blends cutting-edge functionality with timeless design. Every item in our store is tested, vetted, and loved by our team before it reaches your doorstep.',
    storyImage: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&h=800&fit=crop&auto=format',
  },
  fashion: {
    categories: FASHION_CATEGORIES,
    products: FASHION_PRODUCTS,
    heroImage: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=1200&h=800&fit=crop&auto=format',
    heroTagline: 'NEW ARRIVALS',
    heroHeading: 'Elevate Your Everyday Style.',
    heroDescription: 'Discover hand-picked fashion essentials that blend timeless elegance with modern comfort. Curated for those who refuse to compromise on quality.',
    bannerImage: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=1800&h=600&fit=crop&auto=format',
    bannerHeading: 'Seasonal Collection',
    bannerText: 'Discover our latest arrivals — from luxurious cashmere to tailored essentials. Free shipping on orders over ₹499.',
    brandStoryText: 'At PULSE, fashion is personal. We believe what you wear should reflect who you are. Our buyers travel from the ateliers of Milan to the workshops of Tokyo, seeking out brands that prioritize craftsmanship, sustainability, and authentic style over fleeting trends.',
    storyImage: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200&h=800&fit=crop&auto=format',
  },
  home: {
    categories: HOME_CATEGORIES,
    products: HOME_PRODUCTS,
    heroImage: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200&h=800&fit=crop&auto=format',
    heroTagline: 'HOME ESSENTIALS',
    heroHeading: 'Make Your House a Home.',
    heroDescription: 'Transform your living space with our curated collection of furniture, decor, and kitchenware. Designed to inspire, built to last.',
    bannerImage: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1800&h=600&fit=crop&auto=format',
    bannerHeading: 'Home Refresh Sale',
    bannerText: 'Up to 30% off on select furniture and decor. Create the space you have always dreamed of.',
    brandStoryText: 'Home is where life happens. Whether it is a quiet morning coffee with our ceramic pour-over or a cozy evening wrapped in our cotton throws, PULSE helps you create moments that matter. We partner with artisans and designers who share our passion for thoughtful, sustainable living.',
    storyImage: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&h=800&fit=crop&auto=format',
  },
  beauty: {
    categories: BEAUTY_CATEGORIES,
    products: BEAUTY_PRODUCTS,
    heroImage: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=1200&h=800&fit=crop&auto=format',
    heroTagline: 'CLEAN BEAUTY',
    heroHeading: 'Glow From Within.',
    heroDescription: 'Premium skincare, body care, and fragrances formulated with the finest ingredients. Because you deserve the best.',
    bannerImage: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=1800&h=600&fit=crop&auto=format',
    bannerHeading: 'Self-Care Essentials',
    bannerText: 'Discover our collection of clean beauty products. 100% cruelty-free, sustainably packaged, and results-driven.',
    brandStoryText: 'Beauty is a ritual, not a routine. We believe in the power of clean ingredients, ethical sourcing, and formulations that actually work. Our beauty collection features brands that share our commitment to transparency, sustainability, and efficacy without compromise.',
    storyImage: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=1200&h=800&fit=crop&auto=format',
  },
};

// ==========================================
// SHARED DATA
// ==========================================
export const COMMON_FAQS: FAQItem[] = [
  {
    question: 'How long does shipping take?',
    answer: 'Standard shipping typically takes 3-5 business days. We also offer express shipping (1-2 business days) and next-day delivery options at checkout for eligible locations.',
  },
  {
    question: 'What is your return policy?',
    answer: 'We offer a 30-day hassle-free return policy. If you are not completely satisfied with your purchase, you can return it within 30 days for a full refund or exchange. Items must be in original condition with tags attached.',
  },
  {
    question: 'Do you ship internationally?',
    answer: 'Yes, we ship to over 50 countries worldwide. International shipping rates and times vary depending on the destination. You can see specific rates at checkout.',
  },
  {
    question: 'What payment methods do you accept?',
    answer: 'We accept all major credit cards (Visa, Mastercard, American Express), PayPal, Apple Pay, and Google Pay.',
  },
  {
    question: 'How can I track my order?',
    answer: 'Once your order ships, you will receive a confirmation email with a tracking number and a link to track your package. You can also track your order directly from your account dashboard.',
  },
  {
    question: 'Are your products sustainable?',
    answer: 'We are committed to sustainability. Many of our products use eco-friendly materials, and we use carbon-neutral shipping for all deliveries. Look for the Eco-Friendly badge on product pages.',
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    quote: 'The quality of the cashmere sweater exceeded my expectations. It is incredibly soft and fits perfectly. The shipping was also surprisingly fast!',
    author: 'Sarah M.', role: 'Verified Buyer', rating: 5,
  },
  {
    quote: 'I have been searching for a minimalist smartwatch that actually looks like a real watch. The Series X is exactly what I wanted.',
    author: 'James K.', role: 'Verified Buyer', rating: 5,
  },
  {
    quote: 'The ceramic pour-over coffee maker is not only beautiful on my counter but makes the best cup of coffee. Really impressed with the packaging as well.',
    author: 'Priya L.', role: 'Verified Buyer', rating: 5,
  },
  {
    quote: 'Customer service is top-notch. I needed to exchange for a different size and the process was seamless and free. Will definitely shop here again.',
    author: 'Michael T.', role: 'Verified Buyer', rating: 5,
  },
  {
    quote: 'The Aero headphones have amazing noise cancellation. I use them every day for my commute. Worth every penny.',
    author: 'Emma R.', role: 'Verified Buyer', rating: 5,
  },
];

export const CORE_FEATURES: FeatureItem[] = [
  {
    title: 'Lightning Fast Delivery',
    description: 'Order today, get it tomorrow. Our optimized logistics network ensures your package arrives when you need it.',
  },
  {
    title: '30-Day Returns',
    description: 'Not completely satisfied? Return it within 30 days for a full refund, no questions asked.',
  },
  {
    title: 'Secure Checkout',
    description: 'State-of-the-art encryption ensures your payment details are completely safe and secure.',
  },
  {
    title: 'Sustainability First',
    description: 'Eco-friendly packaging and carbon-neutral shipping on every order to protect our planet.',
  },
];
