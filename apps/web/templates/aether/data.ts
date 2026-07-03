import { Product, Category } from './types';

// ==========================================
// FASHION PRESET DATA
// ==========================================
export const FASHION_CATEGORIES: Category[] = [
  {
    id: 'f-apparel',
    name: 'Apparel',
    description: 'Impeccably tailored everyday garments crafted from noble fibers.',
    image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=600&auto=format&fit=crop',
  },
  {
    id: 'f-accessories',
    name: 'Accessories',
    description: 'Subtle additions made to withstand the passage of seasons.',
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?q=80&w=600&auto=format&fit=crop',
  },
  {
    id: 'f-footwear',
    name: 'Footwear',
    description: 'Sculptural forms crafted in soft vachetta leather.',
    image: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=600&auto=format&fit=crop',
  },
];

export const FASHION_PRODUCTS: Product[] = [
  {
    id: 'f-1',
    name: 'Oversized Wool Trench Coat',
    price: 380,
    originalPrice: 450,
    rating: 4.9,
    reviewCount: 38,
    image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'An architectural coat made from heavy, water-repellent virgin wool. Designed with dropped shoulders, exaggerated lapels, and a sweeping storm flap at the back. Crafted with double-stitched raw seams and fully lined with sustainable Bemberg cupro.',
    category: 'Apparel',
    tags: ['Outerwear', 'Wool', 'New Arrivals'],
    variants: [
      { name: 'Size', options: ['XS', 'S', 'M', 'L', 'XL'] },
      { name: 'Color', options: ['Camel', 'Espresso', 'Obsidian'] }
    ],
    reviews: [
      { id: 'fr-1', author: 'Elena Rostova', rating: 5, date: 'June 14, 2026', content: 'The weight of this coat is magnificent. It falls beautifully and blocks the wind effortlessly. A true investment piece.' },
      { id: 'fr-2', author: 'Marcus Vance', rating: 5, date: 'May 28, 2026', content: 'Incredible tailoring. The shoulders have a very subtle, elegant structure. The Obsidian color is deep and rich.' }
    ]
  },
  {
    id: 'f-2',
    name: 'Structured Cotton Oxford Shirt',
    price: 140,
    rating: 4.8,
    reviewCount: 56,
    image: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A crisp, mid-weight shirt woven in Japan from certified organic long-staple cotton. Featuring a clean French placket, an elegant band collar, and a slightly curved hem. Ideal for effortless layering or pristine standalone wear.',
    category: 'Apparel',
    tags: ['Shirts', 'Cotton', 'Core'],
    variants: [
      { name: 'Size', options: ['S', 'M', 'L', 'XL'] },
      { name: 'Color', options: ['Optic White', 'Soft Sage', 'Stripe Blue'] }
    ],
    reviews: [
      { id: 'fr-3', author: 'Sora Tanaka', rating: 5, date: 'June 02, 2026', content: 'The texture of the Japanese cotton is crisp but soft against the skin. Holds its shape beautifully throughout the day.' }
    ]
  },
  {
    id: 'f-3',
    name: 'Minimalist Linen Trousers',
    price: 185,
    rating: 4.7,
    reviewCount: 22,
    image: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'Relaxed-fit trousers tailored from premium Belgian linen. Feature a partially elasticated waistband, clean blind-stitched hems, and discrete side-slip pockets. Perfectly balanced drape for lightweight summer movement.',
    category: 'Apparel',
    tags: ['Trousers', 'Linen', 'Summer'],
    variants: [
      { name: 'Size', options: ['XS', 'S', 'M', 'L'] },
      { name: 'Color', options: ['Ecru', 'Sand', 'Chalk Charcoal'] }
    ],
    reviews: [
      { id: 'fr-4', author: 'Clara Dupont', rating: 4.5, date: 'April 19, 2026', content: 'High quality linen that does not feel scratchy. The Ecru shade is beautiful and opaque enough.' }
    ]
  },
  {
    id: 'f-4',
    name: 'Fine Knit Cashmere Crewneck',
    price: 245,
    originalPrice: 295,
    rating: 4.9,
    reviewCount: 47,
    image: 'https://images.unsplash.com/photo-1614975058789-41316d0e2e9c?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1551794840-8ae3b9c181f8?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1614975058789-41316d0e2e9c?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1551794840-8ae3b9c181f8?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'An exceptionally soft crewneck sweater knit in Italy from 100% sustainable Mongolian grade-A cashmere. Woven in a clean, 12-gauge single jersey knit with fine ribbing at the neck, cuffs, and hem.',
    category: 'Apparel',
    tags: ['Knitwear', 'Cashmere', 'Core'],
    variants: [
      { name: 'Size', options: ['S', 'M', 'L', 'XL'] },
      { name: 'Color', options: ['Oatmeal', 'Heather Gray', 'Sage'] }
    ],
    reviews: [
      { id: 'fr-5', author: 'William H.', rating: 5, date: 'May 10, 2026', content: 'Pure luxury. Feels like wearing a warm cloud. Sizing is spot on and does not pill easily.' }
    ]
  },
  {
    id: 'f-5',
    name: 'Vachetta Leather Tote Bag',
    price: 320,
    rating: 4.9,
    reviewCount: 19,
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1544816155-12df9643f363?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A structural, spacious tote made from vegetable-tanned Italian calfskin leather that will develop a magnificent golden-brown patina over time. Features hand-painted raw edges and a zippered interior linen clutch.',
    category: 'Accessories',
    tags: ['Bags', 'Leather', 'Timeless'],
    variants: [
      { name: 'Color', options: ['Vachetta Tan', 'Noir Black'] }
    ],
    reviews: [
      { id: 'fr-6', author: 'Isabella M.', rating: 5, date: 'June 21, 2026', content: 'The aroma of the leather itself is intoxicating. Craftsmanship is top tier, stitched with precision.' }
    ]
  },
  {
    id: 'f-6',
    name: 'Minimalist Block Heel Sandal',
    price: 210,
    rating: 4.6,
    reviewCount: 14,
    image: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1560343090-f0409e92791a?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1560343090-f0409e92791a?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'Sculptural sandals featuring fine asymmetric straps in soft leather and a solid 45mm hand-carved wooden block heel. Includes a cushioned, leather-wrapped footbed for all-day elevation.',
    category: 'Footwear',
    tags: ['Shoes', 'Leather', 'Summer'],
    variants: [
      { name: 'Size', options: ['36', '37', '38', '39', '40', '41'] },
      { name: 'Color', options: ['Chalk', 'Raw Wood Tan', 'Black'] }
    ],
    reviews: []
  }
];


