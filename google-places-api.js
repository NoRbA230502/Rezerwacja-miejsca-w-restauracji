

const axios = require('axios');


const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY || 'AIzaSyBSJZNb8wdI0CvxQAgW-Bbo_JYbUp6S2BI';
const PLACES_API_BASE_URL = 'https://maps.googleapis.com/maps/api/place';
const DEFAULT_LANGUAGE = process.env.GOOGLE_PLACES_LANGUAGE || 'pl';
const DEFAULT_REGION = process.env.GOOGLE_PLACES_REGION || 'pl';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function extractCityFromAddress(address = '') {
  const s = String(address || '').trim();
  if (!s) return '';


  const postcodeCityMatch = s.match(/\b\d{2}-\d{3}\s+([^,]+)/);
  if (postcodeCityMatch && postcodeCityMatch[1]) return postcodeCityMatch[1].trim();

  const parts = s.split(',').map(p => p.trim()).filter(Boolean);
  if (parts.length >= 2) return parts[parts.length - 2];
  return parts[0] || '';
}

function isBlockedPlace(place) {
  if (!place || !place.types) return true;
  if (place.types.includes('lodging') || place.types.includes('hotel')) return true;

  if (place.name) {
    const nameLower = place.name.toLowerCase();
    const blockedWords = ['hotel', 'żabka', 'zabka', 'piwo', 'alkohol', 'kebab', 'circle k', 'kfc', "mcdonald's", 'mcdonalds', 'circle', 'mol'];
    for (const word of blockedWords) {
      if (nameLower.includes(word)) return true;
    }
  }

  return false;
}

function isFoodPlace(place) {
  const foodTypes = [
    'restaurant', 'food', 'meal_takeaway', 'meal_delivery', 'bar', 'cafe', 'bakery', 'pizza', 'sushi', 'bistro', 'pub', 'steakhouse', 'buffet', 'diner', 'brasserie', 'canteen', 'tavern', 'gastropub', 'grill', 'wine_bar', 'coffee_shop'
  ];
  return Array.isArray(place.types) && place.types.some(t => foodTypes.includes(t));
}

async function getLatLngForQuery(query) {
  const geocodeUrl = `${PLACES_API_BASE_URL}/textsearch/json`;
  const geocodeResponse = await axios.get(geocodeUrl, {
    params: {
      query,
      language: DEFAULT_LANGUAGE,
      region: DEFAULT_REGION,
      key: GOOGLE_PLACES_API_KEY
    }
  });

  if (!geocodeResponse.data.results || geocodeResponse.data.results.length === 0) {
    return null;
  }

  const locationData = geocodeResponse.data.results[0];
  return {
    lat: locationData.geometry.location.lat,
    lng: locationData.geometry.location.lng
  };
}

async function fetchNearbySearchAllPages({ lat, lng, radius, type = 'restaurant', maxPages = 3 }) {
  const nearbyUrl = `${PLACES_API_BASE_URL}/nearbysearch/json`;
  const results = [];
  let pagetoken = undefined;

  for (let page = 0; page < maxPages; page++) {
    const params = {
      location: `${lat},${lng}`,
      radius,
      type,
      language: DEFAULT_LANGUAGE,
      region: DEFAULT_REGION,
      key: GOOGLE_PLACES_API_KEY
    };
    if (pagetoken) params.pagetoken = pagetoken;

    const resp = await axios.get(nearbyUrl, { params });
    const batch = (resp.data && resp.data.results) ? resp.data.results : [];
    results.push(...batch);

    pagetoken = resp.data && resp.data.next_page_token;
    if (!pagetoken) break;


    await sleep(2000);
  }

  return results;
}

async function fetchNearbySearchPage({ lat, lng, radius, type = 'restaurant', pagetoken, rankby }) {
  const nearbyUrl = `${PLACES_API_BASE_URL}/nearbysearch/json`;

  const params = {
    location: `${lat},${lng}`,
    type,
    language: DEFAULT_LANGUAGE,
    region: DEFAULT_REGION,
    key: GOOGLE_PLACES_API_KEY
  };


  const rank = String(rankby || '').trim().toLowerCase();
  if (rank === 'distance') {
    params.rankby = 'distance';
  } else {
    params.radius = radius;
  }
  if (pagetoken) params.pagetoken = pagetoken;


  for (let attempt = 0; attempt < 3; attempt++) {
    const resp = await axios.get(nearbyUrl, { params });
    const status = resp && resp.data ? resp.data.status : undefined;
    if (status === 'INVALID_REQUEST' && pagetoken) {
      await sleep(2000);
      continue;
    }
    const batch = (resp.data && resp.data.results) ? resp.data.results : [];
    const nextPageToken = resp.data && resp.data.next_page_token ? resp.data.next_page_token : null;
    return { results: batch, nextPageToken, status };
  }

  return { results: [], nextPageToken: null, status: 'INVALID_REQUEST' };
}

