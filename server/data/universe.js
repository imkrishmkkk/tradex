// NSE F&O universe — ~165 liquid derivative stocks tagged with sector + index
// membership. Index tags drive sector-rotation and breadth analytics.
//
// Tags used:
//   NIFTY50      — Nifty 50 constituents
//   BANKNIFTY    — Nifty Bank constituents
//   FINNIFTY     — Nifty Financial Services constituents
//   NEXT50       — Nifty Next 50 constituents
//
// `lot` is an indicative F&O lot size (used for notional turnover display).

export const UNIVERSE = [
  // ── Banks / Financials ─────────────────────────────────────────────
  { symbol: 'HDFCBANK', name: 'HDFC Bank', sector: 'Banks', indices: ['NIFTY50', 'BANKNIFTY', 'FINNIFTY'], lot: 550 },
  { symbol: 'ICICIBANK', name: 'ICICI Bank', sector: 'Banks', indices: ['NIFTY50', 'BANKNIFTY', 'FINNIFTY'], lot: 700 },
  { symbol: 'SBIN', name: 'State Bank of India', sector: 'Banks', indices: ['NIFTY50', 'BANKNIFTY', 'FINNIFTY'], lot: 750 },
  { symbol: 'AXISBANK', name: 'Axis Bank', sector: 'Banks', indices: ['NIFTY50', 'BANKNIFTY', 'FINNIFTY'], lot: 625 },
  { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank', sector: 'Banks', indices: ['NIFTY50', 'BANKNIFTY', 'FINNIFTY'], lot: 400 },
  { symbol: 'INDUSINDBK', name: 'IndusInd Bank', sector: 'Banks', indices: ['NIFTY50', 'BANKNIFTY', 'FINNIFTY'], lot: 700 },
  { symbol: 'BANKBARODA', name: 'Bank of Baroda', sector: 'Banks', indices: ['BANKNIFTY'], lot: 2925 },
  { symbol: 'PNB', name: 'Punjab National Bank', sector: 'Banks', indices: ['BANKNIFTY'], lot: 8000 },
  { symbol: 'CANBK', name: 'Canara Bank', sector: 'Banks', indices: ['NEXT50'], lot: 6750 },
  { symbol: 'FEDERALBNK', name: 'Federal Bank', sector: 'Banks', indices: ['BANKNIFTY'], lot: 5000 },
  { symbol: 'IDFCFIRSTB', name: 'IDFC First Bank', sector: 'Banks', indices: ['BANKNIFTY'], lot: 7500 },
  { symbol: 'AUBANK', name: 'AU Small Finance Bank', sector: 'Banks', indices: ['BANKNIFTY'], lot: 1000 },
  { symbol: 'BANDHANBNK', name: 'Bandhan Bank', sector: 'Banks', indices: [], lot: 2700 },
  { symbol: 'BANKINDIA', name: 'Bank of India', sector: 'Banks', indices: [], lot: 5850 },
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance', sector: 'NBFC', indices: ['NIFTY50', 'FINNIFTY'], lot: 125 },
  { symbol: 'BAJAJFINSV', name: 'Bajaj Finserv', sector: 'NBFC', indices: ['NIFTY50', 'FINNIFTY'], lot: 500 },
  { symbol: 'SBICARD', name: 'SBI Cards & Payment', sector: 'NBFC', indices: ['NEXT50'], lot: 800 },
  { symbol: 'CHOLAFIN', name: 'Cholamandalam Investment', sector: 'NBFC', indices: ['FINNIFTY'], lot: 625 },
  { symbol: 'MUTHOOTFIN', name: 'Muthoot Finance', sector: 'NBFC', indices: [], lot: 275 },
  { symbol: 'LICHSGFIN', name: 'LIC Housing Finance', sector: 'NBFC', indices: [], lot: 1000 },
  { symbol: 'PFC', name: 'Power Finance Corp', sector: 'NBFC', indices: ['NEXT50'], lot: 1300 },
  { symbol: 'RECLTD', name: 'REC Ltd', sector: 'NBFC', indices: ['NEXT50'], lot: 1000 },
  { symbol: 'SHRIRAMFIN', name: 'Shriram Finance', sector: 'NBFC', indices: ['NIFTY50', 'FINNIFTY'], lot: 300 },
  { symbol: 'M&MFIN', name: 'M&M Financial Services', sector: 'NBFC', indices: [], lot: 2000 },
  { symbol: 'ABCAPITAL', name: 'Aditya Birla Capital', sector: 'NBFC', indices: [], lot: 3600 },
  { symbol: 'HDFCLIFE', name: 'HDFC Life Insurance', sector: 'Insurance', indices: ['NIFTY50', 'FINNIFTY'], lot: 1100 },
  { symbol: 'SBILIFE', name: 'SBI Life Insurance', sector: 'Insurance', indices: ['NIFTY50', 'FINNIFTY'], lot: 375 },
  { symbol: 'ICICIPRULI', name: 'ICICI Prudential Life', sector: 'Insurance', indices: ['FINNIFTY'], lot: 925 },
  { symbol: 'ICICIGI', name: 'ICICI Lombard General', sector: 'Insurance', indices: ['FINNIFTY'], lot: 325 },
  { symbol: 'LICI', name: 'Life Insurance Corp', sector: 'Insurance', indices: ['NEXT50'], lot: 700 },
  { symbol: 'HDFCAMC', name: 'HDFC AMC', sector: 'Capital Markets', indices: [], lot: 150 },

  // ── IT / Tech ──────────────────────────────────────────────────────
  { symbol: 'TCS', name: 'Tata Consultancy Services', sector: 'IT', indices: ['NIFTY50'], lot: 175 },
  { symbol: 'INFY', name: 'Infosys', sector: 'IT', indices: ['NIFTY50'], lot: 400 },
  { symbol: 'WIPRO', name: 'Wipro', sector: 'IT', indices: ['NIFTY50'], lot: 3000 },
  { symbol: 'HCLTECH', name: 'HCL Technologies', sector: 'IT', indices: ['NIFTY50'], lot: 350 },
  { symbol: 'TECHM', name: 'Tech Mahindra', sector: 'IT', indices: ['NIFTY50'], lot: 600 },
  { symbol: 'LTIM', name: 'LTIMindtree', sector: 'IT', indices: ['NEXT50'], lot: 150 },
  { symbol: 'PERSISTENT', name: 'Persistent Systems', sector: 'IT', indices: [], lot: 100 },
  { symbol: 'COFORGE', name: 'Coforge', sector: 'IT', indices: [], lot: 150 },
  { symbol: 'MPHASIS', name: 'Mphasis', sector: 'IT', indices: [], lot: 275 },
  { symbol: 'OFSS', name: 'Oracle Financial Services', sector: 'IT', indices: [], lot: 100 },
  { symbol: 'LTTS', name: 'L&T Technology Services', sector: 'IT', indices: [], lot: 125 },

  // ── Auto ───────────────────────────────────────────────────────────
  { symbol: 'MARUTI', name: 'Maruti Suzuki', sector: 'Auto', indices: ['NIFTY50'], lot: 50 },
  { symbol: 'M&M', name: 'Mahindra & Mahindra', sector: 'Auto', indices: ['NIFTY50'], lot: 350 },
  { symbol: 'TATAMOTORS', name: 'Tata Motors', sector: 'Auto', indices: ['NIFTY50'], lot: 550 },
  { symbol: 'BAJAJ-AUTO', name: 'Bajaj Auto', sector: 'Auto', indices: ['NIFTY50'], lot: 75 },
  { symbol: 'EICHERMOT', name: 'Eicher Motors', sector: 'Auto', indices: ['NIFTY50'], lot: 175 },
  { symbol: 'HEROMOTOCO', name: 'Hero MotoCorp', sector: 'Auto', indices: ['NIFTY50'], lot: 150 },
  { symbol: 'TVSMOTOR', name: 'TVS Motor', sector: 'Auto', indices: ['NEXT50'], lot: 350 },
  { symbol: 'ASHOKLEY', name: 'Ashok Leyland', sector: 'Auto', indices: [], lot: 5000 },
  { symbol: 'BHARATFORG', name: 'Bharat Forge', sector: 'Auto', indices: [], lot: 500 },
  { symbol: 'MOTHERSON', name: 'Samvardhana Motherson', sector: 'Auto', indices: ['NEXT50'], lot: 4000 },
  { symbol: 'BOSCHLTD', name: 'Bosch', sector: 'Auto', indices: [], lot: 25 },
  { symbol: 'BALKRISIND', name: 'Balkrishna Industries', sector: 'Auto', indices: [], lot: 300 },
  { symbol: 'MRF', name: 'MRF', sector: 'Auto', indices: [], lot: 5 },
  { symbol: 'TIINDIA', name: 'Tube Investments', sector: 'Auto', indices: [], lot: 200 },

  // ── FMCG / Consumer ────────────────────────────────────────────────
  { symbol: 'HINDUNILVR', name: 'Hindustan Unilever', sector: 'FMCG', indices: ['NIFTY50'], lot: 300 },
  { symbol: 'ITC', name: 'ITC', sector: 'FMCG', indices: ['NIFTY50'], lot: 1600 },
  { symbol: 'NESTLEIND', name: 'Nestle India', sector: 'FMCG', indices: ['NIFTY50'], lot: 250 },
  { symbol: 'BRITANNIA', name: 'Britannia Industries', sector: 'FMCG', indices: ['NIFTY50'], lot: 200 },
  { symbol: 'TATACONSUM', name: 'Tata Consumer Products', sector: 'FMCG', indices: ['NIFTY50'], lot: 550 },
  { symbol: 'DABUR', name: 'Dabur India', sector: 'FMCG', indices: [], lot: 1250 },
  { symbol: 'MARICO', name: 'Marico', sector: 'FMCG', indices: [], lot: 1000 },
  { symbol: 'GODREJCP', name: 'Godrej Consumer', sector: 'FMCG', indices: ['NEXT50'], lot: 500 },
  { symbol: 'COLPAL', name: 'Colgate-Palmolive', sector: 'FMCG', indices: ['NEXT50'], lot: 175 },
  { symbol: 'UBL', name: 'United Breweries', sector: 'FMCG', indices: [], lot: 300 },
  { symbol: 'UNITDSPR', name: 'United Spirits', sector: 'FMCG', indices: ['NEXT50'], lot: 400 },
  { symbol: 'VBL', name: 'Varun Beverages', sector: 'FMCG', indices: ['NEXT50'], lot: 1000 },
  { symbol: 'PGHH', name: 'P&G Hygiene', sector: 'FMCG', indices: [], lot: 25 },

  // ── Pharma / Healthcare ────────────────────────────────────────────
  { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical', sector: 'Pharma', indices: ['NIFTY50'], lot: 350 },
  { symbol: 'DRREDDY', name: "Dr. Reddy's Labs", sector: 'Pharma', indices: ['NIFTY50'], lot: 625 },
  { symbol: 'CIPLA', name: 'Cipla', sector: 'Pharma', indices: ['NIFTY50'], lot: 375 },
  { symbol: 'DIVISLAB', name: "Divi's Laboratories", sector: 'Pharma', indices: ['NIFTY50'], lot: 100 },
  { symbol: 'APOLLOHOSP', name: 'Apollo Hospitals', sector: 'Healthcare', indices: ['NIFTY50'], lot: 125 },
  { symbol: 'AUROPHARMA', name: 'Aurobindo Pharma', sector: 'Pharma', indices: [], lot: 550 },
  { symbol: 'LUPIN', name: 'Lupin', sector: 'Pharma', indices: [], lot: 425 },
  { symbol: 'ALKEM', name: 'Alkem Laboratories', sector: 'Pharma', indices: [], lot: 100 },
  { symbol: 'TORNTPHARM', name: 'Torrent Pharmaceuticals', sector: 'Pharma', indices: ['NEXT50'], lot: 250 },
  { symbol: 'BIOCON', name: 'Biocon', sector: 'Pharma', indices: [], lot: 2500 },
  { symbol: 'ZYDUSLIFE', name: 'Zydus Lifesciences', sector: 'Pharma', indices: ['NEXT50'], lot: 700 },
  { symbol: 'GLENMARK', name: 'Glenmark Pharmaceuticals', sector: 'Pharma', indices: [], lot: 500 },
  { symbol: 'LAURUSLABS', name: 'Laurus Labs', sector: 'Pharma', indices: [], lot: 1700 },
  { symbol: 'MAXHEALTH', name: 'Max Healthcare', sector: 'Healthcare', indices: ['NEXT50'], lot: 700 },
  { symbol: 'SYNGENE', name: 'Syngene International', sector: 'Healthcare', indices: [], lot: 1000 },

  // ── Energy / Oil & Gas / Power ─────────────────────────────────────
  { symbol: 'RELIANCE', name: 'Reliance Industries', sector: 'Oil & Gas', indices: ['NIFTY50'], lot: 500 },
  { symbol: 'ONGC', name: 'Oil & Natural Gas Corp', sector: 'Oil & Gas', indices: ['NIFTY50'], lot: 3850 },
  { symbol: 'BPCL', name: 'Bharat Petroleum', sector: 'Oil & Gas', indices: ['NIFTY50'], lot: 1800 },
  { symbol: 'IOC', name: 'Indian Oil Corp', sector: 'Oil & Gas', indices: ['NEXT50'], lot: 4875 },
  { symbol: 'GAIL', name: 'GAIL India', sector: 'Oil & Gas', indices: ['NEXT50'], lot: 3150 },
  { symbol: 'HINDPETRO', name: 'Hindustan Petroleum', sector: 'Oil & Gas', indices: [], lot: 1350 },
  { symbol: 'PETRONET', name: 'Petronet LNG', sector: 'Oil & Gas', indices: [], lot: 3000 },
  { symbol: 'IGL', name: 'Indraprastha Gas', sector: 'Oil & Gas', indices: [], lot: 1375 },
  { symbol: 'GUJGASLTD', name: 'Gujarat Gas', sector: 'Oil & Gas', indices: [], lot: 1250 },
  { symbol: 'NTPC', name: 'NTPC', sector: 'Power', indices: ['NIFTY50'], lot: 1500 },
  { symbol: 'POWERGRID', name: 'Power Grid Corp', sector: 'Power', indices: ['NIFTY50'], lot: 1800 },
  { symbol: 'TATAPOWER', name: 'Tata Power', sector: 'Power', indices: ['NEXT50'], lot: 1350 },
  { symbol: 'ADANIPOWER', name: 'Adani Power', sector: 'Power', indices: ['NEXT50'], lot: 1100 },
  { symbol: 'ADANIENSOL', name: 'Adani Energy Solutions', sector: 'Power', indices: [], lot: 700 },
  { symbol: 'JSWENERGY', name: 'JSW Energy', sector: 'Power', indices: ['NEXT50'], lot: 1000 },
  { symbol: 'NHPC', name: 'NHPC', sector: 'Power', indices: [], lot: 6400 },
  { symbol: 'SJVN', name: 'SJVN', sector: 'Power', indices: [], lot: 5000 },
  { symbol: 'TORNTPOWER', name: 'Torrent Power', sector: 'Power', indices: [], lot: 450 },

  // ── Metals / Mining ────────────────────────────────────────────────
  { symbol: 'TATASTEEL', name: 'Tata Steel', sector: 'Metals', indices: ['NIFTY50'], lot: 5500 },
  { symbol: 'JSWSTEEL', name: 'JSW Steel', sector: 'Metals', indices: ['NIFTY50'], lot: 675 },
  { symbol: 'HINDALCO', name: 'Hindalco Industries', sector: 'Metals', indices: ['NIFTY50'], lot: 1075 },
  { symbol: 'COALINDIA', name: 'Coal India', sector: 'Metals', indices: ['NIFTY50'], lot: 2100 },
  { symbol: 'JINDALSTEL', name: 'Jindal Steel & Power', sector: 'Metals', indices: ['NEXT50'], lot: 625 },
  { symbol: 'VEDL', name: 'Vedanta', sector: 'Metals', indices: ['NEXT50'], lot: 1150 },
  { symbol: 'SAIL', name: 'Steel Authority of India', sector: 'Metals', indices: [], lot: 4750 },
  { symbol: 'NMDC', name: 'NMDC', sector: 'Metals', indices: [], lot: 4500 },
  { symbol: 'NATIONALUM', name: 'National Aluminium', sector: 'Metals', indices: [], lot: 3750 },
  { symbol: 'HINDZINC', name: 'Hindustan Zinc', sector: 'Metals', indices: [], lot: 1075 },
  { symbol: 'APLAPOLLO', name: 'APL Apollo Tubes', sector: 'Metals', indices: [], lot: 400 },

  // ── Cement / Construction ──────────────────────────────────────────
  { symbol: 'ULTRACEMCO', name: 'UltraTech Cement', sector: 'Cement', indices: ['NIFTY50'], lot: 50 },
  { symbol: 'GRASIM', name: 'Grasim Industries', sector: 'Cement', indices: ['NIFTY50'], lot: 250 },
  { symbol: 'SHREECEM', name: 'Shree Cement', sector: 'Cement', indices: [], lot: 25 },
  { symbol: 'AMBUJACEM', name: 'Ambuja Cements', sector: 'Cement', indices: ['NEXT50'], lot: 900 },
  { symbol: 'ACC', name: 'ACC', sector: 'Cement', indices: [], lot: 300 },
  { symbol: 'DALBHARAT', name: 'Dalmia Bharat', sector: 'Cement', indices: [], lot: 325 },
  { symbol: 'LT', name: 'Larsen & Toubro', sector: 'Construction', indices: ['NIFTY50'], lot: 175 },

  // ── Infra / Capital Goods ──────────────────────────────────────────
  { symbol: 'SIEMENS', name: 'Siemens', sector: 'Capital Goods', indices: ['NEXT50'], lot: 100 },
  { symbol: 'ABB', name: 'ABB India', sector: 'Capital Goods', indices: ['NEXT50'], lot: 75 },
  { symbol: 'BEL', name: 'Bharat Electronics', sector: 'Defence', indices: ['NIFTY50'], lot: 2850 },
  { symbol: 'HAL', name: 'Hindustan Aeronautics', sector: 'Defence', indices: ['NEXT50'], lot: 150 },
  { symbol: 'BHEL', name: 'Bharat Heavy Electricals', sector: 'Capital Goods', indices: [], lot: 2625 },
  { symbol: 'CUMMINSIND', name: 'Cummins India', sector: 'Capital Goods', indices: [], lot: 200 },
  { symbol: 'POLYCAB', name: 'Polycab India', sector: 'Capital Goods', indices: ['NEXT50'], lot: 100 },
  { symbol: 'HAVELLS', name: 'Havells India', sector: 'Capital Goods', indices: ['NEXT50'], lot: 350 },
  { symbol: 'DIXON', name: 'Dixon Technologies', sector: 'Capital Goods', indices: ['NEXT50'], lot: 50 },
  { symbol: 'CGPOWER', name: 'CG Power & Industrial', sector: 'Capital Goods', indices: ['NEXT50'], lot: 850 },

  // ── Telecom / Media ────────────────────────────────────────────────
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel', sector: 'Telecom', indices: ['NIFTY50'], lot: 475 },
  { symbol: 'IDEA', name: 'Vodafone Idea', sector: 'Telecom', indices: [], lot: 80000 },
  { symbol: 'INDUSTOWER', name: 'Indus Towers', sector: 'Telecom', indices: ['NEXT50'], lot: 1700 },
  { symbol: 'TATACOMM', name: 'Tata Communications', sector: 'Telecom', indices: [], lot: 350 },
  { symbol: 'ZEEL', name: 'Zee Entertainment', sector: 'Media', indices: [], lot: 3000 },
  { symbol: 'SUNTV', name: 'Sun TV Network', sector: 'Media', indices: [], lot: 1000 },

  // ── Consumer Durables / Retail ─────────────────────────────────────
  { symbol: 'TITAN', name: 'Titan Company', sector: 'Consumer Durables', indices: ['NIFTY50'], lot: 175 },
  { symbol: 'ASIANPAINT', name: 'Asian Paints', sector: 'Consumer Durables', indices: ['NIFTY50'], lot: 200 },
  { symbol: 'BERGEPAINT', name: 'Berger Paints', sector: 'Consumer Durables', indices: [], lot: 1100 },
  { symbol: 'VOLTAS', name: 'Voltas', sector: 'Consumer Durables', indices: [], lot: 375 },
  { symbol: 'CROMPTON', name: 'Crompton Greaves Consumer', sector: 'Consumer Durables', indices: [], lot: 1800 },
  { symbol: 'DMART', name: 'Avenue Supermarts', sector: 'Retail', indices: ['NEXT50'], lot: 150 },
  { symbol: 'TRENT', name: 'Trent', sector: 'Retail', indices: ['NIFTY50'], lot: 100 },
  { symbol: 'PAGEIND', name: 'Page Industries', sector: 'Consumer Durables', indices: [], lot: 15 },
  { symbol: 'KALYANKJIL', name: 'Kalyan Jewellers', sector: 'Retail', indices: [], lot: 1200 },
  { symbol: 'TITAGARH', name: 'Titagarh Rail Systems', sector: 'Capital Goods', indices: [], lot: 600 },

  // ── Chemicals / Fertilisers ────────────────────────────────────────
  { symbol: 'PIDILITIND', name: 'Pidilite Industries', sector: 'Chemicals', indices: ['NEXT50'], lot: 250 },
  { symbol: 'SRF', name: 'SRF', sector: 'Chemicals', indices: ['NEXT50'], lot: 375 },
  { symbol: 'PIIND', name: 'PI Industries', sector: 'Chemicals', indices: [], lot: 175 },
  { symbol: 'DEEPAKNTR', name: 'Deepak Nitrite', sector: 'Chemicals', indices: [], lot: 250 },
  { symbol: 'AARTIIND', name: 'Aarti Industries', sector: 'Chemicals', indices: [], lot: 1000 },
  { symbol: 'TATACHEM', name: 'Tata Chemicals', sector: 'Chemicals', indices: [], lot: 550 },
  { symbol: 'UPL', name: 'UPL', sector: 'Chemicals', indices: [], lot: 1355 },
  { symbol: 'COROMANDEL', name: 'Coromandel International', sector: 'Chemicals', indices: [], lot: 350 },

  // ── Realty / Diversified / Others ──────────────────────────────────
  { symbol: 'DLF', name: 'DLF', sector: 'Realty', indices: ['NEXT50'], lot: 825 },
  { symbol: 'GODREJPROP', name: 'Godrej Properties', sector: 'Realty', indices: ['NEXT50'], lot: 275 },
  { symbol: 'OBEROIRLTY', name: 'Oberoi Realty', sector: 'Realty', indices: [], lot: 350 },
  { symbol: 'LODHA', name: 'Macrotech Developers', sector: 'Realty', indices: ['NEXT50'], lot: 450 },
  { symbol: 'PRESTIGE', name: 'Prestige Estates', sector: 'Realty', indices: [], lot: 350 },
  { symbol: 'PHOENIXLTD', name: 'Phoenix Mills', sector: 'Realty', indices: [], lot: 350 },
  { symbol: 'ADANIENT', name: 'Adani Enterprises', sector: 'Diversified', indices: ['NIFTY50'], lot: 300 },
  { symbol: 'ADANIPORTS', name: 'Adani Ports & SEZ', sector: 'Infrastructure', indices: ['NIFTY50'], lot: 400 },
  { symbol: 'ABFRL', name: 'Aditya Birla Fashion', sector: 'Retail', indices: [], lot: 2600 },
  { symbol: 'JUBLFOOD', name: 'Jubilant FoodWorks', sector: 'Retail', indices: [], lot: 1250 },
  { symbol: 'NAUKRI', name: 'Info Edge India', sector: 'Internet', indices: ['NEXT50'], lot: 75 },
  { symbol: 'ZOMATO', name: 'Eternal (Zomato)', sector: 'Internet', indices: ['NIFTY50'], lot: 2425 },
  { symbol: 'PAYTM', name: 'One 97 (Paytm)', sector: 'Internet', indices: [], lot: 600 },
  { symbol: 'POLICYBZR', name: 'PB Fintech', sector: 'Internet', indices: ['NEXT50'], lot: 375 },
  { symbol: 'IRCTC', name: 'Indian Railway Catering', sector: 'Services', indices: ['NEXT50'], lot: 700 },
  { symbol: 'IRFC', name: 'Indian Railway Finance', sector: 'NBFC', indices: ['NEXT50'], lot: 4350 },
  { symbol: 'CONCOR', name: 'Container Corp', sector: 'Logistics', indices: [], lot: 1000 },
  { symbol: 'GMRAIRPORT', name: 'GMR Airports', sector: 'Infrastructure', indices: [], lot: 6000 },
  { symbol: 'INDIGO', name: 'InterGlobe Aviation', sector: 'Aviation', indices: ['NEXT50'], lot: 150 },
  { symbol: 'MAZDOCK', name: 'Mazagon Dock Shipbuilders', sector: 'Defence', indices: [], lot: 175 },
  { symbol: 'OIL', name: 'Oil India', sector: 'Oil & Gas', indices: [], lot: 1400 }
];

// Distinct sector list (sorted) for UI rotation panels.
export const SECTORS = [...new Set(UNIVERSE.map((s) => s.sector))].sort();

// Distinct index tags present in the universe.
export const INDEX_TAGS = ['NIFTY50', 'BANKNIFTY', 'FINNIFTY', 'NEXT50'];

export function getBySymbol(symbol) {
  return UNIVERSE.find((s) => s.symbol === symbol);
}

export function bySector(sector) {
  return UNIVERSE.filter((s) => s.sector === sector);
}

export function byIndex(tag) {
  return UNIVERSE.filter((s) => s.indices.includes(tag));
}

export default UNIVERSE;
