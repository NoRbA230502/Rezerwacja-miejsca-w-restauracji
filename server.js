const express = require('express');
const path = require('path');


require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;


app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.header('Pragma', 'no-cache');
  res.header('Expires', '0');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});


app.use(express.static(path.join(__dirname)));

const bcrypt = require('bcryptjs');
const db = require('./db');
const googlePlaces = require('./google-places-api');


const ADMIN_NAME = 'Norbert Skałuba';

function normalizePersonName(value) {

  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[łŁ]/g, 'l')
    .replace(/[đĐ]/g, 'd')
    .replace(/[ðÐ]/g, 'd')
    .replace(/[ß]/g, 'ss')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

function isAdminUser(user) {
  if (!user) return false;
  return normalizePersonName(user.name) === normalizePersonName(ADMIN_NAME);
}


const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);

app.use(session({
  store: new SQLiteStore({ db: 'sessions.db', dir: './data' }),
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 } 
}));


app.post('/api/register', async (req, res) => {
  const { name, email, password, newsletter } = req.body;
  const dial_code = req.body && req.body.dial_code ? String(req.body.dial_code).trim() : '+48';
  const phone_national = req.body && req.body.phone_national ? String(req.body.phone_national).trim() : '';
  const phoneFromBody = req.body && req.body.phone ? String(req.body.phone).trim() : '';

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email and password are required' });
  }


  let normalizedDial = /^\+\d{1,3}$/.test(dial_code) ? dial_code : '+48';
  let digits = '';

  if (phone_national) {
    digits = phone_national.replace(/\D+/g, '');
  } else if (phoneFromBody) {
    const m = /^\s*(\+\d{1,3})\s*(\d{6,14})\s*$/.exec(phoneFromBody.replace(/\s+/g, ' '));
    if (m) {
      normalizedDial = m[1];
      digits = m[2];
    } else {
      digits = phoneFromBody.replace(/\D+/g, '');
    }
  }


  const minDigits = (normalizedDial === '+48') ? 9 : 6;
  const maxDigits = 14;
  if (!digits || digits.length < minDigits || digits.length > maxDigits) {
    return res.status(400).json({ success: false, message: 'Numer telefonu jest wymagany (podaj poprawny numer).' });
  }
  const phone = `${normalizedDial} ${digits}`;

  try {
    const existing = await db.getUserByEmail(email);
    if (existing) return res.status(400).json({ success: false, message: 'Konto z tym adresem email juz istnieje' });

    const password_hash = bcrypt.hashSync(password, 10);
    const wantsNewsletter = !!newsletter;
    const user = await db.createUser({ name, email, password_hash, phone, newsletter_subscribed: wantsNewsletter ? 1 : 0 });


    if (phone && (!user || !user.phone)) {
      try {
        await db.updateUserProfile(user.id, { phone, address: null });
        user.phone = phone;
      } catch (e) {
        console.error('Register: failed to persist phone via profile update:', e);
      }
    }

   
    if (wantsNewsletter) {
      try {
        const existingSub = await db.getNewsletterSubscriptionByEmail(email);
        if (!existingSub) {
          await db.createNewsletterSubscription({ email, user_id: user.id });
        }
      } catch (e) {
        console.error('Newsletter subscribe (register) error:', e);
      }
    }


    req.session.regenerate(err => {
      if (err) {
        console.error('Session regenerate error (register):', err);
        return res.status(500).json({ success: false, message: 'Session error' });
      }
      req.session.user = { id: user.id, name: user.name, email: user.email, phone: user.phone || phone };
      req.session.save(err2 => {
        if (err2) {
          console.error('Session save error (register):', err2);
          return res.status(500).json({ success: false, message: 'Session error' });
        }
        console.log('Session saved (register). id=', req.sessionID, 'cookie=', req.session.cookie);
        res.json({ success: true, message: 'Registration successful', user: { id: user.id, name: user.name, email: user.email, phone: user.phone || phone } });
      });
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, message: 'Server error during registration' });
  }
});


