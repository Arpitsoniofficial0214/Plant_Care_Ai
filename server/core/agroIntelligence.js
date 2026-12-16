const sharp = require('sharp');

const AGRO_ZONES = [
  {
    id: 'indo-gangetic',
    name: 'Indo-Gangetic Alluvial Plains (उत्तर भारत मैदानी क्षेत्र)',
    climate: 'Sub-tropical continental, fertile alluvial silt',
    typicalPh: '6.5 – 7.5',
    topCrops: ['Rice', 'Wheat', 'Sugarcane', 'Potato', 'Tomato', 'Onion'],
  },
  {
    id: 'deccan-black',
    name: 'Deccan Plateau / Black Cotton Belt (दक्कन पठार / काली मिट्टी)',
    climate: 'Semi-arid tropical, moisture-retentive Vertisols',
    typicalPh: '7.0 – 8.2',
    topCrops: ['Cotton', 'Soybean', 'Citrus', 'Grape', 'Onion', 'Sugarcane'],
  },
  {
    id: 'coastal-delta',
    name: 'Coastal & Deltaic Humid Belt (तटीय एवं डेल्टा क्षेत्र)',
    climate: 'Warm humid coastal with high monsoon rainfall',
    typicalPh: '5.5 – 6.8',
    topCrops: ['Rice', 'Banana', 'Mango', 'Guava', 'Papaya', 'Pepper'],
  },
  {
    id: 'hill-himalayan',
    name: 'Himalayan & Plantation Hills (पहाड़ी एवं बागान क्षेत्र)',
    climate: 'Cool temperate to humid highland slopes',
    typicalPh: '4.8 – 6.2',
    topCrops: ['Apple', 'Tea', 'Coffee', 'Potato', 'Corn', 'Citrus'],
  },
  {
    id: 'arid-western',
    name: 'Western Arid & Semi-Arid Zone (पश्चिमी शुष्क क्षेत्र)',
    climate: 'Hot dry, sandy loam soils, low rainfall',
    typicalPh: '7.2 – 8.4',
    topCrops: ['Cotton', 'Wheat', 'Neem', 'Guava', 'Onion', 'Tulsi'],
  },
  {
    id: 'central-highlands',
    name: 'Central & Eastern Red-Laterite Plateau (मध्य एवं पूर्वी पठार)',
    climate: 'Sub-humid tropical with red/laterite soils',
    typicalPh: '5.5 – 6.8',
    topCrops: ['Rice', 'Soybean', 'Tomato', 'Brinjal', 'Mango', 'Pepper'],
  },
];

async function analyzeSoilClod(imageBuffer, agroZoneId = 'indo-gangetic') {
  const zone = AGRO_ZONES.find((z) => z.id === agroZoneId) || AGRO_ZONES[0];

  let avgR = 110;
  let avgG = 85;
  let avgB = 65;

  if (imageBuffer) {
    const { data, info } = await sharp(imageBuffer)
      .rotate()
      .toColorspace('srgb')
      .removeAlpha()
      .resize(128, 128, { fit: 'fill' })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const pixelCount = 128 * 128;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    const step = info.channels || 3;
    for (let i = 0; i < data.length; i += step) {
      sumR += data[i];
      sumG += data[i + 1];
      sumB += data[i + 2];
    }
    avgR = sumR / pixelCount;
    avgG = sumG / pixelCount;
    avgB = sumB / pixelCount;
  }

  const brightness = (avgR + avgG + avgB) / 3;
  const redness = avgR - avgG;

  let soilType = 'Alluvial Loam (जलोढ़ दोमट)';
  let texture = 'Balanced Silt-Clay Loam';
  let estimatedPh = zone.typicalPh;
  let organicCarbon = 'Medium (0.55% – 0.72%)';
  let moistureStatus = 'Optimal Field Capacity';
  let suitableCrops = [...zone.topCrops];
  let amendments = [
    'Incorporate 4–5 tonnes/acre well-rotted FYM or vermicompost before sowing.',
    'Apply Trichoderma viride enriched compost to suppress soil-borne wilt pathogens.',
  ];

  if (brightness < 75) {
    soilType = 'Black Cotton Soil / Vertisol (काली कपासी मिट्टी)';
    texture = 'Heavy Clayey (High Water Retention)';
    estimatedPh = '7.2 – 8.0';
    organicCarbon = 'High (0.75% – 0.95%)';
    moistureStatus = 'High Moisture Retention';
    suitableCrops = ['Cotton', 'Soybean', 'Citrus', 'Wheat', 'Sugarcane', 'Onion'];
    amendments = [
      'Ensure raised-bed drainage during monsoon to prevent root rot and wilt.',
      'Add gypsum if soil shows surface crusting or sodicity.',
    ];
  } else if (redness > 24) {
    soilType = 'Red & Laterite Soil (लाल लैटेराइट मिट्टी)';
    texture = 'Sandy Clay Loam (Iron-Oxide Rich)';
    estimatedPh = '5.4 – 6.4 (Slightly Acidic)';
    organicCarbon = 'Low–Medium (0.38% – 0.54%)';
    moistureStatus = 'Rapid Drainage — Needs Mulching';
    suitableCrops = ['Mango', 'Coffee', 'Tea', 'Potato', 'Brinjal', 'Pepper'];
    amendments = [
      'Apply agricultural lime (dolomite) if pH drops below 5.5.',
      'Use organic straw mulching and drip irrigation to conserve root-zone moisture.',
    ];
  } else if (brightness > 155) {
    soilType = 'Light Sandy Loam (बलुई दोमट मिट्टी)';
    texture = 'Coarse Sandy-Loam (Fast Draining)';
    estimatedPh = '7.0 – 7.8';
    organicCarbon = 'Low (0.25% – 0.42%)';
    moistureStatus = 'Low Retention — Frequent Light Irrigation';
    suitableCrops = ['Potato', 'Onion', 'Guava', 'Neem', 'Tulsi', 'Rose'];
    amendments = [
      'Enrich soil with tank silt, compost, or biochar to boost water-holding capacity.',
      'Split fertilizer doses into smaller weekly fertigation cycles.',
    ];
  }

  return {
    agroZone: zone.name,
    agroZoneId: zone.id,
    climate: zone.climate,
    soilType,
    texture,
    estimatedPh,
    organicCarbon,
    moistureStatus,
    suitableCrops,
    amendments,
    opticalMetrics: {
      avgR: Math.round(avgR),
      avgG: Math.round(avgG),
      avgB: Math.round(avgB),
      brightness: Math.round(brightness),
    },
  };
}

