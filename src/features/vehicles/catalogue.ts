export type VehicleMake = { id: string; name: string }
export type VehicleModel = { id: string; makeId: string; name: string }

export function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('es-ES')
    .trim()
}

const catalogue = {
  audi: ['Audi', 'A1', 'A3', 'A4', 'A5', 'A6', 'Q2', 'Q3', 'Q5', 'TT'],
  bmw: [
    'BMW',
    'Serie 1',
    'Serie 2',
    'Serie 3',
    'Serie 4',
    'Serie 5',
    'X1',
    'X3',
    'X5',
    'i3',
  ],
  citroen: [
    'Citroën',
    'Berlingo',
    'C1',
    'C2',
    'C3',
    'C3 Aircross',
    'C4',
    'C4 Picasso',
    'C5',
    'Jumpy',
    'Saxo',
    'Xsara',
  ],
  cupra: [
    'CUPRA',
    'Ateca',
    'Born',
    'Formentor',
    'León',
    'Tavascan',
    'Terramar',
  ],
  dacia: [
    'Dacia',
    'Dokker',
    'Duster',
    'Jogger',
    'Lodgy',
    'Logan',
    'Sandero',
    'Spring',
  ],
  fiat: [
    'Fiat',
    '500',
    '500L',
    'Doblò',
    'Ducato',
    'Fiorino',
    'Grande Punto',
    'Panda',
    'Punto',
    'Tipo',
  ],
  ford: [
    'Ford',
    'EcoSport',
    'Fiesta',
    'Focus',
    'Fusion',
    'Ka',
    'Kuga',
    'Mondeo',
    'Puma',
    'Tourneo Connect',
    'Transit',
    'Transit Connect',
    'Transit Custom',
  ],
  honda: ['Honda', 'Civic', 'CR-V', 'HR-V', 'Jazz'],
  hyundai: [
    'Hyundai',
    'Accent',
    'Bayon',
    'i10',
    'i20',
    'i30',
    'Ioniq',
    'Kona',
    'Santa Fe',
    'Tucson',
  ],
  kia: [
    'Kia',
    'Carens',
    'Ceed',
    'Niro',
    'Picanto',
    'Rio',
    'Sorento',
    'Sportage',
    'Stonic',
  ],
  mazda: ['Mazda', 'Mazda2', 'Mazda3', 'Mazda6', 'CX-3', 'CX-5', 'MX-5'],
  mercedes: [
    'Mercedes-Benz',
    'Citan',
    'Clase A',
    'Clase B',
    'Clase C',
    'Clase E',
    'GLA',
    'GLC',
    'Sprinter',
    'Vito',
  ],
  mini: ['MINI', 'Clubman', 'Cooper', 'Countryman', 'One'],
  mitsubishi: [
    'Mitsubishi',
    'ASX',
    'Colt',
    'Eclipse Cross',
    'Outlander',
    'Space Star',
  ],
  nissan: [
    'Nissan',
    'Almera',
    'Juke',
    'Leaf',
    'Micra',
    'Note',
    'NV200',
    'Qashqai',
    'Townstar',
    'X-Trail',
  ],
  opel: [
    'Opel',
    'Astra',
    'Combo',
    'Corsa',
    'Crossland',
    'Grandland',
    'Insignia',
    'Meriva',
    'Mokka',
    'Vectra',
    'Vivaro',
    'Zafira',
  ],
  peugeot: [
    'Peugeot',
    '106',
    '206',
    '207',
    '208',
    '2008',
    '306',
    '307',
    '308',
    '3008',
    '5008',
    'Expert',
    'Partner',
    'Rifter',
  ],
  renault: [
    'Renault',
    'Arkana',
    'Austral',
    'Captur',
    'Clio',
    'Espace',
    'Kadjar',
    'Kangoo',
    'Laguna',
    'Master',
    'Mégane',
    'Scénic',
    'Trafic',
    'Twingo',
    'Zoe',
  ],
  seat: [
    'SEAT',
    'Alhambra',
    'Arona',
    'Ateca',
    'Córdoba',
    'Ibiza',
    'León',
    'Mii',
    'Tarraco',
    'Toledo',
  ],
  skoda: [
    'Škoda',
    'Fabia',
    'Kamiq',
    'Karoq',
    'Kodiaq',
    'Octavia',
    'Rapid',
    'Scala',
    'Superb',
  ],
  suzuki: ['Suzuki', 'Ignis', 'Jimny', 'S-Cross', 'Swift', 'Vitara'],
  toyota: [
    'Toyota',
    'Auris',
    'Aygo',
    'C-HR',
    'Corolla',
    'Hilux',
    'Prius',
    'Proace City',
    'RAV4',
    'Yaris',
    'Yaris Cross',
  ],
  volkswagen: [
    'Volkswagen',
    'Caddy',
    'Golf',
    'Polo',
    'Passat',
    'T-Cross',
    'T-Roc',
    'Tiguan',
    'Touran',
    'Transporter',
    'up!',
  ],
  volvo: ['Volvo', 'S60', 'V40', 'V60', 'XC40', 'XC60', 'XC90'],
} as const

const alphabetical = new Intl.Collator('es-ES', {
  sensitivity: 'base',
  numeric: true,
})
const index = Object.entries(catalogue)

export const vehicleMakes: VehicleMake[] = index
  .map(([id, [name]]) => ({ id, name }))
  .sort((a, b) => alphabetical.compare(a.name, b.name))

// The explicit make keys and normalized model slugs are persistent identifiers.
export const vehicleModels: VehicleModel[] = index
  .flatMap(([makeId, [, ...names]]) =>
    names.map((name) => ({
      id: `${makeId}:${normalizeSearch(name)
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/-$/u, '')}`,
      makeId,
      name,
    })),
  )
  .sort((a, b) => alphabetical.compare(a.name, b.name))

const regionNames = new Intl.DisplayNames(['es-ES'], { type: 'region' })
const regionCodes =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(
    ' ',
  )
export const registrationCountries = regionCodes
  .map((code) => ({
    code,
    name: regionNames.of(code) ?? code,
  }))
  .sort((a, b) => alphabetical.compare(a.name, b.name))
