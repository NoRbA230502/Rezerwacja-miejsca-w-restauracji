const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname, 'data');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
const dbPath = path.join(dbDir, 'resbook.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) return console.error('Failed to open DB', err);
  console.log('Opened SQLite DB at', dbPath);
});


db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

 
  db.all('PRAGMA table_info(users)', (err, rows) => {
    if (err) {
      console.error('Failed to read users schema:', err);
      return;
    }
    const cols = Array.isArray(rows) ? rows.map(r => r && r.name).filter(Boolean) : [];
    if (!cols.includes('newsletter_subscribed')) {
      db.run('ALTER TABLE users ADD COLUMN newsletter_subscribed INTEGER NOT NULL DEFAULT 0');
    }


    if (!cols.includes('phone')) {
      db.run('ALTER TABLE users ADD COLUMN phone TEXT');
    }
    if (!cols.includes('address')) {
      db.run('ALTER TABLE users ADD COLUMN address TEXT');
    }
  });

  db.run(`
    CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      user_id INTEGER,
      subscribed_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      restaurant TEXT NOT NULL,
      datetime TEXT NOT NULL,
      party_size INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'booked',
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);


  db.all('PRAGMA table_info(reservations)', (err, rows) => {
    if (err) {
      console.error('Failed to read reservations schema:', err);
      return;
    }
    const cols = Array.isArray(rows) ? rows.map(r => r && r.name).filter(Boolean) : [];
    if (!cols.includes('place_id')) {
      db.run('ALTER TABLE reservations ADD COLUMN place_id TEXT');
    }
    if (!cols.includes('zone')) {
      db.run('ALTER TABLE reservations ADD COLUMN zone TEXT');
    }
  });

  db.run(`
    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      place_id TEXT NOT NULL,
      name TEXT,
      city TEXT,
      type TEXT,
      rating REAL,
      price_level TEXT,
      image TEXT,
      note TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, place_id),
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);


  db.all('PRAGMA table_info(favorites)', (err, rows) => {
    if (err) {
      console.error('Failed to read favorites schema:', err);
      return;
    }
    const cols = Array.isArray(rows) ? rows.map(r => r && r.name).filter(Boolean) : [];
    if (!cols.includes('note')) {
      db.run('ALTER TABLE favorites ADD COLUMN note TEXT');
    }
  });

  db.run(`
    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id INTEGER PRIMARY KEY,
      default_party_size INTEGER,
      default_city TEXT,
      default_time TEXT,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS search_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_name TEXT,
      user_email TEXT,
      kind TEXT,
      query TEXT,
      city TEXT,
      street TEXT,
      radius INTEGER,
      source TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      user_name TEXT NOT NULL,
      user_email TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);
});

function createSearchEvent({
  user_id = null,
  user_name = null,
  user_email = null,
  kind = null,
  query = null,
  city = null,
  street = null,
  radius = null,
  source = null
}) {
  return new Promise((resolve, reject) => {
    const created_at = new Date().toISOString();
    db.run(
      'INSERT INTO search_events (user_id, user_name, user_email, kind, query, city, street, radius, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [user_id, user_name, user_email, kind, query, city, street, radius, source, created_at],
      function (err) {
        if (err) return reject(err);
        resolve({ id: this.lastID, user_id, user_name, user_email, kind, query, city, street, radius, source, created_at });
      }
    );
  });
}

function createContactMessage({ user_id, user_name, user_email, message }) {
  return new Promise((resolve, reject) => {
    const created_at = new Date().toISOString();
    db.run(
      'INSERT INTO contact_messages (user_id, user_name, user_email, message, created_at) VALUES (?, ?, ?, ?, ?)',
      [user_id, user_name, user_email, message, created_at],
      function (err) {
        if (err) return reject(err);
        resolve({ id: this.lastID, user_id, user_name, user_email, message, created_at });
      }
    );
  });
}

function listContactMessagesAdmin({ limit = 200, offset = 0 } = {}) {
  return new Promise((resolve, reject) => {
    const safeLimit = (Number.isFinite(Number(limit)) && Number(limit) > 0 && Number(limit) <= 1000) ? Math.floor(Number(limit)) : 200;
    const safeOffset = (Number.isFinite(Number(offset)) && Number(offset) >= 0) ? Math.floor(Number(offset)) : 0;
    db.all(
      'SELECT id, user_id, user_name, user_email, message, created_at FROM contact_messages ORDER BY datetime(created_at) DESC, id DESC LIMIT ? OFFSET ?',
      [safeLimit, safeOffset],
      (err, rows) => {
        if (err) return reject(err);
        resolve(Array.isArray(rows) ? rows : []);
      }
    );
  });
}

function getSearchStats({ days = 14 } = {}) {
  return new Promise((resolve, reject) => {
    const d = Number(days);
    const safeDays = (Number.isFinite(d) && d > 0 && d <= 365) ? Math.floor(d) : 14;
    const cutoff = new Date(Date.now() - safeDays * 24 * 60 * 60 * 1000).toISOString();

    const result = {
      days: safeDays,
      cutoff,
      total: 0,
      unique_users: 0,
      by_day: [],
      top_queries: [],
      top_cities: [],
      top_kinds: []
    };

    db.get('SELECT COUNT(*) AS c FROM search_events WHERE created_at >= ?', [cutoff], (err, row) => {
      if (err) return reject(err);
      result.total = row && row.c ? Number(row.c) : 0;

      db.get(
        `SELECT COUNT(DISTINCT COALESCE(CAST(user_id AS TEXT), user_email, 'guest')) AS c
         FROM search_events
         WHERE created_at >= ?`,
        [cutoff],
        (err2, row2) => {
          if (err2) return reject(err2);
          result.unique_users = row2 && row2.c ? Number(row2.c) : 0;

          db.all(
            `SELECT SUBSTR(created_at, 1, 10) AS day, COUNT(*) AS c
             FROM search_events
             WHERE created_at >= ?
             GROUP BY SUBSTR(created_at, 1, 10)
             ORDER BY day ASC`,
            [cutoff],
            (err3, rows3) => {
              if (err3) return reject(err3);
              result.by_day = (rows3 || []).map(r => ({ day: r.day, count: Number(r.c) || 0 }));

              db.all(
                `SELECT kind, COUNT(*) AS c
                 FROM search_events
                 WHERE created_at >= ?
                 GROUP BY kind
                 ORDER BY c DESC
                 LIMIT 10`,
                [cutoff],
                (err4, rows4) => {
                  if (err4) return reject(err4);
                  result.top_kinds = (rows4 || []).map(r => ({ kind: r.kind || '—', count: Number(r.c) || 0 }));

                  db.all(
                    `SELECT query, COUNT(*) AS c
                     FROM search_events
                     WHERE created_at >= ? AND query IS NOT NULL AND TRIM(query) <> ''
                     GROUP BY query
                     ORDER BY c DESC
                     LIMIT 10`,
                    [cutoff],
                    (err5, rows5) => {
                      if (err5) return reject(err5);
                      result.top_queries = (rows5 || []).map(r => ({ query: r.query, count: Number(r.c) || 0 }));

                      db.all(
                        `SELECT city, COUNT(*) AS c
                         FROM search_events
                         WHERE created_at >= ? AND city IS NOT NULL AND TRIM(city) <> ''
                         GROUP BY city
                         ORDER BY c DESC
                         LIMIT 10`,
                        [cutoff],
                        (err6, rows6) => {
                          if (err6) return reject(err6);
                          result.top_cities = (rows6 || []).map(r => ({ city: r.city, count: Number(r.c) || 0 }));
                          resolve(result);
                        }
                      );
                    }
                  );
                }
              );
            }
          );
        }
      );
    });
  });
}

function listRecentSearchEvents({ limit = 50 } = {}) {
  return new Promise((resolve, reject) => {
    const l = Number(limit);
    const safeLimit = (Number.isFinite(l) && l > 0 && l <= 500) ? Math.floor(l) : 50;
    db.all(
      `SELECT id, user_id, user_name, user_email, kind, query, city, street, radius, source, created_at
       FROM search_events
       ORDER BY created_at DESC
       LIMIT ?`,
      [safeLimit],
      (err, rows) => {
        if (err) return reject(err);
        resolve(Array.isArray(rows) ? rows : []);
      }
    );
  });
}

function listReservationsAdmin({ limit = 200, offset = 0, status = null, from = null, to = null } = {}) {
  return new Promise((resolve, reject) => {
    const l = Number(limit);
    const o = Number(offset);
    const safeLimit = (Number.isFinite(l) && l > 0 && l <= 1000) ? Math.floor(l) : 200;
    const safeOffset = (Number.isFinite(o) && o >= 0) ? Math.floor(o) : 0;

    const where = [];
    const args = [];

    if (status && String(status).trim()) {
      where.push('r.status = ?');
      args.push(String(status).trim());
    }
    if (from && String(from).trim()) {
      where.push('r.datetime >= ?');
      args.push(String(from).trim());
    }
    if (to && String(to).trim()) {
      where.push('r.datetime <= ?');
      args.push(String(to).trim());
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    db.all(
      `SELECT r.id, r.user_id, r.place_id, r.restaurant, r.datetime, r.party_size, r.zone, r.status, r.created_at,
              u.name AS user_name, u.email AS user_email, u.phone AS user_phone
       FROM reservations r
       JOIN users u ON u.id = r.user_id
       ${whereSql}
       ORDER BY r.datetime DESC
       LIMIT ? OFFSET ?`,
      [...args, safeLimit, safeOffset],
      (err, rows) => {
        if (err) return reject(err);
        resolve(Array.isArray(rows) ? rows : []);
      }
    );
  });
}

function adminCancelReservation(reservationId) {
  return new Promise((resolve, reject) => {
    const id = Number(reservationId);
    if (!Number.isFinite(id) || id <= 0) return resolve(0);
    db.run('UPDATE reservations SET status = ? WHERE id = ?', ['cancelled', id], function (err) {
      if (err) return reject(err);
      resolve(this.changes);
    });
  });
}

function getFavoritesStats({ limit = 10 } = {}) {
  return new Promise((resolve, reject) => {
    const l = Number(limit);
    const safeLimit = (Number.isFinite(l) && l > 0 && l <= 100) ? Math.floor(l) : 10;
    db.all(
      `SELECT place_id, COALESCE(name, '') AS name, COALESCE(city, '') AS city, COUNT(*) AS saves
       FROM favorites
       GROUP BY place_id
       ORDER BY saves DESC
       LIMIT ?`,
      [safeLimit],
      (err, rows) => {
        if (err) return reject(err);
        resolve((rows || []).map(r => ({ place_id: r.place_id, name: r.name || null, city: r.city || null, saves: Number(r.saves) || 0 })));
      }
    );
  });
}

function listNewsletterSubscribers({ limit = 200 } = {}) {
  return new Promise((resolve, reject) => {
    const l = Number(limit);
    const safeLimit = (Number.isFinite(l) && l > 0 && l <= 2000) ? Math.floor(l) : 200;
    db.all(
      `SELECT id, email, user_id, subscribed_at
       FROM newsletter_subscriptions
       ORDER BY subscribed_at DESC
       LIMIT ?`,
      [safeLimit],
      (err, rows) => {
        if (err) return reject(err);
        resolve(Array.isArray(rows) ? rows : []);
      }
    );
  });
}

function getAdminOverview({ days = 14 } = {}) {
  return new Promise((resolve, reject) => {
    const d = Number(days);
    const safeDays = (Number.isFinite(d) && d > 0 && d <= 365) ? Math.floor(d) : 14;
    const cutoff = new Date(Date.now() - safeDays * 24 * 60 * 60 * 1000).toISOString();

    const out = {
      days: safeDays,
      users: 0,
      reservations_total: 0,
      reservations_active: 0,
      newsletter_subscribers: 0,
      favorites_total: 0,
      searches_total: 0,
      searches_last_days: 0
    };

    db.get('SELECT COUNT(*) AS c FROM users', [], (e1, r1) => {
      if (e1) return reject(e1);
      out.users = r1 && r1.c ? Number(r1.c) : 0;
      db.get('SELECT COUNT(*) AS c FROM reservations', [], (e2, r2) => {
        if (e2) return reject(e2);
        out.reservations_total = r2 && r2.c ? Number(r2.c) : 0;
        db.get("SELECT COUNT(*) AS c FROM reservations WHERE status = 'booked'", [], (e3, r3) => {
          if (e3) return reject(e3);
          out.reservations_active = r3 && r3.c ? Number(r3.c) : 0;
          db.get('SELECT COUNT(*) AS c FROM newsletter_subscriptions', [], (e4, r4) => {
            if (e4) return reject(e4);
            out.newsletter_subscribers = r4 && r4.c ? Number(r4.c) : 0;
            db.get('SELECT COUNT(*) AS c FROM favorites', [], (e5, r5) => {
              if (e5) return reject(e5);
              out.favorites_total = r5 && r5.c ? Number(r5.c) : 0;
              db.get('SELECT COUNT(*) AS c FROM search_events', [], (e6, r6) => {
                if (e6) return reject(e6);
                out.searches_total = r6 && r6.c ? Number(r6.c) : 0;
                db.get('SELECT COUNT(*) AS c FROM search_events WHERE created_at >= ?', [cutoff], (e7, r7) => {
                  if (e7) return reject(e7);
                  out.searches_last_days = r7 && r7.c ? Number(r7.c) : 0;
                  resolve(out);
                });
              });
            });
          });
        });
      });
    });
  });
}

function getUserByEmail(email) {
  return new Promise((resolve, reject) => {
    db.get('SELECT id, name, email, phone, address, password_hash, created_at, newsletter_subscribed FROM users WHERE email = ?', [email], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function getUserById(id) {
  return new Promise((resolve, reject) => {
    db.get('SELECT id, name, email, phone, address, password_hash, created_at, newsletter_subscribed FROM users WHERE id = ?', [id], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function updateUserProfile(id, { phone = null, address = null }) {
  return new Promise((resolve, reject) => {
    const runUpdate = () => {
      db.run('UPDATE users SET phone = ?, address = ? WHERE id = ?', [phone, address, id], function (err) {
        if (err) return reject(err);
        resolve(this.changes);
      });
    };

    db.run('UPDATE users SET phone = ?, address = ? WHERE id = ?', [phone, address, id], function (err) {
      if (!err) return resolve(this.changes);

      const msg = String((err && err.message) || err);
      const missingPhone = /no such column:\s*phone|has no column named\s*phone/i.test(msg);
      const missingAddress = /no such column:\s*address|has no column named\s*address/i.test(msg);

      if (!missingPhone && !missingAddress) return reject(err);


      const tasks = [];
      if (missingPhone) tasks.push(cb => db.run('ALTER TABLE users ADD COLUMN phone TEXT', [], () => cb()));
      if (missingAddress) tasks.push(cb => db.run('ALTER TABLE users ADD COLUMN address TEXT', [], () => cb()));

      let idx = 0;
      const next = () => {
        if (idx >= tasks.length) return runUpdate();
        const t = tasks[idx++];
        t(next);
      };
      next();
    });
  });
}

function setUserNewsletterSubscribedByEmail(email, subscribed = true) {
  return new Promise((resolve, reject) => {
    const val = subscribed ? 1 : 0;
    db.run('UPDATE users SET newsletter_subscribed = ? WHERE email = ?', [val, email], function (err) {
      if (err) return reject(err);
      resolve(this.changes);
    });
  });
}

function updateUserEmail(id, newEmail) {
  return new Promise((resolve, reject) => {
    db.run('UPDATE users SET email = ? WHERE id = ?', [newEmail, id], function (err) {
      if (err) return reject(err);
      resolve(this.changes);
    });
  });
}

function updateUserPassword(id, newPasswordHash) {
  return new Promise((resolve, reject) => {
    db.run('UPDATE users SET password_hash = ? WHERE id = ?', [newPasswordHash, id], function (err) {
      if (err) return reject(err);
      resolve(this.changes);
    });
  });
}

function createUser({ name, email, password_hash, phone = null, newsletter_subscribed = 0 }) {
  return new Promise((resolve, reject) => {
    const created_at = new Date().toISOString();

    db.run(
      'INSERT INTO users (name, email, password_hash, phone, created_at, newsletter_subscribed) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, password_hash, phone, created_at, newsletter_subscribed ? 1 : 0],
      function (err) {
        if (err && /no such column:\s*phone|has no column named\s*phone/i.test(String((err && err.message) || err))) {
     
          db.run('ALTER TABLE users ADD COLUMN phone TEXT', [], () => {
            db.run(
              'INSERT INTO users (name, email, password_hash, phone, created_at, newsletter_subscribed) VALUES (?, ?, ?, ?, ?, ?)',
              [name, email, password_hash, phone, created_at, newsletter_subscribed ? 1 : 0],
              function (err2) {
                if (err2) {
               
                  db.run(
                    'INSERT INTO users (name, email, password_hash, created_at, newsletter_subscribed) VALUES (?, ?, ?, ?, ?)',
                    [name, email, password_hash, created_at, newsletter_subscribed ? 1 : 0],
                    function (err3) {
                      if (err3) return reject(err3);
                      resolve({ id: this.lastID, name, email, phone: null, created_at, newsletter_subscribed: newsletter_subscribed ? 1 : 0 });
                    }
                  );
                  return;
                }
                resolve({ id: this.lastID, name, email, phone, created_at, newsletter_subscribed: newsletter_subscribed ? 1 : 0 });
              }
            );
          });
          return;
        }
        if (err) return reject(err);
        resolve({ id: this.lastID, name, email, phone, created_at, newsletter_subscribed: newsletter_subscribed ? 1 : 0 });
      }
    );
  });
}

function getNewsletterSubscriptionByEmail(email) {
  return new Promise((resolve, reject) => {
    db.get('SELECT id, email, user_id, subscribed_at FROM newsletter_subscriptions WHERE email = ?', [email], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function createNewsletterSubscription({ email, user_id = null }) {
  return new Promise((resolve, reject) => {
    const subscribed_at = new Date().toISOString();
    db.run(
      'INSERT INTO newsletter_subscriptions (email, user_id, subscribed_at) VALUES (?, ?, ?)',
      [email, user_id, subscribed_at],
      function (err) {
        if (err) return reject(err);
        resolve({ id: this.lastID, email, user_id, subscribed_at });
      }
    );
  });
}

function createReservation({ user_id, restaurant, datetime, party_size }) {
  return new Promise((resolve, reject) => {
    const created_at = new Date().toISOString();
    db.run(
      'INSERT INTO reservations (user_id, restaurant, datetime, party_size, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [user_id, restaurant, datetime, party_size, 'booked', created_at],
      function (err) {
        if (err) return reject(err);
        resolve({ id: this.lastID, user_id, restaurant, datetime, party_size, status: 'booked', created_at });
      }
    );
  });
}

function createReservationV2({ user_id, place_id = null, restaurant, datetime, party_size, zone = null }) {
  return new Promise((resolve, reject) => {
    const created_at = new Date().toISOString();
    db.run(
      'INSERT INTO reservations (user_id, place_id, restaurant, datetime, party_size, zone, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [user_id, place_id, restaurant, datetime, party_size, zone, 'booked', created_at],
      function (err) {
        if (err) return reject(err);
        resolve({ id: this.lastID, user_id, place_id, restaurant, datetime, party_size, zone, status: 'booked', created_at });
      }
    );
  });
}

function getReservationsByUser(user_id) {
  return new Promise((resolve, reject) => {
    db.all('SELECT id, user_id, place_id, restaurant, datetime, party_size, zone, status, created_at FROM reservations WHERE user_id = ? ORDER BY datetime DESC', [user_id], (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

function getReservationById(id) {
  return new Promise((resolve, reject) => {
    db.get('SELECT id, user_id, place_id, restaurant, datetime, party_size, zone, status, created_at FROM reservations WHERE id = ?', [id], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function updateReservationDateTimeAndZone(id, user_id, { datetime, zone }) {
  return new Promise((resolve, reject) => {
    db.run(
      'UPDATE reservations SET datetime = ?, zone = ? WHERE id = ? AND user_id = ? AND status = ?',
      [datetime, zone, id, user_id, 'booked'],
      function (err) {
        if (err) return reject(err);
        resolve(this.changes);
      }
    );
  });
}

function cancelReservation(id, user_id) {
  return new Promise((resolve, reject) => {
    db.run('UPDATE reservations SET status = ? WHERE id = ? AND user_id = ?', ['cancelled', id, user_id], function(err) {
      if (err) return reject(err);
      resolve(this.changes);
    });
  });
}

function listFavoritesByUser(user_id) {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT id, user_id, place_id, name, city, type, rating, price_level, image, note, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC',
      [user_id],
      (err, rows) => {
        if (err) return reject(err);
        resolve(Array.isArray(rows) ? rows : []);
      }
    );
  });
}

function addFavorite(user_id, { place_id, name = null, city = null, type = null, rating = null, price_level = null, image = null, note = null }) {
  return new Promise((resolve, reject) => {
    const created_at = new Date().toISOString();
    db.run(
      'INSERT INTO favorites (user_id, place_id, name, city, type, rating, price_level, image, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [user_id, place_id, name, city, type, rating, price_level, image, note, created_at],
      function (err) {
        if (err) return reject(err);
        resolve({ id: this.lastID, user_id, place_id, name, city, type, rating, price_level, image, note, created_at });
      }
    );
  });
}

function updateFavoriteNote(user_id, place_id, note = null) {
  return new Promise((resolve, reject) => {
    db.run('UPDATE favorites SET note = ? WHERE user_id = ? AND place_id = ?', [note, user_id, place_id], function (err) {
      if (err) return reject(err);
      resolve(this.changes);
    });
  });
}

function getUserPreferences(user_id) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT user_id, default_party_size, default_city, default_time, updated_at FROM user_preferences WHERE user_id = ?',
      [user_id],
      (err, row) => {
        if (err) return reject(err);
        resolve(row || null);
      }
    );
  });
}

function upsertUserPreferences(user_id, { default_party_size = null, default_city = null, default_time = null }) {
  return new Promise((resolve, reject) => {
    const updated_at = new Date().toISOString();
    db.run(
      'UPDATE user_preferences SET default_party_size = ?, default_city = ?, default_time = ?, updated_at = ? WHERE user_id = ?',
      [default_party_size, default_city, default_time, updated_at, user_id],
      function (err) {
        if (err) return reject(err);
        if (this.changes && this.changes > 0) {
          return resolve({ user_id, default_party_size, default_city, default_time, updated_at });
        }
        db.run(
          'INSERT INTO user_preferences (user_id, default_party_size, default_city, default_time, updated_at) VALUES (?, ?, ?, ?, ?)',
          [user_id, default_party_size, default_city, default_time, updated_at],
          function (err2) {
            if (err2) return reject(err2);
            resolve({ user_id, default_party_size, default_city, default_time, updated_at });
          }
        );
      }
    );
  });
}

function removeFavorite(user_id, place_id) {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM favorites WHERE user_id = ? AND place_id = ?', [user_id, place_id], function (err) {
      if (err) return reject(err);
      resolve(this.changes);
    });
  });
}

function listUsersAdmin({ limit = 200, offset = 0, q = null } = {}) {
  return new Promise((resolve, reject) => {
    const limRaw = Number(limit);
    const offRaw = Number(offset);
    const lim = (Number.isFinite(limRaw) && limRaw > 0 && limRaw <= 500) ? Math.floor(limRaw) : 200;
    const off = (Number.isFinite(offRaw) && offRaw >= 0 && offRaw <= 1000000) ? Math.floor(offRaw) : 0;
    const query = (q != null && String(q).trim()) ? String(q).trim() : null;

    const where = query ? 'WHERE (name LIKE ? OR email LIKE ? OR phone LIKE ?)' : '';
    const params = query ? [`%${query}%`, `%${query}%`, `%${query}%`, lim, off] : [lim, off];

    db.all(
      `SELECT id, name, email, phone, address, created_at, newsletter_subscribed
       FROM users
       ${where}
       ORDER BY datetime(created_at) DESC, id DESC
       LIMIT ? OFFSET ?`,
      params,
      (err, rows) => {
        if (err) return reject(err);
        resolve(Array.isArray(rows) ? rows : []);
      }
    );
  });
}

function adminDeleteUser(user_id) {
  return new Promise((resolve, reject) => {
    const id = Number(user_id);
    if (!Number.isFinite(id) || id <= 0) return resolve(0);

    const run = (sql, params = []) => new Promise((res, rej) => {
      db.run(sql, params, function (err) {
        if (err) return rej(err);
        res(this);
      });
    });

    db.serialize(async () => {
      try {
        await run('BEGIN');

     
        await run('DELETE FROM reservations WHERE user_id = ?', [id]);
        await run('DELETE FROM favorites WHERE user_id = ?', [id]);
        await run('DELETE FROM user_preferences WHERE user_id = ?', [id]);
        await run('DELETE FROM search_events WHERE user_id = ?', [id]);
        await run('DELETE FROM newsletter_subscriptions WHERE user_id = ?', [id]);

        const del = await run('DELETE FROM users WHERE id = ?', [id]);

        await run('COMMIT');
        resolve(Number(del && del.changes) || 0);
      } catch (err) {
        try { await run('ROLLBACK'); } catch (_) {}
        reject(err);
      }
    });
  });
}

module.exports = {
  db,
  getUserByEmail,
  createUser,
  getUserById,
  updateUserProfile,
  updateUserEmail,
  updateUserPassword,
  setUserNewsletterSubscribedByEmail,
  getNewsletterSubscriptionByEmail,
  createNewsletterSubscription,
  createReservationV2,
  getReservationsByUser,
  getReservationById,
  updateReservationDateTimeAndZone,
  cancelReservation,

  createSearchEvent,

  createContactMessage,
  listContactMessagesAdmin,
  getSearchStats,
  listRecentSearchEvents,
  listReservationsAdmin,
  adminCancelReservation,
  listUsersAdmin,
  adminDeleteUser,
  getFavoritesStats,
  listNewsletterSubscribers,
  getAdminOverview,
  listFavoritesByUser,
  addFavorite,
  removeFavorite,
  updateFavoriteNote,
  getUserPreferences,
  upsertUserPreferences
};
