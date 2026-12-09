import type { AddOnGroup, Category, MenuData, MenuItem } from '@/types';

// Warm stoneware blur placeholder (base64 SVG) for fast 4G perceived loading
const WARM_BLUR_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjZThlMWRhIi8+PC9zdmc+';

const ACCOMPANIMENT_CHUTNEY_GROUP: AddOnGroup = {
  id: 'grp-chutney',
  name: 'Extra accompaniments',
  required: false,
  minSelect: 0,
  maxSelect: 2,
  addOns: [
    {
      id: 'ao-mint',
      name: 'House mint chutney',
      pricePaise: 3500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/paneer-tikka.jpg',
    },
    {
      id: 'ao-laccha',
      name: 'Pickled laccha onion',
      pricePaise: 2500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/paneer-tikka.jpg',
    },
  ],
};

const ACCOMPANIMENT_STARTERS_GROUP: AddOnGroup = {
  id: 'grp-add-starters',
  name: 'Add Starters',
  required: false,
  minSelect: 0,
  maxSelect: 3,
  addOns: [
    {
      id: 'ao-add-paneer-tikka',
      name: 'Charcoal Paneer Tikka',
      pricePaise: 34500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/paneer-tikka.jpg',
      linkedMenuItemId: 'item-paneer-tikka',
    },
    {
      id: 'ao-add-galouti',
      name: 'Lucknowi Mutton Galouti',
      pricePaise: 46500,
      dietaryType: 'non_veg',
      imageUrl: '/images/dishes/galouti-kebab.jpg',
      linkedMenuItemId: 'item-galouti-kebab',
    },
    {
      id: 'ao-add-ghee-chicken',
      name: 'Ghee Roast Chicken Bites',
      pricePaise: 39500,
      dietaryType: 'non_veg',
      imageUrl: '/images/dishes/galouti-kebab.jpg',
      linkedMenuItemId: 'item-gunpowder-chicken',
    },
  ],
};

const ACCOMPANIMENT_CURRIES_GROUP: AddOnGroup = {
  id: 'grp-add-curries',
  name: 'Add Main Course',
  required: false,
  minSelect: 0,
  maxSelect: 3,
  addOns: [
    {
      id: 'ao-add-dal-makhani',
      name: '24-Hour Copper Dal Makhani',
      pricePaise: 36500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/dal-makhani.jpg',
      linkedMenuItemId: 'item-dal-makhani',
    },
    {
      id: 'ao-add-paneer-lababdar',
      name: 'Paneer Lababdar',
      pricePaise: 38500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/butter-chicken.jpg',
      linkedMenuItemId: 'item-paneer-lababdar',
    },
    {
      id: 'ao-add-butter-chicken',
      name: 'Old Delhi Butter Chicken',
      pricePaise: 48500,
      dietaryType: 'non_veg',
      imageUrl: '/images/dishes/butter-chicken.jpg',
      linkedMenuItemId: 'item-butter-chicken',
    },
    {
      id: 'ao-add-laal-maas',
      name: 'Rajasthani Laal Maas',
      pricePaise: 56500,
      dietaryType: 'non_veg',
      imageUrl: '/images/dishes/butter-chicken.jpg',
      linkedMenuItemId: 'item-laal-maas',
    },
  ],
};

const ACCOMPANIMENT_BREADS_GROUP: AddOnGroup = {
  id: 'grp-add-breads',
  name: 'Add Breads & Rice',
  required: false,
  minSelect: 0,
  maxSelect: 3,
  addOns: [
    {
      id: 'ao-add-roti',
      name: 'Khameeri Tandoori Roti',
      pricePaise: 5500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/garlic-naan.jpg',
      linkedMenuItemId: 'item-tandoori-roti',
    },
    {
      id: 'ao-add-naan',
      name: 'Roasted Garlic & Coriander Naan',
      pricePaise: 9500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/garlic-naan.jpg',
      linkedMenuItemId: 'item-garlic-naan',
    },
    {
      id: 'ao-add-paratha',
      name: 'Flaky Lachha Paratha',
      pricePaise: 8500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/garlic-naan.jpg',
      linkedMenuItemId: 'item-lachha-paratha',
    },
    {
      id: 'ao-add-jeera',
      name: 'Steamed Jeera Rice',
      pricePaise: 14500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/butter-chicken.jpg',
    },
  ],
};

