// Privzete nastavitve. Zasebni podatki (naslov, vstopna koda) NISO tukaj,
// ker je repozitorij javen – vneseš jih v /admin.
export const DEFAULT_SETTINGS = {
  party_name: 'Party do posronega - Mega super bombastično - Kultivator team',
  party_date: '2026-12-31',
  party_time: '20:00',
  rsvp_deadline: '2026-12-29',
  location_name: 'Pr Horvate pa Maje duma',
  address: '',
  access_code: '',
};

export const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);

export const LIMITS = {
  name: 80,
  wish: 500,
  brings: 200,
  plusOne: 120,
  photoBytes: 1_500_000,
  memoryBytes: 2_800_000, // Vercel sprejme največ ~4,5 MB na zahtevek (base64 doda tretjino)
  caption: 200,
};
