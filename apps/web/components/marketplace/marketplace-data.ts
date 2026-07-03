// Stable Unsplash image URLs for marketplace mock data.
// Using plain <img> tags so no next/image domain config is needed.

const img = (id: string, w = 800) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const dealProducts = [
  {
    name: "Pro Wireless Earbuds",
    store: "Atlas Supply",
    price: 99,
    originalPrice: 199,
    rating: 4.9,
    reviews: 2400,
    image: img("1505740420928-5e560c06d30e"),
  },
  {
    name: "Minimalist Watch",
    store: "Vertex Vintage",
    price: 149,
    originalPrice: 280,
    rating: 4.8,
    reviews: 1200,
    image: img("1523275335684-37898b6baf30"),
  },
  {
    name: "Leather Camera Bag",
    store: "Webb & Co.",
    price: 128,
    originalPrice: 220,
    rating: 4.7,
    reviews: 890,
    image: img("1548036328-c9fa89d128fa"),
  },
];

export const arrivalProducts = [
  {
    name: "Bamboo Watch",
    price: 89,
    store: "Vertex Vintage",
    image: img("1434056886845-dac89ffe9b56"),
  },
  {
    name: "Canvas Backpack",
    price: 64,
    store: "Nova Threads",
    image: img("1553062407-98eeb64c6a62"),
  },
  {
    name: "Mechanical Keyboard",
    price: 129,
    store: "Atlas Supply",
    image: img("1587829741301-dc798b83add3"),
  },
  {
    name: "Ceramic Vase",
    price: 45,
    store: "Aurora Goods",
    image: img("1578500494198-246f612d3b3d"),
  },
];

export const gridProducts = [
  {
    name: "Handmade Ceramic Mug",
    store: "Aurora Goods",
    price: 24,
    originalPrice: 32,
    rating: 4.9,
    image: img("1514228742587-6b1558fcca3d"),
  },
  {
    name: "Tan Leather Crossbody",
    store: "Webb & Co.",
    price: 128,
    rating: 4.8,
    image: img("1548036328-c9fa89d128fa"),
  },
  {
    name: "Minimalist Sneakers",
    store: "Nova Threads",
    price: 89,
    rating: 4.7,
    image: img("1542291026-7eec264c27ff"),
  },
  {
    name: "Wireless Headphones",
    store: "Atlas Supply",
    price: 199,
    rating: 4.9,
    image: img("1505740420928-5e560c06d30e"),
  },
  {
    name: "Soy Scented Candle",
    store: "Beacon Ceramics",
    price: 32,
    rating: 5.0,
    image: img("1602874801006-e26c4c5b5e8a"),
  },
  {
    name: "Tortoiseshell Sunglasses",
    store: "Vertex Vintage",
    price: 76,
    originalPrice: 95,
    rating: 4.6,
    image: img("1572635196237-14b3f281503f"),
  },
  {
    name: "Canvas Tote Bag",
    store: "Nova Threads",
    price: 34,
    rating: 4.5,
    image: img("1544816155-12df9643f363"),
  },
  {
    name: "Bluetooth Speaker",
    store: "Atlas Supply",
    price: 79,
    rating: 4.8,
    image: img("1608043152269-423dbba4e7e1"),
  },
  {
    name: "Linen Throw Pillow",
    store: "Aurora Goods",
    price: 45,
    rating: 4.7,
    image: img("1584100936595-c0654b55a2e6"),
  },
];

export const categoryTiles = [
  { name: "Electronics", image: img("1498049794561-7780e7231661", 400) },
  { name: "Fashion", image: img("1445205170230-053b83016050", 400) },
  { name: "Home", image: img("1556228453-efd6c1ff04f6", 400) },
  { name: "Beauty", image: img("1596462502278-27bfdc403348", 400) },
];

