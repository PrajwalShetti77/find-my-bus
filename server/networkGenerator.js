// Deterministic Karnataka bus stand & route network generator (Demo data only)

const RTO_BY_DISTRICT = {
  'Bengaluru Urban': 'KA-01',
  'Bengaluru Rural': 'KA-43',
  'Mysuru': 'KA-09',
  'Dakshina Kannada': 'KA-19',
  'Dharwad': 'KA-25',
  'Belagavi': 'KA-22',
  'Kalaburagi': 'KA-32',
  'Bidar': 'KA-38',
  'Raichur': 'KA-36',
  'Vijayapura': 'KA-28',
  'Bagalkot': 'KA-29',
  'Hassan': 'KA-13',
  'Shivamogga': 'KA-14',
  'Davangere': 'KA-17',
  'Tumakuru': 'KA-06',
  'Kolar': 'KA-07',
  'Ramanagara': 'KA-42',
  'Mandya': 'KA-11',
  'Chamarajanagar': 'KA-10',
  'Kodagu': 'KA-12',
  'Chikkamagaluru': 'KA-18',
  'Udupi': 'KA-20',
  'Uttara Kannada': 'KA-30',
  'Gadag': 'KA-26',
  'Haveri': 'KA-27',
  'Koppal': 'KA-37',
  'Ballari': 'KA-34',
  'Chitradurga': 'KA-16',
  'Vijayanagara': 'KA-35',
  'Yadgir': 'KA-33',
  'Chikkaballapur': 'KA-40'
}

// Taluk & Bengaluru Zonal Sub-RTO offices in Karnataka
const RTO_BY_PLACE = {
  'rajajinagar': ['KA-02', 'Rajajinagar RTO'],
  'malleswaram': ['KA-02', 'Rajajinagar RTO'],
  'indiranagar': ['KA-03', 'Indiranagar RTO'],
  'domlur': ['KA-03', 'Indiranagar RTO'],
  'yeshwanthpur': ['KA-04', 'Yeshwanthpur RTO'],
  'peenya': ['KA-04', 'Yeshwanthpur RTO'],
  'jayanagar': ['KA-05', 'Jayanagar RTO'],
  'koramangala': ['KA-01', 'Koramangala RTO'],
  'btm layout': ['KA-05', 'Jayanagar RTO'],
  'silk board': ['KA-01', 'Koramangala RTO'],
  'banashankari': ['KA-05', 'Jayanagar RTO'],
  'kgf': ['KA-08', 'KGF RTO'],
  'kgf (robertsonpet)': ['KA-08', 'KGF RTO'],
  'sagara': ['KA-15', 'Sagara RTO'],
  'puttur': ['KA-21', 'Puttur RTO'],
  'sullia': ['KA-21', 'Puttur RTO'],
  'chikkodi': ['KA-23', 'Chikkodi RTO'],
  'nippani': ['KA-23', 'Chikkodi RTO'],
  'bailhongal': ['KA-24', 'Bailhongal RTO'],
  'savadatti': ['KA-24', 'Bailhongal RTO'],
  'sirsi': ['KA-31', 'Sirsi RTO'],
  'siddapur': ['KA-31', 'Sirsi RTO'],
  'bhalki': ['KA-39', 'Bhalki RTO'],
  'kengeri': ['KA-41', 'Jnanabharathi / Kengeri RTO'],
  'vijayanagar': ['KA-02', 'Rajajinagar / Vijayanagar RTO'],
  'tiptur': ['KA-44', 'Tiptur RTO'],
  'hunsur': ['KA-45', 'Hunsur RTO'],
  'sakleshpur': ['KA-46', 'Sakleshpur RTO'],
  'honavar': ['KA-47', 'Honnavar RTO'],
  'bhatkal': ['KA-47', 'Honnavar RTO'],
  'kumta': ['KA-47', 'Honnavar RTO'],
  'jamkhandi': ['KA-48', 'Jamkhandi RTO'],
  'mudhol': ['KA-48', 'Jamkhandi RTO'],
  'mahalingpur': ['KA-48', 'Jamkhandi RTO'],
  'rabakavi-banahatti': ['KA-48', 'Jamkhandi RTO'],
  'terdal': ['KA-48', 'Jamkhandi RTO'],
  'gokak': ['KA-49', 'Gokak RTO'],
  'mudalagi': ['KA-49', 'Gokak RTO'],
  'yelahanka': ['KA-50', 'Yelahanka RTO'],
  'electronic city': ['KA-51', 'Electronic City RTO'],
  'anekal': ['KA-59', 'Chandapura / Anekal RTO'],
  'nelamangala': ['KA-52', 'Nelamangala RTO'],
  'kr puram': ['KA-53', 'KR Puram RTO'],
  'whitefield': ['KA-53', 'KR Puram RTO'],
  'marathahalli': ['KA-53', 'KR Puram RTO'],
  'nagamangala': ['KA-54', 'Nagamangala RTO'],
  'kr pet': ['KA-54', 'Nagamangala RTO'],
  'basavakalyan': ['KA-56', 'Basavakalyan RTO'],
  'hebbal': ['KA-04', 'Hebbal / Yeshwanthpur RTO'],
  'hubballi': ['KA-63', 'Hubballi East RTO'],
  'madhugiri': ['KA-64', 'Madhugiri RTO'],
  'dandeli': ['KA-65', 'Dandeli RTO'],
  'haliyal': ['KA-65', 'Dandeli RTO'],
  'tarikere': ['KA-66', 'Tarikere RTO'],
  'chintamani': ['KA-67', 'Chintamani RTO'],
  'ranebennur': ['KA-68', 'Ranebennur RTO'],
  'ramdurg': ['KA-69', 'Ramdurg RTO'],
  'bantwal': ['KA-70', 'Bantwal RTO'],
  'athani': ['KA-71', 'Athani RTO']
}

export function getRtoInfo(cityName = '', districtName = '', standName = '') {
  const cKey = String(cityName).toLowerCase().trim()
  const sKey = String(standName).toLowerCase()
  if (sKey.includes('shantinagar') || cKey === 'shantinagar') return { rtoCode: 'KA-57', rtoOffice: 'Shantinagar / BMTC RTO (KA-57)' }
  if (sKey.includes('electronic city')) return { rtoCode: 'KA-51', rtoOffice: 'Electronic City RTO (KA-51)' }
  if (RTO_BY_PLACE[cKey]) {
    const [code, office] = RTO_BY_PLACE[cKey]
    return { rtoCode: code, rtoOffice: `${office} (${code})` }
  }
  const distCode = RTO_BY_DISTRICT[districtName] || 'KA-01'
  return { rtoCode: distCode, rtoOffice: `${districtName || cityName} RTO (${distCode})` }
}