app.post('/api/newsletter/subscribe', async (req, res) => {
  try {
    const emailFromBody = req.body && req.body.email ? String(req.body.email).trim() : '';
    const emailFromSession = (req.session && req.session.user && req.session.user.email) ? String(req.session.user.email).trim() : '';
    const email = (emailFromBody || emailFromSession || '').toLowerCase();

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

  
    if (!/^\S+@\S+\.[\S]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email' });
    }

    const existingSub = await db.getNewsletterSubscriptionByEmail(email);
    if (existingSub) {
      return res.status(200).json({
        success: true,
        alreadySubscribed: true,
        message: 'Jesteś już zapisany do newslettera'
      });
    }

    const existingUser = await db.getUserByEmail(email);
    const userId = existingUser ? existingUser.id : null;

    await db.createNewsletterSubscription({ email, user_id: userId });
    if (existingUser) {
      await db.setUserNewsletterSubscribedByEmail(email, true);
    }

    return res.status(200).json({ success: true, alreadySubscribed: false, message: 'Dziękujemy za zapis do newslettera!' });
  } catch (err) {
    
    if (String(err && err.message || '').toLowerCase().includes('unique')) {
      return res.status(200).json({ success: true, alreadySubscribed: true, message: 'Jesteś już zapisany do newslettera' });
    }
    console.error('Newsletter subscribe error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});


app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

  try {
    const user = await db.getUserByEmail(email);
    if (!user) return res.status(401).json({ success: false, message: 'Niepoprawne dane logowania' });

    const match = bcrypt.compareSync(password, user.password_hash);
    if (!match) return res.status(401).json({ success: false, message: 'Niepoprawne dane logowania' });

  
    req.session.regenerate(err => {
      if (err) {
        console.error('Session regenerate error (login):', err);
        return res.status(500).json({ success: false, message: 'Session error' });
      }
      req.session.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || null,
        address: user.address || null
      };
      req.session.save(err2 => {
        if (err2) {
          console.error('Session save error (login):', err2);
          return res.status(500).json({ success: false, message: 'Session error' });
        }
        console.log('Session saved (login). id=', req.sessionID, 'cookie=', req.session.cookie);
        res.json({
          success: true,
          user: { id: user.id, name: user.name, email: user.email, phone: user.phone || null, address: user.address || null }
        });
      });
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Server error during login' });
  }
});


app.post('/api/logout', (req, res) => {
  if (req.session) {
    req.session.destroy(err => {
      if (err) {
        console.error('Session destroy error:', err);
        return res.status(500).json({ success: false, message: 'Logout failed' });
      }
      res.json({ success: true, message: 'Logout successful' });
    });
  } else {
    res.json({ success: true, message: 'Logout successful' });
  }
});


app.post('/api/user/change-email', async (req, res) => {
  if (!req.session || !req.session.user) return res.status(401).json({ success: false, message: 'Not authenticated' });
  const { newEmail } = req.body;
  if (!newEmail) return res.status(400).json({ success: false, message: 'New email required' });

  try {

    const existing = await db.getUserByEmail(newEmail);
    if (existing && existing.id !== req.session.user.id) return res.status(400).json({ success: false, message: 'Email already in use' });

    await db.updateUserEmail(req.session.user.id, newEmail);
   
    req.session.user.email = newEmail;
    req.session.save(() => {
      res.json({ success: true, message: 'Email updated', user: req.session.user });
    });
  } catch (err) {
    console.error('Change email error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});


app.get('/api/user/profile', requireAuth, async (req, res) => {
  try {
    const user = await db.getUserById(req.session.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const profile = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || null,
      address: user.address || null,
      created_at: user.created_at
    };


    req.session.user.name = profile.name;
    req.session.user.email = profile.email;
    req.session.user.phone = profile.phone;
    req.session.user.address = profile.address;
    req.session.save(() => {});

    return res.status(200).json({ success: true, profile });
  } catch (err) {
    console.error('Get profile error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.put('/api/user/profile', requireAuth, async (req, res) => {
  try {
    const dialCodeRaw = (req.body && req.body.dial_code !== undefined) ? String(req.body.dial_code).trim() : '';
    const phoneNationalRaw = (req.body && req.body.phone_national !== undefined) ? String(req.body.phone_national).trim() : '';
    const phoneRaw = (req.body && req.body.phone !== undefined) ? String(req.body.phone).trim() : '';
    const addressRaw = (req.body && req.body.address !== undefined) ? String(req.body.address).trim() : '';

    let phone = phoneRaw || null;
    const address = addressRaw || null;


    if (dialCodeRaw || phoneNationalRaw) {
      const dial_code = dialCodeRaw || '';
      const digits = String(phoneNationalRaw || '').replace(/\D+/g, '');

      if (!/^\+\d{1,3}$/.test(dial_code)) {
        return res.status(400).json({ success: false, message: 'Wybierz poprawny numer kierunkowy.' });
      }
      if (digits.length !== 9) {
        return res.status(400).json({ success: false, message: 'Numer telefonu musi mieć dokładnie 9 cyfr.' });
      }
      phone = `${dial_code} ${digits}`;
    }

  
    if (!phone) {
      return res.status(400).json({ success: false, message: 'Numer telefonu jest wymagany.' });
    }
    const allDigits = String(phone).replace(/\D+/g, '');
    if (allDigits.length < 10) {

      if (allDigits.length !== 9) {
        return res.status(400).json({ success: false, message: 'Numer telefonu musi mieć dokładnie 9 cyfr.' });
      }
      phone = allDigits;
    } else {
     
      const last9 = allDigits.slice(-9);
      if (last9.length !== 9) {
        return res.status(400).json({ success: false, message: 'Numer telefonu musi mieć dokładnie 9 cyfr.' });
      }
    }

    await db.updateUserProfile(req.session.user.id, { phone, address });
    const user = await db.getUserById(req.session.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const profile = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || null,
      address: user.address || null,
      created_at: user.created_at
    };

    req.session.user.name = profile.name;
    req.session.user.email = profile.email;
    req.session.user.phone = profile.phone;
    req.session.user.address = profile.address;
    req.session.save(() => {
      return res.status(200).json({ success: true, message: 'Profil zapisany', profile, user: req.session.user });
    });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});


app.post('/api/user/change-password', async (req, res) => {
  if (!req.session || !req.session.user) return res.status(401).json({ success: false, message: 'Not authenticated' });
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return res.status(400).json({ success: false, message: 'Current and new password required' });

  try {
    const user = await db.getUserById(req.session.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const match = bcrypt.compareSync(currentPassword, user.password_hash);
    if (!match) return res.status(401).json({ success: false, message: 'Current password incorrect' });

    const newHash = bcrypt.hashSync(newPassword, 10);
    await db.updateUserPassword(req.session.user.id, newHash);
    res.json({ success: true, message: 'Password updated' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});


app.get('/api/restaurants', async (req, res) => {
  try {
    console.log(`[API] New request for restaurants`);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    const { mode, city, location, limit, name, query } = req.query;
    const isBrowse = mode === 'browse' || !!city || !!name || !!query;
    const maxResults = parseInt(limit, 10) || 80;

  
    if (isBrowse) {
      let restaurants = [];
      
   
      if (name || query) {
        const searchCity = city || location || '';
        const searchQuery = (query || `${name || ''} ${searchCity || ''}`.trim()).trim();
        console.log(`[API] Browse mode - text search for: "${searchQuery}" (city bias: "${searchCity}")`);
        restaurants = await googlePlaces.searchRestaurantsByQuery(searchQuery, { city: searchCity, radius: 25000, maxPages: 3 });
      } else if (city) {
     
        const searchCity = city || location || 'Warszawa';
        console.log(`[API] Browse mode - fetching restaurants for city: ${searchCity}`);
        restaurants = await googlePlaces.searchRestaurants(searchCity, 25000);
      } else {
    
        console.log(`[API] Browse mode - default search`);
        restaurants = await googlePlaces.searchRestaurants('Warszawa', 25000);
      }

   
      const seenIds = new Set();
      const unique = restaurants.filter(r => {
        if (!r || !r.id) return false;
        if (seenIds.has(r.id)) return false;
        seenIds.add(r.id);
        return true;
      });

      const limited = unique.slice(0, maxResults);
      console.log(`[API] Browse mode returning ${limited.length} restaurants`);
      return res.status(200).json({
        success: true,
        restaurants: limited,
        total: unique.length,
        mode: 'browse',
        query: name || query || city || ''
      });
    }


    const cities = [
      'Warszawa', 'Kraków', 'Wrocław', 'Poznań', 'Gdańsk', 'Szczecin', 'Lublin', 'Katowice', 'Łódź', 'Bydgoszcz', 'Białystok', 'Gdynia', 'Częstochowa', 'Radom', 'Toruń', 'Rzeszów', 'Olsztyn', 'Opole', 'Kielce', 'Zielona Góra'
    ];
    
    function pickRandom(arr, n) {
      const copy = [...arr];
      const out = [];
      for (let i = 0; i < n && copy.length > 0; i++) {
        const idx = Math.floor(Math.random() * copy.length);
        out.push(copy.splice(idx, 1)[0]);
      }
      return out;
    }
    const selectedCities = pickRandom(cities, 6);
    console.log(`[API] Fetching restaurants for cities: ${selectedCities.join(', ')}`);

    const allResults = await Promise.all(selectedCities.map(cityName => googlePlaces.searchRestaurants(cityName, 15000)));
    let restaurants = allResults.flat();

    restaurants = restaurants.filter(r => !(r.types && r.types.includes('lodging')));
   
    const seen = new Set();
    restaurants = restaurants.filter(r => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
  
    const isPreferredType = (r) => {
      const t = (r && r.type ? String(r.type).trim().toLowerCase() : '');
      return t !== '' && t !== 'inne';
    };

  
    const byCity = new Map();
    for (const r of restaurants) {
      const c = r.city || 'Unknown';
      if (!byCity.has(c)) byCity.set(c, []);
      byCity.get(c).push(r);
    }

   
    function shuffle(array) {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    }

    const cityLists = selectedCities
      .filter(c => byCity.has(c))
      .map(c => {
        const list = byCity.get(c);
        const preferred = shuffle(list.filter(isPreferredType));
        const other = shuffle(list.filter(r => !isPreferredType(r)));
        return { city: c, list: [...preferred, ...other] };
      })
      .filter(x => x.list.length > 0);

    const limitedRestaurants = [];
    while (limitedRestaurants.length < 12) {
      let progressed = false;
      for (const c of cityLists) {
        if (limitedRestaurants.length >= 12) break;
        if (c.list.length > 0) {
          limitedRestaurants.push(c.list.shift());
          progressed = true;
        }
      }
      if (!progressed) break;
    }

 
    if (limitedRestaurants.length < 12) {
      const remaining = restaurants.filter(r => !limitedRestaurants.some(x => x.id === r.id));
      const remainingPreferred = shuffle(remaining.filter(isPreferredType));
      const remainingOther = shuffle(remaining.filter(r => !isPreferredType(r)));
      limitedRestaurants.push(...remainingPreferred, ...remainingOther);
      limitedRestaurants.splice(12);
    }

    console.log(`[API] Returning ${limitedRestaurants.length} restaurants (diverse cities)`);
    const response = {
      success: true,
      restaurants: limitedRestaurants,
      total: restaurants.length,
      mode: 'homepage'
    };
    res.status(200).json(response);
    console.log(`[API] Response sent successfully`);
  } catch (error) {
    console.error(`[API] Error fetching restaurants:`, error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching restaurants',
      error: error.message 
    });
  }
});


app.get('/api/restaurants/near', async (req, res) => {
  try {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const city = String(req.query.city || '').trim();
    const street = String(req.query.street || req.query.address || '').trim();
    const limit = Math.max(1, Math.min(80, parseInt(req.query.limit, 10) || 12));
    const maxRadius = Math.max(500, Math.min(25000, parseInt(req.query.maxRadius || req.query.max_radius, 10) || 3000));
    const pageToken = req.query.pageToken || req.query.page_token || req.query.pagetoken;

    if (!city || !street) {
      return res.status(400).json({ success: false, message: 'Wymagane parametry: city oraz street' });
    }

    const result = await googlePlaces.searchRestaurantsNearAddress(street, city, {
      limit,
      maxRadius,
      radius: maxRadius,
 
      maxPages: 3,
      returnMeta: true,
      pageToken: pageToken ? String(pageToken) : undefined
    });

    const restaurants = (result && Array.isArray(result.restaurants)) ? result.restaurants : [];
    const nextPageToken = result && result.nextPageToken ? String(result.nextPageToken) : null;

    return res.status(200).json({ success: true, restaurants, nextPageToken, mode: 'near', city, street, limit, maxRadius });
  } catch (error) {
    console.error('[API] Error fetching nearby restaurants:', error);
    return res.status(500).json({ success: false, message: 'Error fetching nearby restaurants', error: error.message });
  }
});


app.get('/api/restaurants/nearby', async (req, res) => {
  try {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const limit = Math.max(1, Math.min(80, parseInt(req.query.limit, 10) || 12));
    const maxRadius = Math.max(500, Math.min(25000, parseInt(req.query.maxRadius || req.query.max_radius, 10) || 3000));
    const pageToken = req.query.pageToken || req.query.page_token || req.query.pagetoken;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ success: false, message: 'Wymagane parametry: lat oraz lng' });
    }

    const result = await googlePlaces.searchRestaurantsNearCoords(lat, lng, {
      limit,
      maxRadius,
      radius: maxRadius,
      maxPages: 3,
      returnMeta: true,
      pageToken: pageToken ? String(pageToken) : undefined
    });

    const restaurants = (result && Array.isArray(result.restaurants)) ? result.restaurants : [];
    const nextPageToken = result && result.nextPageToken ? String(result.nextPageToken) : null;

    return res.status(200).json({ success: true, restaurants, nextPageToken, mode: 'nearby', lat, lng, limit, maxRadius });
  } catch (error) {
    console.error('[API] Error fetching geolocation nearby restaurants:', error);
    return res.status(500).json({ success: false, message: 'Error fetching nearby restaurants', error: error.message });
  }
});


app.get('/api/restaurant-details/:placeId', async (req, res) => {
  try {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const placeId = req.params.placeId;
    if (!placeId) return res.status(400).json({ error: 'Missing placeId' });

    const details = await googlePlaces.getRestaurantDetails(placeId);
    if (!details) return res.status(404).json({});

    res.status(200).json(details);
  } catch (error) {
    console.error('Error fetching restaurant details:', error);
    res.status(500).json({ error: 'Error fetching restaurant details' });
  }
});


app.get('/api/restaurant-photo/:photoReference', (req, res) => {
  try {
    const maxwidthRaw = req.query && req.query.maxwidth ? Number(req.query.maxwidth) : undefined;
    const maxwidth = (Number.isFinite(maxwidthRaw) && maxwidthRaw >= 80 && maxwidthRaw <= 2000)
      ? Math.floor(maxwidthRaw)
      : undefined;

    const photoUrl = googlePlaces.getPhotoUrl(req.params.photoReference, maxwidth || 400);
    res.redirect(photoUrl);
  } catch (error) {
    console.error('Error getting photo:', error);
    res.status(400).json({ success: false, message: 'Invalid photo reference' });
  }
});


app.get('/api/user', (req, res) => {
  if (req.session && req.session.user) {
    return res.json({ success: true, user: req.session.user });
  }
  return res.json({ success: false, user: null });
});

function requireAuth(req, res, next) {
  if (req.session && req.session.user && req.session.user.id) return next();
  return res.status(401).json({ success: false, message: 'Not authenticated' });
}

function requireAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.id) {
    if (isAdminUser(req.session.user)) return next();
    return res.status(403).json({ success: false, message: 'Admin only' });
  }
  return res.status(401).json({ success: false, message: 'Not authenticated' });
}


app.post('/api/contact', requireAuth, async (req, res) => {
  try {
    const message = req.body && req.body.message ? String(req.body.message).trim() : '';
    if (!message || message.length < 5) {
      return res.status(400).json({ success: false, message: 'Wiadomość jest zbyt krótka.' });
    }
    if (message.length > 5000) {
      return res.status(400).json({ success: false, message: 'Wiadomość jest zbyt długa.' });
    }

    const meId = req.session && req.session.user && req.session.user.id ? Number(req.session.user.id) : null;
    if (!meId) return res.status(401).json({ success: false, message: 'Not authenticated' });


    const user = await db.getUserById(meId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const created = await db.createContactMessage({
      user_id: user.id,
      user_name: user.name,
      user_email: user.email,
      message
    });

    return res.status(200).json({ success: true, message: 'OK', item: created });
  } catch (err) {
    console.error('Contact message error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});


app.post('/api/search/log', async (req, res) => {
  try {
    const kind = req.body && req.body.kind ? String(req.body.kind).trim() : null;
    const query = req.body && req.body.query ? String(req.body.query).trim() : null;
    const city = req.body && req.body.city ? String(req.body.city).trim() : null;
    const street = req.body && req.body.street ? String(req.body.street).trim() : null;
    const radiusRaw = (req.body && req.body.radius !== undefined && req.body.radius !== null) ? Number(req.body.radius) : null;
    const radius = (Number.isFinite(radiusRaw) && radiusRaw > 0) ? Math.round(radiusRaw) : null;
    const source = req.body && req.body.source ? String(req.body.source).trim() : 'browse';

    const user = (req.session && req.session.user) ? req.session.user : null;
    await db.createSearchEvent({
      user_id: user ? user.id : null,
      user_name: user ? user.name : null,
      user_email: user ? user.email : null,
      kind,
      query,
      city,
      street,
      radius,
      source
    });

 
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Search log error:', err);
    return res.status(200).json({ success: false });
  }
});


app.get('/api/admin/me', requireAuth, (req, res) => {
  return res.status(200).json({ success: true, isAdmin: isAdminUser(req.session.user), name: req.session.user && req.session.user.name ? req.session.user.name : null });
});

app.get('/api/admin/overview', requireAdmin, async (req, res) => {
  try {
    const days = req.query && req.query.days ? Number(req.query.days) : 14;
    const overview = await db.getAdminOverview({ days });
    return res.status(200).json({ success: true, overview });
  } catch (err) {
    console.error('Admin overview error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/admin/search/stats', requireAdmin, async (req, res) => {
  try {
    const days = req.query && req.query.days ? Number(req.query.days) : 14;
    const stats = await db.getSearchStats({ days });
    return res.status(200).json({ success: true, stats });
  } catch (err) {
    console.error('Admin search stats error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/admin/search/recent', requireAdmin, async (req, res) => {
  try {
    const limit = req.query && req.query.limit ? Number(req.query.limit) : 50;
    const items = await db.listRecentSearchEvents({ limit });
    return res.status(200).json({ success: true, items });
  } catch (err) {
    console.error('Admin recent search error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/admin/reservations', requireAdmin, async (req, res) => {
  try {
    const limit = req.query && req.query.limit ? Number(req.query.limit) : 200;
    const offset = req.query && req.query.offset ? Number(req.query.offset) : 0;
    const status = req.query && req.query.status ? String(req.query.status).trim() : null;
    const from = req.query && req.query.from ? String(req.query.from).trim() : null;
    const to = req.query && req.query.to ? String(req.query.to).trim() : null;

    const items = await db.listReservationsAdmin({ limit, offset, status, from, to });
    return res.status(200).json({ success: true, reservations: items });
  } catch (err) {
    console.error('Admin list reservations error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.patch('/api/admin/reservations/:id/cancel', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ success: false, message: 'id is required' });
    const changes = await db.adminCancelReservation(id);
    return res.status(200).json({ success: true, cancelled: changes > 0 });
  } catch (err) {
    console.error('Admin cancel reservation error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/admin/favorites/stats', requireAdmin, async (req, res) => {
  try {
    const limit = req.query && req.query.limit ? Number(req.query.limit) : 10;
    const items = await db.getFavoritesStats({ limit });
    return res.status(200).json({ success: true, items });
  } catch (err) {
    console.error('Admin favorites stats error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/admin/newsletter/subscribers', requireAdmin, async (req, res) => {
  try {
    const limit = req.query && req.query.limit ? Number(req.query.limit) : 200;
    const items = await db.listNewsletterSubscribers({ limit });
    return res.status(200).json({ success: true, items });
  } catch (err) {
    console.error('Admin newsletter list error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/admin/users', requireAdmin, async (req, res) => {
  try {
    const limit = req.query && req.query.limit ? Number(req.query.limit) : 200;
    const offset = req.query && req.query.offset ? Number(req.query.offset) : 0;
    const q = req.query && req.query.q ? String(req.query.q).trim() : null;
    const users = await db.listUsersAdmin({ limit, offset, q });
    return res.status(200).json({ success: true, users });
  } catch (err) {
    console.error('Admin users list error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/admin/messages', requireAdmin, async (req, res) => {
  try {
    const limit = req.query && req.query.limit ? Number(req.query.limit) : 200;
    const offset = req.query && req.query.offset ? Number(req.query.offset) : 0;
    const items = await db.listContactMessagesAdmin({ limit, offset });
    return res.status(200).json({ success: true, items });
  } catch (err) {
    console.error('Admin messages list error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ success: false, message: 'id is required' });

 
    const meId = req.session && req.session.user && req.session.user.id ? Number(req.session.user.id) : null;
    if (meId && id === meId) {
      return res.status(400).json({ success: false, message: 'Nie można usunąć aktualnie zalogowanego konta.' });
    }

    const changes = await db.adminDeleteUser(id);
    return res.status(200).json({ success: true, deleted: changes > 0 });
  } catch (err) {
    console.error('Admin delete user error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});


const BOOKING_SLOT_MINUTES = 30;
const BOOKING_MIN_LEAD_MS = 60 * 60 * 1000;
const bookingHoursCache = new Map();

function parseHHMMToMinutes(hhmm) {
  const m = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(String(hhmm || ''));
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(mi) || h < 0 || h > 23 || mi < 0 || mi > 59) return null;
  return h * 60 + mi;
}

function minutesToHHMM(totalMinutes) {
  const m = Math.max(0, Math.min(1439, Number(totalMinutes) || 0));
  const h = Math.floor(m / 60);
  const mi = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
}

function normalizeDash(s) {
  return String(s || '')
    .replace(/[\u2012\u2013\u2014\u2212]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function getWeekdayKeyForDate(dateStr) {
  const dt = new Date(`${dateStr}T12:00:00`);
  if (isNaN(dt.getTime())) return null;

  const js = dt.getDay();
  const map = {
    1: 'poniedziałek',
    2: 'wtorek',
    3: 'środa',
    4: 'czwartek',
    5: 'piątek',
    6: 'sobota',
    0: 'niedziela'
  };
  return map[js] || null;
}

function extractIntervalsFromWeekdayLine(lineRaw) {
  const line = normalizeDash(lineRaw);
  if (!line) return [];


  if (/24\s*h/i.test(line) || /open 24 hours/i.test(line) || /otwarte\s*24/i.test(line)) {
    return [{ startMin: 0, endMin: 24 * 60 }];
  }


  if (/zamkni[eę]te/i.test(line) || /closed/i.test(line)) {
    return [];
  }

  const intervals = [];
  const re = /(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/g;
  let m;
  while ((m = re.exec(line)) !== null) {
    const startMin = parseHHMMToMinutes(m[1]);
    const endMin = parseHHMMToMinutes(m[2]);
    if (startMin == null || endMin == null) continue;

 
    const normalizedEnd = endMin < startMin ? (24 * 60) : endMin;
    if (normalizedEnd > startMin) {
      intervals.push({ startMin, endMin: normalizedEnd });
    }
  }
  return intervals;
}

async function getAllowedBookingTimesForPlace({ placeId, date }) {
  const cleanPlaceId = placeId ? String(placeId).trim() : '';
  const cleanDate = date ? String(date).trim() : '';
  if (!cleanPlaceId || !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return null;

  const weekdayKey = getWeekdayKeyForDate(cleanDate);
  if (!weekdayKey) return null;

  const cacheKey = `${cleanPlaceId}::${cleanDate}`;
  const cached = bookingHoursCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const details = await googlePlaces.getRestaurantDetails(cleanPlaceId);
  const weekdayText = details && details.opening_hours && Array.isArray(details.opening_hours.weekday_text)
    ? details.opening_hours.weekday_text
    : null;

  if (!weekdayText) {

    return null;
  }

  const line = weekdayText.find(l => normalizeDash(l).toLowerCase().startsWith(`${weekdayKey}:`)) || '';
  const afterColon = line.includes(':') ? line.split(':').slice(1).join(':').trim() : line;
  const intervals = extractIntervalsFromWeekdayLine(afterColon);


  const slots = [];
  const isToday = (() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}` === cleanDate;
  })();
  const now = new Date();
  const minAllowedMinutesToday = (now.getHours() * 60 + now.getMinutes()) + 60;

  for (const it of intervals) {
    const start = it.startMin;
    const end = it.endMin;
    for (let t = start; t + BOOKING_SLOT_MINUTES <= end; t += BOOKING_SLOT_MINUTES) {
      if (isToday && t < minAllowedMinutesToday) continue;
      slots.push(minutesToHHMM(t));
    }
  }

  const value = {
    date: cleanDate,
    weekday: weekdayKey,
    slotMinutes: BOOKING_SLOT_MINUTES,
    intervals: intervals.map(it => ({
      start: minutesToHHMM(it.startMin),
      end: it.endMin >= 24 * 60 ? '24:00' : minutesToHHMM(it.endMin)
    })),
    allowed_times: slots
  };

  bookingHoursCache.set(cacheKey, { value, expiresAt: Date.now() + 5 * 60 * 1000 });
  return value;
}


app.get('/api/booking-hours/:placeId', async (req, res) => {
  try {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const placeId = req.params.placeId ? String(req.params.placeId).trim() : '';
    const date = req.query && req.query.date ? String(req.query.date).trim() : '';
    if (!placeId) return res.status(400).json({ success: false, message: 'placeId is required' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ success: false, message: 'date is required (YYYY-MM-DD)' });

    const allowed = await getAllowedBookingTimesForPlace({ placeId, date });
    if (!allowed) {

      return res.status(200).json({ success: true, placeId, date, hoursKnown: false, allowed_times: [] });
    }
    return res.status(200).json({ success: true, placeId, hoursKnown: true, ...allowed });
  } catch (err) {
    console.error('Booking hours error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});


app.get('/api/favorites', requireAuth, async (req, res) => {
  try {
    const items = await db.listFavoritesByUser(req.session.user.id);
    return res.json({ success: true, favorites: items });
  } catch (err) {
    console.error('List favorites error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.post('/api/favorites', requireAuth, async (req, res) => {
  try {
    const place_id = req.body && req.body.place_id ? String(req.body.place_id).trim() : '';
    if (!place_id) return res.status(400).json({ success: false, message: 'place_id is required' });

    const payload = {
      place_id,
      name: req.body && req.body.name ? String(req.body.name).trim() : null,
      city: req.body && req.body.city ? String(req.body.city).trim() : null,
      type: req.body && req.body.type ? String(req.body.type).trim() : null,
      rating: (req.body && req.body.rating !== undefined && req.body.rating !== null) ? Number(req.body.rating) : null,
      price_level: req.body && req.body.price_level ? String(req.body.price_level).trim() : null,
      image: req.body && req.body.image ? String(req.body.image).trim() : null,
      note: req.body && req.body.note ? String(req.body.note).trim() : null
    };

    const created = await db.addFavorite(req.session.user.id, payload);
    return res.status(200).json({ success: true, favorite: created });
  } catch (err) {
    if (String(err && err.message || '').toLowerCase().includes('unique')) {
      return res.status(200).json({ success: true, alreadyExists: true, message: 'Już jest w ulubionych' });
    }
    console.error('Add favorite error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.patch('/api/favorites/:placeId', requireAuth, async (req, res) => {
  try {
    const placeId = req.params.placeId ? String(req.params.placeId).trim() : '';
    if (!placeId) return res.status(400).json({ success: false, message: 'placeId is required' });


    const noteRaw = (req.body && req.body.note !== undefined) ? req.body.note : null;
    const note = (noteRaw === null) ? null : String(noteRaw).trim();
    if (note != null && note.length > 800) {
      return res.status(400).json({ success: false, message: 'note is too long (max 800 chars)' });
    }

    const changes = await db.updateFavoriteNote(req.session.user.id, placeId, note);
    return res.status(200).json({ success: true, updated: changes > 0 });
  } catch (err) {
    console.error('Update favorite error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.delete('/api/favorites/:placeId', requireAuth, async (req, res) => {
  try {
    const placeId = req.params.placeId ? String(req.params.placeId).trim() : '';
    if (!placeId) return res.status(400).json({ success: false, message: 'placeId is required' });

    const changes = await db.removeFavorite(req.session.user.id, placeId);
    return res.status(200).json({ success: true, removed: changes > 0 });
  } catch (err) {
    console.error('Remove favorite error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});


app.get('/api/user/preferences', requireAuth, async (req, res) => {
  try {
    const prefs = await db.getUserPreferences(req.session.user.id);

    const normalized = prefs || {
      user_id: req.session.user.id,
      default_party_size: 2,
      default_city: null,
      default_time: '18:00',
      updated_at: null
    };
    return res.status(200).json({ success: true, preferences: normalized });
  } catch (err) {
    console.error('Get preferences error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.put('/api/user/preferences', requireAuth, async (req, res) => {
  try {
    const default_party_size = (req.body && req.body.default_party_size !== undefined && req.body.default_party_size !== null)
      ? Number(req.body.default_party_size)
      : null;
    const default_city = req.body && req.body.default_city ? String(req.body.default_city).trim() : null;
    const default_time = req.body && req.body.default_time ? String(req.body.default_time).trim() : null;

    if (default_party_size !== null) {
      if (!Number.isFinite(default_party_size) || default_party_size < 1 || default_party_size > 10) {
        return res.status(400).json({ success: false, message: 'default_party_size must be 1-10' });
      }
    }

    if (default_time !== null) {
      if (!/^\d{2}:\d{2}$/.test(default_time)) {
        return res.status(400).json({ success: false, message: 'default_time must be HH:MM' });
      }
    }

    const saved = await db.upsertUserPreferences(req.session.user.id, {
      default_party_size,
      default_city: default_city || null,
      default_time: default_time || null
    });

    return res.status(200).json({ success: true, preferences: saved });
  } catch (err) {
    console.error('Save preferences error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});


app.post('/api/reservations', requireAuth, async (req, res) => {
  try {
   
    const u = await db.getUserById(req.session.user.id);
    const phone = u && u.phone ? String(u.phone).trim() : '';
    if (!phone) {
      return res.status(400).json({
        success: false,
        code: 'PHONE_REQUIRED',
        message: 'Aby zarezerwować stolik, uzupełnij numer telefonu w sekcji „Moje konto”.'
      });
    }

    const place_id = req.body && req.body.place_id ? String(req.body.place_id).trim() : null;
    const restaurant = req.body && req.body.restaurant ? String(req.body.restaurant).trim() : '';
    const date = req.body && req.body.date ? String(req.body.date).trim() : '';
    const time = req.body && req.body.time ? String(req.body.time).trim() : '';
    const party_size = Number(req.body && req.body.party_size);
    const zoneRaw = (req.body && req.body.zone !== undefined) ? req.body.zone : null;
    const zone = zoneRaw === null ? null : String(zoneRaw).trim();

    if (!restaurant) return res.status(400).json({ success: false, message: 'restaurant is required' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ success: false, message: 'date is required (YYYY-MM-DD)' });
    if (!/^\d{2}:\d{2}$/.test(time)) return res.status(400).json({ success: false, message: 'time is required (HH:MM)' });
    if (!Number.isFinite(party_size) || party_size < 1 || party_size > 10) {
      return res.status(400).json({ success: false, message: 'party_size must be 1-10' });
    }

    if (zone !== null) {
      const allowedZones = new Set(['okno', 'ogród', 'cichy kąt']);
      if (!allowedZones.has(zone)) {
        return res.status(400).json({ success: false, message: 'Nieprawidłowa strefa (okno/ogród/cichy kąt).' });
      }
    }

    const datetime = `${date}T${time}`;


    const dt = new Date(datetime);
    if (isNaN(dt.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid date/time' });
    }
    const now = Date.now();
    const minLeadMs = 60 * 60 * 1000;

    const minAllowed = now + minLeadMs - 30 * 1000;
    if (dt.getTime() < minAllowed) {
      return res.status(400).json({ success: false, message: 'Rezerwacja musi być co najmniej godzinę od teraz.' });
    }


    if (place_id) {
      const allowed = await getAllowedBookingTimesForPlace({ placeId: place_id, date });
      if (allowed && Array.isArray(allowed.allowed_times) && allowed.allowed_times.length > 0) {
        if (!allowed.allowed_times.includes(time)) {
          return res.status(400).json({ success: false, message: 'Wybrana godzina jest poza godzinami przyjmowania rezerwacji.' });
        }
      }
    }

    const created = await db.createReservationV2({
      user_id: req.session.user.id,
      place_id,
      restaurant,
      datetime,
      party_size,
      zone
    });
    return res.status(200).json({ success: true, reservation: created });
  } catch (err) {
    console.error('Create reservation error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.patch('/api/reservations/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ success: false, message: 'id is required' });

    const date = req.body && req.body.date ? String(req.body.date).trim() : '';
    const time = req.body && req.body.time ? String(req.body.time).trim() : '';
    const zoneRaw = (req.body && req.body.zone !== undefined) ? req.body.zone : null;
    const zone = zoneRaw === null ? null : String(zoneRaw).trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ success: false, message: 'date is required (YYYY-MM-DD)' });
    if (!/^\d{2}:\d{2}$/.test(time)) return res.status(400).json({ success: false, message: 'time is required (HH:MM)' });

    if (zone !== null) {
      const allowedZones = new Set(['okno', 'ogród', 'cichy kąt']);
      if (!allowedZones.has(zone)) {
        return res.status(400).json({ success: false, message: 'Nieprawidłowa strefa (okno/ogród/cichy kąt).' });
      }
    }

    const datetime = `${date}T${time}`;
    const dt = new Date(datetime);
    if (isNaN(dt.getTime())) return res.status(400).json({ success: false, message: 'Invalid date/time' });

    const now = Date.now();
    const minAllowed = now + BOOKING_MIN_LEAD_MS - 30 * 1000;
    if (dt.getTime() < minAllowed) {
      return res.status(400).json({ success: false, message: 'Rezerwacja musi być co najmniej godzinę od teraz.' });
    }

    const existing = await db.getReservationById(id);
    if (!existing || existing.user_id !== req.session.user.id) {
      return res.status(404).json({ success: false, message: 'Rezerwacja nie znaleziona.' });
    }
    if (existing.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Nie można zmienić tej rezerwacji.' });
    }

    if (existing.place_id) {
      const allowed = await getAllowedBookingTimesForPlace({ placeId: existing.place_id, date });
      if (allowed && Array.isArray(allowed.allowed_times) && allowed.allowed_times.length > 0) {
        if (!allowed.allowed_times.includes(time)) {
          return res.status(400).json({ success: false, message: 'Wybrana godzina jest poza godzinami przyjmowania rezerwacji.' });
        }
      }
    }

    const changes = await db.updateReservationDateTimeAndZone(id, req.session.user.id, {
      datetime,
      zone: zone !== null ? zone : (existing.zone || null)
    });
    if (!changes) return res.status(200).json({ success: true, updated: false });

    const updated = await db.getReservationById(id);
    return res.status(200).json({ success: true, updated: true, reservation: updated });
  } catch (err) {
    console.error('Reschedule reservation error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/reservations', requireAuth, async (req, res) => {
  try {
    const items = await db.getReservationsByUser(req.session.user.id);
    return res.json({ success: true, reservations: items });
  } catch (err) {
    console.error('List reservations error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.delete('/api/reservations/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ success: false, message: 'id is required' });

    const changes = await db.cancelReservation(id, req.session.user.id);
    return res.status(200).json({ success: true, cancelled: changes > 0 });
  } catch (err) {
    console.error('Cancel reservation error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});


app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});


app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n✓ Server is running on http://localhost:${PORT}`);
  console.log(`✓ Open your browser and navigate to http://localhost:${PORT}\n`);
  console.log(`✓ API endpoints:`);
  console.log(`  - GET /api/restaurants?location=Warszawa (get restaurants)`);
  console.log(`\n✓ Auth endpoints:`);
  console.log(`  - POST /api/register (create new user)`);
  console.log(`  - POST /api/login (email/password login)`);
  console.log(`  - POST /api/logout`);
  console.log(`  - GET /api/user (check login status)\n`);
});