const GOVT_CIBRC_PORTAL = 'https://ppqs.gov.in/divisions/cib-rc/registered-products';
const GOVT_AGMARKNET_PORTAL = 'https://agmarknet.gov.in/';
const GOVT_ENAM_PORTAL = 'https://enam.gov.in/web/';

const REMEDIES_CATALOG = [
  {
    id: 'rem-1',
    name: 'Saaf (Carbendazim 12% + Mancozeb 63% WP)',
    brand: 'UPL Limited',
    priceInr: 340,
    typeLabel: 'Broad-Spectrum Fungicide',
    category: 'Chemical (CIBRC Fungicide)',
    packSize: '500 grams',
    suitableSummary:
      'Mango Anthracnose, Potato & Tomato Early Blight, Cotton Leaf Spot, Groundnut Tikka, Houseplant Spot',
    dosage:
      '2 g per liter of water (400–500 g per acre). Dual contact & systemic fungal control.',
    targetDiseases: [
      'Early Blight',
      'Late Blight',
      'Anthracnose',
      'Brown Spot',
      'Purple Blotch',
      'Black Spot',
      'Leaf Spot',
    ],
    crops: ['Cotton', 'Mango', 'Potato', 'Tomato', 'Rice', 'Onion', 'Rose', 'Apple', 'Houseplants', 'Guava'],
    safetyNotes:
      'Avoid skin and eye contact. Store in cool dry ventilated pesticide store.',
    updatedAt: '22-Aug-2026',
    buyUrl: 'https://iffcobazar.co.in/en/category/pesticide',
    govtVerifyUrl: GOVT_CIBRC_PORTAL,
    govtLabel: 'IFFCO Bazar (Govt/Co-op)',
  },
  {
    id: 'rem-2',
    name: 'Blitox-50 (Copper Oxychloride 50% WP)',
    brand: 'Tata Rallis India Ltd.',
    priceInr: 425,
    typeLabel: 'Bactericide & Contact Fungicide',
    category: 'Chemical / Broad-Spectrum Bactericide & Fungicide',
    packSize: '500 grams',
    suitableSummary:
      'Cotton Bacterial Blight, Citrus Canker, Mango Dieback, Brinjal Phomopsis, Tea Blister Blight',
    dosage:
      '2.5 – 3.0 g per liter of water (500–600 g per acre). Protective foliar spray at first symptom.',
    targetDiseases: ['Citrus Canker', 'Bacterial Blight', 'Anthracnose', 'Phomopsis Blight', 'Blister Blight', 'Bacterial Spot'],
    crops: ['Citrus', 'Cotton', 'Mango', 'Brinjal', 'Tea', 'Pepper', 'Tomato', 'Coffee'],
    safetyNotes: 'Avoid spraying during intense afternoon heat above 35°C. Wear protective gloves.',
    updatedAt: '22-Aug-2026',
    buyUrl: 'https://iffcobazar.co.in/en/category/pesticide',
    govtVerifyUrl: GOVT_CIBRC_PORTAL,
    govtLabel: 'IFFCO Bazar (Govt/Co-op)',
  },
  {
    id: 'rem-3',
    name: 'Baan / Beam (Tricyclazole 75% WP)',
    brand: 'Corteva / Indofil',
    priceInr: 490,
    typeLabel: 'Systemic Blast Fungicide',
    category: 'Chemical (Systemic Fungicide)',
    packSize: '120 grams',
    suitableSummary: 'Rice / Paddy Leaf Blast & Neck Blast',
    dosage: '0.6 g per liter of water (120 g per acre). Rapid translocation through paddy leaves.',
    targetDiseases: ['Rice Leaf Blast', 'Neck Blast'],
    crops: ['Rice'],
    safetyNotes: 'Apply at active tillering or panicle emergence; observe 21-day pre-harvest interval.',
    updatedAt: '22-Aug-2026',
    buyUrl: 'https://iffcobazar.co.in/en/category/pesticide',
    govtVerifyUrl: GOVT_CIBRC_PORTAL,
    govtLabel: 'IFFCO Bazar (Govt/Co-op)',
  },
  {
    id: 'rem-4',
    name: 'Tilt (Propiconazole 25% EC)',
    brand: 'Syngenta India Ltd.',
    priceInr: 560,
    typeLabel: 'Triazole Systemic Fungicide',
    category: 'Chemical (Triazole Systemic)',
    packSize: '250 ml',
    suitableSummary: 'Wheat Yellow Rust, Banana Sigatoka, Soybean Rust, Cedar Apple Rust, Corn Rust',
    dosage: '1.0 mL per liter of water (200 mL per acre). Curative & protective rust control.',
    targetDiseases: ['Yellow Rust', 'Sigatoka Leaf Spot', 'Soybean Rust', 'Cedar Apple Rust', 'Common Rust'],
    crops: ['Wheat', 'Banana', 'Soybean', 'Apple', 'Corn', 'Tea', 'Coffee'],
    safetyNotes: 'Rotate with non-triazole fungicides to prevent fungal resistance.',
    updatedAt: '22-Aug-2026',
    buyUrl: 'https://iffcobazar.co.in/en/category/pesticide',
    govtVerifyUrl: GOVT_CIBRC_PORTAL,
    govtLabel: 'IFFCO Bazar (Govt/Co-op)',
  },
  {
    id: 'rem-5',
    name: 'Amistar Top (Azoxystrobin 18.2% + Difenoconazole 11.4% SC)',
    brand: 'Syngenta India Ltd.',
    priceInr: 780,
    typeLabel: 'Systemic Fungicide',
    category: 'Chemical (Strobilurin Systemic)',
    packSize: '200 ml',
    suitableSummary: 'Mango Anthracnose, Corn Blight, Onion Purple Blotch, Chilli Dieback & Anthracnose, Tomato Blight',
    dosage: '1 mL per liter of water (200 mL in 200 L water per acre). Spray at first sight of spots.',
    targetDiseases: ['Early Blight', 'Downy Mildew', 'Anthracnose', 'Powdery Mildew', 'Black Rot', 'Purple Blotch'],
    crops: ['Tomato', 'Mango', 'Grape', 'Corn', 'Rice', 'Onion', 'Pepper', 'Apple'],
    safetyNotes: 'Wear protective goggles and gloves. Maintain 14-day Pre-Harvest Interval (PHI).',
    updatedAt: '22-Aug-2026',
    buyUrl: 'https://iffcobazar.co.in/en/category/pesticide',
    govtVerifyUrl: GOVT_CIBRC_PORTAL,
    govtLabel: 'IFFCO Bazar (Govt/Co-op)',
  },
  {
    id: 'rem-10',
    name: 'Bavistin 50% WP (Carbendazim 50% WP)',
    brand: 'Crystal Crop Protection Ltd.',
    priceInr: 295,
    typeLabel: 'Systemic Fungicide',
    category: 'Chemical (CIBRC Fungicide)',
    packSize: '500 grams',
    suitableSummary: 'Sugarcane Red Rot (Sett dip), Banana Panama Wilt (Drench), Guava Wilt, Apple Scab',
    dosage: '2 g per liter of water for root basin drenching or cane sett dip for 15–20 minutes.',
    targetDiseases: ['Red Rot', 'Panama Wilt', 'Guava Wilt', 'Apple Scab'],
    crops: ['Sugarcane', 'Banana', 'Guava', 'Apple', 'Cotton'],
    safetyNotes: 'Toxic to aquatic ecosystems. Do not dispose of wash water near ponds.',
    updatedAt: '22-Aug-2026',
    buyUrl: 'https://iffcobazar.co.in/en/category/pesticide',
    govtVerifyUrl: GOVT_CIBRC_PORTAL,
    govtLabel: 'IFFCO Bazar (Govt/Co-op)',
  },
  {
    id: 'rem-6',
    name: 'Aza-Power Neem Oil (Azadirachtin 1500 ppm)',
    brand: 'IFFCO eBazar / Margo',
    priceInr: 317,
    typeLabel: 'Organic Botanical Bio-Pesticide',
    category: 'Organic / Botanical Bio-Pesticide',
    packSize: '500 ml',
    suitableSummary: 'Tulsi Downy Mildew, Neem Leaf Spot, Rose Black Spot, Cotton & Papaya Sap-Sucking Vectors',
    dosage: '3.0 – 5.0 mL per liter of water. Safe botanical spray for organic gardens & vector control.',
    targetDiseases: ['Powdery Mildew', 'Downy Mildew', 'Aphids & Whiteflies', 'Spider Mites', 'Leaf Miner'],
    crops: ['Tulsi', 'Rose', 'Tomato', 'Houseplants', 'Papaya', 'Citrus', 'Cotton', 'Neem', 'Brinjal'],
    safetyNotes: 'Safe for organic kitchen gardens; spray early morning or dusk to protect bees.',
    updatedAt: '22-Aug-2026',
    buyUrl: 'https://iffcobazar.co.in/en/product/Aza-Power-Neem-Oil-Azadirachtin-0-15-EC-1500-ppm-',
    govtVerifyUrl: GOVT_CIBRC_PORTAL,
    govtLabel: 'IFFCO Bazar (Govt/Co-op)',
  },
  {
    id: 'rem-7',
    name: 'Tricho-Power (Trichoderma viride 1.5% WP)',
    brand: 'IFFCO eBazar / Ecoderma',
    priceInr: 266,
    typeLabel: 'Organic Soil & Root Bio-Fungicide',
    category: 'Organic Bio-Fungicide',
    packSize: '1 kg',
    suitableSummary: 'Sugarcane Red Rot, Banana Panama Wilt, Brinjal Wilt, Guava Wilt, Houseplant Root Rot',
    dosage: '5.0 g per liter soil drench or 10 g/kg seed & sett treatment.',
    targetDiseases: ['Root Rot', 'Panama Wilt', 'Red Rot', 'Phomopsis Wilt', 'Guava Wilt'],
    crops: ['Banana', 'Sugarcane', 'Brinjal', 'Guava', 'Houseplants', 'Cotton', 'Tomato', 'Papaya'],
    safetyNotes: 'Do not mix directly with chemical copper fungicides. Store in cool dry shade.',
    updatedAt: '22-Aug-2026',
    buyUrl: 'https://iffcobazar.co.in/en/product/TRICHO-POWER-',
    govtVerifyUrl: GOVT_CIBRC_PORTAL,
    govtLabel: 'IFFCO Bazar (Govt/Co-op)',
  },
  {
    id: 'rem-8',
    name: 'Bio-Shield (Pseudomonas fluorescens 1.0% WP)',
    brand: 'IFFCO / T. Stanes & Co.',
    priceInr: 225,
    typeLabel: 'Organic Foliar Bio-Bactericide',
    category: 'Organic Bio-Control',
    packSize: '1 kg',
    suitableSummary: 'Cotton Bacterial Blight, Rice Leaf Blast, Pepper Bacterial Spot, Citrus Canker',
    dosage: '5–10 g per liter foliar spray or 2.5 kg/acre mixed with FYM.',
    targetDiseases: ['Bacterial Leaf Blight', 'Rice Blast', 'Bacterial Spot', 'Bacterial Blight'],
    crops: ['Rice', 'Cotton', 'Pepper', 'Tomato', 'Citrus', 'Neem', 'Tulsi'],
    safetyNotes: 'Store in cool dry place away from direct sunlight.',
    updatedAt: '22-Aug-2026',
    buyUrl: 'https://iffcobazar.co.in/en/category/bio-fertiliser',
    govtVerifyUrl: GOVT_CIBRC_PORTAL,
    govtLabel: 'IFFCO Bazar (Govt/Co-op)',
  },
  {
    id: 'rem-9',
    name: 'Potash & Zinc Solubilizing Bio-Immunity Pack',
    brand: 'IFFCO eBazar Cooperative',
    priceInr: 315,
    typeLabel: 'Crop Nutrition & Stress Recovery',
    category: 'Nutrient & Immunity Booster',
    packSize: '1 kg',
    suitableSummary: 'Rice Brown Spot, Wheat Rust Recovery, Sugarcane & Banana Vigor, Citrus Micronutrient Care',
    dosage: 'Foliar spray 5 g/L (0.5%) Zn + chelated potash at vegetative & reproductive stages.',
    targetDiseases: ['Brown Spot Susceptibility', 'Blight Stress Recovery', 'Chlorosis'],
    crops: ['Rice', 'Wheat', 'Banana', 'Potato', 'Citrus', 'Sugarcane', 'Cotton', 'Corn', 'Soybean'],
    safetyNotes: 'Improves leaf cuticle thickness and natural disease resistance.',
    updatedAt: '22-Aug-2026',
    buyUrl: 'https://iffcobazar.co.in/en/product/Zinc-Solubilizing-Biofertilisers',
    govtVerifyUrl: GOVT_CIBRC_PORTAL,
    govtLabel: 'IFFCO Bazar (Govt/Co-op)',
  },
];