// Accurate coordinates for Karnataka districts, taluks, towns, and major hubs
const PLACE_COORDS = {
  // Bengaluru Urban & Rural
  'bengaluru': [12.9767, 77.5713], 'yelahanka': [13.1005, 77.5940], 'kengeri': [12.9077, 77.4820],
  'whitefield': [12.9698, 77.7499], 'electronic city': [12.8352, 77.6602], 'anekal': [12.7109, 77.6956],
  'attibele': [12.7793, 77.7703], 'jigani': [12.7830, 77.6430], 'sarjapur': [12.8615, 77.7850],
  'devanahalli': [13.2460, 77.7120], 'doddaballapura': [13.2930, 77.5430], 'hosakote': [13.0710, 77.7968],
  'nelamangala': [13.0978, 77.3972], 'vijayapura': [13.2950, 77.8010], 'hebbal': [13.0350, 77.5970],
  'yeshwanthpur': [13.0219, 77.5500], 'koramangala': [12.9270, 77.6270], 'jayanagar': [12.9254, 77.5833],
  'kr puram': [13.0003, 77.6960], 'marathahalli': [12.9560, 77.7010], 'silk board': [12.9174, 77.6227],
  'peenya': [13.0285, 77.5197], 'banashankari': [12.9255, 77.5468],

  // Bagalkot
  'bagalkot': [16.1897, 75.6966], 'badami': [15.9170, 75.6775], 'bilagi': [16.3450, 75.6190],
  'guledgudda': [16.0500, 75.7860], 'hungund': [16.0600, 76.0610], 'ilkal': [15.9610, 76.1200],
  'jamkhandi': [16.5045, 75.2912], 'mahalingpur': [16.3860, 75.1190], 'mudhol': [16.3448, 75.2873],
  'rabakavi-banahatti': [16.4730, 75.1150], 'rabakavi': [16.4730, 75.1150], 'banahatti': [16.4840, 75.1060],
  'terdal': [16.4940, 75.0490], 'kerur': [16.0170, 75.5650], 'kudalasangama': [16.2080, 76.0680],
  'lokapur': [16.1650, 75.3670], 'aihole': [16.0185, 75.8825], 'pattadakal': [15.9484, 75.8178],

  // Belagavi
  'belagavi': [15.8540, 74.5083], 'athani': [16.7278, 75.0631], 'bailhongal': [15.8130, 74.8610],
  'chikkodi': [16.4306, 74.5887], 'gokak': [16.1695, 74.8235], 'hukkeri': [16.2280, 74.6020],
  'kagwad': [16.6950, 74.7310], 'khanapur': [15.6370, 74.5090], 'kittur': [15.5990, 74.7910],
  'mudalagi': [16.3430, 74.9480], 'nippani': [16.4030, 74.3820], 'raibag': [16.4910, 74.7730],
  'ramdurg': [15.9460, 75.2980], 'savadatti': [15.7740, 75.1180], 'yaragatti': [15.9660, 75.0250],
  'sankeshwar': [16.2590, 74.4840], 'kudachi': [16.6310, 74.8550],

  // Dharwad, Gadag, Haveri
  'dharwad': [15.4600, 75.0100], 'hubballi': [15.3524, 75.1310], 'alnavar': [15.4290, 74.7380],
  'annigeri': [15.4250, 75.4360], 'kalghatgi': [15.1820, 74.9710], 'kundgol': [15.2560, 75.2470],
  'navalgund': [15.5700, 75.3700], 'gadag': [15.4322, 75.6248], 'gajendragad': [15.7360, 75.9750],
  'lakshmeshwar': [15.1280, 75.4730], 'mundargi': [15.2070, 75.8840], 'nargund': [15.7230, 75.3800],
  'ron': [15.6990, 75.7330], 'shirhatti': [15.2350, 75.5810], 'haveri': [14.7935, 75.4001],
  'byadgi': [14.6770, 75.4890], 'hanagal': [14.7690, 75.1260], 'hirekerur': [14.4520, 75.3900],
  'ranebennur': [14.6248, 75.6356], 'rattihalli': [14.4210, 75.5070], 'savanur': [14.9720, 75.3440],
  'shiggaon': [14.9920, 75.2220], 'bankapura': [14.9180, 75.2650],

  // Vijayapura
  'almel': [16.9240, 76.2150], 'babaleshwar': [16.6540, 75.5340], 'basavana bagewadi': [16.5770, 75.9730],
  'chadchan': [17.3090, 75.6690], 'devar hipparagi': [16.8140, 76.0590], 'indi': [17.1750, 75.9550],
  'kolhar': [16.4330, 75.8390], 'muddebihal': [16.3370, 76.1320], 'nidagundi': [16.3920, 75.8990],
  'sindagi': [16.9170, 76.2350], 'talikoti': [16.4730, 76.3100], 'tikota': [16.8460, 75.5240],

  // Kalyana Karnataka (Kalaburagi, Bidar, Raichur, Koppal, Ballari, Vijayanagara, Yadgir)
  'kalaburagi': [17.3303, 76.8206], 'afzalpur': [17.2040, 76.3570], 'aland': [17.5620, 76.5820],
  'chincholi': [17.4610, 77.4190], 'chittapur': [17.1150, 77.0840], 'jevargi': [17.0180, 76.7680],
  'kalagi': [17.3520, 77.1520], 'kamalapur': [17.5750, 76.9820], 'sedam': [17.1700, 77.2800],
  'shahabad': [17.1290, 76.9350], 'yadrami': [16.9180, 76.5050], 'wadi': [17.0520, 76.9930],
  'bidar': [17.9140, 77.5200], 'aurad': [18.2480, 77.4200], 'basavakalyan': [17.8742, 76.9502],
  'bhalki': [18.0460, 77.2100], 'chitgoppa': [17.6490, 77.2180], 'hulsoor': [18.0200, 77.0100],
  'humnabad': [17.7730, 77.1310], 'kamalanagar': [18.2820, 77.2850],
  'raichur': [16.2120, 77.3660], 'devadurga': [16.4220, 76.9360], 'lingsugur': [16.1560, 76.5210],
  'manvi': [15.9980, 77.0540], 'maski': [15.9590, 76.6520], 'sindhanur': [15.7760, 76.7560],
  'sirwar': [16.1780, 77.0170], 'mudgal': [16.0130, 76.4370],
  'koppal': [15.3540, 76.1552], 'gangavathi': [15.4319, 76.5280], 'kanakagiri': [15.5690, 76.4160],
  'karatagi': [15.5620, 76.6310], 'kuknoor': [15.4890, 75.9900], 'kushtagi': [15.7560, 76.1970],
  'yelburga': [15.6190, 76.0080],
  'ballari': [15.1394, 76.9214], 'kampli': [15.4050, 76.6070], 'kurugodu': [15.3490, 76.8350],
  'sandur': [15.0870, 76.5440], 'siruguppa': [15.6360, 76.8980],
  'hosapete': [15.2691, 76.3875], 'hadagali': [15.0160, 75.9360], 'hagaribommanahalli': [15.0430, 76.2120],
  'harapanahalli': [14.7900, 75.9850], 'kotturu': [14.8230, 76.2180], 'kudligi': [14.9020, 76.3860],
  'hampi': [15.3350, 76.4600],
  'yadgir': [16.7643, 77.1341], 'gurumitkal': [16.8670, 77.3920], 'hunsagi': [16.4530, 76.5190],
  'shahapur': [16.6960, 76.8430], 'shorapur': [16.5210, 76.7570], 'wadagera': [16.5930, 77.0180],

  // Central & Malnad (Chitradurga, Davangere, Shivamogga, Tumakuru, Chikkamagaluru)
  'chitradurga': [14.2251, 76.3978], 'challakere': [14.3120, 76.6510], 'hiriyur': [13.9490, 76.6150],
  'holalkere': [14.0410, 76.1850], 'hosadurga': [13.7980, 76.2860], 'molakalmuru': [14.7210, 76.7430],
  'davangere': [14.4663, 75.9238], 'channagiri': [14.0220, 75.9260], 'harihara': [14.5130, 75.8050],
  'honnali': [14.2440, 75.6470], 'jagalur': [14.5220, 76.3380], 'nyamathi': [14.1520, 75.5730],
  'shivamogga': [13.9299, 75.5681], 'bhadravathi': [13.8530, 75.7100], 'hosanagara': [13.8750, 75.3400],
  'sagara': [14.1670, 75.0290], 'shikaripura': [14.2680, 75.3570], 'soraba': [14.3790, 75.0930],
  'thirthahalli': [13.6900, 75.2450], 'jog falls': [14.2294, 74.8126],
  'tumakuru': [13.3379, 77.1013], 'chikkanayakanahalli': [13.4180, 76.6180], 'gubbi': [13.3110, 76.9420],
  'koratagere': [13.5240, 77.2370], 'kunigal': [13.0220, 77.0260], 'madhugiri': [13.6600, 77.2100],
  'pavagada': [14.1010, 77.2800], 'sira': [13.7410, 76.9040], 'tiptur': [13.2630, 76.4780],
  'turuvekere': [13.1630, 76.6660],
  'chikkamagaluru': [13.3161, 75.7720], 'ajjampura': [13.7270, 76.0080], 'kadur': [13.5530, 76.0120],
  'birur': [13.5970, 75.9740], 'kalasa': [13.2370, 75.3570], 'koppa': [13.5350, 75.3570],
  'mudigere': [13.1360, 75.6410], 'narasimharajapura': [13.6110, 75.5150], 'sringeri': [13.4198, 75.2568],
  'tarikere': [13.7060, 75.8140],

  // South & Coast (Mysuru, Mandya, Hassan, Kodagu, Chamarajanagar, Ramanagara, Kolar, Chikkaballapur, DK, Udupi, UK)
  'mysuru': [12.3051, 76.6551], 'hd kote': [12.0850, 76.3310], 'hunsur': [12.3075, 76.2869],
  'kr nagar': [12.4390, 76.3820], 'nanjangud': [12.1134, 76.6826], 'periyapatna': [12.3370, 76.0980],
  'saligrama': [12.5020, 76.2710], 'saragur': [12.0010, 76.4040], 't narasipura': [12.2142, 76.9070],
  'mandya': [12.5218, 76.8951], 'kr pet': [12.6600, 76.4910], 'maddur': [12.5810, 77.0440],
  'malavalli': [12.3840, 77.0580], 'nagamangala': [12.8210, 76.7570], 'pandavapura': [12.4960, 76.6690],
  'srirangapatna': [12.4154, 76.6956],
  'hassan': [13.0068, 76.0996], 'alur': [12.9780, 75.9950], 'arkalgud': [12.7650, 76.0590],
  'arsikere': [13.3140, 76.2630], 'belur': [13.1640, 75.8640], 'channarayapatna': [12.9023, 76.3889],
  'holenarasipur': [12.7850, 76.2450], 'sakleshpur': [12.9460, 75.7850],
  'madikeri': [12.4204, 75.7397], 'kushalnagar': [12.4617, 75.9655], 'ponnampet': [12.1480, 75.9390],
  'somwarpet': [12.5980, 75.8490], 'virajpet': [12.1950, 75.8040], 'gonikoppal': [12.1850, 75.9280],
  'chamarajanagar': [11.9240, 76.9440], 'gundlupet': [11.8095, 76.6912], 'hanur': [12.1060, 77.3110],
  'kollegal': [12.1550, 77.1100], 'yelandur': [12.0540, 77.0320],
  'ramanagara': [12.7195, 77.2820], 'channapatna': [12.6520, 77.2088], 'harohalli': [12.6770, 77.4690],
  'kanakapura': [12.5460, 77.4200], 'magadi': [12.9570, 77.2240], 'bidadi': [12.7975, 77.3860],
  'kolar': [13.1363, 78.1294], 'bangarpet': [12.9910, 78.1790], 'kgf': [12.9580, 78.2710],
  'malur': [13.0030, 77.9410], 'mulbagal': [13.1650, 78.3950], 'srinivaspur': [13.3390, 78.2150],
  'chikkaballapur': [13.4355, 77.7278], 'bagepalli': [13.7840, 77.7920], 'chelur': [13.7020, 77.9710],
  'chintamani': [13.4010, 78.0550], 'gauribidanur': [13.6110, 77.5170], 'gudibande': [13.6710, 77.7020],
  'manchenahalli': [13.5240, 77.5950], 'sidlaghatta': [13.3890, 77.8640],
  'mangaluru': [12.8856, 74.8415], 'bantwal': [12.8820, 75.0350], 'belthangady': [12.9820, 75.3100],
  'kadaba': [12.7520, 75.4790], 'moodabidri': [13.0680, 74.9940], 'mulki': [13.0810, 74.7960],
  'puttur': [12.7610, 75.2020], 'sullia': [12.5610, 75.3890], 'ullal': [12.8050, 74.8550],
  'surathkal': [13.0108, 74.7943],
  'udupi': [13.3409, 74.7421], 'brahmavar': [13.4340, 74.7480], 'byndoor': [13.8760, 74.6230],
  'hebri': [13.4570, 74.9960], 'kapu': [13.2240, 74.7450], 'karkala': [13.2140, 74.9980],
  'kundapura': [13.6210, 74.6900], 'manipal': [13.3525, 74.7928],
  'karwar': [14.8042, 74.1288], 'ankola': [14.6680, 74.3000], 'bhatkal': [13.9850, 74.5560],
  'dandeli': [15.2490, 74.6180], 'haliyal': [15.3290, 74.7600], 'honavar': [14.2800, 74.4440],
  'joida': [15.1620, 74.4820], 'kumta': [14.4280, 74.4180], 'mundgod': [14.9720, 75.0350],
  'siddapur': [14.3430, 74.8920], 'sirsi': [14.6220, 74.8390], 'yellapur': [14.9620, 74.7120],
  // Coastal & Tourist Towns/Villages (prevent oceanic placement)
  'murdeshwar': [14.0943, 74.4845], 'gokarna': [14.5479, 74.3188], 'mirjan': [14.4920, 74.4210],
  'banavasi': [14.5340, 75.0160], 'yana': [14.5880, 74.5730], 'unchalli': [14.4160, 74.7450],
  'idagunji': [14.2120, 74.4980], 'apsarakonda': [14.2520, 74.4420], 'magod': [14.8490, 74.7470],
  'maravanthe': [13.7020, 74.6430], 'kollur': [13.8635, 74.8147], 'barkur': [13.4670, 74.7560],
  'anegudde': [13.5320, 74.6960], 'moodubelle': [13.2970, 74.8180], 'padubidri': [13.1390, 74.7770],
  'kota': [13.5160, 74.7100], 'shiroor': [13.9160, 74.6180], 'malpe': [13.3520, 74.7030],
  'uppinangady': [12.8410, 75.2530], 'venoor': [13.0210, 75.1450], 'dharmasthala': [12.9470, 75.3440],
  'kukke subramanya': [12.6626, 75.6164], 'subramanya': [12.6626, 75.6164], 'kateel': [13.0530, 74.8920],
  'vitla': [12.7650, 75.0980], 'ujire': [12.9940, 75.3310], 'kasturinagara': [12.3897, 76.6859]
}