export const spotlightStores = [
  {
    name: "Aurora Goods",
    category: "Home & Lifestyle",
    rating: 4.9,
    products: 156,
    followers: "12.4K",
    banner: img("1556228453-efd6c1ff04f6", 600),
  },
  {
    name: "Atlas Supply",
    category: "Electronics",
    rating: 4.9,
    products: 324,
    followers: "34K",
    banner: img("1498049794561-7780e7231661", 600),
  },
  {
    name: "Nova Threads",
    category: "Streetwear",
    rating: 4.7,
    products: 210,
    followers: "21K",
    banner: img("1441986300917-64674bd600d8", 600),
  },
];

export const activityFeed = [
  {
    buyer: "Alex M.",
    product: "Leather Wallet",
    store: "Webb & Co.",
    time: "Just now",
    image: img("1548036328-c9fa89d128fa", 100),
  },
  {
    buyer: "Sarah K.",
    product: "Ceramic Vase",
    store: "Aurora Goods",
    time: "2m ago",
    image: img("1578500494198-246f612d3b3d", 100),
  },
  {
    buyer: "James R.",
    product: "Wireless Mouse",
    store: "Atlas Supply",
    time: "3m ago",
    image: img("1527864550417-7fd91fc51a46", 100),
  },
  {
    buyer: "Mia L.",
    product: "Linen Dress",
    store: "Nova Threads",
    time: "5m ago",
    image: img("1515372039744-b8f02a3ae446", 100),
  },
  {
    buyer: "Ryan T.",
    product: "Coffee Set",
    store: "Beacon Ceramics",
    time: "6m ago",
    image: img("1514228742587-6b1558fcca3d", 100),
  },
];

export const trendingProducts = [
  {
    name: "Pro Wireless Earbuds",
    store: "Atlas Supply",
    price: 149,
    rating: 4.9,
    sold: "2.4k sold",
    image: img("1505740420928-5e560c06d30e", 500),
  },
  {
    name: "Vintage Denim Jacket",
    store: "Vertex Vintage",
    price: 95,
    rating: 4.7,
    sold: "1.8k sold",
    image: img("1551537482-f2075a1d41f2", 500),
  },
  {
    name: "Smart Home Hub",
    store: "Atlas Supply",
    price: 89,
    rating: 4.8,
    sold: "1.2k sold",
    image: img("1558089687-f282ffcbc126", 500),
  },
  {
    name: "Artisan Coffee Set",
    store: "Beacon Ceramics",
    price: 64,
    rating: 5.0,
    sold: "980 sold",
    image: img("1514228742587-6b1558fcca3d", 500),
  },
];

export const topRatedStores = [
  {
    name: "Aurora Goods",
    category: "Home & Lifestyle",
    rating: 4.9,
    products: 156,
    logo: "A",
    banner: img("1556228453-efd6c1ff04f6", 500),
  },
  {
    name: "Atlas Supply",
    category: "Electronics",
    rating: 4.9,
    products: 324,
    logo: "AT",
    banner: img("1498049794561-7780e7231661", 500),
  },
  {
    name: "Beacon Ceramics",
    category: "Handmade",
    rating: 5.0,
    products: 42,
    logo: "B",
    banner: img("1565193566173-7a0ee3dbe261", 500),
  },
  {
    name: "Nova Threads",
    category: "Streetwear",
    rating: 4.7,
    products: 210,
    logo: "N",
    banner: img("1441986300917-64674bd600d8", 500),
  },
];

export const newStores = [
  {
    name: "Prism Prints",
    category: "Art & Design",
    products: 18,
    logo: "P",
    banner: img("1561070791-2526d30994b5", 500),
  },
  {
    name: "Quantum Coffee",
    category: "Food & Drink",
    products: 24,
    logo: "Q",
    banner: img("1495474472287-4d71bcdd2085", 500),
  },
  {
    name: "Solar Studio",
    category: "Jewelry",
    products: 31,
    logo: "S",
    banner: img("1515562141207-7a88fb7ce338", 500),
  },
  {
    name: "Drift Apparel",
    category: "Fashion",
    products: 12,
    logo: "D",
    banner: img("1445205170230-053b83016050", 500),
  },
];
