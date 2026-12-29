import type { Config, Product, Size, Photo } from './types'

type SizeCount = Partial<Record<Size, number>>

export const OCCASIONS: { name: string; note: string; image: string; pos?: string }[] = [
  { name: 'Wedding', note: 'Lehengas and sherwanis for the vows', image: 'images/zohra-front.webp', pos: '50% 20%' },
  { name: 'Reception', note: 'Gowns and velvet tuxedos', image: 'images/aria-front.webp', pos: '50% 25%' },
  { name: 'Engagement', note: 'Ivory weaves and jodhpuris', image: 'images/alisha-front.webp', pos: '50% 20%' },
  { name: 'Sangeet', note: 'Pieces that move when you dance', image: 'images/meher-front.webp', pos: '50% 25%' },
  { name: 'Mehendi', note: 'Greens, silks and easy cuts', image: 'images/ishaan-front.webp', pos: '50% 20%' },
  { name: 'Haldi', note: 'Marigold and morning light', image: 'images/tara-front.webp', pos: '50% 20%' },
  { name: 'Pre-wedding shoot', note: 'Statement pieces for the camera', image: 'images/zohra-scene.webp', pos: '58% 30%' },
  { name: 'Cocktail', note: 'Drapes and dinner jackets', image: 'images/kavya-front.webp', pos: '50% 25%' },
  { name: 'Festive celebration', note: 'Handwoven silk for the season', image: 'images/noor-front.webp', pos: '50% 20%' },
  { name: 'Corporate & special', note: 'Polished formal evening wear', image: 'images/devraj-front.webp', pos: '50% 18%' },
]
export const OCC = OCCASIONS.map((o) => o.name)
export const COLOURS: Record<string, string> = {
  Burgundy: '#671E36', Ivory: '#F1E7D8', Champagne: '#D3B98C', Emerald: '#1E4A3C', Midnight: '#1B1B22', Marigold: '#DDA02B', Sage: '#8CA17F', Rose: '#B5616C', Gold: '#C7A069',
}
export const WOMEN: Size[] = ['XS', 'S', 'M', 'L', 'XL']
export const SIZE_CHART = {
  women: [
    ['XS', '32', '26', '35'], ['S', '34', '28', '37'], ['M', '36', '30', '39'], ['L', '38', '32', '41'], ['XL', '40', '34', '43'],
  ],
  men: [
    ['S', '38', '32', '17.5'], ['M', '40', '34', '18'], ['L', '42', '36', '18.5'], ['XL', '44', '38', '19'],
  ],
}

const gallery = (key: string, name: string, front: string, extra: ('back' | 'detail' | 'scene')[] = ['back', 'detail'], pos?: string): Photo[] => [
  { src: `images/${key}-front.webp`, alt: `${name}, full view from the front: ${front}`, view: 'Front', pos },
  ...extra.map((v) => ({
    src: `images/${key}-${v}.webp`,
    view: v === 'back' ? 'Back' : v === 'detail' ? 'Fabric and embroidery' : 'On location',
    alt: v === 'back' ? `${name} seen from the back` : v === 'detail' ? `Close-up of the fabric and handwork on the ${name}` : `${name} worn in a palace colonnade`,
  })),
]
const jewel = (key: string, name: string, alt: string): Photo[] => [{ src: `images/${key}.webp`, alt: `${name}: ${alt}`, view: 'Front' }]

const RENT_CARE = 'Please do not wash, iron or dry-clean. Hang it, keep it dry, and return it as worn. Cleaning is part of the rental.'
const OWN_CARE = 'Specialist dry clean only. Store in the muslin cover, away from direct light and perfume.'