const DISTRICT_PLACE_COORDS = {
  'vijayanagara|kamalapur': [15.3080, 76.4730],
  'kalaburagi|kamalapur': [17.5750, 76.9820],
  'bengaluru rural|vijayapura': [13.2950, 77.8010],
  'vijayapura|vijayapura': [16.8302, 75.7100],
  'gadag|mulgund': [15.2570, 75.5240],
  'dharwad|mulgund': [15.3180, 75.0850],
  'mysuru|saligrama': [12.5020, 76.2710]
}

const COASTAL_DISTRICTS = new Set(['Uttara Kannada', 'Udupi', 'Dakshina Kannada'])

function toRad(deg) {
  return (deg * Math.PI) / 180
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  const raw = 2 * R * Math.asin(Math.sqrt(a))
  return Math.max(2, Math.round(raw * 1.18))
}

function addMinutes(hhmm, deltaMins) {
  const [h, m] = hhmm.split(':').map(Number)
  const total = ((h * 60 + m + Math.round(deltaMins)) % 1440 + 1440) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function getCoordsForPlace(name, hqCoords, seedIdx, districtName = '') {
  const key = name.toLowerCase().trim()
  const distKey = `${districtName.toLowerCase().trim()}|${key}`
  if (DISTRICT_PLACE_COORDS[distKey]) return DISTRICT_PLACE_COORDS[distKey]
  if (PLACE_COORDS[key]) return PLACE_COORDS[key]
  // Deterministic offset near district HQ; bias coastal districts inland (+east) to stay on land
  const angle = COASTAL_DISTRICTS.has(districtName)
    ? (-0.42 * Math.PI) + (((seedIdx * 53) % 100) / 100) * (0.84 * Math.PI)
    : (seedIdx * 137.5 * Math.PI) / 180
  const dist = 0.08 + (seedIdx % 4) * 0.045
  let lat = Number((hqCoords[0] + Math.sin(angle) * dist).toFixed(4))
  let lng = Number((hqCoords[1] + Math.cos(angle) * dist).toFixed(4))
  if (COASTAL_DISTRICTS.has(districtName)) {
    const minInlandLng = districtName === 'Uttara Kannada' ? 74.38 : districtName === 'Udupi' ? 74.73 : 74.88
    if (lng < minInlandLng) lng = Number((minInlandLng + 0.04 + (seedIdx % 5) * 0.03).toFixed(4))
  }
  return [lat, lng]
}

/**
 * Expands base bus stands to 220+ stands covering every Karnataka district, taluk, and key town/city stand.
 */
export function buildAllBusStands(districts, baseStands) {
  const stands = baseStands.map(s => {
    const rto = getRtoInfo(s.city, s.district, s.nameEn)
    return { ...s, rtoCode: s.rtoCode || rto.rtoCode, rtoOffice: s.rtoOffice || rto.rtoOffice }
  })
  const seenKey = new Set(stands.map(s => `${s.city.toLowerCase()}|${s.district.toLowerCase()}`))
  let nextNum = stands.length + 1

  const addStand = (cityName, district, corp, standType, platforms, seedIdx) => {
    const k = `${cityName.toLowerCase()}|${district.nameEn.toLowerCase()}`
    if (seenKey.has(k)) return
    seenKey.add(k)
    const hqCoords = PLACE_COORDS[district.hq.toLowerCase()] || [15.0, 76.0]
    const [lat, lng] = getCoordsForPlace(cityName, hqCoords, seedIdx, district.nameEn)
    const primaryCorp = corp.split('/')[0]
    const rto = getRtoInfo(cityName, district.nameEn)
    stands.push({
      id: `BS${String(nextNum++).padStart(3, '0')}`,
      name: `${cityName} ಬಸ್ ನಿಲ್ದಾಣ`,
      nameEn: `${cityName} Bus Stand`,
      city: cityName,
      district: district.nameEn,
      lat,
      lng,
      corporation: primaryCorp,
      platforms,
      standType,
      rtoCode: rto.rtoCode,
      rtoOffice: rto.rtoOffice
    })
  }

  // Ensure major Bengaluru TTMC & city stands exist
  const bengaluruDistrict = districts.find(d => d.nameEn === 'Bengaluru Urban')
  if (bengaluruDistrict) {
    const bmtcHubs = [
      ['Yeshwanthpur', 12], ['Kengeri', 10], ['Whitefield', 10], ['Electronic City', 10],
      ['Hebbal', 12], ['Yelahanka', 8], ['KR Puram', 8], ['Koramangala', 8], ['Jayanagar', 8], ['Peenya', 8],
      ['Indiranagar', 6], ['Marathahalli', 8], ['Silk Board', 8], ['BTM Layout', 6],
      ['Rajajinagar', 6], ['Vijayanagar', 8], ['Malleswaram', 6], ['Domlur', 6]
    ]
    bmtcHubs.forEach(([hub, pf], idx) => addStand(hub, bengaluruDistrict, 'BMTC', 'City TTMC', pf, idx + 1))
  }

  // Add stands for all taluks, towns, and villages across all 31 districts
  districts.forEach((d, dIdx) => {
    d.taluks.forEach((taluk, tIdx) => {
      if (taluk.startsWith('Bengaluru ')) return
      addStand(taluk, d, d.corporation, 'Taluk Stand', 4 + (tIdx % 5), dIdx * 20 + tIdx + 1)
    })
    ;(d.towns || []).forEach((town, twIdx) => {
      addStand(town, d, d.corporation, 'Town Stand', 3 + (twIdx % 3), dIdx * 30 + twIdx + 50)
    })
    ;(d.villages || []).forEach((village, vIdx) => {
      addStand(village, d, d.corporation, 'Village Stand', 2, dIdx * 40 + vIdx + 120)
    })
  })

  return stands
}

const TIMING_TEMPLATES = [
  ['05:15', '06:45', '08:30', '10:30', '12:30', '14:30', '16:15', '18:00', '19:45', '21:30'],
  ['05:45', '07:15', '09:00', '11:15', '13:15', '15:15', '16:45', '18:30', '20:15', '22:00'],
  ['06:00', '07:45', '09:30', '11:45', '13:45', '15:45', '17:15', '19:00', '20:45', '22:15'],
  ['06:15', '08:00', '10:00', '12:00', '14:00', '16:00', '17:45', '19:30', '21:00'],
  ['06:30', '08:15', '10:15', '12:15', '14:15', '16:30', '18:15', '20:00', '21:45']
]

const CITY_TIMING_TEMPLATES = [
  ['05:30', '06:30', '07:30', '08:30', '09:30', '10:45', '12:00', '13:30', '15:00', '16:15', '17:15', '18:30', '19:45', '21:00', '22:00'],
  ['05:45', '06:45', '07:45', '09:00', '10:15', '11:30', '12:45', '14:15', '15:30', '16:30', '17:45', '19:00', '20:15', '21:30']
]

function makeBus({ id, corporation, category, type, stopStands, baseDep, speedKmh, timings, farePerKm, shaktiEligible, studentDiscount, frequency }) {
  const stops = []
  let cumDist = 0
  let cumMins = 0

  for (let i = 0; i < stopStands.length; i++) {
    const st = stopStands[i]
    if (i > 0) {
      const prev = stopStands[i - 1]
      const segKm = Math.max(2, haversineKm(prev.lat, prev.lng, st.lat, st.lng))
      cumDist += segKm
      const segMins = Math.max(4, Math.round((segKm / speedKmh) * 60))
      cumMins += segMins + (stops[i - 1]?.haltMins || 0)
    }
    const isEnd = i === 0 || i === stopStands.length - 1
    stops.push({
      standId: st.isLocalStop ? null : st.id,
      rtoCode: st.rtoCode || null,
      name: st.nameKn || st.city,
      nameEn: st.city,
      kind: st.isLocalStop ? (st.localKind || 'Stop') : (st.standType?.includes('City') || st.platforms >= 12 ? 'City' : st.platforms >= 6 ? 'Town' : 'Village'),
      sch: addMinutes(baseDep, cumMins),
      dist: cumDist,
      haltMins: isEnd ? 0 : (category === 'City Bus' ? 1 : 3),
      platform: st.isLocalStop ? (st.localPlatform || 'City Stop') : `PF-${1 + ((i + id.charCodeAt(id.length - 1)) % Math.max(1, st.platforms || 4))}`,
      lat: st.lat,
      lng: st.lng,
      stand: st.name
    })
  }

  const origin = stopStands[0]
  const dest = stopStands[stopStands.length - 1]
  const originRto = origin.rtoCode
    ? { rtoCode: origin.rtoCode, rtoOffice: origin.rtoOffice }
    : getRtoInfo(origin.city, origin.district, origin.name)
  const distanceKm = Math.max(4, cumDist)
  const fare = Math.max(15, Math.round((10 + distanceKm * farePerKm) / 5) * 5)

  return {
    id,
    rtoCode: originRto.rtoCode,
    rtoOffice: originRto.rtoOffice,
    corporation,
    category,
    type,
    from: origin.name.replace(/ ಬಸ್ ನಿಲ್ದಾಣ.*$/, ''),
    fromEn: origin.city,
    to: dest.name.replace(/ ಬಸ್ ನಿಲ್ದಾಣ.*$/, ''),
    toEn: dest.city,
    distanceKm,
    fare,
    frequency: frequency || null,
    timings,
    shaktiEligible,
    studentDiscount,
    lat: origin.lat,
    lng: origin.lng,
    nextStop: stops[1]?.name || dest.city,
    status: 'Running',
    stops
  }
}

/**
 * Generates ordered, non-backtracking bus routes connecting every stand, RTO offices, different places, and city feeders.
 */
export function buildAllBuses(districts, allStands, baseBuses) {
  const buses = baseBuses.map(b => {
    const originRto = getRtoInfo(b.fromEn, '', b.stops[0]?.stand)
    const idPrefix = /^KA-\d{2}/.test(b.id) ? b.id.slice(0, 5) : originRto.rtoCode
    return {
      ...b,
      rtoCode: b.rtoCode || idPrefix,
      rtoOffice: b.rtoOffice || originRto.rtoOffice,
      stops: b.stops.map(s => ({ ...s }))
    }
  })
  const usedIds = new Set(buses.map(b => b.id))
  const seenPairs = new Set(buses.map(b => `${b.fromEn.toLowerCase()}->${b.toEn.toLowerCase()}`))
  const seenCityPairs = new Set(
    buses.filter(b => b.category === 'City Bus').map(b => `${b.fromEn.toLowerCase()}->${b.toEn.toLowerCase()}`)
  )
  let seq = 100

  const nextId = (districtName, corp, rtoCodeOverride = null) => {
    const rto = rtoCodeOverride || RTO_BY_DISTRICT[districtName] || 'KA-01'
    let candidate
    do {
      seq++
      const prefix = corp === 'BMTC' ? 'FA' : 'F'
      candidate = `${rto}-${prefix}-${1000 + seq}`
    } while (usedIds.has(candidate))
    usedIds.add(candidate)
    return candidate
  }

  const standsByDistrict = new Map()
  for (const st of allStands) {
    if (!standsByDistrict.has(st.district)) standsByDistrict.set(st.district, [])
    standsByDistrict.get(st.district).push(st)
  }

  const findHubForDistrict = (district) => {
    const list = standsByDistrict.get(district.nameEn) || []
    return (
      list.find(s => s.city.toLowerCase() === district.hq.toLowerCase()) ||
      list[0]
    )
  }

  // Build ordered intermediate stands along the A -> B corridor without backtracking or duplicate cities
  const buildCorridorStops = (a, b, candidates, maxMid = 3) => {
    const direct = haversineKm(a.lat, a.lng, b.lat, b.lng)
    if (direct < 18) return [a, b]
    const dx = b.lng - a.lng
    const dy = b.lat - a.lat
    const lenSq = dx * dx + dy * dy
    if (lenSq < 1e-6) return [a, b]

    const usedCities = new Set([a.city.toLowerCase(), b.city.toLowerCase()])
    const scored = []

    for (const c of candidates) {
      const cCity = c.city.toLowerCase()
      if (c.id === a.id || c.id === b.id || usedCities.has(cCity)) continue
      const proj = ((c.lng - a.lng) * dx + (c.lat - a.lat) * dy) / lenSq
      if (proj <= 0.1 || proj >= 0.9) continue
      const via = haversineKm(a.lat, a.lng, c.lat, c.lng) + haversineKm(c.lat, c.lng, b.lat, b.lng)
      const detour = via - direct
      if (detour <= Math.max(20, direct * 0.22)) {
        scored.push({ stand: c, proj, detour })
      }
    }

    scored.sort((x, y) => x.proj - y.proj || x.detour - y.detour)

    const picked = []
    let lastProj = 0
    let prevStand = a
    for (const item of scored) {
      if (picked.length >= maxMid) break
      const cCity = item.stand.city.toLowerCase()
      if (usedCities.has(cCity)) continue
      if (item.proj - lastProj < 0.15) continue
      if (haversineKm(prevStand.lat, prevStand.lng, item.stand.lat, item.stand.lng) < 8) continue
      usedCities.add(cCity)
      picked.push(item.stand)
      lastProj = item.proj
      prevStand = item.stand
    }

    return [a, ...picked, b]
  }

  const CITY_LOCALITY_LABELS = [
    ['Market Circle', 'ಮಾರುಕಟ್ಟೆ ವೃತ್ತ'],
    ['Bus Depot', 'ಬಸ್ ಡಿಪೋ'],
    ['College Gate', 'ಕಾಲೇಜು ಗೇಟ್'],
    ['Hospital Cross', 'ಆಸ್ಪತ್ರೆ ಕ್ರಾಸ್'],
    ['Taluk Office', 'ತಾಲ್ಲೂಕು ಕಚೇರಿ'],
    ['Bypass Ring Rd', 'ಬೈಪಾಸ್ ರಿಂಗ್ ರೋಡ್'],
    ['Industrial Estate', 'ಕೈಗಾರಿಕಾ ಪ್ರದೇಶ'],
    ['Temple Road', 'ದೇವಸ್ಥಾನ ರಸ್ತೆ'],
    ['Gandhi Circle', 'ಗಾಂಧಿ ವೃತ್ತ'],
    ['Main Bazaar', 'ಮುಖ್ಯ ಬಜಾರ್']
  ]

  const VILLAGE_LOCALITY_LABELS = [
    ['Gram Panchayat', 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ'],
    ['Anganwadi Cross', 'ಅಂಗನವಾಡಿ ಕ್ರಾಸ್'],
    ['Govt School', 'ಸರ್ಕಾರಿ ಶಾಲೆ'],
    ['Milk Dairy', 'ಹಾಲು ಡೈರಿ'],
    ['Lake Bund', 'ಕೆರೆ ಏರಿ'],
    ['Temple Gate', 'ದೇವಸ್ಥಾನ ಗೇಟ್'],
    ['Gram Shelter', 'ಗ್ರಾಮ ನಿಲ್ದಾಣ'],
    ['Checkpost', 'ಚೆಕ್‌ಪೋಸ್ಟ್'],
    ['Bridge Cross', 'ಸೇತುವೆ ಕ್ರಾಸ್'],
    ['Health Centre', 'ಆರೋಗ್ಯ ಕೇಂದ್ರ']
  ]

  // Shared helper: builds multi-stop corridors using real intermediate stands + local boarding points
  const buildDenseCorridorStops = (a, b, candidates, seed = 0, targetStops = 7, labels = CITY_LOCALITY_LABELS, localKind = 'Stop', localPlatform = 'City Stop') => {
    const direct = haversineKm(a.lat, a.lng, b.lat, b.lng)
    const dx = b.lng - a.lng
    const dy = b.lat - a.lat
    const lenSq = dx * dx + dy * dy
    const usedCities = new Set([a.city.toLowerCase(), b.city.toLowerCase()])
    const realMid = []

    if (lenSq >= 1e-7) {
      const scored = []
      for (const c of candidates) {
        const cCity = c.city.toLowerCase()
        if (c.id === a.id || c.id === b.id || usedCities.has(cCity)) continue
        const proj = ((c.lng - a.lng) * dx + (c.lat - a.lat) * dy) / lenSq
        if (proj <= 0.08 || proj >= 0.92) continue
        const via = haversineKm(a.lat, a.lng, c.lat, c.lng) + haversineKm(c.lat, c.lng, b.lat, b.lng)
        if (via - direct <= Math.max(10, direct * 0.34)) {
          scored.push({ stand: c, proj })
        }
      }
      scored.sort((x, y) => x.proj - y.proj)
      let lastProj = 0
      for (const item of scored) {
        if (realMid.length >= 4) break
        if (usedCities.has(item.stand.city.toLowerCase())) continue
        if (item.proj - lastProj < 0.12) continue
        usedCities.add(item.stand.city.toLowerCase())
        realMid.push({ stand: item.stand, proj: item.proj })
        lastProj = item.proj
      }
    }

    const baseStops = [
      { stand: a, proj: 0 },
      ...realMid,
      { stand: b, proj: 1 }
    ]

    while (baseStops.length < targetStops) {
      let widestIdx = 0
      let widestGap = 0
      for (let idx = 0; idx < baseStops.length - 1; idx++) {
        const gap = baseStops[idx + 1].proj - baseStops[idx].proj
        if (gap > widestGap) {
          widestGap = gap
          widestIdx = idx
        }
      }
      if (widestGap < 0.08) break
      const s1 = baseStops[widestIdx].stand
      const s2 = baseStops[widestIdx + 1].stand
      const midProj = (baseStops[widestIdx].proj + baseStops[widestIdx + 1].proj) / 2
      const [labelEn, labelKn] = labels[(seed + baseStops.length) % labels.length]
      const anchor = midProj < 0.45 ? a.city : midProj > 0.65 ? b.city : `${a.city}-${b.city} Rd`
      const stopNameEn = `${anchor} (${labelEn})`
      if (usedCities.has(stopNameEn.toLowerCase())) break
      usedCities.add(stopNameEn.toLowerCase())
      baseStops.splice(widestIdx + 1, 0, {
        proj: midProj,
        stand: {
          id: null,
          isLocalStop: true,
          localKind,
          localPlatform,
          rtoCode: a.rtoCode,
          city: stopNameEn,
          nameKn: `${anchor} (${labelKn})`,
          district: a.district,
          lat: Number(((s1.lat + s2.lat) / 2).toFixed(4)),
          lng: Number(((s1.lng + s2.lng) / 2).toFixed(4)),
          platforms: 2,
          name: `${anchor} ${labelKn}`
        }
      })
    }

    return baseStops.map(x => x.stand)
  }

  const buildCityCorridorStops = (a, b, candidates, seed = 0, targetStops = 7) =>
    buildDenseCorridorStops(a, b, candidates, seed, targetStops, CITY_LOCALITY_LABELS, 'Stop', 'City Stop')

  const buildVillageCorridorStops = (a, b, candidates, seed = 0, targetStops = 6) =>
    buildDenseCorridorStops(a, b, candidates, seed, targetStops, VILLAGE_LOCALITY_LABELS, 'Village', 'Gram Stop')

  // 1. Connect EVERY bus stand in every district to its District HQ Hub (Forward & Return)
  for (const d of districts) {
    const list = standsByDistrict.get(d.nameEn) || []
    const hub = findHubForDistrict(d)
    if (!hub) continue
    const corp = d.corporation.split('/')[0]

    for (let i = 0; i < list.length; i++) {
      const st = list[i]
      if (st.id === hub.id || st.city.toLowerCase() === hub.city.toLowerCase()) continue

      const isCity = d.nameEn === 'Bengaluru Urban' && corp === 'BMTC'
      const category = isCity ? 'City Bus' : (st.platforms <= 4 ? 'Village Bus' : 'Intercity')
      const fwdStops = isCity
        ? buildCityCorridorStops(hub, st, allStands, i + 1, 7)
        : category === 'Village Bus'
          ? buildVillageCorridorStops(hub, st, allStands, i + 1, 6)
          : buildCorridorStops(hub, st, list, 3)
      const revStops = [...fwdStops].reverse()
      const timingsA = TIMING_TEMPLATES[(i + seq) % TIMING_TEMPLATES.length]
      const timingsB = TIMING_TEMPLATES[(i + seq + 2) % TIMING_TEMPLATES.length]
      const type = isCity ? 'City Service (Non-AC)' : (category === 'Village Bus' ? 'Ordinary (ಗ್ರಾಮೀಣ)' : (i % 3 === 0 ? 'Express' : 'Ordinary'))
      const speed = isCity ? 24 : category === 'Village Bus' ? 36 : 44

      // Outbound: Hub -> Stand
      const k1 = `${hub.id}->${st.id}`
      const p1 = `${hub.city.toLowerCase()}->${st.city.toLowerCase()}`
      if (!seenPairs.has(k1) && (!seenPairs.has(p1) || st.district !== hub.district || hub.city.toLowerCase() !== st.city.toLowerCase())) {
        seenPairs.add(k1)
        if (!seenPairs.has(p1)) seenPairs.add(p1)
        buses.push(makeBus({
          id: nextId(d.nameEn, corp, hub.rtoCode),
          corporation: corp,
          category,
          type,
          stopStands: fwdStops,
          baseDep: timingsA[1] || '08:00',
          speedKmh: speed,
          timings: isCity ? CITY_TIMING_TEMPLATES[i % 2] : timingsA,
          farePerKm: type === 'Express' ? 1.3 : 1.0,
          shaktiEligible: true,
          studentDiscount: type === 'Express' ? 25 : 50,
          frequency: isCity ? 'Every 15 mins' : null
        }))
      }

      // Return: Stand -> Hub
      const k2 = `${st.id}->${hub.id}`
      const p2 = `${st.city.toLowerCase()}->${hub.city.toLowerCase()}`
      if (!seenPairs.has(k2) && (!seenPairs.has(p2) || st.district !== hub.district || hub.city.toLowerCase() !== st.city.toLowerCase())) {
        seenPairs.add(k2)
        if (!seenPairs.has(p2)) seenPairs.add(p2)
        buses.push(makeBus({
          id: nextId(st.district, corp, st.rtoCode),
          corporation: corp,
          category,
          type,
          stopStands: revStops,
          baseDep: timingsB[2] || '11:30',
          speedKmh: speed,
          timings: isCity ? CITY_TIMING_TEMPLATES[(i + 1) % 2] : timingsB,
          farePerKm: type === 'Express' ? 1.3 : 1.0,
          shaktiEligible: true,
          studentDiscount: type === 'Express' ? 25 : 50,
          frequency: isCity ? 'Every 15 mins' : null
        }))
      }
    }
  }

  // 2. Inter-District Trunk & Regional Corridors
  const hqStands = districts.map(d => ({ district: d, stand: findHubForDistrict(d) })).filter(x => x.stand)
  const allHubCandidates = hqStands.map(x => x.stand)

  // Connect neighboring district HQs & major divisional hubs across Karnataka
  const majorStateHubCities = new Set(['bengaluru', 'hubballi', 'mysuru', 'mangaluru', 'kalaburagi', 'belagavi', 'hosapete'])
  for (let i = 0; i < hqStands.length; i++) {
    const a = hqStands[i]
    const withKm = hqStands
      .filter((_, j) => j !== i)
      .map(b => ({ ...b, km: haversineKm(a.stand.lat, a.stand.lng, b.stand.lat, b.stand.lng) }))
      .sort((x, y) => x.km - y.km)

    const targetMap = new Map()
    for (const n of withKm.slice(0, 7)) targetMap.set(n.stand.id, n)
    for (const n of withKm) {
      if (majorStateHubCities.has(n.stand.city.toLowerCase())) targetMap.set(n.stand.id, n)
    }
    const neighbors = Array.from(targetMap.values())

    for (let k = 0; k < neighbors.length; k++) {
      const b = neighbors[k]
      if (a.stand.city.toLowerCase() === b.stand.city.toLowerCase()) continue
      const key = `${a.stand.city.toLowerCase()}->${b.stand.city.toLowerCase()}`
      if (seenPairs.has(key)) continue
      seenPairs.add(key)

      const maxMid = b.km > 220 ? 4 : 3
      const stops = buildCorridorStops(a.stand, b.stand, allHubCandidates, maxMid)
      const corp = a.district.corporation.split('/')[0]
      const isLong = b.km > 220
      const serviceTypes = isLong
        ? [['Rajahamsa', 48, 1.45, true, 25], ['Airavat', 54, 1.85, false, 0]]
        : [['Express', 46, 1.25, true, 25], ['Ordinary', 38, 1.0, true, 50]]
      const [type, speed, farePerKm, shaktiEligible, studentDiscount] = serviceTypes[(i + k) % serviceTypes.length]
      const timings = TIMING_TEMPLATES[(i + k) % TIMING_TEMPLATES.length]

      buses.push(makeBus({
        id: nextId(a.district.nameEn, corp, a.stand.rtoCode),
        corporation: corp,
        category: 'Intercity',
        type,
        stopStands: stops,
        baseDep: timings[1] || '08:00',
        speedKmh: speed,
        timings,
        farePerKm,
        shaktiEligible,
        studentDiscount
      }))
    }
  }

  // 3. Connect RTO Office Hubs & Different Cross-Taluk / Tourist Places directly
  const subRtoStands = allStands.filter(st => RTO_BY_PLACE[st.city.toLowerCase()] && st.platforms >= 4)
  for (let i = 0; i < subRtoStands.length; i++) {
    const a = subRtoStands[i]
    const nearbyRtos = subRtoStands
      .filter((b, j) => j !== i && b.rtoCode !== a.rtoCode && b.city.toLowerCase() !== a.city.toLowerCase())
      .map(b => ({ stand: b, km: haversineKm(a.lat, a.lng, b.lat, b.lng) }))
      .filter(x => x.km >= 18 && x.km <= 145)
      .sort((x, y) => x.km - y.km)
      .slice(0, 3)

    for (let k = 0; k < nearbyRtos.length; k++) {
      const b = nearbyRtos[k].stand
      const key = `${a.city.toLowerCase()}->${b.city.toLowerCase()}`
      if (seenPairs.has(key)) continue
      seenPairs.add(key)

      const stops = buildCorridorStops(a, b, allStands.filter(s => s.platforms >= 4), 2)
      const timings = TIMING_TEMPLATES[(i + k + 1) % TIMING_TEMPLATES.length]
      buses.push(makeBus({
        id: nextId(a.district, a.corporation, a.rtoCode),
        corporation: a.corporation,
        category: 'Intercity',
        type: 'RTO Connector Express',
        stopStands: stops,
        baseDep: timings[1] || '08:00',
        speedKmh: 44,
        timings,
        farePerKm: 1.2,
        shaktiEligible: true,
        studentDiscount: 25
      }))
    }
  }

  // Curated popular routes connecting different towns/tourist places across Karnataka
  const crossPlacePairs = [
    ['Badami', 'Gadag'], ['Gadag', 'Badami'],
    ['Badami', 'Hampi'], ['Hampi', 'Badami'],
    ['Jamkhandi', 'Athani'], ['Athani', 'Jamkhandi'],
    ['Mahalingpur', 'Gokak'], ['Gokak', 'Mahalingpur'],
    ['Gokak', 'Chikkodi'], ['Chikkodi', 'Gokak'],
    ['Sagara', 'Sirsi'], ['Sirsi', 'Sagara'],
    ['Sagara', 'Kollur'], ['Kollur', 'Sagara'],
    ['Belur', 'Chikkamagaluru'], ['Chikkamagaluru', 'Belur'],
    ['Sringeri', 'Dharmasthala'], ['Dharmasthala', 'Sringeri'],
    ['Udupi', 'Kollur'], ['Kollur', 'Udupi'],
    ['Udupi', 'Dharmasthala'], ['Dharmasthala', 'Udupi'],
    ['Murdeshwar', 'Gokarna'], ['Gokarna', 'Murdeshwar'],
    ['Nanjangud', 'Gundlupet'], ['Gundlupet', 'Nanjangud'],
    ['Kushalnagar', 'Hassan'], ['Hassan', 'Kushalnagar'],
    ['Kolar', 'Chikkaballapur'], ['Chikkaballapur', 'Kolar'],
    ['Gangavathi', 'Sindhanur'], ['Sindhanur', 'Gangavathi'],
    ['Aihole', 'Ilkal'], ['Ilkal', 'Aihole'],
    ['Mudhol', 'Lokapur'], ['Rabakavi-Banahatti', 'Athani']
  ]
  const findStandByCity = (name) => allStands.find(s => s.city.toLowerCase() === name.toLowerCase())
  for (let i = 0; i < crossPlacePairs.length; i++) {
    const [fromCity, toCity] = crossPlacePairs[i]
    const key = `${fromCity.toLowerCase()}->${toCity.toLowerCase()}`
    if (seenPairs.has(key)) continue
    const a = findStandByCity(fromCity)
    const b = findStandByCity(toCity)
    if (!a || !b) continue
    seenPairs.add(key)

    const stops = buildCorridorStops(a, b, allStands.filter(s => s.platforms >= 3), 2)
    const timings = TIMING_TEMPLATES[i % TIMING_TEMPLATES.length]
    buses.push(makeBus({
      id: nextId(a.district, a.corporation, a.rtoCode),
      corporation: a.corporation,
      category: 'Intercity',
      type: 'Express',
      stopStands: stops,
      baseDep: timings[1] || '08:00',
      speedKmh: 42,
      timings,
      farePerKm: 1.15,
      shaktiEligible: true,
      studentDiscount: 50
    }))
  }

  // 4. City Buses connecting EVERY Bus Stand (all 522 stands) to Nearest Places, Towns, Cities, Taluks & Districts
  const majorCitySet = new Set([
    'bengaluru', 'mysuru', 'mangaluru', 'hubballi', 'dharwad', 'belagavi',
    'kalaburagi', 'shivamogga', 'davangere', 'tumakuru', 'ballari',
    'vijayapura', 'hosapete', 'bidar', 'raichur', 'udupi',
    'bagalkot', 'hassan', 'kolar', 'chitradurga'
  ])

  for (let cIdx = 0; cIdx < allStands.length; cIdx++) {
    const origin = allStands[cIdx]
    const isMajorCity = majorCitySet.has(origin.city.toLowerCase())
    const maxNearest = isMajorCity ? 10 : 3
    const maxKm = isMajorCity ? 45 : 65

    const nearest = allStands
      .filter(s => s.id !== origin.id && s.city.toLowerCase() !== origin.city.toLowerCase())
      .map(s => ({ stand: s, km: haversineKm(origin.lat, origin.lng, s.lat, s.lng) }))
      .filter(x => x.km <= maxKm)
      .sort((a, b) => a.km - b.km)
      .slice(0, maxNearest)

    // Fallback to single closest stand if isolated beyond maxKm
    if (nearest.length === 0) {
      const closest = allStands
        .filter(s => s.id !== origin.id && s.city.toLowerCase() !== origin.city.toLowerCase())
        .map(s => ({ stand: s, km: haversineKm(origin.lat, origin.lng, s.lat, s.lng) }))
        .sort((a, b) => a.km - b.km)
        .slice(0, 2)
      nearest.push(...closest)
    }

    for (let j = 0; j < nearest.length; j++) {
      const target = nearest[j].stand
      const rawCorp = origin.city === 'Bengaluru' || origin.district === 'Bengaluru Urban' ? 'BMTC' : origin.corporation
      const corp = rawCorp === 'City Bus' ? 'KSRTC' : rawCorp
      const serviceLabel = corp === 'BMTC'
        ? (j % 3 === 0 ? 'Vajra AC City' : 'BMTC City Service')
        : origin.city === 'Hubballi' || origin.city === 'Dharwad'
          ? 'Chigari / City Bus'
          : `${origin.city} City Bus`

      const fwdStops = buildCityCorridorStops(origin, target, allStands, cIdx + j + 1, 7)

      const cFwd = `${origin.id}->${target.id}`
      if (!seenCityPairs.has(cFwd)) {
        seenCityPairs.add(cFwd)
        const timings = CITY_TIMING_TEMPLATES[(cIdx + j) % CITY_TIMING_TEMPLATES.length]
        buses.push(makeBus({
          id: nextId(origin.district, corp, origin.rtoCode),
          corporation: corp,
          category: 'City Bus',
          type: serviceLabel,
          stopStands: fwdStops,
          baseDep: timings[2] || '07:30',
          speedKmh: 30,
          timings,
          farePerKm: 1.0,
          shaktiEligible: corp !== 'BMTC' || j % 3 !== 0,
          studentDiscount: 50,
          frequency: 'Every 15–20 mins'
        }))
      }

      const cRev = `${target.id}->${origin.id}`
      if (!seenCityPairs.has(cRev)) {
        seenCityPairs.add(cRev)
        const revStops = [...fwdStops].reverse()
        const timings = CITY_TIMING_TEMPLATES[(cIdx + j + 1) % CITY_TIMING_TEMPLATES.length]
        buses.push(makeBus({
          id: nextId(target.district, corp, target.rtoCode),
          corporation: corp,
          category: 'City Bus',
          type: serviceLabel,
          stopStands: revStops,
          baseDep: timings[3] || '08:30',
          speedKmh: 30,
          timings,
          farePerKm: 1.0,
          shaktiEligible: corp !== 'BMTC' || j % 3 !== 0,
          studentDiscount: 50,
          frequency: 'Every 15–20 mins'
        }))
      }
    }
  }

  return buses
}