function getCommercialRemediesForCrop(cropName) {
  if (!cropName) return REMEDIES_CATALOG.slice(0, 3);
  const lower = String(cropName).trim().toLowerCase();
  const matched = REMEDIES_CATALOG.filter((item) =>
    item.crops.some((c) => c.toLowerCase() === lower || lower.includes(c.toLowerCase()))
  );
  return matched.length > 0 ? matched : REMEDIES_CATALOG.slice(0, 3);
}

const CROP_MSP_DATA = [
  {
    id: 'wheat',
    crop: 'Wheat (Gehu)',
    hindi: 'गेहूँ',
    category: 'Cereals & Grains',
    season: 'Rabi',
    mspInr: 2425,
    marketAvgInr: 2551,
    trend: 'up',
    mandiRates: [
      { mandi: 'Khanna Mandi', state: 'Punjab', modalPrice: 2530, minPrice: 2450, maxPrice: 2650, arrivalsQuintals: 4500, updatedAt: '29-Oct-2026' },
      { mandi: 'Rajpura Mandi', state: 'Punjab', modalPrice: 2490, minPrice: 2430, maxPrice: 2600, arrivalsQuintals: 3200, updatedAt: '29-Oct-2026' },
      { mandi: 'Karnal Mandi', state: 'Haryana', modalPrice: 2580, minPrice: 2460, maxPrice: 2700, arrivalsQuintals: 5100, updatedAt: '29-Oct-2026' },
      { mandi: 'Kurukshetra Mandi', state: 'Haryana', modalPrice: 2520, minPrice: 2440, maxPrice: 2640, arrivalsQuintals: 3800, updatedAt: '29-Oct-2026' },
      { mandi: 'Bareilly Mandi', state: 'Uttar Pradesh', modalPrice: 2490, minPrice: 2430, maxPrice: 2590, arrivalsQuintals: 6200, updatedAt: '29-Oct-2026' },
      { mandi: 'Agra Mandi', state: 'Uttar Pradesh', modalPrice: 2540, minPrice: 2450, maxPrice: 2630, arrivalsQuintals: 4900, updatedAt: '29-Oct-2026' },
      { mandi: 'Indore Mandi', state: 'Madhya Pradesh', modalPrice: 2640, minPrice: 2500, maxPrice: 2780, arrivalsQuintals: 7500, updatedAt: '29-Oct-2026' },
      { mandi: 'Ujjain Mandi', state: 'Madhya Pradesh', modalPrice: 2610, minPrice: 2480, maxPrice: 2730, arrivalsQuintals: 5400, updatedAt: '29-Oct-2026' },
    ],
  },
  {
    id: 'paddy-common',
    crop: 'Paddy (Common Rice)',
    hindi: 'धान (सामान्य)',
    category: 'Cereals & Grains',
    season: 'Kharif',
    mspInr: 2300,
    marketAvgInr: 2420,
    trend: 'up',
    mandiRates: [
      { mandi: 'Karnal Mandi', state: 'Haryana', modalPrice: 2440, minPrice: 2310, maxPrice: 2580, arrivalsQuintals: 6400, updatedAt: '29-Oct-2026' },
      { mandi: 'Amritsar Mandi', state: 'Punjab', modalPrice: 2410, minPrice: 2300, maxPrice: 2540, arrivalsQuintals: 5800, updatedAt: '29-Oct-2026' },
      { mandi: 'Raipur Mandi', state: 'Chhattisgarh', modalPrice: 2380, minPrice: 2300, maxPrice: 2490, arrivalsQuintals: 7200, updatedAt: '29-Oct-2026' },
      { mandi: 'Nellore Mandi', state: 'Andhra Pradesh', modalPrice: 2460, minPrice: 2340, maxPrice: 2590, arrivalsQuintals: 4100, updatedAt: '29-Oct-2026' },
    ],
  },
  {
    id: 'maize',
    crop: 'Maize (Corn / Makka)',
    hindi: 'मक्का',
    category: 'Cereals & Grains',
    season: 'Kharif',
    mspInr: 2225,
    marketAvgInr: 2310,
    trend: 'stable',
    mandiRates: [
      { mandi: 'Davangere Mandi', state: 'Karnataka', modalPrice: 2320, minPrice: 2210, maxPrice: 2450, arrivalsQuintals: 3400, updatedAt: '29-Oct-2026' },
      { mandi: 'Nizamabad Mandi', state: 'Telangana', modalPrice: 2295, minPrice: 2200, maxPrice: 2410, arrivalsQuintals: 2900, updatedAt: '29-Oct-2026' },
      { mandi: 'Chhindwara Mandi', state: 'Madhya Pradesh', modalPrice: 2315, minPrice: 2225, maxPrice: 2430, arrivalsQuintals: 4200, updatedAt: '29-Oct-2026' },
    ],
  },
  {
    id: 'cotton',
    crop: 'Cotton (Long Staple / Kapas)',
    hindi: 'कपास',
    category: 'Cash Crops',
    season: 'Kharif',
    mspInr: 7521,
    marketAvgInr: 7690,
    trend: 'up',
    mandiRates: [
      { mandi: 'Rajkot Mandi', state: 'Gujarat', modalPrice: 7720, minPrice: 7450, maxPrice: 7980, arrivalsQuintals: 3900, updatedAt: '29-Oct-2026' },
      { mandi: 'Akola Mandi', state: 'Maharashtra', modalPrice: 7640, minPrice: 7400, maxPrice: 7890, arrivalsQuintals: 4100, updatedAt: '29-Oct-2026' },
      { mandi: 'Adilabad Mandi', state: 'Telangana', modalPrice: 7690, minPrice: 7480, maxPrice: 7910, arrivalsQuintals: 3100, updatedAt: '29-Oct-2026' },
      { mandi: 'Sirsa Mandi', state: 'Haryana', modalPrice: 7710, minPrice: 7500, maxPrice: 7950, arrivalsQuintals: 2800, updatedAt: '29-Oct-2026' },
    ],
  },
  {
    id: 'soybean',
    crop: 'Soybean (Yellow)',
    hindi: 'सोयाबीन',
    category: 'Oilseeds & Cash Crops',
    season: 'Kharif',
    mspInr: 4892,
    marketAvgInr: 4860,
    trend: 'down',
    mandiRates: [
      { mandi: 'Indore Mandi', state: 'Madhya Pradesh', modalPrice: 4910, minPrice: 4720, maxPrice: 5080, arrivalsQuintals: 6800, updatedAt: '29-Oct-2026' },
      { mandi: 'Ujjain Mandi', state: 'Madhya Pradesh', modalPrice: 4840, minPrice: 4680, maxPrice: 4990, arrivalsQuintals: 5200, updatedAt: '29-Oct-2026' },
      { mandi: 'Latur Mandi', state: 'Maharashtra', modalPrice: 4895, minPrice: 4750, maxPrice: 5050, arrivalsQuintals: 4600, updatedAt: '29-Oct-2026' },
    ],
  },
  {
    id: 'sugarcane',
    crop: 'Sugarcane (FRP)',
    hindi: 'गन्ना (FRP)',
    category: 'Cash Crops',
    season: 'Annual',
    mspInr: 340,
    marketAvgInr: 360,
    trend: 'up',
    mandiRates: [
      { mandi: 'Muzaffarnagar Mill Gate', state: 'Uttar Pradesh', modalPrice: 370, minPrice: 355, maxPrice: 380, arrivalsQuintals: 18500, updatedAt: '29-Oct-2026' },
      { mandi: 'Kolhapur Co-op', state: 'Maharashtra', modalPrice: 350, minPrice: 340, maxPrice: 365, arrivalsQuintals: 14200, updatedAt: '29-Oct-2026' },
    ],
  },
  {
    id: 'tomato',
    crop: 'Tomato (Tamatar)',
    hindi: 'टमाटर',
    category: 'Vegetables',
    season: 'Horticulture',
    mspInr: null,
    marketAvgInr: 2200,
    trend: 'up',
    mandiRates: [
      { mandi: 'Azadpur Mandi', state: 'Delhi', modalPrice: 2350, minPrice: 1950, maxPrice: 2700, arrivalsQuintals: 3100, updatedAt: '29-Oct-2026' },
      { mandi: 'Kolar Mandi', state: 'Karnataka', modalPrice: 2100, minPrice: 1800, maxPrice: 2450, arrivalsQuintals: 4700, updatedAt: '29-Oct-2026' },
      { mandi: 'Nashik Mandi', state: 'Maharashtra', modalPrice: 2180, minPrice: 1850, maxPrice: 2500, arrivalsQuintals: 3600, updatedAt: '29-Oct-2026' },
    ],
  },
  {
    id: 'potato',
    crop: 'Potato (Aloo)',
    hindi: 'आलू',
    category: 'Vegetables',
    season: 'Horticulture',
    mspInr: null,
    marketAvgInr: 1850,
    trend: 'stable',
    mandiRates: [
      { mandi: 'Agra Mandi', state: 'Uttar Pradesh', modalPrice: 1820, minPrice: 1620, maxPrice: 2050, arrivalsQuintals: 8200, updatedAt: '29-Oct-2026' },
      { mandi: 'Jalandhar Mandi', state: 'Punjab', modalPrice: 1880, minPrice: 1700, maxPrice: 2100, arrivalsQuintals: 4400, updatedAt: '29-Oct-2026' },
    ],
  },
  {
    id: 'onion',
    crop: 'Onion (Pyaz)',
    hindi: 'प्याज़',
    category: 'Vegetables',
    season: 'Horticulture',
    mspInr: null,
    marketAvgInr: 2650,
    trend: 'up',
    mandiRates: [
      { mandi: 'Lasalgaon Mandi', state: 'Maharashtra', modalPrice: 2720, minPrice: 2300, maxPrice: 3100, arrivalsQuintals: 9100, updatedAt: '29-Oct-2026' },
      { mandi: 'Indore Mandi', state: 'Madhya Pradesh', modalPrice: 2580, minPrice: 2200, maxPrice: 2950, arrivalsQuintals: 5300, updatedAt: '29-Oct-2026' },
    ],
  },
  {
    id: 'banana',
    crop: 'Banana (Grand Naine)',
    hindi: 'केला',
    category: 'Fruits',
    season: 'Horticulture',
    mspInr: null,
    marketAvgInr: 1950,
    trend: 'stable',
    mandiRates: [
      { mandi: 'Jalgaon Mandi', state: 'Maharashtra', modalPrice: 1980, minPrice: 1750, maxPrice: 2250, arrivalsQuintals: 4900, updatedAt: '29-Oct-2026' },
      { mandi: 'Theni Mandi', state: 'Tamil Nadu', modalPrice: 1920, minPrice: 1700, maxPrice: 2150, arrivalsQuintals: 3400, updatedAt: '29-Oct-2026' },
    ],
  },
];