// ==========================================
// ELECTRONICS PRESET DATA
// ==========================================
export const ELECTRONICS_CATEGORIES: Category[] = [
  {
    id: 'e-audio',
    name: 'Audio',
    description: 'Spatially pure acoustic monitors housed in premium materials.',
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?q=80&w=600&auto=format&fit=crop',
  },
  {
    id: 'e-desktop',
    name: 'Desktop Accessories',
    description: 'Anodized aluminum modules engineered for modern workspaces.',
    image: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?q=80&w=600&auto=format&fit=crop',
  },
  {
    id: 'e-wearables',
    name: 'Wearables',
    description: 'Subtle micro-engineered hardware wrapped in bio-friendly polymer.',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=600&auto=format&fit=crop',
  },
];

export const ELECTRONICS_PRODUCTS: Product[] = [
  {
    id: 'e-1',
    name: 'Ear (Aether) Translucent Earbuds',
    price: 169,
    originalPrice: 199,
    rating: 4.8,
    reviewCount: 92,
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1608156639585-b3a032ef9689?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1608156639585-b3a032ef9689?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'Stunning wireless earbuds displaying absolute structural transparency. Utilizing custom-engineered 11.6mm ceramic drivers for deep bass and brilliant high-end detail. Active Noise Cancellation reaches -45dB, accompanied by a spacious, immersive soundstage.',
    category: 'Audio',
    tags: ['Wireless', 'ANC', 'Translucent'],
    variants: [
      { name: 'Finish', options: ['Translucent Smoke', 'Translucent Clear'] }
    ],
    reviews: [
      { id: 'er-1', author: 'Linus G.', rating: 5, date: 'June 20, 2026', content: 'The transparent look is mesmerizing. Even better, the sound signature is extremely neutral and wide. Highs are incredibly crisp.' }
    ]
  },
  {
    id: 'e-2',
    name: 'Desk (1) MagSafe Charging Stand',
    price: 89,
    rating: 4.9,
    reviewCount: 44,
    image: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1586495777744-4413f21062fa?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'Machined from a single block of aerospace-grade 6000 series aluminum. Features dynamic magnetic orientation, adjustable tension hinge, and a weighted non-slip silicone base. Keeps your device levitating beautifully.',
    category: 'Desktop Accessories',
    tags: ['MagSafe', 'Aluminum', 'Workplace'],
    variants: [
      { name: 'Color', options: ['Silver Matte', 'Space Gray', 'Anodized Black'] }
    ],
    reviews: [
      { id: 'er-2', author: 'Sarah K.', rating: 5, date: 'May 11, 2026', content: 'Heavy, premium, stays put when you pull the phone away. Matches the Apple Space Gray color perfectly.' }
    ]
  },
  {
    id: 'e-3',
    name: 'GaN Quad Charger 140W',
    price: 110,
    rating: 4.7,
    reviewCount: 31,
    image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1609592424089-91c853fa6f4f?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1609592424089-91c853fa6f4f?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'An incredibly compact multi-port GaN charger supporting 140W Power Delivery. Built with smart temperature monitors and efficient power distribution across 3 USB-C ports and 1 USB-A port.',
    category: 'Desktop Accessories',
    tags: ['GaN', 'Fast Charge', 'Utility'],
    variants: [
      { name: 'Plug', options: ['US Type A', 'EU Type C', 'UK Type G'] }
    ],
    reviews: []
  },
  {
    id: 'e-4',
    name: 'Aether Watch Minimal Smartband',
    price: 199,
    rating: 4.6,
    reviewCount: 68,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'An elegant timekeeper featuring a continuous, curved monochrome OLED display integrated seamlessly into an ultra-thin surgical steel ring. Tracks steps, sleep, and cardiovascular stress with medical-grade precision.',
    category: 'Wearables',
    tags: ['Fitness', 'OLED', 'Steel'],
    variants: [
      { name: 'Band', options: ['Fluorocarbon Black', 'Milanese Mesh Silver', 'Saddle Brown Calfskin'] }
    ],
    reviews: []
  },
  {
    id: 'e-5',
    name: 'Sound (M1) Matte Desktop Speaker',
    price: 299,
    originalPrice: 349,
    rating: 4.9,
    reviewCount: 52,
    image: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1589003077984-894e133dabab?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1545454675-3531b543be5d?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1589003077984-894e133dabab?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A reference-grade compact active speaker for discerning ears. Constructed with a rigid dampening composite enclosure and an aluminum ribbon tweeter. Supports aptX Adaptive wireless transmission and analog inputs.',
    category: 'Audio',
    tags: ['Hi-Fi', 'Wireless', 'Premium'],
    variants: [
      { name: 'Enclosure', options: ['Matte Black', 'Soft Alabaster'] }
    ],
    reviews: [
      { id: 'er-3', author: 'Dietrich B.', rating: 5, date: 'June 01, 2026', content: 'Astonishing sound quality for the scale. The ribbon tweeter produces an airy, shimmering soundstage without causing ear fatigue.' }
    ]
  },
  {
    id: 'e-6',
    name: 'Low-Profile Custom Mechanical Keyboard',
    price: 220,
    rating: 4.8,
    reviewCount: 75,
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1595225476474-87563907a212?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1595225476474-87563907a212?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A 75% layout keyboard designed with an incredibly slim profiles. Features hotswappable low-profile linear silent switches, CNC-machined brass plate, and dye-sublimated PBT keycaps in cool gray tones.',
    category: 'Desktop Accessories',
    tags: ['Keyboard', 'Mechanical', 'PBT'],
    variants: [
      { name: 'Switches', options: ['Linear Silent', 'Tactile Quiet', 'Clicky Metallic'] }
    ],
    reviews: []
  }
];