async function fetchTextSearchAllPages({ query, locationBias, radius, maxPages = 3 }) {
  const textSearchUrl = `${PLACES_API_BASE_URL}/textsearch/json`;
  const results = [];
  let pagetoken = undefined;

  for (let page = 0; page < maxPages; page++) {
    const params = {
      query,
      language: DEFAULT_LANGUAGE,
      region: DEFAULT_REGION,
      key: GOOGLE_PLACES_API_KEY
    };
    if (locationBias && typeof locationBias.lat === 'number' && typeof locationBias.lng === 'number' && radius) {
      params.location = `${locationBias.lat},${locationBias.lng}`;
      params.radius = radius;
    }
    if (pagetoken) params.pagetoken = pagetoken;

    const resp = await axios.get(textSearchUrl, { params });
    const batch = (resp.data && resp.data.results) ? resp.data.results : [];
    results.push(...batch);

    pagetoken = resp.data && resp.data.next_page_token;
    if (!pagetoken) break;

    await sleep(2000);
  }

  return results;
}

/**

 * @param {string} location 
 * @param {number} radius 
 * @returns {Promise<Array>} 
 */
async function searchRestaurants(location = 'Warszawa', radius = 15000) {

  try {


    const coords = await getLatLngForQuery(location);
    if (!coords) {
      console.log(`No location found for: ${location}`);
      return [];
    }

 
    const rawPlaces = await fetchNearbySearchAllPages({
      lat: coords.lat,
      lng: coords.lng,
      radius,
      type: 'restaurant',
      maxPages: 3
    });

    const places = rawPlaces
      .filter(p => !isBlockedPlace(p))
      .filter(p => isFoodPlace(p));

    const restaurants = places.map(place => {
      return {
        id: place.place_id,
        name: place.name,
        city: location,
        type: getCuisineType(place.name, place.types),
        rating: place.rating || 4.5,
        description: place.vicinity || '',
        address: place.vicinity || '',
        hours: '',
        image: place.photos ? place.photos[0].photo_reference : null,
        price_level: getPriceLevel(place.price_level),
        features: getFeatures(place),
        latitude: place.geometry && place.geometry.location ? place.geometry.location.lat : null,
        longitude: place.geometry && place.geometry.location ? place.geometry.location.lng : null,
        open_now: place.opening_hours ? place.opening_hours.open_now : null,
        types: place.types || [],
        website: null,
        phone: null
      };
    });

    return restaurants;
  } catch (error) {
    console.error('Error searching restaurants:', error.message);
    return [];
  }
}


