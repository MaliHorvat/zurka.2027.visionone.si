// Vse smešne stvari na enem mestu – uporablja jih strežnik in brskalnik.

export const STAY_LEVELS = [
  { time: '22:00', label: 'Babica mode 👵' },
  { time: '23:00', label: 'Zaspim med odštevanjem' },
  { time: '00:15', label: 'Poljub, šampanjec in domov' },
  { time: '02:00', label: 'Resen igralec' },
  { time: '04:00', label: 'Zadnji na plesišču' },
  { time: '06:00', label: 'Zajtrk z nami 🍳' },
  { time: '08:00', label: 'Legenda 🏆' },
  { time: '8. 1.', label: 'Pogrešan. Iskalna akcija v teku.' },
];

export const EXCUSES = [
  'Moj hrček ma krizo srednjih let, nemren ga samega pustit.',
  'Glih te sn meja zmejen sestanek s sedežno.',
  'Mati mi je nej pistila.',
  'Silvestrujen s svojin Excelon, mava že zmejeno.',
  'Horoskop pravi, ka 31. 12. nesmen iz hiše.',
  'Sn že rezerviral mizo zase pa za Netflix.',
  'Jaz novo leto praznujen po kitajskon koledarju.',
  'Ob devetih gren spat, kak vsako leto.',
  'Mam alergijo na žur. Zdravnik je reka.',
  'Glih te mam perilo na 90 stopinj.',
  'Moj auto po osmih zvečer nede vozija.',
  'Pes mi je požra povabilo.',
  'Bojin se raket pa dobre volje.',
  'Čakan paket s Kitajske, nemren od doma.',
  'Moja rožica rabi družbo.',
  'Sn v programu zaščite pred žuri.',
  'Tašča pride na obisk. Za en keden.',
  'Moren zlikat vse štunfe po farbah.',
  'Moj GPS nepozna Polenc.',
  'Šef je reka, ka moren biti 1. 1. ob šestih v fabriki.',
  'Sn začel suhi januar. Že v decembri.',
  'Mačka mi je skrila ključe. Vse.',
  'Glih te dajo ponovitev Vrtičkarjev, tega nesmen zamudit.',
  'Sn zaščiteni priča, nesmen nikan.',
  'Moj lajf koč pravi, ka rabin mir.',
  'Mam krizo identitete. Nevem, či sn to jaz.',
  'Kopljen jarek za novo leto. Tradicija pri nas.',
  'Moje novoletne zaobljube so se začele že štirinajstega.',
  'Čuvan sosedovo kozo.',
  'Na televiziji je Dunajski koncert. Ponovitev iz 87.',
  'Sn pozabija, kak se hodi med ljudi.',
  'Cel december sn treniral, pa sn se na ogrevanji poškodva.',
  'Glih te mi pride Telemach popravljat internet.',
  'Bitcoin mi je padel, zaj žalujen.',
  'Delan svoj žur. Za enega.',
  'Na autu mam še letne gume. Pa jaz tüdi.',
  'Moj kavč je preveč mehek, ka bi ga zapusta.',
  'Neznan štet od deset do nula. Sram me je.',
  'Baba me je prosila za pomoč pri križanki.',
  'Mam važen sestanek s frižideron.',
];

export function excuseFor(id) {
  return EXCUSES[(Number(id) * 7 + 3) % EXCUSES.length];
}

export function randomExcuse(not) {
  let e;
  do e = EXCUSES[Math.floor(Math.random() * EXCUSES.length)];
  while (e === not && EXCUSES.length > 1);
  return e;
}

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