type Seed = Partial<Product> & Pick<Product, 'id' | 'slug' | 'name' | 'line' | 'description' | 'craft' | 'dept' | 'audience' | 'category' | 'occasions' | 'fabric' | 'material' | 'colour' | 'images' | 'commerce' | 'sizes' | 'includes' | 'rank'>
const make = (s: Seed): Product => ({
  rent: { 3: 0, 5: 0, 7: 0 }, deposit: 0, buyPrice: 0, buyPriceIsDemo: true, retail: 0, isNew: false, returnable: true,
  alterations: s.dept === 'Jewellery' ? [] : s.dept === 'Menswear' ? ['hem', 'waist', 'sleeve', 'custom'] : ['hem', 'waist', 'blouse', 'custom'],
  care: s.commerce === 'buy' ? OWN_CARE : RENT_CARE,
  ...s,
  colourHex: COLOURS[s.colour] ?? '#C7A069',
})

export const PRODUCTS: Product[] = [
  make({
    id: 'zohra', slug: 'zohra-burgundy-velvet-lehenga', name: 'Zohra Burgundy Velvet Lehenga', line: 'Velvet, antique gold zardozi, a veil that catches light',
    description: 'A wine-dark velvet lehenga worked by hand in antique gold zardozi, micro-pearls and scalloped dabka borders. The layered can-can holds the skirt’s shape through the pheras, the photographs and the last dance.',
    craft: 'Aari and zardozi handwork in the Lucknowi and Rajasthani traditions, framed by a sheer organza dupatta.',
    dept: 'Womenswear', audience: ['Bride'], category: 'Bridal lehenga', occasions: ['Wedding', 'Reception', 'Pre-wedding shoot'],
    fabric: 'Velvet', material: 'Silk micro-velvet, organza dupatta, zardozi and pearl embroidery', colour: 'Burgundy',
    images: gallery('zohra', 'Zohra Burgundy Velvet Lehenga', 'burgundy velvet with gold embroidery', ['back', 'detail', 'scene']),
    commerce: 'both', rent: { 3: 18500, 5: 24500, 7: 29500 }, deposit: 12000, buyPrice: 125000, retail: 185000, sizes: ['XS', 'S', 'M', 'L'],
    includes: ['Lehenga skirt with can-can', 'Structured blouse', 'Organza veil', 'Draping dupatta', 'Garment box'], isNew: true, rank: 1,
  }),
  make({
    id: 'raghav', slug: 'raghav-ivory-raw-silk-sherwani', name: 'Raghav Ivory Raw Silk Sherwani', line: 'Tone-on-tone threadwork with a tissue stole',
    description: 'Warm ivory mulberry raw silk with quiet tone-on-tone florals and antique gold accents. A champagne tissue stole and a bronze crest brooch finish it.',
    craft: 'Canvassed chest, hand-finished band collar and concealed brass buttons.',
    dept: 'Menswear', audience: ['Groom'], category: 'Sherwani', occasions: ['Wedding', 'Engagement', 'Pre-wedding shoot'],
    fabric: 'Raw silk', material: 'Mulberry raw silk, Chanderi tissue stole', colour: 'Ivory',
    images: gallery('raghav', 'Raghav Ivory Raw Silk Sherwani', 'ivory raw silk with a champagne stole', ['back', 'detail'], '50% 15%'),
    commerce: 'rent', rent: { 3: 14000, 5: 18500, 7: 22500 }, deposit: 9000, retail: 128000, sizes: ['S', 'M', 'L', 'XL'],
    includes: ['Sherwani', 'Silk churidar', 'Champagne tissue stole', 'Brooch', 'Garment cover'], isNew: true, rank: 2,
  }),
  make({
    id: 'alisha', slug: 'alisha-ivory-champagne-lehenga', name: 'Alisha Ivory Champagne Lehenga', line: 'Ivory silk, gold and pearl, made for evening',
    description: 'An ivory and champagne lehenga embroidered edge to edge in gold thread and seed pearls, with a sweeping organza dupatta. It was made for twilight ceremonies and lamplight.',
    craft: 'Dense hand embroidery on ivory silk with a pearl-edged organza dupatta.',
    dept: 'Womenswear', audience: ['Bride'], category: 'Bridal lehenga', occasions: ['Wedding', 'Reception', 'Engagement'],
    fabric: 'Silk', material: 'Silk, organza, gold thread and seed pearls', colour: 'Ivory',
    images: gallery('alisha', 'Alisha Ivory Champagne Lehenga', 'ivory silk with champagne gold embroidery', ['back', 'detail', 'scene']),
    commerce: 'rent', rent: { 3: 19500, 5: 25500, 7: 31000 }, deposit: 14000, retail: 210000, sizes: ['S', 'M', 'L'],
    includes: ['Lehenga skirt', 'Sculpted blouse', 'Organza dupatta', 'Garment box'], rank: 3,
  }),
  make({
    id: 'aria', slug: 'aria-champagne-couture-gown', name: 'Aria Champagne Couture Gown', line: 'Off-shoulder, beaded, with a long train',
    description: 'An off-shoulder reception gown in champagne satin and beaded tulle, falling into a long swept train. The boned bodice carries the weight, so your shoulders don’t.',
    craft: 'Glass micro-beads sewn by hand over tulle, on an internal corset.',
    dept: 'Womenswear', audience: ['Bride', 'Wedding Guest'], category: 'Gown', occasions: ['Reception', 'Cocktail', 'Pre-wedding shoot'],
    fabric: 'Satin', material: 'Silk satin, tulle, glass micro-beads', colour: 'Champagne',
    images: gallery('aria', 'Aria Champagne Couture Gown', 'off-shoulder champagne ball gown'),
    commerce: 'rent', rent: { 3: 16500, 5: 21500, 7: 26000 }, deposit: 11000, retail: 160000, sizes: ['XS', 'S', 'M', 'L'],
    includes: ['Gown', 'Detachable veil', 'Hanging garment cover'], isNew: true, rank: 4,
  }),
  make({
    id: 'meher', slug: 'meher-emerald-velvet-anarkali', name: 'Meher Emerald Velvet Anarkali', line: 'Twenty-four kalis of emerald velvet',
    description: 'A floor-length anarkali in deep emerald velvet with a gold-worked yoke and hem. Twenty-four panels give it a full turn on the dance floor.',
    craft: 'Gold thread and sequin borders on silk velvet, with an embroidered organza dupatta.',
    dept: 'Womenswear', audience: ['Wedding Guest'], category: 'Anarkali', occasions: ['Sangeet', 'Mehendi', 'Festive celebration'],
    fabric: 'Velvet', material: 'Silk velvet, silk churidar, organza dupatta', colour: 'Emerald',
    images: gallery('meher', 'Meher Emerald Velvet Anarkali', 'emerald velvet with gold embroidery'),
    commerce: 'both', rent: { 3: 11200, 5: 14800, 7: 17900 }, deposit: 7500, buyPrice: 68000, retail: 96000, sizes: ['XS', 'S', 'M', 'L'],
    includes: ['Anarkali', 'Silk churidar', 'Organza dupatta'], rank: 5,
  }),
  make({
    id: 'devraj', slug: 'devraj-midnight-velvet-tuxedo', name: 'Devraj Midnight Velvet Tuxedo', line: 'Velvet jacket, satin peak lapel',
    description: 'A midnight velvet dinner jacket with satin peak lapels and black tailored trousers. It is sharp enough for a reception and calm enough for an awards night.',
    craft: 'Half-canvassed jacket with hand-covered buttons.',
    dept: 'Menswear', audience: ['Groom', 'Wedding Guest'], category: 'Tuxedo', occasions: ['Reception', 'Cocktail', 'Corporate & special'],
    fabric: 'Velvet', material: 'Cotton-silk velvet, satin lapels, wool trousers', colour: 'Midnight',
    images: gallery('devraj', 'Devraj Midnight Velvet Tuxedo', 'black velvet jacket with satin lapels', ['back', 'detail'], '50% 12%'),
    commerce: 'both', rent: { 3: 9800, 5: 12900, 7: 15500 }, deposit: 7000, buyPrice: 58000, retail: 82000, sizes: ['S', 'M', 'L', 'XL'],
    includes: ['Velvet jacket', 'Trousers', 'Silk pocket square'], isNew: true, rank: 6,
  }),
  make({
    id: 'noor', slug: 'noor-champagne-banarasi-saree', name: 'Noor Champagne Banarasi Saree', line: 'Handwoven katan silk with zari buttis',
    description: 'A handwoven Banarasi in champagne gold and muted rose katan silk, with zari buttis and a worked pallu. It drapes softly in a sunlit courtyard or under chandeliers.',
    craft: 'Kadwa weave with a tasselled pallu, and a raw silk blouse in your size.',
    dept: 'Womenswear', audience: ['Wedding Guest', 'Bride'], category: 'Saree', occasions: ['Wedding', 'Engagement', 'Festive celebration', 'Corporate & special'],
    fabric: 'Silk', material: 'Katan silk with zari, raw silk blouse', colour: 'Champagne',
    images: gallery('noor', 'Noor Champagne Banarasi Saree', 'champagne gold silk with a rose blouse'),
    commerce: 'both', rent: { 3: 8500, 5: 11200, 7: 13800 }, deposit: 6000, buyPrice: 52000, retail: 74000, sizes: ['XS', 'S', 'M', 'L'],
    includes: ['Saree', 'Fitted blouse', 'Silk petticoat', 'Muslin wrap'], rank: 7,
  }),
  make({
    id: 'kavya', slug: 'kavya-rose-draped-cocktail-saree', name: 'Kavya Rose Draped Cocktail Saree', line: 'Pre-draped, with a beaded blouse and cape',
    description: 'A pre-draped saree in dusty rose satin with a pleated cape and a hand-beaded blouse. Step in, fasten and go; there are no pins to manage.',
    craft: 'Pre-stitched pleats on a hidden belt, with a crystal and bugle bead blouse.',
    dept: 'Womenswear', audience: ['Wedding Guest'], category: 'Indo-western', occasions: ['Cocktail', 'Sangeet', 'Reception'],
    fabric: 'Satin', material: 'Silk satin, hand-beaded net blouse', colour: 'Rose',
    images: gallery('kavya', 'Kavya Rose Draped Cocktail Saree', 'dusty rose satin with a beaded blouse'),
    commerce: 'both', rent: { 3: 7800, 5: 10200, 7: 12400 }, deposit: 5500, buyPrice: 42000, retail: 60000, sizes: ['XS', 'S', 'M', 'L'],
    includes: ['Pre-draped saree', 'Beaded blouse', 'Garment cover'], isNew: true, rank: 8,
  }),
  make({
    id: 'veer', slug: 'veer-burgundy-jodhpuri-set', name: 'Veer Burgundy Jodhpuri Set', line: 'Wine velvet bandhgala with a worked collar',
    description: 'A wine velvet bandhgala with a hand-beaded gold collar and embossed brass buttons. It pairs with burgundy bridal looks for the couple’s portraits.',
    craft: 'Zardozi collar and cuffs with embossed brass buttons.',
    dept: 'Menswear', audience: ['Groom', 'Wedding Guest'], category: 'Jodhpuri', occasions: ['Engagement', 'Sangeet', 'Reception', 'Corporate & special'],
    fabric: 'Velvet', material: 'Silk velvet jacket, gabardine trousers', colour: 'Burgundy',
    images: gallery('veer', 'Veer Burgundy Jodhpuri Set', 'burgundy velvet bandhgala', ['back', 'detail'], '50% 12%'),
    commerce: 'rent', rent: { 3: 10500, 5: 13800, 7: 16500 }, deposit: 7000, retail: 92000, sizes: ['S', 'M', 'L', 'XL'],
    includes: ['Jodhpuri jacket', 'Trousers', 'Ivory silk pocket square'], rank: 9,
  }),
  make({
    id: 'tara', slug: 'tara-marigold-tiered-lehenga', name: 'Tara Marigold Tiered Lehenga', line: 'Marigold silk with gota borders',
    description: 'A light tiered lehenga in marigold silk with gota-patti borders and a sheer dupatta. It is cut for sitting on the floor, eating well and dancing before noon.',
    craft: 'Gota-patti borders and hand-sewn floral buttis.',
    dept: 'Womenswear', audience: ['Bride', 'Wedding Guest'], category: 'Lehenga', occasions: ['Haldi', 'Mehendi', 'Festive celebration'],
    fabric: 'Silk', material: 'Silk, net dupatta, gota-patti', colour: 'Marigold',
    images: gallery('tara', 'Tara Marigold Tiered Lehenga', 'marigold silk with gold borders'),
    commerce: 'buy', buyPrice: 28500, retail: 34000, sizes: ['XS', 'S', 'M', 'L', 'XL'],
    includes: ['Lehenga skirt', 'Blouse', 'Net dupatta', 'Muslin cover'], isNew: true, rank: 10,
  }),
  make({
    id: 'ishaan', slug: 'ishaan-sage-kurta-bundi-set', name: 'Ishaan Sage Kurta and Bundi Set', line: 'Sage silk kurta, embroidered ivory bundi',
    description: 'A sage silk kurta with an ivory Nehru bundi embroidered in gold. It is an easy choice for daytime ceremonies, and you will wear it again next season.',
    craft: 'Resham and gold threadwork on the bundi, with a hand-finished collar.',
    dept: 'Menswear', audience: ['Groom', 'Wedding Guest'], category: 'Kurta set', occasions: ['Mehendi', 'Haldi', 'Festive celebration', 'Corporate & special'],
    fabric: 'Silk', material: 'Silk-blend kurta, embroidered cotton-silk bundi', colour: 'Sage',
    images: gallery('ishaan', 'Ishaan Sage Kurta and Bundi Set', 'sage kurta with an ivory bundi', ['back', 'detail'], '50% 12%'),
    commerce: 'buy', buyPrice: 18900, retail: 24000, sizes: ['S', 'M', 'L', 'XL'],
    includes: ['Kurta', 'Nehru bundi', 'Churidar'], isNew: true, rank: 11,
  }),
  /* ---- jewellery and accessories: complementary pieces ---- */
  make({
    id: 'rani', slug: 'rani-kundan-polki-choker', name: 'Rani Kundan Polki Choker', line: 'Kundan choker with pearl strands',
    description: 'A kundan and polki choker with three falling strands of pearls and a single emerald-tone drop.',
    craft: 'Hand-set kundan with a velvet presentation case.', dept: 'Jewellery', audience: ['Bride'], category: 'Necklace', occasions: ['Wedding', 'Reception', 'Engagement'],
    fabric: 'Kundan', material: 'Gold-plated brass, kundan polki, shell pearls', colour: 'Gold',
    images: jewel('rani', 'Rani Kundan Polki Choker', 'kundan choker with pearl strands on a velvet bust'),
    commerce: 'both', rent: { 3: 4500, 5: 5800, 7: 7200 }, deposit: 15000, buyPrice: 38000, retail: 45000, sizes: ['Free'], includes: ['Choker with pearl strands', 'Velvet case'], rank: 12,
  }),
  make({
    id: 'kalyani', slug: 'kalyani-temple-bridal-set', name: 'Kalyani Temple Bridal Set', line: 'A complete temple jewellery set',
    description: 'A full South Indian temple set: long haram, choker, jhumkas and a vanki armlet in a carved wooden case.',
    craft: 'Temple motifs with ruby and emerald-tone stones.', dept: 'Jewellery', audience: ['Bride'], category: 'Bridal set', occasions: ['Wedding'],
    fabric: 'Temple work', material: 'Gold-plated silver alloy, ruby and emerald-tone stones', colour: 'Gold',
    images: jewel('kalyani', 'Kalyani Temple Bridal Set', 'temple jewellery set in a carved wooden case'),
    commerce: 'rent', rent: { 3: 9500, 5: 12400, 7: 15200 }, deposit: 35000, retail: 120000, sizes: ['Free'], includes: ['Long haram', 'Choker', 'Jhumkas', 'Vanki armlet', 'Carved case'], rank: 13,
  }),
  make({
    id: 'meenakshi', slug: 'meenakshi-temple-jhumkas', name: 'Meenakshi Temple Jhumkas', line: 'Bell jhumkas with pearl drops',
    description: 'Bell-shaped temple jhumkas with ruby-tone stones and swinging pearl drops.',
    craft: 'Hand-finished temple motifs.', dept: 'Jewellery', audience: ['Bride', 'Wedding Guest'], category: 'Earrings', occasions: ['Wedding', 'Mehendi', 'Sangeet', 'Engagement', 'Festive celebration'],
    fabric: 'Temple work', material: 'Gold-plated silver alloy, shell pearls', colour: 'Gold',
    images: jewel('meenakshi', 'Meenakshi Temple Jhumkas', 'a pair of gold jhumkas with ruby-tone stones'),
    commerce: 'buy', buyPrice: 6800, retail: 8200, sizes: ['Free'], includes: ['Pair of jhumkas', 'Pouch'], rank: 14,
  }),
  make({
    id: 'gulnaar', slug: 'gulnaar-meenakari-bangle-stack', name: 'Gulnaar Meenakari Bangle Stack', line: 'Red enamel with pearl borders',
    description: 'A stack of kundan bangles with red meenakari enamel and pearl borders.',
    craft: 'Meenakari enamel on the inside as well as the outside.', dept: 'Jewellery', audience: ['Bride', 'Wedding Guest'], category: 'Bangles', occasions: ['Wedding', 'Mehendi', 'Sangeet', 'Haldi'],
    fabric: 'Meenakari', material: 'Gold-plated brass, enamel, kundan, shell pearls', colour: 'Gold',
    images: jewel('gulnaar', 'Gulnaar Meenakari Bangle Stack', 'stack of gold bangles with red enamel'),
    commerce: 'both', rent: { 3: 2200, 5: 2900, 7: 3500 }, deposit: 6000, buyPrice: 14500, retail: 17500, sizes: ['Free'], includes: ['Bangle set', 'Bangle box'], rank: 15,
  }),
  make({
    id: 'tikka', slug: 'noor-polki-maang-tikka', name: 'Noor Polki Maang Tikka', line: 'Round polki with an emerald-tone drop',
    description: 'A round polki maang tikka with a single emerald-tone drop on a fine pearl chain.',
    craft: 'Hand-set polki on a pearl chain.', dept: 'Jewellery', audience: ['Bride'], category: 'Maang tikka', occasions: ['Wedding', 'Engagement'],
    fabric: 'Polki', material: 'Gold-plated brass, polki, shell pearls', colour: 'Gold',
    images: jewel('tikka', 'Noor Polki Maang Tikka', 'polki maang tikka on ivory silk'),
    commerce: 'both', rent: { 3: 1500, 5: 1900, 7: 2400 }, deposit: 4000, buyPrice: 8900, retail: 10800, sizes: ['Free'], includes: ['Maang tikka', 'Velvet pouch'], rank: 16,
  }),
  make({
    id: 'mayil', slug: 'mayil-temple-pendant-necklace', name: 'Mayil Temple Pendant Necklace', line: 'A peacock pendant on pearl strands',
    description: 'A temple choker with a peacock pendant and two long strands of pearls.',
    craft: 'Peacock pendant with ruby and emerald-tone stones.', dept: 'Jewellery', audience: ['Bride', 'Wedding Guest'], category: 'Necklace', occasions: ['Wedding', 'Reception', 'Festive celebration'],
    fabric: 'Temple work', material: 'Gold-plated silver alloy, shell pearls', colour: 'Gold',
    images: jewel('mayil', 'Mayil Temple Pendant Necklace', 'peacock pendant necklace on burgundy velvet'),
    commerce: 'both', rent: { 3: 2800, 5: 3600, 7: 4400 }, deposit: 9000, buyPrice: 21500, retail: 26000, sizes: ['Free'], includes: ['Choker with pendant', 'Pearl strands', 'Velvet case'], rank: 17,
  }),
  make({
    id: 'thilaka', slug: 'thilaka-nethi-chutti', name: 'Thilaka Nethi Chutti', line: 'Head ornament with sun and moon',
    description: 'A traditional nethi chutti with surya and chandra side ornaments, for South Indian brides.',
    craft: 'Temple work with ruby-tone stones.', dept: 'Jewellery', audience: ['Bride'], category: 'Nethi chutti', occasions: ['Wedding'],
    fabric: 'Temple work', material: 'Gold-plated silver alloy, shell pearls', colour: 'Gold',
    images: jewel('thilaka', 'Thilaka Nethi Chutti', 'head ornament displayed on an ivory bust'),
    commerce: 'rent', rent: { 3: 1800, 5: 2300, 7: 2900 }, deposit: 5000, retail: 14000, sizes: ['Free'], includes: ['Nethi chutti', 'Surya and chandra', 'Velvet case'], rank: 18,
  }),
  make({
    id: 'taara', slug: 'taara-polki-cocktail-ring', name: 'Taara Polki Cocktail Ring', line: 'A pearl and polki flower',
    description: 'An adjustable cocktail ring with a ruby-tone centre, polki petals and a ring of pearls.',
    craft: 'Adjustable band.', dept: 'Jewellery', audience: ['Wedding Guest'], category: 'Ring', occasions: ['Cocktail', 'Sangeet', 'Reception'],
    fabric: 'Polki', material: 'Gold-plated brass, polki, shell pearls', colour: 'Gold',
    images: jewel('taara', 'Taara Polki Cocktail Ring', 'polki flower ring on carved stone'),
    commerce: 'buy', buyPrice: 4200, retail: 5200, sizes: ['Free'], includes: ['Ring', 'Velvet pouch'], rank: 19,
  }),
  make({
    id: 'zehra', slug: 'zehra-zardozi-box-clutch', name: 'Zehra Zardozi Box Clutch', line: 'Champagne silk and burgundy velvet',
    description: 'A structured box clutch with dense zardozi on champagne silk and burgundy velvet on the reverse.',
    craft: 'Hand-embroidered panel on a metal frame.', dept: 'Jewellery', audience: ['Bride', 'Wedding Guest'], category: 'Clutch', occasions: ['Reception', 'Cocktail', 'Wedding', 'Corporate & special'],
    fabric: 'Velvet', material: 'Silk, velvet, zardozi embroidery', colour: 'Burgundy',
    images: jewel('zehra', 'Zehra Zardozi Box Clutch', 'burgundy velvet and gold embroidered clutch'),
    commerce: 'buy', buyPrice: 5400, retail: 6500, sizes: ['Free'], includes: ['Clutch', 'Chain strap', 'Dust bag'], rank: 20,
  }),
  make({
    id: 'laila', slug: 'laila-velvet-potli', name: 'Laila Velvet Potli', line: 'Burgundy velvet with a pearl handle',
    description: 'A burgundy velvet potli with a zardozi flower, gold tassels and a pearl handle.',
    craft: 'Zardozi flower worked by hand.', dept: 'Jewellery', audience: ['Bride', 'Wedding Guest'], category: 'Potli', occasions: ['Wedding', 'Mehendi', 'Haldi', 'Sangeet', 'Festive celebration'],
    fabric: 'Velvet', material: 'Velvet, zardozi embroidery, shell pearls', colour: 'Burgundy',
    images: jewel('laila', 'Laila Velvet Potli', 'burgundy velvet potli with gold tassels'),
    commerce: 'buy', buyPrice: 2900, retail: 3600, sizes: ['Free'], includes: ['Potli', 'Dust bag'], rank: 21,
  }),
]