// ==========================================
// FURNITURE PRESET DATA
// ==========================================
export const FURNITURE_CATEGORIES: Category[] = [
  {
    id: 'fu-seating',
    name: 'Seating',
    description: 'Slow-crafted ergonomic lounges wrapped in organic bouclé.',
    image: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?q=80&w=600&auto=format&fit=crop',
  },
  {
    id: 'fu-lighting',
    name: 'Lighting',
    description: 'Atmospheric sculpture directing luminous warm ambient glows.',
    image: 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?q=80&w=600&auto=format&fit=crop',
  },
  {
    id: 'fu-surfaces',
    name: 'Surfaces & Tables',
    description: 'Solid stone and oak slabs calculated for perfect balance.',
    image: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?q=80&w=600&auto=format&fit=crop',
  },
];

export const FURNITURE_PRODUCTS: Product[] = [
  {
    id: 'fu-1',
    name: 'Ark Lounge Chair - Slow Oak & Bouclé',
    price: 940,
    originalPrice: 1100,
    rating: 4.9,
    reviewCount: 16,
    image: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1598198414976-ddb788ec80c1?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1598198414976-ddb788ec80c1?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'The defining seat of slow living. Frame crafted from solid Danish oak dried over four seasons to prevent warping. Clad in premium double-twisted organic Italian bouclé fabric in warm off-white. Curved steam-bent backrest supports perfect posture during moments of reflection.',
    category: 'Seating',
    tags: ['Lounge', 'Oak', 'Bouclé', 'Danish'],
    variants: [
      { name: 'Wood Finish', options: ['Slow Natural Oak', 'Dark Smoked Oak'] },
      { name: 'Fabric', options: ['Alabaster Bouclé', 'Sand Linen Blend', 'Olive Heavy Wool'] }
    ],
    reviews: [
      { id: 'ur-1', author: 'Niels H.', rating: 5, date: 'June 18, 2026', content: 'An heirloom piece. The joinery is entirely blind, demonstrating master cabinetry skills. The bouclé has an exceptional tactile thickness.' }
    ]
  },
  {
    id: 'fu-2',
    name: 'Halo Brushed Brass Pendant Lamp',
    price: 340,
    rating: 4.8,
    reviewCount: 28,
    image: 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A floating disc of brushed brass projecting a warm, indirect luminescence. Hand-polished to a subtle satin sheen, featuring a slender custom woven textile cord.',
    category: 'Lighting',
    tags: ['Brass', 'Pendant', 'Modern'],
    variants: [
      { name: 'Metal', options: ['Brushed Brass', 'Anodized Black Steel', 'Raw Copper'] }
    ],
    reviews: []
  },
  {
    id: 'fu-3',
    name: 'Linear Slow-Oak Sideboard',
    price: 1450,
    rating: 4.9,
    reviewCount: 11,
    image: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1595428774223-ef52624120d2?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A majestic architectural sideboard with continuous oak grain detailing across the sliding facade panels. Fully modular interior shelving designed to store books, tableware, or electronics neatly.',
    category: 'Surfaces & Tables',
    tags: ['Storage', 'Oak', 'Premium'],
    variants: [
      { name: 'Size', options: ['160cm Wide', '200cm Wide'] }
    ],
    reviews: []
  },
  {
    id: 'fu-4',
    name: 'Pebble Bouclé Soft Pouf',
    price: 220,
    rating: 4.7,
    reviewCount: 39,
    image: 'https://images.unsplash.com/photo-1581428982868-e410dd047a90?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1581428982868-e410dd047a90?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'An organic pebble-shaped pouf designed as a flexible footrest or low seat. Stuffed with structured, highly elastic eco-foam that holds its form under weight.',
    category: 'Seating',
    tags: ['Pouf', 'Bouclé', 'Comfort'],
    variants: [
      { name: 'Color', options: ['Alabaster', 'Warm Oat', 'Soot Black'] }
    ],
    reviews: []
  },
  {
    id: 'fu-5',
    name: 'Minimalist Honed Marble Coffee Table',
    price: 780,
    rating: 4.8,
    reviewCount: 15,
    image: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A solid slab of Honed Calacatta Viola Marble hovering over subtle recessed plinth support. Distinctive aubergine veining runs dynamically across the satin-smooth honed surface.',
    category: 'Surfaces & Tables',
    tags: ['Marble', 'Plinth', 'Tables'],
    variants: [
      { name: 'Marble Origin', options: ['Calacatta Viola', 'Carrera White', 'Nero Marquina'] }
    ],
    reviews: []
  },
  {
    id: 'fu-6',
    name: 'Grid Hand-Woven Wool Rug',
    price: 490,
    rating: 4.8,
    reviewCount: 32,
    image: 'https://images.unsplash.com/photo-1600121848594-d8644e57abab?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1600121848483-a9d0af178f5a?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1600121848594-d8644e57abab?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1600121848483-a9d0af178f5a?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A high-pile grid rug hand-knotted in India using un-dyed, dense New Zealand wool. Features a delicate, hand-drawn grid design that adds structural rhythm without shouting.',
    category: 'Surfaces & Tables',
    tags: ['Rug', 'Wool', 'Handwoven'],
    variants: [
      { name: 'Dimensions', options: ['160x230cm', '200x300cm', '250x350cm'] }
    ],
    reviews: []
  }
];


