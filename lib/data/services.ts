import type { Service } from '../sqlite';

const createdAt = '2026-01-01T00:00:00.000Z';

type SeedRow = readonly [name: string, category: string, description: string, phone_number: string, city: string | null];

export const tamilNaduDistricts = [
  'Ariyalur',
  'Chengalpattu',
  'Chennai',
  'Coimbatore',
  'Cuddalore',
  'Dharmapuri',
  'Dindigul',
  'Erode',
  'Kallakurichi',
  'Kancheepuram',
  'Kanniyakumari',
  'Karur',
  'Krishnagiri',
  'Madurai',
  'Mayiladuthurai',
  'Nagapattinam',
  'Namakkal',
  'Nilgiris',
  'Perambalur',
  'Pudukkottai',
  'Ramanathapuram',
  'Ranipet',
  'Salem',
  'Sivaganga',
  'Tenkasi',
  'Thanjavur',
  'Theni',
  'Thoothukudi',
  'Tiruchirappalli',
  'Tirunelveli',
  'Tirupathur',
  'Tiruppur',
  'Tiruvallur',
  'Tiruvannamalai',
  'Tiruvarur',
  'Vellore',
  'Viluppuram',
  'Virudhunagar',
] as const;

const seedRows: SeedRow[] = [
  ['Unified Emergency Helpline', 'Emergency', 'India-wide emergency number.', '112', null],
  ['National Police Emergency', 'Emergency', 'India-wide police emergency number.', '100', null],
  ['National Fire Emergency', 'Emergency', 'India-wide fire emergency number.', '101', null],
  ['National Ambulance Emergency', 'Emergency', 'India-wide ambulance emergency number.', '108', null],
  ['Police Emergency - Thittagudi', 'Police', 'Police emergency contact for Thittagudi.', '100', 'Thittagudi'],
  ['Fire Emergency - Thittagudi', 'Fire', 'Fire emergency contact for Thittagudi.', '101', 'Thittagudi'],
  ['Ambulance Emergency - Thittagudi', 'Ambulance', 'Ambulance emergency contact for Thittagudi.', '108', 'Thittagudi'],
  ['Government Hospital, Thittagudi', 'Hospital', 'Government Hospital listed by Cuddalore District Administration.', '04143-255206', 'Thittagudi'],
  ['Police Emergency - Vriddhachalam', 'Police', 'Police emergency contact for Vriddhachalam.', '100', 'Vriddhachalam'],
  ['Fire Emergency - Vriddhachalam', 'Fire', 'Fire emergency contact for Vriddhachalam.', '101', 'Vriddhachalam'],
  ['Ambulance Emergency - Vriddhachalam', 'Ambulance', 'Ambulance emergency contact for Vriddhachalam.', '108', 'Vriddhachalam'],
  ['Government Hospital, Virudhachalam', 'Hospital', 'Government Hospital listed by Cuddalore District Administration.', '04143-230325', 'Vriddhachalam'],
  ['Police Emergency - Cuddalore', 'Police', 'Police emergency contact for Cuddalore.', '100', 'Cuddalore'],
  ['Fire Emergency - Cuddalore', 'Fire', 'Fire emergency contact for Cuddalore.', '101', 'Cuddalore'],
  ['Ambulance Emergency - Cuddalore', 'Ambulance', 'Ambulance emergency contact for Cuddalore.', '108', 'Cuddalore'],
  ['Government Head Quarters Hospital, Cuddalore', 'Hospital', 'Government hospital listed by Cuddalore District Administration.', '04142-230052', 'Cuddalore'],
  ['Police Emergency - Chennai', 'Police', 'Police emergency contact for Chennai.', '100', 'Chennai'],
  ['Fire Emergency - Chennai', 'Fire', 'Fire emergency contact for Chennai.', '101', 'Chennai'],
  ['Ambulance Emergency - Chennai', 'Ambulance', 'Ambulance emergency contact for Chennai.', '108', 'Chennai'],
  ['Government General Hospital, Chennai', 'Hospital', 'Government hospital listed by Chennai District Administration.', '044-25305000', 'Chennai'],
  ['Government Hospital for Thoracic Medicine, Cuddalore', 'Hospital', 'Government Hospital for Thoracic Medicine, Capperhills, Cuddalore.', '04142-235182', 'Cuddalore'],
  ['Government Kilpauk Hospital, Chennai', 'Hospital', 'Government hospital listed by Chennai District Administration.', '044-28364951', 'Chennai'],
  ['Government Hospital for Thoracic Medicine, Tambaram', 'Hospital', 'Government hospital listed by Chennai District Administration.', '044-22418450', 'Chennai'],
  ['Government Kasturba Hospital for Women, Chennai', 'Hospital', 'Government hospital listed by Chennai District Administration.', '044-28545449', 'Chennai'],
  ['Government Multi Super Speciality Hospital, Chennai', 'Hospital', 'Government hospital listed by Chennai District Administration.', '044-25666000', 'Chennai'],
];

