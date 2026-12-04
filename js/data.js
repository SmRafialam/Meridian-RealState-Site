/* Meridian content: listings, advisors, journal and info pages.
   In production this comes from your MLS feed / CMS through js/api.js;
   the shapes below are what the rest of the app expects. */
(function () {
  const U = (id, w = 1400) => /^(https?:)?\//.test(id) ? id : `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

  const IMG = {
    coastal: '1600585154340-be6161a56a0c', loft: '1502005229762-cf1b2da7c5d6', alder: '1512917774080-9991f1c4c750',
    serena: '1600596542815-ffad4c1539a9', fig: '1583608205776-bfd35f0d9f83', aspen: '1494526585095-c41746248156',
    greatroom: '1580587771525-78b9dba3b914', kitchen: '1613977257363-707ba9348227', dusk: '1512453979798-5ea266f8880c',
    modern: '1600585154526-990dced4db0d', lounge: '1600210492486-724fe5c67fb0',
    dAspen: '1499793983690-e29da59ef1c2', dAzur: '1502672260266-1c1ef2d93688', dPalm: '1582719478250-c89cae4dc85b',
    dComo: '1449824913935-59a10b8d2000', dSentosa: '1518684079-3c830dcef090',
    reineAir: '1779991830181-f3493f08be2f', reineStreet: '1630015179789-7a4c880ae186', cabin: '1567068694641-1c4f095d0812',
    living: '1782795799365-03274ce4e6b2', dining: '1783628417381-f6be9614f208', view: '1759502165774-560b7f02ff6e',
  };

  const advisors = [
    { id: 'camille', name: 'Camille Oduya', title: 'Senior Advisor · East End', region: 'East End, New York', closed: '$412M', years: 18, phone: '+1 (631) 555 0148', email: 'camille.oduya@meridian.example', photo: '1573496359142-b8d87734a5a2',
      bio: 'Camille has represented more dune-front sales between Southampton and Montauk than anyone at the firm. She grew up in Sag Harbor, sits on the board of the Peconic Land Trust and still answers her own phone.' },
    { id: 'marcus', name: 'Marcus Ainsley', title: 'Principal · Santa Barbara', region: 'Santa Barbara County', closed: '$680M', years: 24, phone: '+1 (805) 555 0112', email: 'marcus.ainsley@meridian.example', photo: '1560250097-0b93528c311a',
      bio: 'Marcus spent a decade as a land-use attorney before moving into brokerage. He specialises in estates and vineyards from Hope Ranch to the Santa Ynez Valley, and in the Riviera for clients who split the year.' },
    { id: 'renata', name: 'Renata Vela', title: 'Advisor · Marin & Sonoma', region: 'Marin & Sonoma', closed: '$298M', years: 11, phone: '+1 (415) 555 0177', email: 'renata.vela@meridian.example', photo: '1580489944761-15a19d654956',
      bio: 'An architect by training, Renata reads floor plans the way other advisors read comps. She works Marin, Sonoma and the Italian lakes, where she sources off-market villas for a small list of buyers.' },
    { id: 'ilya', name: 'Ilya Bergström', title: 'Advisor · Chicago & Nordics', region: 'Chicago North Shore', closed: '$355M', years: 15, phone: '+1 (312) 555 0190', email: 'ilya.bergstrom@meridian.example', photo: '1521737604893-d14cc237f11d',
      bio: 'Ilya covers the Gold Coast and North Shore, and leads Meridian’s Nordic new-development desk, including the Skerry Point homes in Reine, Lofoten.' },
    { id: 'priya', name: 'Priya Raghavan', title: 'Advisor · Southeast & Gulf', region: 'Charleston & Dubai', closed: '$221M', years: 9, phone: '+1 (843) 555 0163', email: 'priya.raghavan@meridian.example', photo: null,
      bio: 'Priya handles historic Charleston and our Gulf clients, from Palm Jumeirah to Sentosa Cove. She is fluent in four languages and in the paperwork of cross-border purchases.' },
    { id: 'dov', name: 'Dov Halberstam', title: 'Advisor · Mountain West', region: 'Aspen & Snowmass', closed: '$264M', years: 13, phone: '+1 (970) 555 0125', email: 'dov.halberstam@meridian.example', photo: null,
      bio: 'A former ski patroller, Dov knows which Red Mountain driveways ice over and which do not. He covers sales and seasonal rentals in Aspen, Snowmass and Telluride.' },
  ];

  const L = (o) => Object.assign({ amenities: [], tags: [], hoa: 0, taxRate: 0.011, listedDays: 10, acres: null, built: null }, o);
  const listings = [
    L({ id: 'coastline-44', address: '44 Coastline Drive', city: 'Amagansett', region: 'New York', zip: '11930', country: 'US', status: 'sale', type: 'House', price: 12450000, beds: 6, baths: 7.5, sqft: 8400, acres: 2.4, built: 2019, badge: 'New', listedDays: 2, advisor: 'camille', lat: 40.9734, lng: -72.1304, featured: true, exclusive: true,
      amenities: ['Waterfront', 'Pool', 'Guesthouse'], hoa: 1650, taxRate: 0.0047,
      images: [IMG.coastal, IMG.greatroom, IMG.kitchen, IMG.dusk, IMG.lounge],
      desc: 'Set on two and a half acres behind a dune line, the house is organized around a single sightline that runs from the entry court through the great room to the Atlantic. White oak floors, lime-plaster walls, and a twelve-foot pivoting glass wall that opens the whole south elevation. Four ensuite bedrooms in the main volume; a two-bedroom guest barn across the meadow.',
      rooms: [['Great room', '34 × 22 ft, pivoting glass wall to the south terrace'], ['Kitchen', 'Calacatta island, Gaggenau suite, walk-in pantry'], ['Primary suite', 'Ocean views, two dressing rooms, steam shower'], ['Guest barn', 'Two bedrooms, kitchenette, separate entry'], ['Pool house', 'Heated gunite pool, outdoor kitchen, half bath']],
      hood: 'Quiet Bluff Road side of Amagansett: five minutes to Main Street, eight to Montauk Highway, and a private path to the beach. East Hampton Airport is 15 minutes.',
      history: [['2026-11-30', 'Listed', '$12,450,000'], ['2019-06-12', 'Completed (new construction)', '—'], ['2016-03-04', 'Land sold', '$3,900,000']] }),
    L({ id: 'rivermark-pha', address: '1201 Rivermark, Penthouse A', city: 'Chicago', region: 'Illinois', zip: '60611', country: 'US', status: 'sale', type: 'Condominium', price: 6900000, beds: 4, baths: 5, sqft: 5100, built: 2021, badge: 'Penthouse', listedDays: 9, open: 'Open Sat 1–3pm', advisor: 'ilya', lat: 41.8897, lng: -87.6219, featured: true,
      amenities: ['Elevator'], hoa: 4200, taxRate: 0.019,
      images: [IMG.loft, IMG.lounge, IMG.kitchen],
      desc: 'A full-floor penthouse where the Chicago River meets the lake. Private elevator landing, 12-foot ceilings, and 270-degree views from a wraparound terrace planted by Mariani.',
      rooms: [['Living & dining', '60 ft of glass facing the lake'], ['Library', 'Walnut paneling, gas fireplace'], ['Primary suite', 'Corner bedroom, his-and-hers baths'], ['Terrace', '1,400 sq ft wraparound with outdoor kitchen']],
      hood: 'Streeterville: Michigan Avenue, the Riverwalk and Navy Pier within a ten-minute walk.',
      history: [['2026-11-25', 'Listed', '$6,900,000'], ['2021-09-01', 'Sold (developer)', '$5,650,000']] }),
    L({ id: 'alder-88', address: '88 Alder Lane', city: 'Mill Valley', region: 'California', zip: '94941', country: 'US', status: 'sale', type: 'House', price: 3275000, beds: 4, baths: 3, sqft: 3240, acres: 0.5, built: 1962, badge: 'Price adj.', listedDays: 21, open: 'Open Sun 2–4pm', advisor: 'renata', lat: 37.9061, lng: -122.5450, featured: true,
      amenities: ['Pool'], taxRate: 0.0118,
      images: [IMG.alder, IMG.lounge, IMG.kitchen],
      desc: 'A mid-century post-and-beam house under redwoods, restored with the original architect’s drawings. Clerestory light, a cedar deck that steps down to a lap pool, and a studio for the person who works from home.',
      rooms: [['Living room', 'Clerestory windows, original brick fireplace'], ['Kitchen', 'Restored with walnut cabinetry'], ['Studio', 'Detached, 300 sq ft']],
      hood: 'Walk to downtown Mill Valley and the Dipsea Steps; 25 minutes to San Francisco.',
      history: [['2026-11-28', 'Price reduced', '$3,275,000'], ['2026-11-13', 'Listed', '$3,450,000'], ['2011-05-20', 'Sold', '$1,620,000']] }),
    L({ id: 'villa-serena', address: 'Villa Serena, 1400 Toro Canyon', city: 'Montecito', region: 'California', zip: '93108', country: 'US', status: 'sale', type: 'Estate', price: 18000000, beds: 8, baths: 10, sqft: 12000, acres: 6.1, built: 1928, badge: 'Exclusive', listedDays: 14, advisor: 'marcus', lat: 34.4372, lng: -119.5940, featured: true, exclusive: true,
      amenities: ['Pool', 'Tennis', 'Guesthouse', 'Vineyard'], taxRate: 0.011,
      images: [IMG.serena, IMG.greatroom, IMG.dusk, IMG.kitchen],
      desc: 'A 1928 Mediterranean estate by George Washington Smith on six acres of oaks, olives and a small Pinot vineyard. Restored down to the hand-painted ceilings, with a modern guest house, tennis pavilion and ocean views from the loggia.',
      rooms: [['Main house', '8 bedrooms, 10 baths, wine cellar'], ['Guest house', '2 bedrooms, kitchen'], ['Grounds', 'Vineyard, citrus orchard, tennis court']],
      hood: 'Upper Toro Canyon, two minutes to Coast Village Road and Butterfly Beach.',
      history: [['2026-11-20', 'Listed', '$18,000,000'], ['1998-08-14', 'Sold', '$6,200,000']] }),
    L({ id: 'fig-310', address: '310 Fig Street', city: 'Charleston', region: 'South Carolina', zip: '29401', country: 'US', status: 'sale', type: 'Townhouse', price: 2150000, beds: 3, baths: 3, sqft: 2890, built: 1848, badge: 'Historic', listedDays: 6, advisor: 'priya', lat: 32.7790, lng: -79.9365, featured: true,
      amenities: [], taxRate: 0.006,
      images: [IMG.fig, IMG.lounge, IMG.kitchen],
      desc: 'An 1848 single house with double piazzas south of Broad, restored with heart-pine floors, original plaster cornices and a walled garden with a fountain.',
      rooms: [['Piazzas', 'Double, south-facing'], ['Parlor', 'Twin fireplaces, 12-ft ceilings'], ['Garden', 'Walled, with carriage house']],
      hood: 'South of Broad: walk to the Battery, King Street and Waterfront Park.',
      history: [['2026-11-28', 'Listed', '$2,150,000'], ['2014-04-10', 'Sold', '$1,180,000']] }),
    L({ id: 'sundance-7', address: '7 Sundance Ridge', city: 'Aspen', region: 'Colorado', zip: '81611', country: 'US', status: 'sale', type: 'House', price: 8400000, beds: 5, baths: 6, sqft: 7500, acres: 1.1, built: 2017, badge: 'Ski-in', listedDays: 12, advisor: 'dov', lat: 39.1880, lng: -106.8340, featured: true,
      amenities: ['Pool'], hoa: 900, taxRate: 0.0048,
      images: [IMG.aspen, IMG.dAspen, IMG.greatroom],
      desc: 'Ski-in, ski-out on the Little Nell run with a heated driveway, a boot room built for eight and a cedar hot tub that looks straight up Aspen Mountain.',
      rooms: [['Great room', 'Double-height, stone fireplace'], ['Boot room', 'Heated lockers, direct slope access'], ['Bunk room', 'Sleeps six']],
      hood: 'Aspen core: Gondola Plaza, Cooper Avenue and the Music Tent are a short walk.',
      history: [['2026-11-22', 'Listed', '$8,400,000'], ['2017-12-01', 'Built', '—']] }),
    L({ id: 'red-mountain-lodge', address: 'Red Mountain Lodge', city: 'Aspen', region: 'Colorado', zip: '81611', country: 'US', status: 'rent', type: 'Estate', price: 65000, beds: 6, baths: 7, sqft: 9000, acres: 3, built: 2009, badge: 'Seasonal', listedDays: 4, advisor: 'dov', lat: 39.2050, lng: -106.8150,
      amenities: ['Pool', 'Elevator', 'Guesthouse'], images: [IMG.dAspen, IMG.greatroom, IMG.lounge],
      desc: 'A ridge-top lodge above town, available December through March. Chef’s kitchen, indoor-outdoor pool, staff quarters and views from the Bells to Independence Pass.',
      rooms: [['Great room', 'Glass gable facing the Elk Mountains'], ['Spa', 'Indoor-outdoor pool, sauna'], ['Staff suite', 'Separate entry']],
      hood: 'Red Mountain, eight minutes to downtown Aspen.', history: [['2026-11-30', 'Listed for rent', '$65,000 / mo']] }),
    L({ id: 'villa-les-pins', address: 'Villa Les Pins', city: 'Saint-Jean-Cap-Ferrat', region: 'Côte d’Azur, France', zip: '06230', country: 'FR', status: 'sale', type: 'Estate', price: 24500000, beds: 7, baths: 8, sqft: 9600, acres: 1.8, built: 1931, badge: 'Sea view', listedDays: 30, advisor: 'marcus', lat: 43.6840, lng: 7.3310, tags: ['international'],
      amenities: ['Waterfront', 'Pool'], taxRate: 0.003, images: [IMG.dAzur, IMG.modern, IMG.dusk],
      desc: 'A Belle Époque villa among umbrella pines on the western shore of the cape, with a private sea path, an infinity pool cut into the rock and a pool house that used to be the boathouse.',
      rooms: [['Salons', 'Three, opening to the terrace'], ['Pool', 'Infinity, sea level'], ['Gardens', 'Pines, agave, citrus']],
      hood: 'Five minutes to the port of Saint-Jean, 20 to Monaco, 25 to Nice airport.', history: [['2026-11-04', 'Listed', '€22,700,000']] }),
    L({ id: 'frond-g', address: 'Frond G Signature Villa', city: 'Palm Jumeirah', region: 'Dubai, UAE', zip: '', country: 'AE', status: 'sale', type: 'House', price: 15900000, beds: 6, baths: 7, sqft: 10400, built: 2020, badge: 'Beachfront', listedDays: 8, advisor: 'priya', lat: 25.1140, lng: 55.1380, tags: ['international'],
      amenities: ['Waterfront', 'Pool', 'Elevator'], taxRate: 0, images: [IMG.dPalm, IMG.serena, IMG.lounge],
      desc: 'A rebuilt signature villa with 70 feet of private beach, a cinema, a lift to every floor and sunset views of the Burj Al Arab.',
      rooms: [['Majlis', 'Double-height, beach-facing'], ['Cinema', '12 seats'], ['Beach', 'Private, 70 ft']],
      hood: 'Frond G, 10 minutes to Dubai Marina and Media City.', history: [['2026-11-26', 'Listed', 'AED 58,400,000']] }),
    L({ id: 'villa-lario', address: 'Villa Lario', city: 'Bellagio', region: 'Lake Como, Italy', zip: '22021', country: 'IT', status: 'sale', type: 'Estate', price: 11200000, beds: 5, baths: 5, sqft: 6800, acres: 2.2, built: 1890, badge: 'Lakefront', listedDays: 40, advisor: 'renata', lat: 45.9860, lng: 9.2600, tags: ['international'],
      amenities: ['Waterfront', 'Elevator', 'Guesthouse'], taxRate: 0.004, images: [IMG.dComo, IMG.greatroom, IMG.dusk],
      desc: 'A 19th-century lakefront villa with its own darsena (boat house), terraced gardens and frescoed salons restored under the Fine Arts Superintendency.',
      rooms: [['Darsena', 'Covered boat house for two boats'], ['Salons', 'Frescoed ceilings'], ['Gardens', 'Terraced lemon garden']],
      hood: 'Ten minutes by boat to Bellagio’s piazza; 75 minutes to Milan Malpensa.', history: [['2026-10-25', 'Listed', '€10,400,000']] }),
    L({ id: 'ocean-drive-sentosa', address: '18 Ocean Drive', city: 'Sentosa Cove', region: 'Singapore', zip: '098xxx', country: 'SG', status: 'sale', type: 'House', price: 19800000, beds: 5, baths: 6, sqft: 8100, built: 2015, badge: 'Berth', listedDays: 18, advisor: 'priya', lat: 1.2410, lng: 103.8390, tags: ['international'],
      amenities: ['Waterfront', 'Pool', 'Elevator'], taxRate: 0.0, images: [IMG.dSentosa, IMG.modern, IMG.lounge],
      desc: 'A waterfront bungalow with its own 60-foot yacht berth, a lap pool along the canal and a rooftop terrace looking to the Southern Islands.',
      rooms: [['Berth', '60 ft private'], ['Roof terrace', 'Outdoor kitchen, jacuzzi'], ['Living', 'Open to the canal']],
      hood: 'Sentosa Cove: ONE°15 Marina, Quayside Isle and a 15-minute drive to the CBD.', history: [['2026-11-16', 'Listed', 'S$26,500,000']] }),
    L({ id: 'jermain-ave', address: '221 Jermain Avenue', city: 'Sag Harbor', region: 'New York', zip: '11963', country: 'US', status: 'sale', type: 'House', price: 4750000, beds: 5, baths: 4, sqft: 4100, acres: 0.9, built: 1901, badge: 'New', listedDays: 3, advisor: 'camille', lat: 40.9960, lng: -72.2960,
      amenities: ['Pool'], taxRate: 0.0047, images: [IMG.modern, IMG.lounge, IMG.kitchen],
      desc: 'A shingled 1901 village house with a new pool and pool house, two blocks from Main Street and the wharf.',
      rooms: [['Porch', 'Wraparound'], ['Kitchen', 'New, opens to the garden'], ['Pool house', 'With half bath']],
      hood: 'Sag Harbor Village: walk to the cinema, Long Wharf and Havens Beach.', history: [['2026-12-01', 'Listed', '$4,750,000']] }),
    L({ id: 'further-lane', address: 'Further Lane', city: 'East Hampton', region: 'New York', zip: '11937', country: 'US', status: 'sold', type: 'Estate', price: 21000000, beds: 7, baths: 9, sqft: 11000, acres: 4.5, built: 2008, badge: 'Sold', listedDays: 60, soldOn: '2026-09-18', advisor: 'camille', lat: 40.9480, lng: -72.1710,
      amenities: ['Waterfront', 'Pool', 'Tennis'], images: [IMG.greatroom, IMG.dusk, IMG.kitchen],
      desc: 'Oceanfront estate sold off-market in nine days to a buyer Camille had been tracking the street with since 2023.',
      rooms: [['Main house', '7 bedrooms'], ['Grounds', 'Tennis, pool, dune walk']], hood: 'Further Lane, East Hampton’s most private oceanfront road.',
      history: [['2026-09-18', 'Sold', '$21,000,000'], ['2026-09-09', 'Under contract', '—']] }),
    L({ id: 'belvedere-lagoon', address: 'Belvedere Lagoon', city: 'Belvedere', region: 'California', zip: '94920', country: 'US', status: 'offmarket', type: 'House', price: 9600000, beds: 5, baths: 5, sqft: 5400, acres: 0.4, built: 2004, badge: 'Off-market', listedDays: 5, advisor: 'renata', lat: 37.8730, lng: -122.4640,
      amenities: ['Waterfront'], images: [IMG.dusk, IMG.lounge, IMG.kitchen],
      desc: 'A lagoon-front house with a dock and views to Angel Island. Shown privately to qualified buyers only — request access for the full brochure.',
      rooms: [['Dock', 'Private, lagoon'], ['Living', 'Glass to the water']], hood: 'Belvedere: Tiburon ferry to San Francisco in 20 minutes.', history: [['2026-11-29', 'Private listing', 'On request']] }),
    L({ id: 'astor-townhouse', address: '1340 N Astor Street', city: 'Chicago', region: 'Illinois', zip: '60610', country: 'US', status: 'rent', type: 'Townhouse', price: 28000, beds: 5, baths: 4.5, sqft: 6200, built: 1891, badge: 'Furnished', listedDays: 11, advisor: 'ilya', lat: 41.9080, lng: -87.6280,
      amenities: ['Elevator'], images: [IMG.lounge, IMG.loft, IMG.kitchen],
      desc: 'A Gold Coast Romanesque townhouse available furnished for 12 months, with an elevator, garden and two-car garage.',
      rooms: [['Parlor floor', 'Twin salons'], ['Garden', 'Walled, south-facing']], hood: 'Astor Street, the Gold Coast’s landmark block, near Lincoln Park.', history: [['2026-11-23', 'Listed for rent', '$28,000 / mo']] }),
    L({ id: 'orient-parcel', address: 'Browns Hills Parcel', city: 'Orient', region: 'New York', zip: '11957', country: 'US', status: 'sale', type: 'Land', price: 3100000, beds: 0, baths: 0, sqft: 0, acres: 14, badge: 'Land', listedDays: 25, advisor: 'camille', lat: 41.1400, lng: -72.2900,
      amenities: ['Waterfront', 'Vineyard'], images: [IMG.dusk, IMG.dAzur],
      desc: 'Fourteen acres of former vineyard on Long Beach Bay with approvals for a 6,000 sq ft residence and pool. Bay frontage and a deeded mooring.',
      rooms: [['Approvals', '6,000 sq ft house, pool, barn'], ['Frontage', '480 ft on Long Beach Bay']], hood: 'Orient, the quiet end of the North Fork; the Cross Sound ferry is five minutes away.', history: [['2026-11-09', 'Listed', '$3,100,000']] }),
    // Skerry Point, Reine — the new development shown in the hero tour
    L({ id: 'skerry-house-4', address: 'Skerry Point, House 4', city: 'Reine', region: 'Lofoten, Norway', zip: '8390', country: 'NO', status: 'sale', type: 'House', price: 1980000, beds: 3, baths: 2, sqft: 1720, acres: 0.4, built: 2026, badge: 'New development', listedDays: 1, advisor: 'ilya', lat: 67.9325, lng: 13.0895, tags: ['newdev', 'international'],
      amenities: ['Waterfront'], taxRate: 0.003, images: [IMG.reineStreet, IMG.cabin, IMG.living, IMG.view],
      desc: 'One of seven timber homes at Skerry Point, each with its own jetty. Charred spruce cladding, triple glazing and a 6 m glass wall to the fjord.',
      rooms: [['Living', 'Glass wall, wood stove'], ['Jetty', 'Private, deep water']], hood: 'Reine, Lofoten: Bodø ferry 3.5 h, Leknes airport 50 min.', history: [['2026-12-03', 'Released', '$1,980,000']] }),
    L({ id: 'skerry-house-6', address: 'Skerry Point, House 6', city: 'Reine', region: 'Lofoten, Norway', zip: '8390', country: 'NO', status: 'sale', type: 'House', price: 2450000, beds: 4, baths: 3, sqft: 2310, acres: 0.6, built: 2026, badge: 'New development', listedDays: 1, advisor: 'ilya', lat: 67.9318, lng: 13.0912, tags: ['newdev', 'international'],
      amenities: ['Waterfront'], taxRate: 0.003, images: [IMG.cabin, IMG.living, IMG.dining, IMG.view, IMG.reineAir],
      desc: 'The largest plot at Skerry Point: a four-bedroom timber house with a 10 m glass wall facing the fjord, an open dining hall under a vaulted ceiling and a glacier for a front garden.',
      rooms: [['Living room', 'Glass wall · wood stove'], ['Dining & kitchen', 'Vaulted ceiling · 10 seats'], ['The view', 'Fjord-facing, all-day light'], ['Primary suite', 'Sauna and cold plunge']],
      hood: 'Reine, Lofoten: Bodø ferry 3.5 h, Leknes airport 50 min.', history: [['2026-12-03', 'Released', '$2,450,000']] }),
    L({ id: 'skerry-house-7', address: 'Skerry Point, House 7', city: 'Reine', region: 'Lofoten, Norway', zip: '8390', country: 'NO', status: 'sale', type: 'House', price: 2890000, beds: 5, baths: 3, sqft: 2780, acres: 0.7, built: 2026, badge: 'New development', listedDays: 1, advisor: 'ilya', lat: 67.9312, lng: 13.0930, tags: ['newdev', 'international'],
      amenities: ['Waterfront', 'Guesthouse'], taxRate: 0.003, images: [IMG.reineStreet, IMG.living, IMG.dining, IMG.view],
      desc: 'End-of-row house with a separate annex for guests, two jetties and the best sunset line at Skerry Point.',
      rooms: [['Annex', 'Guest studio'], ['Jetties', 'Two, deep water']], hood: 'Reine, Lofoten: Bodø ferry 3.5 h, Leknes airport 50 min.', history: [['2026-12-03', 'Released', '$2,890,000']] }),
  ];

  /* ---------- more inventory: every type, status, price band and feature ---------- */
  // Photo pools (Unsplash, free licence), grouped by what they show.
  const P = {
    house: ['1505843513577-22bb7d21e455', '1613490493576-7fde63acd811', '1670589953882-b94c9cb380f5', '1679364297777-1db77b6199be', '1678575326996-a1bf09b86158', '1758448756362-e323282ccbcc', '1721815693498-cc28507c0ba2', '1757524492552-d47a66a2b63e', IMG.coastal, IMG.modern],
    condo: ['1775733924031-521cd86c69cc', '1668362005281-dbcf896e8eb3', '1602082550187-3f954840a0f7', '1718491551394-ce3e61bf3167', '1669003985561-a7064b3a0e0d', '1741754014966-7396bcd443c5'],
    town: ['1625283518755-6047df2fb180', '1430285561322-7808604715df', '1605297507265-a46432d9c44d', '1698362695891-8628b6ff6802', '1576375801517-45814f908aa4', '1672626881472-b96d3eb5445e', IMG.fig],
    cabin: ['1510798831971-661eb04b3739', '1570793005386-840846445fed', '1475087542963-13ab5e611954', '1583878594798-c31409c8ab4a', '1551648746-d158bcd704e7', '1609349093648-51d2ceb5a72a'],
    land: ['1548941489-3e64750ebbaa', '1627857492021-1ace35b4c6b4', '1623614640629-2aaa06e81af6', '1574105760522-d4c21db56628', '1572183983995-2168c3c35c63', '1564998911246-d95caeca343c'],
    penthouse: ['1565623833408-d77e39b88af6', '1568115286680-d203e08a8be6', '1542928658-22251e208ac1', '1560448204-e02f11c3d0e2', '1699225741963-5e8e15e40719', '1609766857326-18a204c2cf31'],
    living: ['1583847268964-b28dc8f51f92', '1564078516393-cf04bd966897', '1598928506311-c55ded91a20c', '1618221195710-dd6b41faaea6', '1600210491892-03d54c0aaf87', IMG.greatroom, IMG.lounge],
    kitchen: ['1600489000022-c2086d79f9d4', '1556911220-bff31c812dba', '1617228069096-4638a7ffc906', '1484154218962-a197022b5858', '1622372738946-62e02505feb3', '1565538810643-b5bdb714032a', IMG.kitchen],
    dining: ['1616486886892-ff366aa67ba4', '1604578762246-41134e37f9cc', '1617806118233-18e1de247200', '1617098709804-705581f844eb', '1505409628601-edc9af17fda6'],
    bed: ['1616594039964-ae9021a400a0', '1560185893-a55cbc8c57e8', '1578683010236-d716f9a3f461', '1505693416388-ac5ce068fe85', '1562438668-bcf0ca6578f0', '1566665797739-1674de7a421a'],
    bath: ['1584622650111-993a426fbf0a', '1631889993959-41b4e9c6e3c5', '1661107259637-4e1c55462428', '1507652313519-d4e9174996dd', '1576698483491-8c43f0862543'],
    pool: ['1613977257365-aaae5a9817ff', '1596178067639-5c6e68aea6dc', '1692736933760-8a8a9b8c1b6f', '1720161263981-84281892ee4b', '1582610116397-edb318620f90'],
    office: ['1535957998253-26ae1ef29506', '1600494603989-9650cf6ddd3d', '1591382696684-38c427c7547a'],
    cellar: ['1562601579-599dec564e06', '1585553616435-2dc0a54e271d', '1578911373434-0cb395d2cbfb'],
    view: ['1672082546749-f8b3e92f21d7', '1563261515-5bfbfe4b0173', '1597061447004-d78ef784415b', '1511963039483-c8c419fa95db'],
  };
  const NOTES = {
    Arrival: ['Gated approach, motor court', 'Tree-lined drive, stone steps', 'Street frontage, private entry'],
    'Living room': ['Double-height, wood-burning fireplace', 'Glass on two sides, oak floors', 'Built-in library wall'],
    Kitchen: ['Marble island, professional range', 'Walk-in pantry, two dishwashers', 'Opens to the terrace'],
    Dining: ['Seats twelve, garden views', 'Vaulted ceiling, chandelier', 'Pocket doors to the kitchen'],
    'Primary suite': ['Dressing room, private terrace', 'Corner light, gas fireplace', 'Separate sitting room'],
    'Primary bath': ['Soaking tub, steam shower', 'Heated stone floors, double vanity', 'Window over the tub'],
    'Pool terrace': ['Heated pool, outdoor kitchen', 'Infinity edge, cabana', 'Lap pool, sun deck'],
    Study: ['Quiet corner, built-in desk', 'Wired for work, garden view'],
    'Wine cellar': ['Climate-controlled, 1,200 bottles', 'Tasting table, vaulted brick'],
    'Terrace view': ['Wraparound terrace, open views', 'Sunset side, outdoor dining'],
    'The building': ['Doorman, residents’ pool and gym', 'Full-service tower, valet'],
    'Great room': ['Open plan, glass to the view'],
    'The site': ['Level building envelope, views', 'Survey and soils report on file'],
    Approach: ['Private road frontage', 'Gated entry, utilities at the road'],
    Frontage: ['Water frontage, deeded access', 'Long views to the horizon'],
    Meadow: ['Open pasture, mature trees', 'Room for a barn and pool'],
    'At dusk': ['Best light of the day', 'West-facing, sunset line'],
  };
  const pick = (arr, i) => arr[((i % arr.length) + arr.length) % arr.length];
  const day = n => new Date(Date.UTC(2026, 11, 4) - n * 864e5).toISOString().slice(0, 10);
  const money = (n, rent) => '$' + n.toLocaleString('en-US') + (rent ? ' / mo' : '');
  const PLAN = {
    House: (i, am, beds) => [['house', 'Arrival'], ['living', 'Living room'], ['kitchen', 'Kitchen'], ['dining', 'Dining'], ['bed', 'Primary suite'], ['bath', 'Primary bath'], am.includes('Pool') && ['pool', 'Pool terrace'], beds >= 4 && ['office', 'Study']],
    Estate: (i, am) => [['house', 'Arrival'], ['living', 'Living room'], ['dining', 'Dining'], ['kitchen', 'Kitchen'], ['cellar', 'Wine cellar'], ['bed', 'Primary suite'], ['bath', 'Primary bath'], am.includes('Pool') && ['pool', 'Pool terrace']],
    Condominium: () => [['condo', 'The building'], ['penthouse', 'Living room'], ['kitchen', 'Kitchen'], ['bed', 'Primary suite'], ['bath', 'Primary bath'], ['view', 'Terrace view']],
    Townhouse: (i, am, beds) => [['town', 'Arrival'], ['living', 'Living room'], ['kitchen', 'Kitchen'], ['dining', 'Dining'], ['bed', 'Primary suite'], ['bath', 'Primary bath'], beds >= 4 && ['office', 'Study']],
    Land: () => [['land', 'Approach'], ['land', 'The site'], ['land', 'Frontage'], ['land', 'Meadow'], ['land', 'At dusk']],
  };
  const DESC = {
    House: (r) => `A ${r.beds}-bedroom house in ${r.city}${r.am.includes('Waterfront') ? ', set right on the water' : ''}, built in ${r.built} and finished in natural stone, plaster and oak. Light from three sides, a kitchen that opens to the garden${r.am.includes('Pool') ? ' and the pool' : ''}, and a primary suite set apart from the rest of the house.`,
    Estate: (r) => `An estate of ${r.acres} acres in ${r.city}, with a ${r.beds}-bedroom main house${r.am.includes('Guesthouse') ? ', a separate guest house' : ''}${r.am.includes('Vineyard') ? ', a working vineyard' : ''}${r.am.includes('Tennis') ? ' and a tennis court' : ''}. Formal rooms for entertaining, private wings for family, and grounds that need no apology.`,
    Condominium: (r) => `A ${r.beds}-bedroom residence ${r.sqft > 3500 ? 'occupying most of its floor ' : ''}in ${r.city}, with ceilings over ten feet, floor-to-ceiling glass and a building that handles everything else: ${r.am.includes('Pool') ? 'pool, ' : ''}gym, concierge and parking.`,
    Townhouse: (r) => `A ${r.built < 1950 ? 'restored ' + r.built : 'new'} townhouse in ${r.city} on ${r.sqft.toLocaleString('en-US')} sq ft over several floors, with a garden at the back${r.am.includes('Elevator') ? ', an elevator to every level' : ''} and the kind of street you can walk at night.`,
    Land: (r) => `${r.acres} acres in ${r.city}${r.am.includes('Waterfront') ? ' with water frontage' : ''}${r.am.includes('Vineyard') ? ', currently under vine' : ''}. Surveyed, with road access and utilities nearby — bring an architect.`,
  };
  const HOOD = (r) => `${r.city}, ${r.region}: restaurants, schools and the ${r.am.includes('Waterfront') ? 'waterfront' : 'town centre'} within a short drive; the nearest airport is under an hour away.`;
  // [id, address, city, region, zip, country, status, type, price, beds, baths, sqft, acres, built, advisor, lat, lng, amenities, tags, badge, listedDays, open]
  const ROWS = [
    ['dune-road-112', '112 Dune Road', 'Southampton', 'New York', '11968', 'US', 'sale', 'House', 7950000, 5, 5.5, 5200, 1.2, 2014, 'camille', 40.859, -72.43, 'Waterfront|Pool', '', 'Bayfront', 7],
    ['blue-jay-9', '9 Blue Jay Way', 'Los Angeles', 'California', '90069', 'US', 'sale', 'House', 6250000, 4, 5, 4600, 0.4, 2018, 'marcus', 34.103, -118.388, 'Pool', '', 'City view', 5, 'Open Sun 1–4pm'],
    ['pine-island-21', '21 Pine Island Road', 'Miami Beach', 'Florida', '33139', 'US', 'sale', 'House', 13900000, 6, 7, 7800, 0.6, 2021, 'priya', 25.79, -80.15, 'Waterfront|Pool|Elevator', '', 'Bay dock', 10],
    ['cottage-row-5', '5 Cottage Row', 'Mill Valley', 'California', '94941', 'US', 'sale', 'House', 1690000, 2, 2, 1450, 0.2, 1938, 'renata', 37.901, -122.539, '', '', 'Cottage', 15],
    ['lakeview-2210', '2210 Lakeview Avenue', 'Lake Forest', 'Illinois', '60045', 'US', 'sale', 'House', 4200000, 5, 4.5, 5600, 2, 1926, 'ilya', 42.24, -87.833, 'Waterfront|Tennis', '', 'Lake Michigan', 22],
    ['paradise-drive-40', '40 Paradise Drive', 'Tiburon', 'California', '94920', 'US', 'rent', 'House', 18500, 4, 3, 3600, 0.5, 2002, 'renata', 37.879, -122.46, 'Waterfront|Pool', '', 'Furnished', 6],
    ['snowmass-creek', 'Snowmass Creek Ranch House', 'Snowmass', 'Colorado', '81654', 'US', 'sold', 'House', 5600000, 4, 4, 4300, 35, 2011, 'dov', 39.277, -106.96, 'Guesthouse', '', 'Sold', 45],
    ['cove-way-6', '6 Cove Way', 'Sentosa Cove', 'Singapore', '098', 'SG', 'rent', 'House', 42000, 5, 5, 6400, null, 2012, 'priya', 1.244, 103.842, 'Waterfront|Pool', 'international', 'Berth', 9],
    ['legare-38', '38 Legare Street', 'Charleston', 'South Carolina', '29401', 'US', 'offmarket', 'House', 5900000, 5, 5, 5100, 0.5, 1790, 'priya', 32.772, -79.933, 'Guesthouse', '', 'Off-market', 3],
    ['lidingo-glass-house', 'Lidingö Glass House', 'Stockholm', 'Sweden', '181 62', 'SE', 'sale', 'House', 3650000, 4, 3, 2900, 0.5, 2019, 'ilya', 59.36, 18.15, 'Waterfront', 'international', 'Architect', 12],
    ['bridge-row-1', 'Bridge Row, House 1', 'Reine', 'Lofoten, Norway', '8390', 'NO', 'sale', 'House', 1750000, 3, 2, 1650, 0.3, 2027, 'ilya', 67.934, -13.095, 'Waterfront', 'newdev|international', 'New development', 1],
    ['bridge-row-3', 'Bridge Row, House 3', 'Reine', 'Lofoten, Norway', '8390', 'NO', 'sale', 'House', 2190000, 4, 3, 2150, 0.5, 2027, 'ilya', 67.935, -13.098, 'Waterfront|Guesthouse', 'newdev|international', 'New development', 1],
    ['malibu-colony-28', '28 Malibu Colony Road', 'Malibu', 'California', '90265', 'US', 'sale', 'House', 22500000, 5, 6, 5900, 0.5, 2016, 'marcus', 34.032, -118.69, 'Waterfront|Pool', '', 'Beachfront', 19],
    ['hope-ranch-estate', 'Las Palmas Estate, Hope Ranch', 'Santa Barbara', 'California', '93110', 'US', 'sale', 'Estate', 14750000, 7, 9, 10500, 4.2, 2004, 'marcus', 34.43, -119.765, 'Pool|Tennis|Guesthouse', '', 'Ocean view', 16],
    ['chateau-sainte-croix', 'Château Sainte-Croix', 'Grasse', 'Côte d’Azur, France', '06130', 'FR', 'sale', 'Estate', 9800000, 9, 9, 11800, 22, 1780, 'marcus', 43.658, 6.923, 'Pool|Vineyard|Guesthouse', 'international', 'Vineyard', 33],
    ['meadow-lane-estate', 'Meadow Lane Estate', 'Southampton', 'New York', '11968', 'US', 'rent', 'Estate', 150000, 9, 11, 14000, 5, 2012, 'camille', 40.867, -72.39, 'Waterfront|Pool|Tennis|Guesthouse', '', 'Summer season', 2],
    ['emirates-hills-mansion', 'Emirates Hills Mansion', 'Dubai', 'Dubai, UAE', '', 'AE', 'sale', 'Estate', 32000000, 8, 10, 19000, 1.1, 2019, 'priya', 25.07, 55.17, 'Pool|Elevator|Tennis', 'international', 'Golf view', 21],
    ['villa-tremezzina', 'Villa Tremezzina', 'Tremezzo', 'Lake Como, Italy', '22016', 'IT', 'offmarket', 'Estate', 27000000, 10, 11, 15000, 5.5, 1870, 'renata', 45.987, 9.228, 'Waterfront|Pool|Guesthouse|Elevator', 'international', 'Private', 8],
    ['moon-mountain-estate', 'Moon Mountain Vineyard Estate', 'Glen Ellen', 'California', '95442', 'US', 'sale', 'Estate', 11500000, 6, 7, 8200, 48, 2008, 'renata', 38.36, -122.52, 'Pool|Vineyard|Guesthouse', '', 'Vineyard', 27],
    ['starwood-compound', 'Starwood Compound', 'Aspen', 'Colorado', '81611', 'US', 'sold', 'Estate', 38000000, 8, 10, 14500, 10, 2015, 'dov', 39.215, -106.88, 'Pool|Elevator|Guesthouse|Tennis', '', 'Sold', 70],
    ['fish-creek-ranch', 'Fish Creek Ranch', 'Wilson', 'Wyoming', '83014', 'US', 'sale', 'Estate', 19500000, 6, 8, 9800, 62, 2010, 'dov', 43.5, -110.875, 'Guesthouse|Waterfront', '', 'Ranch', 14],
    ['w57-71', '157 West 57th Street, 71', 'New York', 'New York', '10019', 'US', 'sale', 'Condominium', 16500000, 4, 5.5, 4800, null, 2014, 'camille', 40.7655, -73.979, 'Elevator|Pool', '', 'Park view', 8, 'Open Thu 5–7pm'],
    ['laight-loft-4', '52 Laight Street, Loft 4', 'New York', 'New York', '10013', 'US', 'sale', 'Condominium', 4450000, 3, 2.5, 2600, null, 1910, 'camille', 40.723, -74.009, 'Elevator', '', 'Loft', 11],
    ['lakeshore-3802', '800 N Lake Shore Drive, 3802', 'Chicago', 'Illinois', '60611', 'US', 'sale', 'Condominium', 1250000, 2, 2, 1650, null, 2008, 'ilya', 41.897, -87.617, 'Elevator|Pool', '', 'Lake view', 4],
    ['wilshire-ph', '10500 Wilshire, Penthouse', 'Los Angeles', 'California', '90024', 'US', 'sale', 'Condominium', 8900000, 3, 4, 4100, null, 2020, 'marcus', 34.06, -118.43, 'Elevator|Pool', '', 'Penthouse', 13],
    ['marina-gate-5401', 'Marina Gate II, 5401', 'Dubai Marina', 'Dubai, UAE', '', 'AE', 'rent', 'Condominium', 14500, 3, 3, 2300, null, 2018, 'priya', 25.085, 55.145, 'Elevator|Pool|Waterfront', 'international', 'Sea view', 7],
    ['brickell-4801', '1000 Brickell Plaza, 4801', 'Miami', 'Florida', '33131', 'US', 'sale', 'Condominium', 2350000, 3, 3, 2100, null, 2026, 'priya', 25.765, -80.192, 'Elevator|Pool|Waterfront', 'newdev', 'New development', 2],
    ['dancing-bear-301', 'Dancing Bear Residences, 301', 'Aspen', 'Colorado', '81611', 'US', 'rent', 'Condominium', 32000, 3, 3.5, 2400, null, 2013, 'dov', 39.187, -106.819, 'Elevator|Pool', '', 'Ski season', 5],
    ['mount-street-5', '12 Mount Street, Flat 5', 'London', 'United Kingdom', 'W1K 2RD', 'GB', 'sale', 'Condominium', 7600000, 3, 3, 2500, null, 1890, 'marcus', 51.51, -0.151, 'Elevator', 'international', 'Mayfair', 20],
    ['the-reef-1802', 'The Reef, 18-02', 'Sentosa Cove', 'Singapore', '098', 'SG', 'sale', 'Condominium', 3900000, 3, 3, 2200, null, 2014, 'priya', 1.247, 103.837, 'Elevator|Pool|Waterfront', 'international', 'Marina', 24],
    ['riverline-12b', 'Riverline Residences, 12B', 'Chicago', 'Illinois', '60607', 'US', 'sale', 'Condominium', 985000, 1, 1.5, 1100, null, 2027, 'ilya', 41.88, -87.639, 'Elevator|Pool', 'newdev', 'New development', 1],
    ['madison-ph', '1001 W Madison, Penthouse', 'Chicago', 'Illinois', '60607', 'US', 'sold', 'Condominium', 3200000, 3, 3, 3000, null, 2016, 'ilya', 41.882, -87.653, 'Elevator', '', 'Sold', 38],
    ['nordhavn-flat', 'Nordhavn Harbour Flat', 'Copenhagen', 'Denmark', '2150', 'DK', 'sale', 'Condominium', 2600000, 3, 2, 1900, null, 2026, 'ilya', 55.717, 12.597, 'Waterfront|Elevator', 'international|newdev', 'New development', 6],
    ['cpw-duplex', 'Central Park West, Duplex', 'New York', 'New York', '10024', 'US', 'offmarket', 'Condominium', 24000000, 5, 6, 6500, null, 1931, 'camille', 40.783, -73.972, 'Elevator', '', 'Private', 4],
    ['grove-street-14', '14 Grove Street', 'New York', 'New York', '10014', 'US', 'sale', 'Townhouse', 11250000, 5, 4.5, 4900, null, 1834, 'camille', 40.733, -74.004, 'Elevator', '', 'Garden', 9, 'Open Sun 12–2pm'],
    ['louisburg-square-7', '7 Louisburg Square', 'Boston', 'Massachusetts', '02108', 'US', 'sale', 'Townhouse', 6800000, 5, 4, 5000, null, 1840, 'camille', 42.358, -71.069, '', '', 'Historic', 17],
    ['tradd-street-48', '48 Tradd Street', 'Charleston', 'South Carolina', '29401', 'US', 'rent', 'Townhouse', 12500, 3, 2.5, 2400, null, 1770, 'priya', 32.776, -79.93, '', '', 'Furnished', 8],
    ['fremont-2140', '2140 N Fremont Street', 'Chicago', 'Illinois', '60614', 'US', 'sale', 'Townhouse', 2475000, 4, 3.5, 3900, null, 2017, 'ilya', 41.921, -87.651, 'Elevator', '', 'Garage', 14],
    ['lansdowne-mews', 'Lansdowne Mews, No. 4', 'London', 'United Kingdom', 'W11 3BH', 'GB', 'sale', 'Townhouse', 5400000, 4, 3, 2800, null, 1860, 'marcus', 51.511, -0.203, '', 'international', 'Mews', 26],
    ['jones-street-row', 'Jones Street Row House', 'Savannah', 'Georgia', '31401', 'US', 'sold', 'Townhouse', 1850000, 3, 3, 2700, null, 1855, 'priya', 32.072, -81.095, '', '', 'Sold', 30],
    ['montecito-row-3', 'Montecito Row, No. 3', 'Montecito', 'California', '93108', 'US', 'sale', 'Townhouse', 3950000, 3, 3.5, 2600, null, 2026, 'marcus', 34.421, -119.64, 'Pool', 'newdev', 'New development', 3],
    ['waldo-point', 'Waldo Point Townhome', 'Sausalito', 'California', '94965', 'US', 'offmarket', 'Townhouse', 2900000, 3, 2, 2100, null, 2011, 'renata', 37.873, -122.502, 'Waterfront', '', 'Off-market', 4],
    ['romero-ridge-lot', 'Romero Canyon Ridge Lot', 'Montecito', 'California', '93108', 'US', 'sale', 'Land', 4900000, 0, 0, 0, 12, null, 'marcus', 34.46, -119.6, '', '', 'Ocean view', 35],
    ['castle-creek-parcel', 'Castle Creek Parcel', 'Aspen', 'Colorado', '81611', 'US', 'sale', 'Land', 7200000, 0, 0, 0, 35, null, 'dov', 39.15, -106.845, 'Waterfront', '', 'River', 28],
    ['pognana-plot', 'Hillside Plot, Pognana', 'Pognana Lario', 'Lake Como, Italy', '22020', 'IT', 'sale', 'Land', 1450000, 0, 0, 0, 3.2, null, 'renata', 45.882, 9.15, 'Waterfront', 'international', 'Lake view', 40],
    ['main-road-farm', 'Main Road Farm Parcel', 'Cutchogue', 'New York', '11935', 'US', 'sale', 'Land', 1950000, 0, 0, 0, 22, null, 'camille', 41.01, -72.485, 'Vineyard', '', 'Farm', 18],
    ['skerry-plot-9', 'Skerry Point, Plot 9', 'Reine', 'Lofoten, Norway', '8390', 'NO', 'sale', 'Land', 690000, 0, 0, 0, 0.8, null, 'ilya', 67.931, -13.083, 'Waterfront', 'international|newdev', 'New development', 2],
    ['sea-ranch-acreage', 'Sea Ranch Acreage', 'The Sea Ranch', 'California', '95497', 'US', 'sold', 'Land', 1300000, 0, 0, 0, 6, null, 'renata', 38.715, -123.455, 'Waterfront', '', 'Sold', 55],
    ['frond-k-plot', 'Frond K Plot', 'Palm Jumeirah', 'Dubai, UAE', '', 'AE', 'offmarket', 'Land', 12000000, 0, 0, 0, 0.4, null, 'priya', 25.119, 55.129, 'Waterfront', 'international', 'Private', 6],
  ];
  ROWS.forEach(([id, address, city, region, zip, country, status, type, price, beds, baths, sqft, acres, built, advisor, lat, lng, am, tg, badge, listedDays, open], i) => {
    am = am ? am.split('|') : []; const tags = tg ? tg.split('|') : [];
    const r = { city, region, beds, sqft, acres, built, am };
    const exteriorPool = type === 'House' && /Aspen|Snowmass|Wilson|Reine|Stockholm/.test(city) ? 'cabin' : null;
    const tour = PLAN[type](i, am, beds).filter(Boolean).map(([pool, name], j) => {
      const src = j === 0 && exteriorPool ? exteriorPool : pool;
      return { img: pick(P[src], i * 3 + j), name, note: pick(NOTES[name] || [''], i + j) };
    });
    const rent = status === 'rent';
    const history = status === 'sold' ? [[day(listedDays - 30), 'Sold', money(price)], [day(listedDays), 'Listed', money(Math.round(price * 1.06 / 1000) * 1000)]]
      : status === 'offmarket' ? [[day(listedDays), 'Private listing', 'On request']]
      : [[day(listedDays), rent ? 'Listed for rent' : 'Listed', money(price, rent)]];
    listings.push(L({ id, address, city, region, zip, country, status, type, price, beds, baths, sqft, acres, built, advisor, lat, lng, badge, listedDays, open,
      amenities: am, tags, hoa: type === 'Condominium' ? Math.round(sqft * 1.3) : 0, taxRate: country === 'US' ? 0.011 : 0.004,
      soldOn: status === 'sold' ? day(listedDays - 30) : undefined,
      images: tour.map(s => s.img), tour,
      desc: DESC[type](r), rooms: tour.slice(1).map(s => [s.name, s.note]), hood: HOOD(r), history }));
  });

  /* ---------- a walk-through tour for every listing ---------- */
  const LABEL = { [IMG.coastal]: 'Arrival', [IMG.loft]: 'Living & dining', [IMG.alder]: 'Arrival', [IMG.serena]: 'Arrival', [IMG.fig]: 'Arrival', [IMG.aspen]: 'Arrival', [IMG.greatroom]: 'Great room', [IMG.kitchen]: 'Kitchen', [IMG.dusk]: 'At dusk', [IMG.modern]: 'Arrival', [IMG.lounge]: 'Living room', [IMG.dAspen]: 'The setting', [IMG.dAzur]: 'The setting', [IMG.dPalm]: 'The setting', [IMG.dComo]: 'The setting', [IMG.dSentosa]: 'The setting', [IMG.reineAir]: 'From the air', [IMG.reineStreet]: 'The street', [IMG.cabin]: 'Arrival', [IMG.living]: 'Living room', [IMG.dining]: 'Dining & kitchen', [IMG.view]: 'The view' };
  const SPOTS = [[58, 46], [42, 56], [64, 38], [36, 44], [54, 62], [47, 34], [62, 54], [40, 40]];
  listings.forEach((l, i) => {
    if (!l.tour) {
      const seen = new Set();
      l.tour = l.images.filter(id => !seen.has(id) && seen.add(id)).map((id, j) => ({ img: id, name: LABEL[id] || 'Interior', note: ((l.rooms || []).find(r => LABEL[id] && r[0].toLowerCase().includes(LABEL[id].split(' ')[0].toLowerCase())) || [])[1] || pick(NOTES[LABEL[id]] || ['Natural light, considered details'], i + j) }));
      const extra = l.type === 'Land' ? [['land', 'The site'], ['land', 'Meadow'], ['land', 'At dusk']] : [['bed', 'Primary suite'], ['bath', 'Primary bath'], ['dining', 'Dining']];
      for (let k = 0; l.tour.length < 5 && k < extra.length; k++) {
        const [pool, name] = extra[k];
        if (l.tour.some(s => s.name === name)) continue;
        l.tour.push({ img: pick(P[pool], i + k), name, note: pick(NOTES[name], i + k) });
      }
      l.images = l.tour.map(s => s.img);
    }
    l.tour.forEach((s, j) => { const [x, y] = pick(SPOTS, i + j); s.x = x; s.y = y; });
  });

  const destinations = [
    { name: 'Aspen', sub: 'Colorado', q: 'Aspen', img: IMG.dAspen },
    { name: 'Côte d’Azur', sub: 'France', q: 'Côte d’Azur', img: IMG.dAzur },
    { name: 'Palm Jumeirah', sub: 'United Arab Emirates', q: 'Palm Jumeirah', img: IMG.dPalm },
    { name: 'Lake Como', sub: 'Italy', q: 'Lake Como', img: IMG.dComo },
    { name: 'Sentosa Cove', sub: 'Singapore', q: 'Sentosa', img: IMG.dSentosa },
  ];

  const articles = [
    { id: 'dune-line', kicker: 'Q3 2026 · Coastal', title: 'Why dune-line inventory stopped trading in August', img: IMG.dComo,
      dek: 'Three closings in ninety days, all off-market. What the quiet actually signals for sellers holding through winter.',
      body: ['Between June and August, not a single dune-line house between Southampton and Amagansett traded on the open market. Three did trade — all privately, all within 4% of their sellers’ numbers.', 'The quiet is not weakness. Owners who bought in 2020 and 2021 have low-rate debt and no reason to sell into a thin August. Buyers, meanwhile, have stopped waiting for listings and started writing letters.', 'For sellers holding through winter, our advice is the same as it was in spring: price to the second offer, not the first, and let a short private window do the work before the public one.'] },
    { id: 'eleven-day', kicker: 'Field note', title: 'The eleven-day listing, examined', img: IMG.lounge,
      dek: 'A pre-market strategy that priced to the second offer instead of the first — and what it cost to hold the line.',
      body: ['When 88 Alder Lane came to us, the sellers wanted a number the comps did not support. We agreed to test it — for eleven days, privately, with twenty qualified buyers.', 'Two offers came in. Neither was the seller’s number. The second, though, was 6% above the first and came with no contingencies. That is the offer we priced the public listing against.', 'Holding the line cost three weeks and one price adjustment. It also set the ceiling for every mid-century sale in Mill Valley since.'] },
    { id: 'quarterly', kicker: 'The Quarterly · Q4 2026', title: 'Forty-two markets, one page', img: IMG.reineAir,
      dek: 'Our desk’s read on every market we cover — inventory, days on market and where the next quarter is heading.',
      body: ['Inventory across our 42 markets is down 11% year on year, and median days on market is up four days, to 61. Those two numbers usually move together; this year they did not.', 'The exception is new development. Buyers are paying a premium for finished, low-maintenance product — Skerry Point in Lofoten sold three of seven homes before release.', 'Next quarter we expect rate relief to bring sellers back before it brings buyers, and a short window in late winter where well-priced homes will trade fast.'] },
  ];

  const pages = {
    about: { title: 'About Meridian', body: ['Meridian is a private residential brokerage founded in 1974. Our 1,104 advisors work in 42 markets and close fewer homes each than most of the industry — by design.', 'Every listing is read by our research desk before it goes to market, and every advisor is measured on outcomes, not volume.'] },
    offices: { title: 'Offices', body: ['New York — 640 Madison Avenue · East Hampton — 22 Main Street · Montecito — 1250 Coast Village Road · Chicago — 900 N Michigan Avenue · Charleston — 2 Broad Street · Aspen — 520 E Durant Avenue · London · Paris · Dubai · Singapore · Oslo.', 'Every office is open Monday to Saturday, 9am to 6pm local time. Viewings are available seven days a week by appointment.'] },
    careers: { title: 'Careers', body: ['We hire a small number of advisors each year, usually people with a decade in something else first: architecture, law, finance, hospitality.', 'We also hire for research, marketing and client services. Send a note about yourself and the market you know best.'], form: 'careers' },
    marketing: { title: 'Marketing program', body: ['Every Meridian listing gets architectural photography, a film, a printed brochure and a private preview to our buyer list before it goes public.', 'For homes over $5M we add a research memo that prices the house against the second-best offer we expect, not the first.'] },
    privateclient: { title: 'Private client', body: ['For buyers and sellers who need discretion: off-market search, sealed-bid sales, NDAs for every party, and a single advisor across markets.'] },
    staging: { title: 'Staging', body: ['Our in-house design studio stages homes with furniture from our own collection. Most stagings are installed within ten days and are included in our fee for homes listed above $3M.'] },
    privacy: { title: 'Privacy', body: ['We collect only what you send us through our forms and the homes you save. We never sell or share your address or contact details. Ask us to delete your data at any time: privacy@meridian.example.'] },
    terms: { title: 'Terms', body: ['Listing information is deemed reliable but not guaranteed and should be independently verified. Prices, availability and specifications can change without notice.'] },
    accessibility: { title: 'Accessibility', body: ['We aim to meet WCAG 2.2 AA. If anything on this site is hard to use with your setup, tell us at access@meridian.example and we will fix it or help you directly.'] },
    licensing: { title: 'Licensing', body: ['Meridian Brokerage LLC is a licensed real estate broker in every US state where it operates, with affiliated licensed partners abroad. Equal Housing Opportunity.'] },
  };

  window.MERIDIAN_DATA = { U, IMG, advisors, listings, destinations, articles, pages };
})();