/** Rental garment units per size. */
export const UNIT_PLAN: Record<string, SizeCount> = {
  zohra: { XS: 1, S: 1, M: 2, L: 1 }, raghav: { S: 1, M: 4, L: 4, XL: 2 }, alisha: { S: 1, M: 1, L: 1 }, aria: { XS: 1, S: 1, M: 1, L: 1 },
  meher: { XS: 1, S: 3, M: 3, L: 1 }, devraj: { S: 1, M: 2, L: 2, XL: 1 }, noor: { XS: 1, S: 3, M: 3, L: 2 }, kavya: { XS: 1, S: 1, M: 2, L: 1 },
  veer: { S: 1, M: 2, L: 2, XL: 1 }, rani: { Free: 2 }, kalyani: { Free: 1 }, gulnaar: { Free: 2 }, tikka: { Free: 2 }, mayil: { Free: 2 }, thilaka: { Free: 3 },
}
/** Purchase stock per size. These are demo quantities. */
export const STOCK_PLAN: Record<string, SizeCount> = {
  zohra: { XS: 0, S: 1, M: 3, L: 1 }, meher: { XS: 1, S: 1, M: 0, L: 1 }, devraj: { S: 2, M: 2, L: 0, XL: 1 }, noor: { XS: 1, S: 2, M: 2, L: 1 },
  kavya: { XS: 1, S: 2, M: 2, L: 0 }, tara: { XS: 2, S: 4, M: 5, L: 3, XL: 0 }, ishaan: { S: 3, M: 6, L: 5, XL: 2 },
  rani: { Free: 2 }, meenakshi: { Free: 6 }, gulnaar: { Free: 4 }, tikka: { Free: 3 }, mayil: { Free: 2 }, taara: { Free: 5 }, zehra: { Free: 8 }, laila: { Free: 9 },
}