const districtEmergencyRows: SeedRow[] = tamilNaduDistricts.flatMap((district) => [
  [
    `Emergency Helpline - ${district}`,
    'Emergency',
    `India-wide emergency response number for ${district}, Tamil Nadu.`,
    '112',
    district,
  ],
  [
    `Police Emergency - ${district}`,
    'Police',
    `Shared Tamil Nadu Police emergency number for ${district}.`,
    '100',
    district,
  ],
  [
    `Fire Emergency - ${district}`,
    'Fire',
    `Shared Tamil Nadu Fire and Rescue Services emergency number for ${district}.`,
    '101',
    district,
  ],
  [
    `Ambulance Emergency - ${district}`,
    'Ambulance',
    `Shared Tamil Nadu 108 ambulance emergency line for ${district}.`,
    '108',
    district,
  ],
]);

// Hospital phone contacts are from district administrations' official Hospitals listings.
const verifiedHospitalRows: SeedRow[] = [
  ['Government District Head Quarters Hospital, Ariyalur', 'Hospital', 'Government district hospital listed by Ariyalur District Administration.', '04329-224050', 'Ariyalur'],
  ['Government Hospital, Cheyyur', 'Hospital', 'Government hospital listed by Chengalpattu District Administration.', '9947589042', 'Chengalpattu'],
  ['Government Coimbatore Medical College Hospital', 'Hospital', 'Government hospital listed by Coimbatore District Administration.', '0422-2301393', 'Coimbatore'],
  ['Government Hospital, Erode', 'Hospital', 'Government hospital listed by Erode District Administration.', '0424-2253676', 'Erode'],
  ['Government Hospital, Chinnasalem', 'Hospital', 'Government hospital listed by Kallakurichi District Administration.', '04151-258374', 'Kallakurichi'],
  ['Government Head Quarters Hospital, Kancheepuram', 'Hospital', 'Government hospital listed by Kancheepuram District Administration.', '044-27222303', 'Kancheepuram'],
  ['Government Medical College Hospital, Karur', 'Hospital', 'Government hospital listed by Karur District Administration.', '04324-242280', 'Karur'],
  ['Government Hospital, Krishnagiri', 'Hospital', 'Government hospital listed by Krishnagiri District Administration.', '04343-462007', 'Krishnagiri'],
  ['Government Rajaji Hospital, Madurai', 'Hospital', 'Government hospital listed by Madurai District Administration.', '0452-2533230', 'Madurai'],
  ['Periyar Government District Head Quarters Hospital', 'Hospital', 'Government hospital listed by Mayiladuthurai District Administration.', '04364-222459', 'Mayiladuthurai'],
  ['Government District Head Quarters Hospital, Nagapattinam', 'Hospital', 'Government hospital listed by Nagapattinam District Administration.', '04365-242459', 'Nagapattinam'],
  ['Primary Health Center, Belukurichi', 'Hospital', 'Government primary health center listed by Namakkal District Administration.', '7358145743', 'Namakkal'],
  ['Government Hospital, Nilgiris', 'Hospital', 'Government hospital listed by Nilgiris District Administration.', '04262-220184', 'Nilgiris'],
  ['Government Head Quarters Hospital, Perambalur', 'Hospital', 'Government hospital listed by Perambalur District Administration.', '04328-277128', 'Perambalur'],
  ['Government Hospital, Aranthangi', 'Hospital', 'Government hospital listed by Pudukkottai District Administration.', '04371-270544', 'Pudukkottai'],
  ['Head of the District Government Hospital, Ramanathapuram', 'Hospital', 'Government hospital listed by Ramanathapuram District Administration.', '04567-220566', 'Ramanathapuram'],
  ['Government Hospital, Arakkonam', 'Hospital', 'Government hospital listed by Ranipet District Administration.', '04177-232270', 'Ranipet'],
  ['Government Mohan Kumaramangalam Medical College Hospital, Salem', 'Hospital', 'Government hospital listed by Salem District Administration.', '0427-2210563', 'Salem'],
  ['Government Hospital, Karaikudi', 'Hospital', 'Government hospital listed by Sivaganga District Administration.', '04565-220663', 'Sivaganga'],
  ['Tenkasi Government Hospital', 'Hospital', 'Government hospital listed by Tenkasi District Administration.', '04633-281161', 'Tenkasi'],
  ['Thanjavur Medical College Hospital', 'Hospital', 'Government hospital listed by Thanjavur District Administration.', '04362-240822', 'Thanjavur'],
  ['Government Head Quarters Hospital, Periyakulam', 'Hospital', 'Government hospital listed by Theni District Administration.', '9443804300', 'Theni'],
  ['Annal Gandhi Memorial Government Hospital, Tiruchirappalli', 'Hospital', 'Government hospital listed by Tiruchirappalli District Administration.', '0431-2771465', 'Tiruchirappalli'],
  ['Tirunelveli Medical College Hospital', 'Hospital', 'Government hospital listed by Tirunelveli District Administration.', '0462-2572944', 'Tirunelveli'],
  ['Government Hospital, Tirupathur', 'Hospital', 'Government hospital listed by Tirupathur District Administration.', '04179-220080', 'Tirupathur'],
  ['Government Hospital Head Quarters, Tiruppur', 'Hospital', 'Government hospital listed by Tiruppur District Administration.', '0421-2422201', 'Tiruppur'],
  ['District Head Quarter Government Hospital, Tiruvallur', 'Hospital', 'Government hospital listed by Tiruvallur District Administration.', '044-27660242', 'Tiruvallur'],
  ['Government Hospital, Arni', 'Hospital', 'Government hospital listed by Tiruvannamalai District Administration.', '04173-226052', 'Tiruvannamalai'],
  ['Government Hospital, Vellore', 'Hospital', 'Government hospital listed by Vellore District Administration.', '0416-2221973', 'Vellore'],
  ['Government Hospital, Viluppuram', 'Hospital', 'Government hospital listed by Viluppuram District Administration.', '04146-220400', 'Viluppuram'],
  ['District Head Quarters Hospital, Virudhunagar', 'Hospital', 'Government hospital listed by Virudhunagar District Administration.', '04562-242722', 'Virudhunagar'],
];

function rowKey([name, , , , city]: SeedRow): string {
  return `${name.trim().toLocaleLowerCase()}|${city?.trim().toLocaleLowerCase() ?? ''}`;
}

const existingRowKeys = new Set(seedRows.map(rowKey));
const allRows = [
  ...seedRows,
  ...districtEmergencyRows.filter((row) => !existingRowKeys.has(rowKey(row))),
  ...verifiedHospitalRows,
];

export const seedServices: Service[] = allRows.map(
  ([name, category, description, phone_number, city], index) => ({
    id: `local-seed-${String(index + 1).padStart(3, '0')}`,
    name,
    category,
    description,
    phone_number,
    city,
    address: null,
    is_active: true,
    created_at: createdAt,
    updated_at: createdAt,
  }),
);