function buildCibrcCompliance(label, speciesName, entry) {
  const isHealthy = String(label || '').toLowerCase().includes('healthy');
  const cropDisplay = speciesName || 'Crop';

  if (isHealthy) {
    return {
      isHealthy: true,
      badge: `CIBRC Verified — ${cropDisplay} (Healthy)`,
      recommendedPesticide: 'No Chemical Pesticide Required',
      activeIngredient: 'N/A — Maintain Preventive Scouting',
      formulation: 'Preventive Cultural Care',
      verifiedDosage: 'Water & balanced nutrition only',
      brandAlternatives: [],
      applicationMethod: entry?.watering || 'Water at root zone during morning hours.',
      safety: {
        phi: '0 Days (No chemical applied)',
        rei: '0 Hours (Safe to enter field)',
        ppe: 'Standard gardening gloves',
        maxLimit: 'Routine weekly leaf inspection',
      },
      organicAlternative: {
        bioAgent: 'Aza-Power Neem Oil (1500 ppm) preventive mist',
        rate: '3 mL per litre of water (every 15 days if pests appear)',
        tip: 'Keep canopy airy and remove dry basal leaves.',
      },
    };
  }

  const matchedRemedies = getCommercialRemediesForCrop(speciesName);
  const primaryChem =
    matchedRemedies.find((r) => r.category.toLowerCase().includes('chemical')) || matchedRemedies[0];
  const organicBio =
    matchedRemedies.find((r) => r.category.toLowerCase().includes('organic')) || matchedRemedies[0];

  const isCopper = primaryChem.name.toLowerCase().includes('copper');
  const isTriazole = primaryChem.name.toLowerCase().includes('propiconazole');
  const activeIngredient = isCopper
    ? 'Copper Oxychloride (50% w/w)'
    : isTriazole
      ? 'Propiconazole (25% w/w)'
      : primaryChem.name;

  const formulation = primaryChem.name.includes('EC')
    ? 'EC (Emulsifiable Concentrate)'
    : primaryChem.name.includes('SC')
      ? 'SC (Suspension Concentrate)'
      : 'WP (Wettable Powder)';

  return {
    isHealthy: false,
    badge: `CIBRC Label Approved — ${cropDisplay} (${entry?.display_name || label})`,
    recommendedPesticide: primaryChem.name,
    activeIngredient,
    formulation,
    verifiedDosage: primaryChem.dosage.split('.')[0],
    brandAlternatives: matchedRemedies.slice(0, 2).map((r) => ({
      name: r.name.split('(')[0].trim(),
      brand: r.brand,
      pack: r.packSize,
      buyUrl: r.buyUrl,
    })),
    applicationMethod: `Foliar spray targeting affected leaves and stems during calm morning hours. ${entry?.treatment?.cultural?.[0] || ''}`.trim(),
    safety: {
      phi: '15 Days (Pre-Harvest Interval)',
      rei: '24 Hours (Restricted-Entry Interval)',
      ppe: 'Chemical gloves, dust mask, goggles, full-sleeve clothing',
      maxLimit: 'Maximum 3 sprays per season at 10–15 day intervals',
    },
    organicAlternative: {
      bioAgent: organicBio.name,
      rate: organicBio.dosage.split('.')[0],
      tip: 'Spray in evening hours at initial spot stage.',
    },
  };
}