// ==========================================
// BEAUTY PRESET DATA
// ==========================================
export const BEAUTY_CATEGORIES: Category[] = [
  {
    id: 'b-skincare',
    name: 'Facial Formulations',
    description: 'Concentrated botanicals designed to restore cellular calm.',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=600&auto=format&fit=crop',
  },
  {
    id: 'b-body',
    name: 'Body & Hand',
    description: 'Aromatically rich washes and balms that deeply hydrate.',
    image: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?q=80&w=600&auto=format&fit=crop',
  },
  {
    id: 'b-home',
    name: 'Ambient Aroma',
    description: 'Slow-burning natural waxes and vapor oils.',
    image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=600&auto=format&fit=crop',
  },
];

export const BEAUTY_PRODUCTS: Product[] = [
  {
    id: 'b-1',
    name: 'Resurrection Hand Balm - Cedar & Citrus',
    price: 36,
    rating: 4.9,
    reviewCount: 114,
    image: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A greaseless, deeply hydrating balm crafted for exhausted hands and cuticles. Scented with wild cedar wood, fresh orange peel, and earthy rosemary. Absorbs instantly into dry skin layers to lock in deep moisture with a long-lasting, velvet protective barrier.',
    category: 'Body & Hand',
    tags: ['Hands', 'Hydrating', 'Aromatherapy'],
    variants: [
      { name: 'Volume', options: ['75ml Tube', '500ml Bottle with Pump'] }
    ],
    reviews: [
      { id: 'br-1', author: 'Astrid S.', rating: 5, date: 'June 25, 2026', content: 'The woody citrus aroma is simply heavenly. It doesn’t leave my hands feeling greasy at all. I have a tube at every desk.' }
    ]
  },
  {
    id: 'b-2',
    name: 'Purifying Botanical Seed Face Exfoliant',
    price: 48,
    originalPrice: 54,
    rating: 4.8,
    reviewCount: 73,
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1612817288484-6f916006741a?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1612817288484-6f916006741a?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A gentle facial scrub containing quartz granules and crushed walnut shells suspended in high-grade aloe leaf gel. Polishes skin to an impeccable smoothness while preparing it for hydration serums.',
    category: 'Facial Formulations',
    tags: ['Exfoliating', 'Facial', 'Quartz'],
    variants: [
      { name: 'Skin Type', options: ['All Skin Types', 'Sensitive Skin Form'] }
    ],
    reviews: []
  },
  {
    id: 'b-3',
    name: 'Rejuvenating Botanical Body Wash',
    price: 44,
    rating: 4.9,
    reviewCount: 61,
    image: 'https://images.unsplash.com/photo-1617897903246-719242758050?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1612817158483-32f22b793740?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1617897903246-719242758050?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1612817158483-32f22b793740?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A luxurious low-foaming body cleanser fortified with botanical extract of geranium leaf and sea buckthorn. Revitalizes skin without drying out critical lipid structures.',
    category: 'Body & Hand',
    tags: ['Cleansing', 'Body', 'Geranium'],
    variants: [
      { name: 'Volume', options: ['500ml', '1000ml Refill Pack'] }
    ],
    reviews: []
  },
  {
    id: 'b-4',
    name: 'Meadow Flower Hydrating Facial Serum',
    price: 72,
    rating: 4.7,
    reviewCount: 42,
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A light-weight complex concentrated with hyaluronic acid, organic aloe distillate, and nourishing meadow flower extract. Delivers continuous, plump moisture directly to depleted skin layers.',
    category: 'Facial Formulations',
    tags: ['Serum', 'Hydration', 'Hyaluronic'],
    variants: [
      { name: 'Volume', options: ['30ml Pipette', '60ml Duo Kit'] }
    ],
    reviews: []
  },
  {
    id: 'b-5',
    name: 'Sandalwood Ambient Room Spray',
    price: 55,
    rating: 4.8,
    reviewCount: 33,
    image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'A majestic botanical room spray dispersing warm sandalwood, wild cedar wood, and light floral top notes. Instantly transforms the home atmosphere into a calm sanctuary.',
    category: 'Ambient Aroma',
    tags: ['Aroma', 'Sandalwood', 'Home Spray'],
    variants: [
      { name: 'Aroma Focus', options: ['Sandalwood Forest', 'Smoky Vetiver'] }
    ],
    reviews: []
  },
  {
    id: 'b-6',
    name: 'Herbal Clay Clarifying Mask',
    price: 50,
    rating: 4.9,
    reviewCount: 55,
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?q=80&w=600&auto=format&fit=crop',
    hoverImage: 'https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?q=80&w=600&auto=format&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?q=80&w=600&auto=format&fit=crop'
    ],
    description: 'Formulated with French green clay and botanical leaf concentrates. Gently extracts oil impurities while soothing irritation and providing a gentle botanical tightening effect.',
    category: 'Facial Formulations',
    tags: ['Mask', 'Clay', 'Purifying'],
    variants: [
      { name: 'Volume', options: ['60ml Glass Jar', '120ml Premium Pot'] }
    ],
    reviews: []
  }
];