const ACCOMPANIMENT_DRINKS_GROUP: AddOnGroup = {
  id: 'grp-add-drinks',
  name: 'Add Drinks',
  required: false,
  minSelect: 0,
  maxSelect: 2,
  addOns: [
    {
      id: 'ao-add-shikanji',
      name: 'Fresh Mint Nimbu Shikanji',
      pricePaise: 12500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/mint-shikanji.jpg',
      linkedMenuItemId: 'item-mint-shikanji',
    },
    {
      id: 'ao-add-kokum',
      name: 'Smoked Kokum & Lime Soda',
      pricePaise: 14500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/kokum-fizz.jpg',
      linkedMenuItemId: 'item-kokum-fizz',
    },
    {
      id: 'ao-add-lassi',
      name: 'Alphonso Mango Lassi',
      pricePaise: 16500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/mango-lassi.jpg',
      linkedMenuItemId: 'item-mango-lassi',
    },
    {
      id: 'ao-add-chai',
      name: 'Kulhad Masala Chai',
      pricePaise: 9500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/masala-chai.jpg',
      linkedMenuItemId: 'item-masala-chai',
    },
  ],
};

const ACCOMPANIMENT_DESSERT_GROUP: AddOnGroup = {
  id: 'grp-add-dessert',
  name: 'Add Dessert',
  required: false,
  minSelect: 0,
  maxSelect: 2,
  addOns: [
    {
      id: 'ao-add-jamun',
      name: 'Warm Saffron Gulab Jamun',
      pricePaise: 18500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/gulab-jamun.jpg',
      linkedMenuItemId: 'item-gulab-jamun',
    },
    {
      id: 'ao-add-rasmalai',
      name: 'Rose & Pistachio Rasmalai',
      pricePaise: 21500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/rasmalai.jpg',
      linkedMenuItemId: 'item-rasmalai',
    },
    {
      id: 'ao-add-kulfi',
      name: 'Matka Malai Kulfi',
      pricePaise: 19500,
      dietaryType: 'veg',
      imageUrl: '/images/dishes/kulfi.jpg',
      linkedMenuItemId: 'item-kulfi-falooda',
    },
  ],
};

export const MOCK_CATEGORIES: Category[] = [
  { id: 'cat-starters', name: 'Starters', sortOrder: 1 },
  { id: 'cat-mains', name: 'Main Course', sortOrder: 2 },
  { id: 'cat-breads', name: 'Breads', sortOrder: 3 },
  { id: 'cat-desserts', name: 'Desserts', sortOrder: 4 },
  { id: 'cat-beverages', name: 'Beverages', sortOrder: 5 },
];