function getDefaultRestaurants(location = 'Warszawa') {
  const defaults = {
    'Warszawa': [
      { id: 'zielona', name: 'Restauracja Zielona', city: 'Warszawa', type: 'wegetariańska', rating: 4.8, price_level: '$$', features: ['Ogródek'], address: 'ul. Zielona 5, Warszawa', hours: '12:00 - 22:00', image: null },
      { id: 'morza', name: 'Smak Morza', city: 'Gdańsk', type: 'ryby', rating: 4.6, price_level: '$$$', features: ['Parking'], address: 'ul. Nadmorska 2, Gdańsk', hours: '13:00 - 23:00', image: null },
      { id: 'wloska', name: 'Włoska Uczta', city: 'Kraków', type: 'włoska', rating: 4.9, price_level: '$$', features: ['Ogródek', 'Dostawa'], address: 'ul. Włoska 10, Kraków', hours: '11:00 - 22:30', image: null },
      { id: 'steak', name: 'Steak House', city: 'Poznań', type: 'grill', rating: 4.7, price_level: '$', features: ['Parking'], address: 'ul. Grillowa 7, Poznań', hours: '14:00 - 23:00', image: null },
      { id: 'fusion', name: 'Fusion Bistro', city: 'Wrocław', type: 'fusion', rating: 4.5, price_level: '$$$', features: ['Ogródek', 'Dostawa'], address: 'ul. Nowa 3, Wrocław', hours: '12:00 - 22:00', image: null },
      { id: 'lew', name: 'Pod Złotym Lwem', city: 'Lublin', type: 'polska', rating: 4.7, price_level: '$', features: ['Dostawa'], address: 'ul. Stara 1, Lublin', hours: '12:00 - 22:00', image: null },
      { id: 'sushi', name: 'Sushi Zen', city: 'Łódź', type: 'azjatycka', rating: 4.8, price_level: '$$$', features: ['Ogródek'], address: 'ul. Sushi 15, Łódź', hours: '13:00 - 23:30', image: null },
      { id: 'parisien', name: 'Le Parisien', city: 'Katowice', type: 'francuska', rating: 4.9, price_level: '$$$', features: ['Parking', 'Ogródek'], address: 'ul. Francuska 8, Katowice', hours: '18:00 - 23:00', image: null },
      { id: 'grecka', name: 'Grecka Tawerna', city: 'Sopot', type: 'grecka', rating: 4.7, price_level: '$', features: ['Ogródek', 'Dostawa'], address: 'ul. Grecka 3, Sopot', hours: '11:00 - 22:00', image: null },
      { id: 'pho', name: 'Pho Express', city: 'Wrocław', type: 'azjatycka', rating: 4.2, price_level: '$', features: ['Dostawa'], address: 'ul. Azjatycka 12, Wrocław', hours: '11:00 - 21:00', image: null },
      { id: 'bella', name: 'Trattoria Bella', city: 'Warszawa', type: 'włoska', rating: 5.0, price_level: '$$$', features: ['Parking', 'Ogródek'], address: 'ul. Włoska 22, Warszawa', hours: '12:00 - 23:00', image: null }
    ]
  };

  return defaults[location] || defaults['Warszawa'];
}

/**
 * @param {string} placeId 
 * @returns {Promise<Object>}
 */
async function getRestaurantDetails(placeId) {
  try {
    const detailsUrl = `${PLACES_API_BASE_URL}/details/json`;
    const response = await axios.get(detailsUrl, {
      params: {
        place_id: placeId,
        fields: 'formatted_phone_number,website,opening_hours,reviews,photos,formatted_address',
        language: DEFAULT_LANGUAGE,
        region: DEFAULT_REGION,
        key: GOOGLE_PLACES_API_KEY
      }
    });

    return response.data.result || null;
  } catch (error) {
    console.error('Error fetching restaurant details:', error.message);
    return null;
  }
}

/**
 * @param {string} photoReference 
 * @param {number} maxwidth 
 * @returns {string}
 */
