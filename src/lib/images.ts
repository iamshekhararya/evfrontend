// All image links live here – swap any path/URL and every page updates.
// Local images go in /public/images and are written as '/images/...'.
// Each <SmartImage> falls back to a picsum.photos image, then to a purple gradient, if a link is down.

export const IMG = {
  login: '/images/login.jpeg',
  dashboard: '/images/dashboard.jpeg',
  hero: {
    chargers: '/images/hero/chargers.jpeg',
    stations: '/images/hero/stations.jpeg',
    sessions: '/images/hero/sessions.jpeg',
    bookings: '/images/hero/bookings.jpeg',
    invoices: '/images/hero/invoices.jpeg',
    vehicles: '/images/hero/vehicles.jpeg',
    notifications: '/images/hero/notifications.jpeg',
    connect: '/images/hero/connect.jpeg',
    logs: '/images/hero/logs.jpeg',
    users: '/images/hero/users.jpeg',
  },
  chargers: [
    '/images/chargers/c1.jpeg',
    '/images/chargers/c2.jpeg',
    '/images/chargers/c3.jpeg',
    '/images/chargers/c4.jpeg',
  ],
  stations: [
    '/images/stations/s1.jpeg',
    '/images/stations/s2.jpeg',
    '/images/stations/s3.jpeg',
  ],
  cars: [
    '/images/cars/c2.jpeg',
    '/images/bmw.jpeg',
    '/images/cars/c3.jpeg',
    '/images/cars/c4.jpeg',
    '/images/cars/c5.jpeg',
  ],
}

// Picks one image from a pool, always the same one for the same key.
export const pick = (pool: string[], key: string | number) => {
  const s = String(key)
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return pool[h % pool.length]
}

// Live avatar for the users list and the sidebar.
export const avatar = (key: string) => `https://i.pravatar.cc/120?u=${encodeURIComponent(key)}`