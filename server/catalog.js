export const catalog = {
  categories: ['Lace Front', 'Full Lace', '360 Lace', 'Headband', 'U-Part', 'Closure Wigs', 'Bob Wigs', 'Curly Wigs'],
  textures: ['Straight', 'Body Wave', 'Deep Wave', 'Curly', 'Kinky Curly', 'Yaki'],
  products: [
    {
      name: 'Luxe Body Wave Lace Front Wig', slug: 'luxe-body-wave-lace-front',
      description: 'Soft, flowing body waves with a hand-tied lace front. A polished, natural-looking finish for everyday elegance — or your next unforgettable evening.',
      category: 'Lace Front', texture: 'Body Wave', length: 20, price: 249.99, comparePrice: 329.99,
      images: ['/images/wig-1.jpg'], stock: 15, featured: true, bestSeller: true, color: '1B', density: '180%',
    },
    {
      name: 'Sleek Straight Bob Wig', slug: 'sleek-straight-bob',
      description: 'A sharp, chin-skimming bob with an effortless center part. Light, smooth, and beautifully simple — made for days that call for a little less fuss and a lot more confidence.',
      category: 'Bob Wigs', texture: 'Straight', length: 12, price: 179.99, comparePrice: 229.99,
      images: ['/images/wig-2.jpg'], stock: 20, featured: true, bestSeller: true, color: 'Natural Black', density: '150%',
    },
    {
      name: 'Deep Curly 360 Lace Wig', slug: 'deep-curly-360-lace',
      description: 'Full, touchable curls with lace that goes all the way around. Wear it loose, half-up, or gathered high for a different look whenever you like.',
      category: '360 Lace', texture: 'Deep Wave', length: 18, price: 299.99, comparePrice: 379.99,
      images: ['/images/wig-3.jpg'], stock: 10, featured: true, newArrival: true, color: 'Natural Black', density: '200%',
    },
    {
      name: 'Headband Kinky Curly Wig', slug: 'headband-kinky-curly',
      description: 'Your five-minute hair, sorted. A grab-and-go headband wig with a natural kinky curly pattern. No glue needed — just style and go.',
      category: 'Headband', texture: 'Kinky Curly', length: 16, price: 149.99, comparePrice: 189.99,
      images: ['/images/wig-4.jpg'], stock: 25, bestSeller: true, color: 'Natural Black', density: '180%',
    },
    {
      name: 'U-Part Straight Wig', slug: 'u-part-straight',
      description: 'A seamless U-part design lets your natural hair blend through the front. Smooth, lightweight, and easily dressed up or down.',
      category: 'U-Part', texture: 'Straight', length: 22, price: 199.99,
      images: ['/images/wig-5.jpg'], stock: 12, color: 'Natural Black', density: '180%',
    },
    {
      name: 'Full Lace Yaki Wig', slug: 'full-lace-yaki',
      description: 'A natural yaki texture on a fully hand-tied cap. The flexible hairline and all-over lace construction make a realistic scalp from every angle.',
      category: 'Full Lace', texture: 'Yaki', length: 24, price: 399.99, comparePrice: 499.99,
      images: ['/images/wig-6.jpg'], stock: 8, featured: true, color: 'Natural Black', density: '200%',
    },
  ],
};