export const MOCK_MENU_ITEMS: MenuItem[] = [
  // Starters (4 items)
  {
    id: 'item-paneer-tikka',
    categoryId: 'cat-starters',
    name: 'Charcoal Paneer Tikka',
    description:
      'Cottage cheese marinated in hung curd, Kashmiri chilli and ajwain, blistered over charcoal with mint chutney.',
    pricePaise: 34500,
    imageUrl: '/images/dishes/paneer-tikka.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    spiceLevel: 'medium',
    isBestseller: true,
    suggestedPairIds: ['item-kokum-fizz', 'item-masala-chai'],
    variants: [
      { id: 'var-paneer-reg', name: 'Regular (6 pcs)', pricePaise: 34500, isDefault: true },
      { id: 'var-paneer-lg', name: 'Sharing (10 pcs)', pricePaise: 52000 },
    ],
    addOnGroups: [
      ACCOMPANIMENT_CHUTNEY_GROUP,
      ACCOMPANIMENT_CURRIES_GROUP,
      ACCOMPANIMENT_BREADS_GROUP,
      ACCOMPANIMENT_DRINKS_GROUP,
    ],
  },
  {
    id: 'item-galouti-kebab',
    categoryId: 'cat-starters',
    name: 'Lucknowi Mutton Galouti',
    description:
      'Melt-in-mouth minced lamb patties scented with rose water and potli masala, served on mini ulta-tawa parathas.',
    pricePaise: 46500,
    imageUrl: '/images/dishes/galouti-kebab.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'non_veg',
    spiceLevel: 'medium',
    isChefsSpecial: true,
    addOnGroups: [
      ACCOMPANIMENT_CHUTNEY_GROUP,
      ACCOMPANIMENT_CURRIES_GROUP,
      ACCOMPANIMENT_BREADS_GROUP,
      ACCOMPANIMENT_DRINKS_GROUP,
    ],
  },
  {
    id: 'item-lotus-stem',
    categoryId: 'cat-starters',
    name: 'Crisp Honey Chilli Lotus Stem',
    description:
      'Thinly sliced kamal kakdi tossed with toasted sesame, spring onion and red chilli glaze.',
    pricePaise: 29500,
    imageUrl: '/images/dishes/paneer-tikka.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    spiceLevel: 'hot',
    addOnGroups: [ACCOMPANIMENT_CURRIES_GROUP, ACCOMPANIMENT_DRINKS_GROUP],
  },
  {
    id: 'item-gunpowder-chicken',
    categoryId: 'cat-starters',
    name: 'Ghee Roast Chicken Bites',
    description:
      'Boneless morsels seared in clarified butter with Byadagi chilli, curry leaves and roasted garlic.',
    pricePaise: 39500,
    imageUrl: '/images/dishes/galouti-kebab.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'non_veg',
    spiceLevel: 'hot',
    isBestseller: true,
    addOnGroups: [
      ACCOMPANIMENT_CHUTNEY_GROUP,
      ACCOMPANIMENT_CURRIES_GROUP,
      ACCOMPANIMENT_BREADS_GROUP,
      ACCOMPANIMENT_DRINKS_GROUP,
    ],
  },

  // Main Course (6 items)
  {
    id: 'item-butter-chicken',
    categoryId: 'cat-mains',
    name: 'Old Delhi Butter Chicken',
    description:
      'Tandoor-roasted chicken tikka simmered in a velvety San Marzano tomato, butter and kasuri methi gravy.',
    pricePaise: 48500,
    imageUrl: '/images/dishes/butter-chicken.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'non_veg',
    spiceLevel: 'mild',
    isBestseller: true,
    suggestedPairIds: ['item-garlic-naan', 'item-lachha-paratha'],
    variants: [
      { id: 'var-bc-half', name: 'Half portion', pricePaise: 48500, isDefault: true },
      { id: 'var-bc-full', name: 'Full portion', pricePaise: 74500 },
    ],
    addOnGroups: [
      {
        id: 'grp-bc-spice',
        name: 'Spice preference',
        required: true,
        minSelect: 1,
        maxSelect: 1,
        addOns: [
          { id: 'ao-bc-mild', name: 'Classic mild', pricePaise: 0 },
          { id: 'ao-bc-med', name: 'Delhi medium', pricePaise: 0 },
        ],
      },
      {
        id: 'grp-bc-extra',
        name: 'Extra richness',
        required: false,
        minSelect: 0,
        maxSelect: 1,
        addOns: [
          { id: 'ao-bc-butter', name: 'Extra white butter', pricePaise: 4500, dietaryType: 'veg' },
        ],
      },
      ACCOMPANIMENT_BREADS_GROUP,
      ACCOMPANIMENT_STARTERS_GROUP,
      ACCOMPANIMENT_DRINKS_GROUP,
      ACCOMPANIMENT_DESSERT_GROUP,
    ],
  },
  {
    id: 'item-dal-makhani',
    categoryId: 'cat-mains',
    name: '24-Hour Copper Dal Makhani',
    description:
      'Whole black urad lentils slow-simmered overnight over dying embers with ginger, tomato puree and cream.',
    pricePaise: 36500,
    imageUrl: '/images/dishes/dal-makhani.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    spiceLevel: 'mild',
    isBestseller: true,
    isChefsSpecial: true,
    suggestedPairIds: ['item-lachha-paratha', 'item-tandoori-roti'],
    addOnGroups: [
      ACCOMPANIMENT_BREADS_GROUP,
      ACCOMPANIMENT_STARTERS_GROUP,
      ACCOMPANIMENT_DRINKS_GROUP,
      ACCOMPANIMENT_DESSERT_GROUP,
    ],
  },
  {
    id: 'item-laal-maas',
    categoryId: 'cat-mains',
    name: 'Rajasthani Laal Maas',
    description:
      'Slow-braised bone-in mutton curry with Mathania red chillies, smoked cloves and yoghurt.',
    pricePaise: 56500,
    imageUrl: '/images/dishes/butter-chicken.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'non_veg',
    spiceLevel: 'hot',
    isChefsSpecial: true,
    suggestedPairIds: ['item-tandoori-roti', 'item-garlic-naan'],
    addOnGroups: [
      ACCOMPANIMENT_BREADS_GROUP,
      ACCOMPANIMENT_STARTERS_GROUP,
      ACCOMPANIMENT_DRINKS_GROUP,
      ACCOMPANIMENT_DESSERT_GROUP,
    ],
  },
  {
    id: 'item-paneer-lababdar',
    categoryId: 'cat-mains',
    name: 'Paneer Lababdar',
    description:
      'Soft malai paneer cubes folded into a rich onion-tomato-cashew gravy finished with grated paneer and cardamom.',
    pricePaise: 38500,
    imageUrl: '/images/dishes/butter-chicken.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    spiceLevel: 'mild',
    suggestedPairIds: ['item-tandoori-roti', 'item-garlic-naan'],
    addOnGroups: [
      ACCOMPANIMENT_BREADS_GROUP,
      ACCOMPANIMENT_STARTERS_GROUP,
      ACCOMPANIMENT_DRINKS_GROUP,
      ACCOMPANIMENT_DESSERT_GROUP,
    ],
  },
  {
    id: 'item-awadhi-biryani',
    categoryId: 'cat-mains',
    name: 'Awadhi Dum Chicken Biryani',
    description:
      'Aged basmati rice layered with saffron-infused chicken, caramelised onions and mint, sealed in dough.',
    pricePaise: 44500,
    imageUrl: '/images/dishes/biryani.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'non_veg',
    spiceLevel: 'medium',
    addOnGroups: [
      {
        id: 'grp-biryani-side',
        name: 'Serve with',
        required: true,
        minSelect: 1,
        maxSelect: 1,
        addOns: [
          { id: 'ao-burani-raita', name: 'Burani garlic raita', pricePaise: 0, dietaryType: 'veg' },
          { id: 'ao-mirchi-salan', name: 'Mirchi ka salan', pricePaise: 0, dietaryType: 'veg' },
        ],
      },
      ACCOMPANIMENT_DRINKS_GROUP,
      ACCOMPANIMENT_DESSERT_GROUP,
    ],
  },
  {
    id: 'item-malabar-prawn',
    categoryId: 'cat-mains',
    name: 'Malabar Prawn Moilee',
    description:
      'Wild tiger prawns gently poached in first-press coconut milk, turmeric, ginger and curry leaves.',
    pricePaise: 59500,
    imageUrl: '/images/dishes/butter-chicken.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'non_veg',
    spiceLevel: 'mild',
    isSoldOut: true,
  },

  // Breads (4 items)
  {
    id: 'item-garlic-naan',
    categoryId: 'cat-breads',
    name: 'Roasted Garlic & Coriander Naan',
    description:
      'Hand-stretched leavened flatbread baked in the clay tandoor, brushed with cultured ghee.',
    pricePaise: 9500,
    imageUrl: '/images/dishes/garlic-naan.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    isBestseller: true,
    variants: [
      { id: 'var-naan-1', name: 'Single', pricePaise: 9500, isDefault: true },
      { id: 'var-naan-basket', name: 'Basket of 3', pricePaise: 26500 },
    ],
    addOnGroups: [
      ACCOMPANIMENT_CHUTNEY_GROUP,
      ACCOMPANIMENT_CURRIES_GROUP,
      ACCOMPANIMENT_STARTERS_GROUP,
      ACCOMPANIMENT_DRINKS_GROUP,
      ACCOMPANIMENT_DESSERT_GROUP,
    ],
  },
  {
    id: 'item-lachha-paratha',
    categoryId: 'cat-breads',
    name: 'Flaky Lachha Paratha',
    description:
      'Multi-layered whole wheat flatbread crisped with ghee and sea salt.',
    pricePaise: 8500,
    imageUrl: '/images/dishes/garlic-naan.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    addOnGroups: [
      ACCOMPANIMENT_CHUTNEY_GROUP,
      ACCOMPANIMENT_CURRIES_GROUP,
      ACCOMPANIMENT_STARTERS_GROUP,
      ACCOMPANIMENT_DRINKS_GROUP,
      ACCOMPANIMENT_DESSERT_GROUP,
    ],
  },
  {
    id: 'item-tandoori-roti',
    categoryId: 'cat-breads',
    name: 'Khameeri Tandoori Roti',
    description:
      'Whole wheat sourdough roti blistered on the tandoor wall, served crisp or buttered.',
    pricePaise: 5500,
    imageUrl: '/images/dishes/garlic-naan.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    addOnGroups: [
      {
        id: 'grp-roti-finish',
        name: 'Finish',
        required: true,
        minSelect: 1,
        maxSelect: 1,
        addOns: [
          { id: 'ao-roti-plain', name: 'Plain (no butter)', pricePaise: 0, dietaryType: 'veg' },
          { id: 'ao-roti-ghee', name: 'Brushed with A2 ghee', pricePaise: 1500, dietaryType: 'veg' },
        ],
      },
      ACCOMPANIMENT_CHUTNEY_GROUP,
      ACCOMPANIMENT_CURRIES_GROUP,
      ACCOMPANIMENT_STARTERS_GROUP,
      ACCOMPANIMENT_DRINKS_GROUP,
      ACCOMPANIMENT_DESSERT_GROUP,
    ],
  },
  {
    id: 'item-truffle-kulcha',
    categoryId: 'cat-breads',
    name: 'Aged Cheddar & Chilli Kulcha',
    description:
      'Stuffed Amritsari kulcha with sharp cheddar, green chilli and crushed coriander seeds.',
    pricePaise: 14500,
    imageUrl: '/images/dishes/garlic-naan.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    spiceLevel: 'medium',
    isChefsSpecial: true,
    addOnGroups: [
      ACCOMPANIMENT_CHUTNEY_GROUP,
      ACCOMPANIMENT_CURRIES_GROUP,
      ACCOMPANIMENT_STARTERS_GROUP,
      ACCOMPANIMENT_DRINKS_GROUP,
      ACCOMPANIMENT_DESSERT_GROUP,
    ],
  },

  // Desserts (5 items)
  {
    id: 'item-gulab-jamun',
    categoryId: 'cat-desserts',
    name: 'Warm Saffron Gulab Jamun',
    description:
      'Khoya dumplings poached in green cardamom and Pampore saffron syrup, topped with toasted pistachios.',
    pricePaise: 18500,
    imageUrl: '/images/dishes/gulab-jamun.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    isBestseller: true,
    suggestedPairIds: ['item-masala-chai'],
    addOnGroups: [
      {
        id: 'grp-gj-top',
        name: 'Optional pairing',
        required: false,
        minSelect: 0,
        maxSelect: 1,
        addOns: [
          {
            id: 'ao-vanilla-scoop',
            name: 'Madagascar vanilla bean scoop',
            pricePaise: 7500,
            dietaryType: 'veg',
            imageUrl: '/images/dishes/kulfi.jpg',
          },
        ],
      },
      ACCOMPANIMENT_DRINKS_GROUP,
    ],
  },
  {
    id: 'item-rasmalai',
    categoryId: 'cat-desserts',
    name: 'Rose & Pistachio Rasmalai',
    description:
      'Chilled house-made chhena discs steeped in reduced saffron milk with dried rose petals.',
    pricePaise: 21500,
    imageUrl: '/images/dishes/rasmalai.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    isBestseller: true,
    addOnGroups: [ACCOMPANIMENT_DRINKS_GROUP],
  },
  {
    id: 'item-kulfi-falooda',
    categoryId: 'cat-desserts',
    name: 'Matka Malai Kulfi',
    description:
      'Slow-reduced milk kulfi set in an earthen pot with roasted almonds and basil seeds.',
    pricePaise: 19500,
    imageUrl: '/images/dishes/kulfi.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    isChefsSpecial: true,
    addOnGroups: [ACCOMPANIMENT_DRINKS_GROUP],
  },
  {
    id: 'item-shahi-tukda',
    categoryId: 'cat-desserts',
    name: 'Shahi Tukda with Saffron Rabri',
    description:
      'Crisp ghee-toasted brioche soaked in cardamom syrup, layered with thickened saffron rabri and pistachios.',
    pricePaise: 22500,
    imageUrl: '/images/dishes/gulab-jamun.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    isChefsSpecial: true,
    addOnGroups: [ACCOMPANIMENT_DRINKS_GROUP],
  },
  {
    id: 'item-kesar-falooda',
    categoryId: 'cat-desserts',
    name: 'Kesar Pista Kulfi Falooda',
    description:
      'Chilled malai kulfi ribbons, vermicelli, sabja seeds and rose syrup finished with roasted nuts.',
    pricePaise: 23500,
    imageUrl: '/images/dishes/rasmalai.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    addOnGroups: [ACCOMPANIMENT_DRINKS_GROUP],
  },

  // Beverages (6 items)
  {
    id: 'item-masala-chai',
    categoryId: 'cat-beverages',
    name: 'Kulhad Masala Chai',
    description:
      'Assam CTC brewed with crushed green cardamom, fresh ginger and whole milk, served in a fired clay cup.',
    pricePaise: 9500,
    imageUrl: '/images/dishes/masala-chai.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    isBestseller: true,
    addOnGroups: [
      {
        id: 'grp-chai-sugar',
        name: 'Sweetness',
        required: true,
        minSelect: 1,
        maxSelect: 1,
        addOns: [
          { id: 'ao-chai-reg', name: 'Regular sugar', pricePaise: 0 },
          { id: 'ao-chai-less', name: 'Less sugar', pricePaise: 0 },
          { id: 'ao-chai-jaggery', name: 'Organic jaggery', pricePaise: 2000 },
        ],
      },
      ACCOMPANIMENT_DESSERT_GROUP,
    ],
  },
  {
    id: 'item-mint-shikanji',
    categoryId: 'cat-beverages',
    name: 'Fresh Mint Nimbu Shikanji',
    description:
      'Freshly squeezed Gondhoraj lime, crushed garden mint, roasted jeera and kala namak over ice.',
    pricePaise: 12500,
    imageUrl: '/images/dishes/mint-shikanji.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    isBestseller: true,
    addOnGroups: [ACCOMPANIMENT_DESSERT_GROUP],
  },
  {
    id: 'item-kokum-fizz',
    categoryId: 'cat-beverages',
    name: 'Smoked Kokum & Lime Soda',
    description:
      'Konkan kokum reduction, roasted cumin, black salt and sparkling water over crushed ice.',
    pricePaise: 14500,
    imageUrl: '/images/dishes/kokum-fizz.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    isChefsSpecial: true,
    addOnGroups: [ACCOMPANIMENT_DESSERT_GROUP],
  },
  {
    id: 'item-mango-lassi',
    categoryId: 'cat-beverages',
    name: 'Alphonso Mango Lassi',
    description:
      'Ratnagiri Alphonso pulp churned with thick dahi and a pinch of nutmeg.',
    pricePaise: 16500,
    imageUrl: '/images/dishes/mango-lassi.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    addOnGroups: [ACCOMPANIMENT_DESSERT_GROUP],
  },
  {
    id: 'item-rose-lassi',
    categoryId: 'cat-beverages',
    name: 'Rose & Cardamom Sweet Lassi',
    description:
      'Hand-churned farm dahi sweetened with Kannauj rose water and green cardamom.',
    pricePaise: 14500,
    imageUrl: '/images/dishes/mango-lassi.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    addOnGroups: [ACCOMPANIMENT_DESSERT_GROUP],
  },
  {
    id: 'item-filter-kaapi',
    categoryId: 'cat-beverages',
    name: 'South Indian Filter Kaapi',
    description:
      'Chikmagalur peaberry decoction frothed with farm milk in a brass davara tumbler.',
    pricePaise: 11500,
    imageUrl: '/images/dishes/masala-chai.jpg',
    blurDataUrl: WARM_BLUR_DATA_URL,
    dietaryType: 'veg',
    addOnGroups: [ACCOMPANIMENT_DESSERT_GROUP],
  },
];

export const MOCK_MENU_DATA: MenuData = {
  categories: MOCK_CATEGORIES,
  items: MOCK_MENU_ITEMS,
};