export const DEFAULT_CONFIG: Config = {
  durations: [3, 5, 7], prepBuffer: 2, cleaningBuffer: 3, holdMinutes: 10,
  ateliers: [
    { id: 'chennai', name: 'Chennai Atelier', area: 'Thiruvanmiyur, Chennai', hours: '11 am to 7 pm, closed Tuesdays' },
    { id: 'bengaluru', name: 'Bengaluru Fitting Studio', area: 'Indiranagar, Bengaluru', hours: '11 am to 7 pm, closed Tuesdays' },
  ],
  zones: [
    { prefix: '600', city: 'Chennai', rent: true, buy: true, days: 1 }, { prefix: '603', city: 'Chengalpattu', rent: true, buy: true, days: 2 },
    { prefix: '641', city: 'Coimbatore', rent: true, buy: true, days: 2 }, { prefix: '625', city: 'Madurai', rent: true, buy: true, days: 2 },
    { prefix: '560', city: 'Bengaluru', rent: true, buy: true, days: 2 }, { prefix: '500', city: 'Hyderabad', rent: true, buy: true, days: 2 },
    { prefix: '400', city: 'Mumbai', rent: true, buy: true, days: 3 }, { prefix: '682', city: 'Kochi', rent: true, buy: true, days: 2 },
    { prefix: '110', city: 'New Delhi', rent: false, buy: true, days: 4 }, { prefix: '302', city: 'Jaipur', rent: false, buy: true, days: 4 },
    { prefix: '700', city: 'Kolkata', rent: false, buy: true, days: 5 },
  ],
  rentDelivery: 0, buyDelivery: 0, expressDelivery: 950,
  alterations: [
    { id: 'hem', label: 'Hem length', price: 750, days: 1, forModes: ['rent', 'buy'] },
    { id: 'waist', label: 'Waist adjustment', price: 900, days: 1, forModes: ['rent', 'buy'] },
    { id: 'blouse', label: 'Blouse fit', price: 1100, days: 2, forModes: ['rent', 'buy'] },
    { id: 'sleeve', label: 'Sleeve length', price: 850, days: 1, forModes: ['rent', 'buy'] },
    { id: 'custom', label: 'Custom fit to measurements', price: 3500, days: 4, forModes: ['rent', 'buy'] },
  ],
  taxRate: 18, taxMode: 'inclusive', purchaseDiscountPct: 0, returnDays: 7, exchangeAllowed: true, alteredReturnable: false, cancelDays: 10,
  lateFeePerDay: 2500, b2bBulkPct: 12, autoClock: true,
}