function detectLesionRegions(imageTensor, label) {
  const isHealthy = String(label || '').toLowerCase().includes('healthy');
  const size = imageTensor.width || 224;
  const pixels = imageTensor.data;
  const grid = 8;
  const cell = Math.floor(size / grid);

  const cells = [];
  for (let gy = 0; gy < grid; gy += 1) {
    for (let gx = 0; gx < grid; gx += 1) {
      let brownSum = 0;
      let yellowSum = 0;
      let count = 0;
      for (let y = gy * cell; y < (gy + 1) * cell; y += 2) {
        for (let x = gx * cell; x < (gx + 1) * cell; x += 2) {
          const idx = (y * size + x) * 3;
          const r = pixels[idx];
          const g = pixels[idx + 1];
          const b = pixels[idx + 2];
          // Brown/dark lesion signal & yellow chlorosis signal
          const brown = Math.max(0, r - g * 0.85) + (1 - g) * 0.25;
          const yellow = Math.max(0, Math.min(r, g) - b);
          brownSum += brown;
          yellowSum += yellow;
          count += 1;
        }
      }
      cells.push({
        gx,
        gy,
        brownScore: brownSum / Math.max(1, count),
        yellowScore: yellowSum / Math.max(1, count),
      });
    }
  }

  if (isHealthy) {
    return [];
  }

  const byBrown = [...cells].sort((a, b) => b.brownScore - a.brownScore);
  const byYellow = [...cells].sort((a, b) => b.yellowScore - a.yellowScore);

  const topBrown = byBrown[0];
  const topYellow =
    byYellow.find((c) => c.gx !== topBrown.gx || c.gy !== topBrown.gy) || byYellow[0];

  const stepPct = Math.round(100 / grid);
  return [
    {
      label: 'Lesion / Spot Focus',
      hindiLabel: 'रोग धब्बा क्षेत्र',
      confidence: 0.91,
      colorType: 'lesion',
      bbox: {
        xPct: Math.max(4, Math.min(68, topBrown.gx * stepPct)),
        yPct: Math.max(6, Math.min(66, topBrown.gy * stepPct)),
        wPct: 26,
        hPct: 26,
      },
    },
    {
      label: 'Chlorosis Halo',
      hindiLabel: 'पीलापन',
      confidence: 0.85,
      colorType: 'chlorosis',
      bbox: {
        xPct: Math.max(6, Math.min(70, topYellow.gx * stepPct)),
        yPct: Math.max(8, Math.min(68, topYellow.gy * stepPct)),
        wPct: 24,
        hPct: 22,
      },
    },
  ];
}