// Map containing active products & categories for each preset
export const PRESETS = {
  fashion: {
    categories: FASHION_CATEGORIES,
    products: FASHION_PRODUCTS,
    heroImage: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?q=80&w=1200&auto=format&fit=crop',
    heroTagline: 'AUTUMN / WINTER 2026',
    heroHeading: 'Sculpted Simplicity. Pure Comfort.',
    heroDescription: 'Architectural forms crafted from slow-loomed fibers. Designed with relaxed lines to elevate the sensory experience of dressing.',
    bannerImage: 'https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?q=80&w=1800&auto=format&fit=crop',
    bannerHeading: 'The Slow Apparel Philosophy',
    bannerText: 'Every fiber tells a story. We collaborate exclusively with organic farmers and heritage Italian mills to construct garments intended to be loved for a lifetime.',
    brandStoryText: 'Our workshop was founded with a singular conviction: that true luxury lies in restraint. We discard the frantic schedules of fast fashion, releasing structured series only when they achieve aesthetic absolute. Our double-stitched wool layers and crisp organic poplin are tailored to breathe, drape, and endure.',
    storyImage: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1200&auto=format&fit=crop',
  },
  electronics: {
    categories: ELECTRONICS_CATEGORIES,
    products: ELECTRONICS_PRODUCTS,
    heroImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=1200&auto=format&fit=crop',
    heroTagline: 'SYSTEM RELEASE V4.0',
    heroHeading: 'Absolute Structure. Visible Silence.',
    heroDescription: 'Spatially tuned audio drivers and desktop hardware modules cast in continuous anodized aluminum and high-translucent matrices.',
    bannerImage: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?q=80&w=1800&auto=format&fit=crop',
    bannerHeading: 'Pure Acoustics. Pure Form.',
    bannerText: 'We dismantle the bulkiness of legacy consumer electronics, exposing internal engineering craftsmanship through highly polished translucent materials.',
    brandStoryText: 'We believe technology should feel like architecture, not clutter. In our Copenhagen design lab, we expose the copper paths, magnetic arrays, and ceramic resonators inside daily tools. By combining structural transparency with high-fidelity performance, we build desk equipment that calms the mind and sharpens focus.',
    storyImage: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=1200&auto=format&fit=crop',
  },
  furniture: {
    categories: FURNITURE_CATEGORIES,
    products: FURNITURE_PRODUCTS,
    heroImage: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?q=80&w=1200&auto=format&fit=crop',
    heroTagline: 'DANISH SLOW LIVING',
    heroHeading: 'Heirloom Craft. Slow Spaces.',
    heroDescription: 'Solid slow-dried oak and Calacatta viola marble pieces designed to establish quiet architectural harmony within your private dwelling.',
    bannerImage: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=1800&auto=format&fit=crop',
    bannerHeading: 'The Slow Joinery Philosophy',
    bannerText: 'We dried our Scandinavian lumber for twelve full months before a single chisel touched the wood, ensuring seamless blind-joints built for decades.',
    brandStoryText: 'Aether Casa was born in a coastal workshop in Aarhus. We discard modern high-speed pressing in favor of steam bending, sand-honed marble polishing, and loose-cushion leather upholstery. Our tables, stools, and pendant discs do not decorate a room; they anchor it in physical quietude.',
    storyImage: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?q=80&w=1200&auto=format&fit=crop',
  },
  beauty: {
    categories: BEAUTY_CATEGORIES,
    products: BEAUTY_PRODUCTS,
    heroImage: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?q=80&w=1200&auto=format&fit=crop',
    heroTagline: 'APOTHECARY EXTRACTS',
    heroHeading: 'Cellular Peace. botanical Truth.',
    heroDescription: 'Highly concentrated facial distillates, seed exfoliants, and ambient sandlewood sprays housed in light-filtering amber glass.',
    bannerImage: 'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?q=80&w=1800&auto=format&fit=crop',
    bannerHeading: 'Ecology in Amber Glass',
    bannerText: 'Every formulation is entirely vegan, cold-processed to retain active enzymes, and packed in dark pharmaceutical glass to block ultraviolet degradation.',
    brandStoryText: 'Our apothecaries harvest wild-crafted flora under strict seasonal guidelines, ensuring optimal cellular vitality. We isolate raw elements like sea buckthorn oil and geranium distillate without synthetic stabilizers. The result is clean skincare that coordinates perfectly with the skins natural pH and lipid structure.',
    storyImage: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=1200&auto=format&fit=crop',
  },
};

