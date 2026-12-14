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
  'Moj hrček ima krizo srednjih let.',
  'Ravno takrat imam dogovorjen termin s kavčem.',
  'Mama mi ni dovolila.',
  'Silvestrujem s svojim Excelom.',
  'Horoskop pravi, da 31. 12. ne smem zapustiti hiše.',
  'Rezerviral sem mizo zase in za Netflix.',
  'Novo leto praznujem po kitajskem koledarju.',
  'Spat grem ob 21:00, kot vsako leto.',
  'Imam alergijo na zabavo.',
  'Ravno takrat perem perilo na 90 stopinj.',
  'Moj avto po 20. uri ne vozi.',
  'Pes je pojedel povabilo.',
  'Bojim se ognjemeta in dobre volje.',
  'Čakam paket iz Kitajske.',
  'Moja rastlina potrebuje družbo.',
  'Sem v programu zaščite pred žurkami.',
  'Tašča pride na obisk. Za en teden.',
  'Moram zlikati vse nogavice po barvah.',
  'Moj GPS ne pozna Polenc.',
  'Šef je rekel, da moram biti 1. 1. ob 6:00 v službi.',
  'Ravno sem začel suhi januar. Že decembra.',
  'Mačka mi je skrila ključe. Vse.',
  'Gledam ponovitev Vrtičkarjev. Ne smem zamuditi.',
  'Sem v vlogi zaščitenega pričevalca.',
  'Moj lajf koč pravi, da rabim mir.',
  'Imam krizo identitete. Ne vem, ali sem jaz.',
  'Kopam jarek za novo leto. Tradicija.',
  'Moje novoletne zaobljube so se začele že 14. 12.',
  'Varujem sosedovo kozo.',
  'Na TV je Dunajski koncert. Ponovitev iz 1987.',
  'Pozabil sem, kako se hodi v družbo.',
  'Ves december sem treniral, pa sem se poškodoval na ogrevanju.',
  'Ravno takrat mi pride Telemach popravljat internet.',
  'Moj bitcoin je padel, pa žalujem.',
  'Organiziram svojo žurko. Za enega.',
  'Kolesa so na avtu poletne. In jaz tudi.',
  'Moj kauč je preveč udoben, da bi ga zapustil.',
  'Ne znam odšteti od 10 do 0. Sram me je.',
  'Babica me je zaprosila za pomoč pri križanki.',
  'Imam pomemben sestanek s hladilnikom.',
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