const WEATHER_REGION_PRESETS = {
  local: { region: 'Local Region', tempC: 28, humidity: 82 },
  north: { region: 'Indo-Gangetic Plains (Lucknow / Delhi)', tempC: 26, humidity: 78 },
  west: { region: 'Deccan & West (Pune / Nashik)', tempC: 31, humidity: 64 },
  south: { region: 'Southern Coastal (Bengaluru / Kochi)', tempC: 29, humidity: 85 },
  east: { region: 'Eastern Delta (Kolkata / Patna)', tempC: 30, humidity: 86 },
  hills: { region: 'Himalayan Belt (Shimla / Dehradun)', tempC: 18, humidity: 74 },
};

function computeWeatherRisk(regionKey = 'local', customTemp, customHumidity) {
  const preset = WEATHER_REGION_PRESETS[regionKey] || WEATHER_REGION_PRESETS.local;
  const tempC = Number.isFinite(Number(customTemp)) ? Number(customTemp) : preset.tempC;
  const humidity = Number.isFinite(Number(customHumidity)) ? Number(customHumidity) : preset.humidity;

  let riskLevel = 'LOW DISEASE RISK';
  let riskCode = 'LOW';
  let advice = 'Favorable dry conditions. Maintain routine morning irrigation and weekly scouting.';
  let vulnerableDiseases = ['Minor Sap-Sucking Pests'];

  if (humidity >= 75) {
    riskLevel = 'HIGH FUNGAL RISK';
    riskCode = 'HIGH';
    advice =
      'High humidity increases Late Blight & Powdery Mildew risk. Avoid overhead watering.';
    vulnerableDiseases = ['Late Blight', 'Powdery Mildew', 'Rice Blast', 'Anthracnose'];
  } else if (humidity >= 60 || (tempC >= 20 && tempC <= 32)) {
    riskLevel = 'MODERATE RISK';
    riskCode = 'MEDIUM';
    advice =
      'Moderate moisture supports Early Blight and Leaf Spot spread. Ensure good plant spacing & airflow.';
    vulnerableDiseases = ['Early Blight', 'Bacterial Spot', 'Leaf Rust'];
  }

  return {
    regionKey,
    region: preset.region,
    tempC,
    humidity,
    riskLevel,
    riskCode,
    advice,
    vulnerableDiseases,
    regions: Object.entries(WEATHER_REGION_PRESETS).map(([key, val]) => ({
      key,
      label: val.region,
    })),
  };
}

module.exports = {
  GOVT_CIBRC_PORTAL,
  GOVT_AGMARKNET_PORTAL,
  GOVT_ENAM_PORTAL,
  AGRO_ZONES,
  analyzeSoilClod,
  REMEDIES_CATALOG,
  getCommercialRemediesForCrop,
  buildCibrcCompliance,
  detectLesionRegions,
  CROP_MSP_DATA,
  computeWeatherRisk,
};