function getPhotoUrl(photoReference, maxwidth = 400) {
  return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=${maxwidth}&photo_reference=${photoReference}&key=${GOOGLE_PLACES_API_KEY}`;
}

/**
 * @param {string} name 
 * @param {Array} types 
 * @returns {string} 
 */
function getCuisineType(name, types = []) {
  const normalizeForMatch = (value) => String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const keywords = {
    'włoska': ['ital', 'italian', 'pizza', 'pizzer', 'trattor', 'pasta', 'makaron', 'ristorante'],
    'azjatycka': ['asia', 'azja', 'sushi', 'ramen', 'pho', 'wok', 'thai', 'taj', 'vietnam', 'viet', 'korea', 'korean', 'dim sum', 'bao'],
    'francuska': ['french', 'france', 'franc', 'bistro', 'crepe', 'crêpe', 'patisserie'],
    'grecka': ['greek', 'greece', 'grec', 'souvlaki', 'taverna', 'tawerna'],
    'polska': ['polish', 'polsk', 'tradycyj', 'pierog', 'bar mleczn', 'mleczny', 'karczm', 'jadlodajn', 'gosciniec'],
    'ryby': ['seafood', 'fish', 'morsk', 'ryb', 'smazaln'],
    'grill': ['barbecue', 'bbq', 'grill', 'steak', 'steki', 'burger'],
    'wegetariańska': ['vegetarian', 'vegan', 'wege', 'weget', 'roslin', 'roślin'],
    'fusion': ['fusion', 'tapas', 'modern', 'autorsk', 'fine dining']
  };

  const nameLower = normalizeForMatch(name);
  
  for (const [cuisine, keywords_list] of Object.entries(keywords)) {
    for (const keyword of keywords_list) {
      if (nameLower.includes(normalizeForMatch(keyword))) {
        return cuisine;
      }
    }
  }

  return 'Inne';
}

/**
 * @param {number} priceLevel 
 * @returns {string} 
 */
function getPriceLevel(priceLevel) {
  if (!priceLevel) return '$$';
  return '$'.repeat(Math.min(priceLevel, 3)) || '$$';
}

/**

 * @param {Object} place 
 * @returns {Array}
 */
function getFeatures(place) {
  const features = [];
  
  if (place.opening_hours && place.opening_hours.open_now) {
    features.push('Otwarte teraz');
  }
  
  if (place.types) {
    if (place.types.includes('bar')) features.push('Bar');
    if (place.types.includes('cafe')) features.push('Kawiarnia');
    if (place.types.includes('meal_takeaway')) features.push('Dostawa');
  }

  return features.length > 0 ? features : ['Dostępne'];
}

/**
 * @param {string} query 
 * @returns {Promise<Array>}
 */
async function searchRestaurantsByQuery(query = 'restauracja', options = {}) {
  try {
    const radius = Number(options.radius) || 25000;
    const maxPages = Number(options.maxPages) || 3;
    const cityBias = options.city ? String(options.city).trim() : '';


    const tokens = String(query || '').trim().split(/\s+/).filter(Boolean);
    let finalQuery = String(query || '').trim();
    if (tokens.length <= 1 && !/restaur/i.test(finalQuery)) {
      finalQuery = `${finalQuery} restauracja`.trim();
    }
    if (!finalQuery) finalQuery = 'restauracja';

    let locationBias = null;
    if (cityBias) {
      locationBias = await getLatLngForQuery(cityBias);
    }

    const rawPlaces = await fetchTextSearchAllPages({
      query: finalQuery,
      locationBias,
      radius,
      maxPages
    });

    if (!rawPlaces || rawPlaces.length === 0) {
      console.log(`No results found for query: ${finalQuery}`);
      return [];
    }

    const places = rawPlaces
      .filter(p => !isBlockedPlace(p))
      .filter(p => isFoodPlace(p));

    const restaurants = places.map(place => {
      const address = place.formatted_address || place.vicinity || '';
      const city = extractCityFromAddress(address);

      return {
        id: place.place_id,
        name: place.name,
        city: city || (cityBias || 'Polska'),
        type: getCuisineType(place.name, place.types),
        rating: place.rating || 4.0,
        description: place.vicinity || place.formatted_address || '',
        address,
        hours: '',
        image: place.photos ? place.photos[0].photo_reference : null,
        price_level: getPriceLevel(place.price_level),
        features: getFeatures(place),
        latitude: place.geometry && place.geometry.location ? place.geometry.location.lat : null,
        longitude: place.geometry && place.geometry.location ? place.geometry.location.lng : null,
        open_now: place.opening_hours ? place.opening_hours.open_now : null,
        types: place.types || [],
        website: null,
        phone: null
      };
    });

    return restaurants;
  } catch (error) {
    console.error('Error searching restaurants by query:', error.message);
    return [];
  }
}

function haversineDistanceMeters(a, b) {

  const toRad = (deg) => (Number(deg) || 0) * Math.PI / 180;
  const R = 6371000;
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const dLat = lat2 - lat1;
  const dLng = toRad(b.lng) - toRad(a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

async function searchRestaurantsNearAddress(street = '', city = '', options = {}) {
  try {
    const s = String(street || '').trim();
    const c = String(city || '').trim();
    const limit = Math.max(1, Math.min(80, Number(options.limit) || 12));
    const baseRadius = Math.max(500, Math.min(25000, Number(options.radius) || 1500));
    const maxRadius = Math.max(
      baseRadius,
      Math.min(25000, Number(options.maxRadius || options.max_radius) || 3000)
    );
    const maxPages = Math.max(1, Math.min(3, Number(options.maxPages) || 1));
    const returnMeta = options && options.returnMeta === true;
    const pageToken = (options && (options.pageToken || options.page_token || options.pagetoken)) ? String(options.pageToken || options.page_token || options.pagetoken).trim() : '';

    if (!s || !c) return returnMeta ? { restaurants: [], nextPageToken: null } : [];

 
    const coords = await getLatLngForQuery(`${s}, ${c}, Polska`);
    if (!coords) {
      console.log(`No geocode found for: ${s}, ${c}`);
      return [];
    }


    const candidateRadii = [baseRadius, Math.min(maxRadius, 2000), Math.min(maxRadius, 2500), maxRadius]
      .filter((x) => typeof x === 'number' && x > 0);
    let radii = candidateRadii.filter((x, idx, arr) => arr.indexOf(x) === idx).sort((a, b) => a - b);

  
    if (returnMeta || pageToken) radii = [maxRadius];

    const seen = new Set();
    let collected = [];
    let nextPageToken = null;

    for (const radius of radii) {
      const ingestPlaces = (rawPlaces) => {
        const places = (rawPlaces || [])
          .filter(p => !isBlockedPlace(p))
          .filter(p => isFoodPlace(p))
          .filter(p => p && p.place_id && p.geometry && p.geometry.location && typeof p.geometry.location.lat === 'number' && typeof p.geometry.location.lng === 'number');

        for (const place of places) {
          if (seen.has(place.place_id)) continue;
          seen.add(place.place_id);
          const lat = place.geometry.location.lat;
          const lng = place.geometry.location.lng;
          const distance_m = haversineDistanceMeters({ lat: coords.lat, lng: coords.lng }, { lat, lng });

          if ((Number(distance_m) || 0) > (Number(radius) || 0)) continue;

          collected.push({
            id: place.place_id,
            name: place.name,
            city: c,
            type: getCuisineType(place.name, place.types),
            rating: place.rating || 4.0,
            description: place.vicinity || place.formatted_address || '',
            address: place.vicinity || place.formatted_address || '',
            hours: '',
            image: place.photos ? place.photos[0].photo_reference : null,
            price_level: getPriceLevel(place.price_level),
            features: getFeatures(place),
            latitude: lat,
            longitude: lng,
            open_now: place.opening_hours ? place.opening_hours.open_now : null,
            types: place.types || [],
            website: null,
            phone: null,
            distance_m
          });
        }
      };

      if (returnMeta || pageToken) {

        const scanPages = pageToken ? 1 : maxPages;
        let currentToken = pageToken || '';
        let lastNextToken = null;

        for (let p = 0; p < scanPages; p++) {
          const page = await fetchNearbySearchPage({
            lat: coords.lat,
            lng: coords.lng,
            radius,
            type: 'restaurant',
            rankby: 'distance',
            pagetoken: currentToken || undefined
          });

          ingestPlaces(page.results || []);

          lastNextToken = page.nextPageToken || null;
          nextPageToken = lastNextToken;

          collected.sort((a, b) => (Number(a.distance_m) || 0) - (Number(b.distance_m) || 0));
          if (collected.length >= limit) break;
          if (!lastNextToken) break;


          currentToken = lastNextToken;
        }
      } else {
        const rawPlaces = await fetchNearbySearchAllPages({
          lat: coords.lat,
          lng: coords.lng,
          radius,
          type: 'restaurant',
          maxPages
        });
        ingestPlaces(rawPlaces);
      }

      collected.sort((a, b) => (Number(a.distance_m) || 0) - (Number(b.distance_m) || 0));
      if (collected.length >= limit) {
        const sliced = collected.slice(0, limit);
        return returnMeta ? { restaurants: sliced, nextPageToken } : sliced;
      }


      if (returnMeta || pageToken) break;
    }

    collected.sort((a, b) => (Number(a.distance_m) || 0) - (Number(b.distance_m) || 0));
    const sliced = collected.slice(0, limit);
    return returnMeta ? { restaurants: sliced, nextPageToken } : sliced;
  } catch (error) {
    console.error('Error searching restaurants near address:', error.message);
    return options && options.returnMeta ? { restaurants: [], nextPageToken: null } : [];
  }
}


async function searchRestaurantsNearCoords(lat, lng, options = {}) {
  try {
    const latNum = Number(lat);
    const lngNum = Number(lng);
    const returnMeta = options && options.returnMeta === true;

    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      return returnMeta ? { restaurants: [], nextPageToken: null } : [];
    }

    const limit = Math.max(1, Math.min(80, Number(options.limit) || 12));
    const baseRadius = Math.max(500, Math.min(25000, Number(options.radius) || 1500));
    const maxRadius = Math.max(
      baseRadius,
      Math.min(25000, Number(options.maxRadius || options.max_radius) || 3000)
    );
    const maxPages = Math.max(1, Math.min(3, Number(options.maxPages) || 1));
    const pageToken = (options && (options.pageToken || options.page_token || options.pagetoken))
      ? String(options.pageToken || options.page_token || options.pagetoken).trim()
      : '';

    const candidateRadii = [baseRadius, Math.min(maxRadius, 2000), Math.min(maxRadius, 2500), maxRadius]
      .filter((x) => typeof x === 'number' && x > 0);
    let radii = candidateRadii
      .filter((x, idx, arr) => arr.indexOf(x) === idx)
      .sort((a, b) => a - b);


    if (returnMeta || pageToken) radii = [maxRadius];

    const seen = new Set();
    let collected = [];
    let nextPageToken = null;

    for (const radius of radii) {
      const ingestPlaces = (rawPlaces) => {
        const places = (rawPlaces || [])
          .filter(p => !isBlockedPlace(p))
          .filter(p => isFoodPlace(p))
          .filter(p => p && p.place_id && p.geometry && p.geometry.location && typeof p.geometry.location.lat === 'number' && typeof p.geometry.location.lng === 'number');

        for (const place of places) {
          if (seen.has(place.place_id)) continue;
          seen.add(place.place_id);
          const rLat = place.geometry.location.lat;
          const rLng = place.geometry.location.lng;
          const distance_m = haversineDistanceMeters({ lat: latNum, lng: lngNum }, { lat: rLat, lng: rLng });


          if ((Number(distance_m) || 0) > (Number(radius) || 0)) continue;

          collected.push({
            id: place.place_id,
            name: place.name,
            city: 'W pobliżu',
            type: getCuisineType(place.name, place.types),
            rating: place.rating || 4.0,
            description: place.vicinity || place.formatted_address || '',
            address: place.vicinity || place.formatted_address || '',
            hours: '',
            image: place.photos ? place.photos[0].photo_reference : null,
            price_level: getPriceLevel(place.price_level),
            features: getFeatures(place),
            latitude: rLat,
            longitude: rLng,
            open_now: place.opening_hours ? place.opening_hours.open_now : null,
            types: place.types || [],
            website: null,
            phone: null,
            distance_m
          });
        }
      };

      if (returnMeta || pageToken) {
        const scanPages = pageToken ? 1 : maxPages;
        let currentToken = pageToken || '';

        for (let p = 0; p < scanPages; p++) {
          const page = await fetchNearbySearchPage({
            lat: latNum,
            lng: lngNum,
            radius,
            type: 'restaurant',
            rankby: 'distance',
            pagetoken: currentToken || undefined
          });

          ingestPlaces(page.results || []);

          nextPageToken = page.nextPageToken || null;

          collected.sort((a, b) => (Number(a.distance_m) || 0) - (Number(b.distance_m) || 0));
          if (collected.length >= limit) break;
          if (!nextPageToken) break;

   
          currentToken = nextPageToken;
        }
      } else {
        const rawPlaces = await fetchNearbySearchAllPages({
          lat: latNum,
          lng: lngNum,
          radius,
          type: 'restaurant',
          maxPages
        });
        ingestPlaces(rawPlaces);
      }

      collected.sort((a, b) => (Number(a.distance_m) || 0) - (Number(b.distance_m) || 0));
      if (collected.length >= limit) {
        const sliced = collected.slice(0, limit);
        return returnMeta ? { restaurants: sliced, nextPageToken } : sliced;
      }

      if (returnMeta || pageToken) break;
    }

    collected.sort((a, b) => (Number(a.distance_m) || 0) - (Number(b.distance_m) || 0));
    const sliced = collected.slice(0, limit);
    return returnMeta ? { restaurants: sliced, nextPageToken } : sliced;
  } catch (error) {
    console.error('Error searching restaurants near coords:', error.message);
    return options && options.returnMeta ? { restaurants: [], nextPageToken: null } : [];
  }
}

module.exports = {
  searchRestaurants,
  searchRestaurantsByQuery,
  searchRestaurantsNearAddress,
  searchRestaurantsNearCoords,
  getRestaurantDetails,
  getPhotoUrl,
  getCuisineType,
  getPriceLevel
};