// Common FAQs
export const COMMON_FAQS = [
  {
    question: 'How do you guarantee the sustainability of your materials?',
    answer: 'We collaborate strictly with certified organic mills, certified forestry partners in Scandinavia, and cold-pressed botanical farms. Every step is fully documented, from raw fiber and slow timber drying to chemical-free fabric processing and heavy mercury-free electronics manufacturing.',
  },
  {
    question: 'What is your shipping and dispatch policy?',
    answer: 'All items are prepared and dispatched from our local fulfillment centers in Copenhagen and New Jersey within 24–48 business hours. Ground shipping takes 3–5 business days, and we offer complimentary express shipping on all orders over $250.',
  },
  {
    question: 'How do returns work?',
    answer: 'We offer a quiet 30-day return window. If any item does not fit your space or aesthetic, simply return it in its original premium packaging with tags intact. We provide full refunds and cover return carrier logistics.',
  },
  {
    question: 'What does "slow crafted" mean for furniture and apparel?',
    answer: 'It means we do not rush production. For apparel, we weave textiles using slow shuttle looms that preserve fibers. For furniture, we dry solid oak over twelve months to match local humidity levels and sand-hone each surface three times by hand.',
  }
];

// Common Brand Testimonials
export const TESTIMONIALS = [
  {
    quote: "Aether has completely redefined how I design my home. The lounge chair is a physical manifestation of calmness.",
    author: "Sophie Lindstrom",
    role: "Architect, Stockholm",
    rating: 5,
  },
  {
    quote: "The transparent earbuds have zero audio coloring. Clean highs, absolute separation of instruments, and stunning aesthetics.",
    author: "Kenji Takahashi",
    role: "Sound Engineer, Tokyo",
    rating: 5,
  },
  {
    quote: "I bought the Trench Coat three seasons ago. It still holds its architectural lines perfectly and looks as elegant as day one.",
    author: "Helena Rostova",
    role: "Product Curator, Zurich",
    rating: 5,
  }
];

// Core Features
export const CORE_FEATURES = [
  {
    title: "Organic Provenance",
    description: "Every noble wool, slow timber block, or botanical seed can be traced back to its specific latitude of origin."
  },
  {
    title: "Timeless Longevity",
    description: "Every item is designed to resist stylistic obsolescence, gaining character as it naturally ages with you."
  },
  {
    title: "Pristine Craftsmanship",
    description: "Blind joinery, hand-painted edges, and ceramic drivers represent execution to the highest degree."
  }
];