const BRING_TITLES = [
  [['led', 'ice', 'kocke'], 'Uradni nosilec ledu 🧊'],
  [['sampanj', 'penin', 'prosecco', 'cava'], 'Minister za mehurčke 🍾'],
  [['rakij', 'zganj', 'snops', 'viljamovk', 'boronick', 'slivovk', 'tepkovec', 'medica'], 'Varuh domačega žganja 🥃'],
  [['pivo', 'piva', 'pivi', 'pive', 'lasko', 'union'], 'Pivski ambasador 🍺'],
  [['vino', 'vina', 'vinc', 'cvick', 'cvicek', 'refosk', 'rizling', 'sipon', 'traminec'], 'Sommelier amater 🍷'],
  [['cips', 'smoki', 'prigrizk', 'kikiriki', 'flips', 'grickal'], 'Sponzor hrustljavosti 🥨'],
  [['tort', 'sladic', 'piskot', 'potic', 'krof', 'kolac', 'peciv'], 'Visoka komisija za sladice 🎂'],
  [['glasb', 'zvocnik', 'kitar', 'harmonik', 'playlist', 'dj'], 'DJ brez dovoljenja 🎧'],
  [['meso', 'mesa', 'cevap', 'klobas', 'zar', 'salam', 'prsut', 'zrezk'], 'Minister za beljakovine 🍖'],
  [['nic', 'sebe', 'dobro vol', 'nasmeh'], 'Prinaša samo sebe (in apetit) 😇'],
];

export function titleFor(g) {
  if (!g) return '';
  if (g.status === 'no') return 'Častni dezerter 🏳️';
  if (g.status !== 'yes') return 'Skrivnostni neodzivnik 🕵️';
  const b = norm(g.brings);
  for (const [keys, title] of BRING_TITLES) {
    if (keys.some((k) => b.includes(norm(k)))) return title;
  }
  const s = Number(g.stay);
  if (s >= 6) return 'Legenda zajtrka 🏆';
  if (s >= 4) return 'Plesni maratonec 🕺';
  if (s <= 1) return 'Upokojenec ob polnoči 🛌';
  return 'Profesionalni žurer 🎉';
}

export function stayLabel(v) {
  const l = STAY_LEVELS[Number(v)];
  return l ? `${l.time} – ${l.label}` : '';
}

export function partyTimes(settings) {
  const date = settings?.party_date || '2026-12-31';
  const time = settings?.party_time || '20:00';
  const start = new Date(`${date}T${time}:00+01:00`).getTime();
  const d = new Date(`${date}T00:00:00+01:00`);
  const midnight = d.getTime() + 24 * 3600 * 1000;
  return { start, midnight };
}

export function countdownMood(now, { start, midnight }) {
  const left = midnight - now;
  const days = left / 86400000;
  if (left <= 0) return 'SREČNO 2027!!! 🎆🎆🎆';
  if (left <= 60_000) return 'ODŠTEVAJ NA GLAS!!! 🔥';
  if (now >= start) return 'ŽUR JE V TEKU. ZAKAJ BEREŠ TO?! 🕺';
  if (days < 1) return 'DANES JE TA DAN!!! Ogrevanje se začne zdaj.';
  if (days < 2) return 'PANIKA RAHLO NARAŠČA. 😰';
  if (days < 5) return 'Zlikaj srajco. Resno.';
  if (days < 10) return 'Začni trenirati jetra. 🏋️';
  return 'Še je čas. Mirno dihaj.';
}

export function splitPartyName(name) {
  const parts = String(name || '').split(/\s+-\s+/);
  return { main: parts[0] || '', mid: parts[1] || '', sub: parts.slice(2).join(' - ') };
}

export const BETS = [
  { key: 'zaspi', q: 'Kdo de prvi zaspa na mizi? 😴' },
  { key: 'miza', q: 'Kdo de prvi plesa na mizi? 💃' },
  { key: 'domov', q: 'Kdo de prvi odiša domu? 🏃' },
  { key: 'pevec', q: 'Kdo bo nejboj glasen? 📢' },
  { key: 'kozarec', q: 'Kdo de prvi neke zlama? 💥' },
  { key: 'sova', q: 'Kdo de zadji ša domu? 🦉' },
];

// Datumi: v bazi LLLL-MM-DD, na zaslonu dd.mm.llll
export function isoToSl(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}.${m[2]}.${m[1]}` : String(iso || '');
}

export function slToIso(sl) {
  const m = /^\s*(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\s*$/.exec(String(sl || ''));
  if (!m) return null;
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

// Prijave se zaprejo ob 00:00 na dan roka (po slovenskem času)
export function rsvpDeadline(settings) {
  const d = settings?.rsvp_deadline;
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  return new Date(`${d}T00:00:00+01:00`).getTime();
}

export function rsvpClosed(settings, now = Date.now()) {
  const dl = rsvpDeadline(settings);
  return dl !== null && now >= dl;
}
