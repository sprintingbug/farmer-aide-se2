import { Advisory, DiaryEntry, ScanResult, ScheduledActivity, User, UserRole, DiseaseInfo, Language } from '../types';

// Images
import leafBlastImg from '../pages/farmer/assets/leaf_blast.jpg';
import leafBlightImg from '../pages/farmer/assets/leaf_blight.JPG';
import tungroImg from '../pages/farmer/assets/tungro_virus.jpg';
import stemBorerImg from '../pages/farmer/assets/d4_stem_borer.jpg';
import brownPlanthopperImg from '../pages/farmer/assets/d5_brown_planthopper.jpg';
import sheathBlightImg from '../pages/farmer/assets/d6_sheath_blight.jpg';
import grassyStuntImg from '../pages/farmer/assets/d7_grassy_stunt.jpg';
import falseSmutImg from '../pages/farmer/assets/d8_false_smut.jpg';
import narrowBrownLeafSpotImg from '../pages/farmer/assets/d9_narrow_brown_leaf_spot.jpg';
import riceHispaImg from '../pages/farmer/assets/d10_rice_hispa.jpg';
import greenLeafhopperImg from '../pages/farmer/assets/d11_green_leafhopper.jpg';
import riceBlackBugImg from '../pages/farmer/assets/d12_rice_black_bug.jpg';
import whiteTipNematodeImg from '../pages/farmer/assets/d13_white_tip_nematode.jpg';
import bakanaeImg from '../pages/farmer/assets/d14_bakanae.jpg';
import leafScaldImg from '../pages/farmer/assets/d15_leaf_scald.jpg';
import grainDiscolorationImg from '../pages/farmer/assets/d16_grain_discoloration.jpg';

// --- CONSTANTS ---
const STORAGE_KEYS = {
  SCANS: 'farmer_scans',
  DIARY: 'farmer_diary',
  ADVISORIES: 'farmer_advisories',
  SCHEDULE: 'farmer_schedule',
  USERS: 'farmer_users'
};

// Backend ML API base URL (set VITE_ML_API_URL in your .env for production)
const ML_API_BASE_URL = import.meta.env.VITE_ML_API_URL || 'http://localhost:8000';

// --- IN-MEMORY CACHE ---
let localScans: ScanResult[] = [];
let localDiary: DiaryEntry[] = [];
let localAdvisories: Advisory[] = [];
let localSchedule: ScheduledActivity[] = [];
let localFarmers: User[] = [];

// --- HELPER: Mobile to Email ---
const getEmail = (mobile: string) => `${mobile}@farmeraide.app`;

// --- SYNC FUNCTION (Hybrid: Supabase -> LocalStorage -> Default) ---
export const syncData = async () => {
  console.log("🔄 Syncing data...");

  // 1. Try Loading from LocalStorage first (Fastest)
  const storedScans = localStorage.getItem(STORAGE_KEYS.SCANS);
  if (storedScans) localScans = JSON.parse(storedScans);

  const storedDiary = localStorage.getItem(STORAGE_KEYS.DIARY);
  if (storedDiary) localDiary = JSON.parse(storedDiary);

  const storedAdvisories = localStorage.getItem(STORAGE_KEYS.ADVISORIES);
  if (storedAdvisories) localAdvisories = JSON.parse(storedAdvisories);

  const storedSchedule = localStorage.getItem(STORAGE_KEYS.SCHEDULE);
  if (storedSchedule) localSchedule = JSON.parse(storedSchedule);

  const storedUsers = localStorage.getItem(STORAGE_KEYS.USERS);
  if (storedUsers) localFarmers = JSON.parse(storedUsers);
  
  // Initialize with at least one demo user if empty
  if (localFarmers.length === 0) {
    const demoUser: User = {
      id: 'demo-farmer-id',
      name: 'Juan Dela Cruz (Demo)',
      role: UserRole.FARMER,
      mobileNumber: '09171234567',
      municipality: 'Muñoz',
      barangay: 'Maligaya',
      securityQuestion1: 'Demo', securityAnswer1: 'Demo',
      securityQuestion2: 'Demo', securityAnswer2: 'Demo'
    };
    localFarmers.push(demoUser);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(localFarmers));
  }

  // Supabase sync intentionally disabled — localStorage is the source of truth.
  // Supabase overwrote localStorage on every page load, wiping locally-stored scan history.
};

// Initial Sync
syncData();

// --- AUTHENTICATION ---

export const mockAuth = async (
  identifier: string,
  password: string,
  type: 'mobile' | 'email'
): Promise<User> => {
  // 1. Check Local "Database" First (Fastest for Prototype)
  const localUser = localFarmers.find(u =>
    (type === 'mobile' && u.mobileNumber === identifier) ||
    (type === 'email' && u.email === identifier)
  );

  // Simple password check simulation (In real app, hash check)
  // For demo '09171234567', pass is '1234'
  if (localUser) {
    if (identifier === '09171234567' && password !== '1234') {
      throw new Error('Invalid credentials');
    }
    return localUser;
  }

  // 2. Admin Fallback
  if (identifier === 'admin@lgu.gov.ph' && password === 'admin') {
    return {
      id: 'admin',
      name: 'Admin User',
      role: UserRole.ADMIN,
      email: identifier
    };
  }

  throw new Error('User not found. Please Sign Up.');
};

export const mockSignup = async (userData: any): Promise<User> => {
  const role = userData.role || UserRole.FARMER;
  const newId = crypto.randomUUID();

  const newUser: User = {
    id: newId,
    name: userData.fullName,
    role: role,
    mobileNumber: userData.mobileNumber,
    municipality: userData.municipality,
    barangay: userData.barangay,
    securityQuestion1: userData.securityQ1,
    securityAnswer1: userData.securityA1,
    securityQuestion2: userData.securityQ2,
    securityAnswer2: userData.securityA2
  };

  // 1. Save Locally
  localFarmers.push(newUser);
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(localFarmers));

  return newUser;
};

// --- DATA ACCESSORS ---

export const getScans = (role: UserRole, userId?: string) => {
  if (role === UserRole.FARMER) {
    return localScans.filter(s => s.userId === userId);
  }
  return localScans;
};

export const createScan = async (scan: ScanResult) => {
  localScans = [scan, ...localScans];
  localStorage.setItem(STORAGE_KEYS.SCANS, JSON.stringify(localScans));
};

export const deleteScan = (scanId: string) => {
  localScans = localScans.filter(s => s.id !== scanId);
  localStorage.setItem(STORAGE_KEYS.SCANS, JSON.stringify(localScans));
};

export const validateScan = async (scanId: string, diagnosis: string, notes: string) => {
  const now = new Date().toISOString();
  localScans = localScans.map(s =>
    s.id === scanId
      ? { ...s, status: 'validated' as const, validatedDiagnosis: diagnosis, adminNotes: notes, validatedBy: 'LGU Admin', validatedAt: now }
      : s
  );
  localStorage.setItem(STORAGE_KEYS.SCANS, JSON.stringify(localScans));
};

export const rejectScan = async (scanId: string, notes: string) => {
  const now = new Date().toISOString();
  localScans = localScans.map(s =>
    s.id === scanId
      ? { ...s, status: 'rejected' as const, adminNotes: notes, validatedBy: 'LGU Admin', validatedAt: now }
      : s
  );
  localStorage.setItem(STORAGE_KEYS.SCANS, JSON.stringify(localScans));
};

export const getFarmers = () => localFarmers;

export const getDiaryEntries = (userId: string) =>
  localDiary.filter(d => d.userId === userId);

export const addDiaryEntry = (entry: DiaryEntry) => {
  localDiary = [entry, ...localDiary];
  localStorage.setItem(STORAGE_KEYS.DIARY, JSON.stringify(localDiary));
};

export const deleteDiaryEntry = (id: string) => {
  localDiary = localDiary.filter(d => d.id !== id);
  localStorage.setItem(STORAGE_KEYS.DIARY, JSON.stringify(localDiary));
};

export const updateDiaryEntry = (updated: DiaryEntry) => {
  localDiary = localDiary.map(d => d.id === updated.id ? updated : d);
  localStorage.setItem(STORAGE_KEYS.DIARY, JSON.stringify(localDiary));
};

export const getScheduledActivities = (userId: string): ScheduledActivity[] =>
  localSchedule.filter(a => a.userId === userId);

export const addScheduledActivity = (activity: ScheduledActivity) => {
  localSchedule = [activity, ...localSchedule];
  localStorage.setItem(STORAGE_KEYS.SCHEDULE, JSON.stringify(localSchedule));
};

export const updateScheduledActivity = (updated: ScheduledActivity) => {
  localSchedule = localSchedule.map(a => a.id === updated.id ? updated : a);
  localStorage.setItem(STORAGE_KEYS.SCHEDULE, JSON.stringify(localSchedule));
};

export const deleteScheduledActivity = (id: string) => {
  localSchedule = localSchedule.filter(a => a.id !== id);
  localStorage.setItem(STORAGE_KEYS.SCHEDULE, JSON.stringify(localSchedule));
};

export const getAdvisories = () => localAdvisories;

export const createAdvisory = async (advisory: Advisory) => {
  localAdvisories = [advisory, ...localAdvisories];
  localStorage.setItem(STORAGE_KEYS.ADVISORIES, JSON.stringify(localAdvisories));
};

export const deleteAdvisory = (id: string) => {
  localAdvisories = localAdvisories.filter(a => a.id !== id);
  localStorage.setItem(STORAGE_KEYS.ADVISORIES, JSON.stringify(localAdvisories));
};

export const getStats = () => {
  return {
    totalScans: localScans.length,
    pending: localScans.filter(s => s.status === 'pending').length,
    byDisease: {
      'Bacterial Leaf Blight': localScans.filter(s =>
        (s.validatedDiagnosis || s.aiDiagnosis || '').includes('Blight')
      ).length,
      'Tungro Virus': localScans.filter(s =>
        (s.validatedDiagnosis || s.aiDiagnosis || '').includes('Tungro')
      ).length,
    }
  };
};

// --- RECOVERY UTILS ---
export const findUserByMobile = async (mobile: string): Promise<User> => {
  const user = localFarmers.find(f => f.mobileNumber === mobile);
  if (user) return user;
  throw new Error("User not found");
};

export const verifySecurityAnswers = async (
  userId: string,
  a1: string,
  a2: string
): Promise<boolean> => {
  const user = localFarmers.find(f => f.id === userId);
  if (user) {
    return (
      user.securityAnswer1?.toLowerCase() === a1.toLowerCase() &&
      user.securityAnswer2?.toLowerCase() === a2.toLowerCase()
    );
  }
  return false;
};

export const resetPassword = async (userId: string, newPass: string): Promise<boolean> => {
  // In a local-only prototype, we can't easily change the password since we don't store it securely
  // But we simulate success
  return true;
};

// --- STATIC DATA ---
const diseaseDatabase = [
  {
    id: 'd1',
    imageUrl: leafBlastImg,
    en: {
      name: 'Rice Blast',
      localName: 'Abab / Mata-mata',
      symptoms: 'Diamond-shaped or spindle-shaped lesions on leaves with gray or white centers and brown margins. Can cause neck rot leading to empty panicles.',
      causes: 'Caused by fungus Magnaporthe oryzae. Favored by high nitrogen levels, high humidity, and prolonged leaf wetness.',
      control: '1. Avoid excessive nitrogen fertilizer.\n2. Maintain proper water level.\n3. Use resistant varieties.\n4. Apply fungicides if necessary.'
    },
    tl: {
      name: 'Rice Blast',
      localName: 'Abab / Mata-mata',
      symptoms: 'Mga sugat na hugis diyamante sa dahon na may kulay abo o puti sa gitna at kayumanggi sa gilid. Maaaring magdulot ng pagkabulok ng leeg ng uhay.',
      causes: 'Dulot ng fungus na Magnaporthe oryzae. Mas lumalala kapag mataas ang nitroheno, halumigmig, at laging basa ang dahon.',
      control: '1. Iwasan ang sobrang pataba (Nitrogen).\n2. Panatilihin ang tamang antas ng tubig.\n3. Gumamit ng matibay na binhi.\n4. Mag-spray ng fungicide kung kinakailangan.'
    },
    ceb: {
      name: 'Rice Blast',
      localName: 'Abab / Mata-mata',
      symptoms: 'Mga samad nga porma og diamante sa dahon nga naay abuhon o puti sa tunga. Makaingon og pagkadunot sa liog sa uhay.',
      causes: 'Tungod sa fungus nga Magnaporthe oryzae. Ganahan ni sa daghang nitrogen ug kanunay basa nga dahon.',
      control: '1. Ayaw palabi sa abono (Nitrogen).\n2. Bantayi ang saktong tubig sa basakan.\n3. Gamit og lig-on nga klase sa binhi.\n4. Gamit og fungicide kung grabe na.'
    },
    ilo: {
      name: 'Rice Blast',
      localName: 'Abab / Mata-mata',
      symptoms: 'Addaan ti sugat a kasla diamante iti bulong nga adda kolorna a dapo wenno puraw iti tengnga. Mabalin a madadael ti tengnged ti dawa.',
      causes: 'Gapuanan ti fungus a Magnaporthe oryzae. Dumakkel no sobra ti nitrogen ken kanayon a basa ti bulong.',
      control: '1. Liklikan ti sobra a panag-abono (Nitrogen).\n2. Manteneren ti husto a lebel ti danum.\n3. Agusar ti nasayaat a klase ti bin-i.\n4. Agusar ti fungicide no kasapulan.'
    }
  },
  {
    id: 'd2',
    imageUrl: leafBlightImg,
    en: {
      name: 'Bacterial Leaf Blight',
      localName: 'Kuryente / Impeksyon',
      symptoms: 'Water-soaked stripes on leaf blades that turn yellow to white. Leaves look like they have been burned or dried out.',
      causes: 'Caused by Xanthomonas oryzae. Spread by wind, rain, and irrigation water. Common in high nitrogen fields during typhoon season.',
      control: '1. Ensure proper drainage.\n2. Keep fields clean and remove weeds.\n3. Avoid high nitrogen application during wet season.\n4. Plow under rice stubble.'
    },
    tl: {
      name: 'Bacterial Leaf Blight',
      localName: 'Kuryente / Impeksyon',
      symptoms: 'Parang basang guhit sa dahon na nagiging dilaw o puti. Mukhang nasunog o natuyo ang mga dahon.',
      causes: 'Dulot ng Xanthomonas oryzae. Kumakalat sa hangin, ulan, at tubig irigasyon. Madalas sa maulan na panahon.',
      control: '1. Siguraduhing maayos ang daluyan ng tubig.\n2. Panatilihing malinis ang bukid.\n3. Iwasan ang sobrang abono (Nitrogen) kapag tag-ulan.\n4. Araruhin ang mga pinag-anihan.'
    },
    ceb: {
      name: 'Bacterial Leaf Blight',
      localName: 'Kuryente / Impeksyon',
      symptoms: 'Morag basang linya sa dahon nga mahimong dalag o puti. Ang dahon morag nasunog o nauga.',
      causes: 'Tungod sa Xanthomonas oryzae. Mukatag pinaagi sa hangin ug ulan.',
      control: '1. Tarunga ang agianan sa tubig.\n2. Limpyohi ang basakan sa mga sagbot.\n3. Ayaw palabi og nitrogen kung ting-ulan.\n4. Daruha ang mga tuod sa humay.'
    },
    ilo: {
      name: 'Bacterial Leaf Blight',
      localName: 'Kuryente / Impeksyon',
      symptoms: 'Kasla basa a garit iti bulong nga agbalin a duyaw wenno puraw. Kasla nauram wenno namaga dagiti bulong.',
      causes: 'Gapuanan ti Xanthomonas oryzae. Maiwaras babaen ti angin ken tudo.',
      control: '1. Siguraduen ti nasayaat a panagpababa ti danum.\n2. Dalusan ti talon.\n3. Liklikan ti sobra a nitrogen no tiempo ti tudo.\n4. Aradoen dagiti nagapitan.'
    }
  },
  {
    id: 'd3',
    imageUrl: tungroImg,
    en: {
      name: 'Tungro Virus',
      localName: 'Tungro',
      symptoms: 'Plants are stunted with yellow or orange-red discoloration of leaves. Reduced tillering and delayed flowering.',
      causes: 'Transmitted by Green Leafhoppers (GLH). It is a viral disease complex.',
      control: '1. Practice synchronous planting.\n2. Plant resistant varieties.\n3. Monitor and control Green Leafhopper population.\n4. Remove infected plants immediately.'
    },
    tl: {
      name: 'Tungro Virus',
      localName: 'Tungro',
      symptoms: 'Bansot ang tanim at naninilaw o nagiging kahel ang mga dahon. Kaunti ang suwi at huli ang pamumulaklak.',
      causes: 'Dala ng Green Leafhoppers (GLH). Ito ay sakit na galing sa virus.',
      control: '1. Sabayang pagtatanim sa komunidad.\n2. Magtanim ng matibay na uri.\n3. Bantayan at sugpuin ang Green Leafhoppers.\n4. Bunutin agad ang mga may sakit na tanim.'
    },
    ceb: {
      name: 'Tungro Virus',
      localName: 'Tungro',
      symptoms: 'Mubo ang tanom ug dalag o orange ang dahon. Gamay ra ang saha ug dugay mamulak.',
      causes: 'Gikan sa Green Leafhoppers (GLH). Usa kini ka virus.',
      control: '1. Dungan nga pagtanom sa lugar.\n2. Tanom og lig-on nga klase.\n3. Kontrola ang Green Leafhoppers.\n4. Ibta dayon ang mga naay sakit.'
    },
    ilo: {
      name: 'Tungro Virus',
      localName: 'Tungro',
      symptoms: 'Pandek dagiti mula ken duyaw wenno orange dagiti bulong. Bassit ti saringit ken naladaw nga agbunga.',
      causes: 'Maikat babaen ti Green Leafhoppers (GLH). Maysa a virus daytoy.',
      control: '1. Agin-inurnos a panagtuon.\n2. Agmula ti matibay a klase.\n3. Bantayan dagiti Green Leafhoppers.\n4. Pargaen dagiti addaan sakit a mula.'
    }
  },
  {
    id: 'd4',
    imageUrl: stemBorerImg,
    en: {
      name: 'Rice Stem Borer',
      localName: 'Abal-abal / Uod',
      symptoms: 'Deadhearts (dried central shoot) during young stage. Whiteheads (white, empty panicles) during flowering.',
      causes: 'Larvae of moths that bore into the rice stem and feed on the inner tissues.',
      control: '1. Plant synchronously.\n2. Use pheromone traps.\n3. Conserve natural enemies (wasps).\n4. Cut straw close to ground during harvest.'
    },
    tl: {
      name: 'Rice Stem Borer',
      localName: 'Abal-abal / Uod sa Puno',
      symptoms: 'Deadhearts (natuyong usbong) habang bata pa ang palay. Whiteheads (puting uhay) kapag namumulaklak.',
      causes: 'Uod ng gamu-gamo na pumapasok sa puno ng palay at kumakain sa loob.',
      control: '1. Sabayang pagtatanim.\n2. Gumamit ng pheromone traps.\n3. Huwag patayin ang mga kaibigang insekto.\n4. Putulin nang sagad ang dayami pag-ani.'
    },
    ceb: {
      name: 'Rice Stem Borer',
      localName: 'Ulod sa Puno',
      symptoms: 'Deadhearts (nauga nga udlot) samtang gamay pa. Whiteheads (puti nga uhay) inig pamulak.',
      causes: 'Ulod sa anunugba nga mosulod sa puno sa humay.',
      control: '1. Dungan nga pagtanom.\n2. Gamit og pheromone traps.\n3. Ayaw patya ang mga higalang insekto.\n4. Putla ang uhot duol sa yuta inig ani.'
    },
    ilo: {
      name: 'Rice Stem Borer',
      localName: 'Arabas / Uleg',
      symptoms: 'Deadhearts (namaga nga udlot) no bassit pay. Whiteheads (puraw nga dawa) no agbunga.',
      causes: 'Uleg ti kulibangbang nga sumrek iti puon ti pagay.',
      control: '1. Agin-inurnos a panagmula.\n2. Agusar ti pheromone traps.\n3. Saan patayen dagiti nasayaat nga insekto.\n4. I-ababa ti panag-ani ti dayami.'
    }
  },
  {
    id: 'd5',
    imageUrl: brownPlanthopperImg,
    en: {
      name: 'Brown Planthopper',
      localName: 'Hanip',
      symptoms: 'Hopperburn or yellowing and drying of plants in circular patches. Plants look scorched.',
      causes: 'Sucking insect pest that removes plant sap. Also transmits Grassy Stunt Virus.',
      control: '1. Use resistant varieties.\n2. Avoid excessive nitrogen.\n3. Drain water for 3-4 days.\n4. Spray specific insecticides if threshold reached.'
    },
    tl: {
      name: 'Brown Planthopper',
      localName: 'Hanip',
      symptoms: 'Hopperburn o paninilaw at pagkatuyo ng palay na pabilog ang ayos. Mukhang nasunog ang tanim.',
      causes: 'Insektong sumisipsip ng katas ng halaman. Nagdadala rin ng sakit na Grassy Stunt.',
      control: '1. Gumamit ng matibay na binhi.\n2. Iwasan ang sobrang nitroheno.\n3. Patuyuin ang bukid ng 3-4 na araw.\n4. Mag-spray lang kung sobrang dami na.'
    },
    ceb: {
      name: 'Brown Planthopper',
      localName: 'BPH / Hanip',
      symptoms: 'Hopperburn o pagkalaya ug pagkauga sa humay. Morag nasunog ang tanom.',
      causes: 'Insekto nga mosuyop sa duga sa tanom.',
      control: '1. Gamit og lig-on nga binhi.\n2. Likayi ang sobra nga abono.\n3. Pahubasa ang tubig sulod sa 3-4 ka adlaw.\n4. Spray lang kung daghan na kaayo.'
    },
    ilo: {
      name: 'Brown Planthopper',
      localName: 'Hanip',
      symptoms: 'Hopperburn wenno panagduyaw ken panagmagan ti mula. Kasla nauram.',
      causes: 'Insekto nga agsussop ti tubbog ti mula.',
      control: '1. Agusar ti matibay nga klase.\n2. Liklikan ti sobra nga nitrogen.\n3. Pababaen ti danum ti 3-4 nga aldaw.\n4. Ag-spray laeng no kaskenan.'
    }
  },
  {
    id: 'd6',
    imageUrl: sheathBlightImg,
    en: {
      name: 'Sheath Blight',
      localName: 'Hawar sa Poche',
      symptoms: 'Oval or irregular greenish-grey spots on leaf sheaths. Lesions enlarge and coalesce, causing leaves to dry up.',
      causes: 'Fungal infection (Rhizoctonia solani). Favored by high humidity and dense planting.',
      control: '1. Observe proper plant spacing.\n2. Balanced fertilization.\n3. Drain field to reduce humidity.\n4. Remove weeds.'
    },
    tl: {
      name: 'Sheath Blight',
      localName: 'Hawar sa Poche',
      symptoms: 'Pabilog o hindi pantay na berdeng-abo na mantsa sa puno ng dahon. Lumalaki at nagdudugtong na nagpapatuyo sa dahon.',
      causes: 'Impeksyon ng fungus (Rhizoctonia). Mas malala kung siksikan ang tanim at maumido.',
      control: '1. Tamang agwat ng pagtatanim.\n2. Balanseng pag-aabono.\n3. Patuyuin ang bukid para mabawasan ang halumigmig.\n4. Tanggalin ang mga damo.'
    },
    ceb: {
      name: 'Sheath Blight',
      localName: 'Blight sa Udlot',
      symptoms: 'Lingin o dili pantay nga abuhon nga mantsa sa punoan. Modako ug mopauga sa dahon.',
      causes: 'Fungus nga Rhizoctonia. Kusog kung dasok ang tanom ug umog.',
      control: '1. Saktong distansya sa pagtanom.\n2. Balanse nga abono.\n3. Pahubasa ang tubig.\n4. Kuhaa ang mga sagbot.'
    },
    ilo: {
      name: 'Sheath Blight',
      localName: 'Blight',
      symptoms: 'Nagtimbukel wenno saan a parehas nga mantsa iti puon ti bulong. Dumakkel ken mamagmagan ti bulong.',
      causes: 'Fungus nga Rhizoctonia. Napigsa no nasamek ti mula ken naangep.',
      control: '1. Husto nga distansya ti panagmula.\n2. Balanse nga panag-abono.\n3. Pababaen ti danum.\n4. Ikkaten dagiti ruot.'
    }
  },
  {
    id: 'd7',
    imageUrl: grassyStuntImg,
    en: {
      name: 'Rice Grassy Stunt Virus',
      localName: 'Grassy Stunt',
      symptoms: 'Severe tillering with many upright, narrow, pale green shoots. Plants stay stunted and produce no panicles or only sterile ones.',
      causes: 'Transmitted exclusively by the Brown Planthopper (BPH). Caused by Rice Grassy Stunt Virus 1 or 2.',
      control: '1. Plant resistant varieties.\n2. Control BPH population early using resistant varieties or targeted insecticides.\n3. Remove and burn infected plants promptly.\n4. Avoid excessive nitrogen which attracts BPH.'
    },
    tl: {
      name: 'Rice Grassy Stunt Virus',
      localName: 'Grassy Stunt',
      symptoms: 'Maraming suwi na maliit at maputlang berde. Hindi lumalaki ang tanim at walang uhay na lumalabas.',
      causes: 'Dala ng Brown Planthopper (BPH). Sanhi ang Rice Grassy Stunt Virus.',
      control: '1. Gumamit ng matibay na binhi.\n2. Kontrolin ang BPH.\n3. Bunutin at sunugin ang mga may sakit na halaman.\n4. Iwasan ang sobrang nitroheno.'
    },
    ceb: {
      name: 'Rice Grassy Stunt Virus',
      localName: 'Grassy Stunt',
      symptoms: 'Daghan og gamay ug dalag nga sanga. Dili motubo ang tanom ug walay uhay.',
      causes: 'Gikan sa Brown Planthopper (BPH). Virus ang nagdala niini.',
      control: '1. Gamit og lig-on nga binhi.\n2. Kontrola ang BPH.\n3. Ibta ug sunoga ang naapektuhang tanom.\n4. Likayi ang sobra nga nitrogen.'
    },
    ilo: {
      name: 'Rice Grassy Stunt Virus',
      localName: 'Grassy Stunt',
      symptoms: 'Adu ti bassit ken duyaw nga saringit. Saan tumangken ti mula, awan dawa.',
      causes: 'Maikat babaen ti Brown Planthopper (BPH). Rice Grassy Stunt Virus ti mangipasakit.',
      control: '1. Agusar ti matibay nga klase.\n2. Kontrolen ti BPH.\n3. Pargaen ken puugen dagiti nasakit nga mula.\n4. Liklikan ti sobra nga nitrogen.'
    }
  },
  {
    id: 'd8',
    imageUrl: falseSmutImg,
    en: {
      name: 'False Smut',
      localName: 'Burong Uhay / Berdeng Butil',
      symptoms: 'Individual grain kernels replaced by olive-green or orange velvety balls on the panicle. Usually only a few grains per panicle are affected.',
      causes: 'Caused by fungus Ustilaginoidea virens. Spores infect grains during flowering. Favored by cool temperatures and high humidity at heading stage.',
      control: '1. Use certified disease-free seeds.\n2. Collect and burn infected panicles before spores spread.\n3. Apply fungicide at early heading stage.\n4. Avoid late or excessive nitrogen application near flowering.'
    },
    tl: {
      name: 'False Smut',
      localName: 'Burong Uhay',
      symptoms: 'Ilang butil sa uhay ay naging berde o dalandan na mabilog na bola. Kakaunti lang ang apektadong butil sa bawat uhay.',
      causes: 'Fungus na Ustilaginoidea virens. Pumapasok sa panahon ng pamumukadkad. Mas malala kapag malamig at maulan.',
      control: '1. Gumamit ng malinis na binhi.\n2. Kolektahin at sunugin ang mga apektadong uhay.\n3. Mag-spray ng fungicide kapag nagsisimulang maging uhay.\n4. Iwasan ang huli o sobrang paglalagay ng Nitrogen.'
    },
    ceb: {
      name: 'False Smut',
      localName: 'Burong Uhay',
      symptoms: 'Pipila ka butil sa uhay napalitan og berde o orange nga puro balun-balon. Dili tanan butil ang apektado.',
      causes: 'Fungus nga Ustilaginoidea virens. Mosulod sa panahon sa pamulak. Daghan kung bugnaw ug ulan.',
      control: '1. Gamit og putli nga binhi.\n2. Kuhaa ug sunoga ang naapektuhang uhay.\n3. Spray og fungicide sa sinugdan sa pagpanakog.\n4. Likayi ang ulahi ug sobrang nitrogen.'
    },
    ilo: {
      name: 'False Smut',
      localName: 'Burong Dawa',
      symptoms: 'Dadduma nga butil iti dawa napili babaen ti berde wenno darandang a bola. Bassit laeng nga butil ti masapulan.',
      causes: 'Fungus nga Ustilaginoidea virens. Sumrek iti panagbubunga. Napigsa no lammin ken umdas.',
      control: '1. Agusar ti nalinnis nga bin-i.\n2. Kolektaren ken puugen dagiti nasakit nga dawa.\n3. Ag-spray ti fungicide iti sar-sarungkar a panagdawa.\n4. Liklikan ti naladladaw wenno sobra nga nitrogen.'
    }
  },
  {
    id: 'd9',
    imageUrl: narrowBrownLeafSpotImg,
    en: {
      name: 'Narrow Brown Leaf Spot',
      localName: 'Cercospora Leaf Spot',
      symptoms: 'Narrow, dark brown linear lesions running parallel to leaf veins. Lesions have no distinct yellow margins. Severely infected leaves turn yellow and dry up.',
      causes: 'Caused by Cercospora janseana. More common in drought-stressed, potassium- or silica-deficient plants.',
      control: '1. Ensure balanced soil fertility especially potassium and silica.\n2. Maintain adequate irrigation to avoid moisture stress.\n3. Use resistant varieties.\n4. Apply foliar fungicide if infection is widespread.'
    },
    tl: {
      name: 'Narrow Brown Leaf Spot',
      localName: 'Cercospora Leaf Spot',
      symptoms: 'Mahahabang kayumangging guhit sa dahon na kahanay ng ugat. Naninilaw at natutuyo ang mabibigat na apektadong dahon.',
      causes: 'Dulot ng Cercospora janseana. Mas madalas sa tanim na kulang sa potasyum o silika.',
      control: '1. Timplahin ang sustansya ng lupa lalo na ang potasyum at silika.\n2. Siguraduhing sapat ang tubig.\n3. Gumamit ng matibay na uri.\n4. Mag-spray ng fungicide kung malaganap.'
    },
    ceb: {
      name: 'Narrow Brown Leaf Spot',
      localName: 'Cercospora Leaf Spot',
      symptoms: 'Hait ug habang brown nga linya sa dahon nga paralelo sa mga ugat. Modalag ug maulang ang grabe nga naapektuhang dahon.',
      causes: 'Cercospora janseana ang hinungdan. Kasagaran sa tanom nga kulang potassium o silica.',
      control: '1. Balanse ang sustansya sa yuta.\n2. Saguran ang hustong tubig.\n3. Gamit og lig-on nga binhi.\n4. Spray og fungicide kung daghan na.'
    },
    ilo: {
      name: 'Narrow Brown Leaf Spot',
      localName: 'Cercospora Leaf Spot',
      symptoms: 'Adayo ken nadukey nga kayumanggi a garit iti bulong. Agbalin a duyaw ken mamaga no naan-anay.',
      causes: 'Gapuanan ti Cercospora janseana. Kaatiddog iti mula nga nakurapay iti potassium wenno silica.',
      control: '1. Balansen ti sustansya ti daga.\n2. Manteneren ti husto nga danum.\n3. Agusar ti matibay nga klase.\n4. Ag-spray ti fungicide no napigsa ti sakit.'
    }
  },
  {
    id: 'd10',
    imageUrl: riceHispaImg,
    en: {
      name: 'Rice Hispa',
      localName: 'Hispa / Anay sa Dahon',
      symptoms: 'White, transparent irregular streaks or blotches on leaves from larvae tunneling inside. Adults scrape the upper leaf surface leaving white patches that later dry up.',
      causes: 'Caused by Dicladispa armigera beetle. Larvae mine inside leaf tissue; adults scrape leaf surface. More common during cooler months.',
      control: '1. Clip and burn affected leaf tips to reduce larval population.\n2. Use light traps to catch adult beetles.\n3. Conserve natural enemies (spiders, wasps).\n4. Apply insecticide only when infestation is heavy.'
    },
    tl: {
      name: 'Rice Hispa',
      localName: 'Hispa / Anay sa Dahon',
      symptoms: 'Puting transparent na guhit sa dahon dahil sa pagkain ng uod sa loob. Ang matatanda ay kumukumot ng ibabaw ng dahon na nagiging puting mantsa.',
      causes: 'Dulot ng Dicladispa armigera na salagubang. Ang uod ay kumakain sa loob ng dahon.',
      control: '1. Putulin at sunugin ang apektadong dulo ng dahon.\n2. Gumamit ng light traps para mahuli ang matatandang salagubang.\n3. Ingatan ang mga kaibigan na insekto.\n4. Mag-spray ng insecticide kapag grabe na.'
    },
    ceb: {
      name: 'Rice Hispa',
      localName: 'Hispa',
      symptoms: 'Puting linya sa dahon gikan sa ulod nga nagsulod sa sulod. Ang hamtong nagsuka sa ibabaw sa dahon nga nagpaputi.',
      causes: 'Dicladispa armigera ang sagang. Ang ulod nagkaon sa sulod sa dahon.',
      control: '1. Putla ug sunoga ang naapektuhang kinatumyan sa dahon.\n2. Gamit og light traps sa mga hamtong.\n3. Ampingi ang maayong insekto.\n4. Spray og insecticide kung grabe na.'
    },
    ilo: {
      name: 'Rice Hispa',
      localName: 'Hispa',
      symptoms: 'Puraw nga garit iti bulong gapu ti uleg nga sumrek iti uneg. Dagiti adu ti panag-ad iti igid ti bulong a mangited ti puraw nga bulaan.',
      causes: 'Dicladispa armigera ti insekto. Dagiti uleg sumrek iti uneg ti bulong.',
      control: '1. Iti ong ken puugen ti nasakit nga tudo ti bulong.\n2. Agusar ti light traps.\n3. Bantayan dagiti nasayaat nga insekto.\n4. Ag-spray ti insecticide no naan-anay ti problema.'
    }
  },
  {
    id: 'd11',
    imageUrl: greenLeafhopperImg,
    en: {
      name: 'Green Leafhopper',
      localName: 'Berdeng Tikbalang / GLH',
      symptoms: 'Yellowing and drying of leaf tips and margins. Sooty mold and honeydew deposits on leaves. Most damaging as primary vector of Tungro Virus.',
      causes: 'Nephotettix virescens and related species suck plant sap. They are the main carrier of the Tungro virus complex and can transmit it within minutes of feeding.',
      control: '1. Plant resistant or early-maturing varieties.\n2. Synchronous community planting to break the pest cycle.\n3. Use yellow sticky traps to monitor population.\n4. Spray selective insecticide only when threshold is exceeded; preserve natural enemies.'
    },
    tl: {
      name: 'Green Leafhopper',
      localName: 'Berdeng Tikbalang / GLH',
      symptoms: 'Paninilaw at pagkatuyo ng dulo at gilid ng dahon. May makitang sooty mold at matamis na patak. Mapanganib bilang tagadala ng Tungro Virus.',
      causes: 'Nephotettix virescens ang sumusipsip ng katas ng halaman. Pangunahing tagadala ng Tungro virus.',
      control: '1. Magtanim ng matibay na uri o maagang papalya.\n2. Sabay na pagtatanim ng komunidad.\n3. Gumamit ng dilaw na malagkit na patibong.\n4. Mag-spray ng insecticide lang kung sobra na.'
    },
    ceb: {
      name: 'Green Leafhopper',
      localName: 'GLH / Berde nga Tikbalang',
      symptoms: 'Pagdalag ug pagkauga sa kinatumyan ug bahin sa dahon. Adunay sooty mold ug dugos. Manguy-uy tungod kay kini ang nagdala sa Tungro.',
      causes: 'Nephotettix virescens ang mosuyop sa duga. Kini ang panguna nga tigdala sa Tungro virus.',
      control: '1. Tanom og lig-on o sayo nga mamunga.\n2. Dungan nga pagtanom sa komunidad.\n3. Gamit og dilaw nga tikbang.\n4. Spray og insecticide kung labaw na sa threshold.'
    },
    ilo: {
      name: 'Green Leafhopper',
      localName: 'Berde nga Tikbalang / GLH',
      symptoms: 'Panagduyaw ken panagmaga ti tudo ken gilid ti bulong. Adda sooty mold. Manmano no nagikatna ti Tungro Virus.',
      causes: 'Nephotettix virescens ti agsussop ti tubbog. Kenkuana ti Tungro virus.',
      control: '1. Agmula ti matibay wenno nasapa nga bumunga.\n2. Agin-inurnos ti panagtuon.\n3. Agusar ti duyaw nga simmit.\n4. Ag-spray ti insecticide laeng no kasapulan.'
    }
  },
  {
    id: 'd12',
    imageUrl: riceBlackBugImg,
    en: {
      name: 'Rice Black Bug',
      localName: 'Itim na Sapal / Black Bug',
      symptoms: 'Bugburn: yellowing and browning of tillers in irregular patches resembling drought stress. Reduced tillering. Partially filled or empty grains at harvest.',
      causes: 'Scotinophara lurida is a sucking pest common in rainfed and poorly drained lowland paddies. Adults shelter in grassy areas near fields.',
      control: '1. Flood and plow field immediately after harvest to destroy eggs.\n2. Avoid planting near talahib or grasslands.\n3. Use light traps at night to catch adults.\n4. Apply insecticide at base of plants when infestation is confirmed.'
    },
    tl: {
      name: 'Rice Black Bug',
      localName: 'Itim na Sapal',
      symptoms: 'Bugburn: paninilaw at pagkatuyo ng mga suwi na parang tigang. Bawas ang suwi. Kaunti ang butil sa oras ng pag-ani.',
      causes: 'Scotinophara lurida na sumusipsip ng katas. Madalas sa hindi masustansyang palayan.',
      control: '1. Binahin at araruhin agad pagkatapos ng ani para masira ang mga itlog.\n2. Iwasan ang pagtatanim malapit sa talahib.\n3. Gumamit ng light traps sa gabi.\n4. Mag-spray sa puno ng halaman kapag nakita na ang salot.'
    },
    ceb: {
      name: 'Rice Black Bug',
      localName: 'Itom nga Black Bug',
      symptoms: 'Bugburn: pagdalag ug pagkauga sa mga saha nga morag hulaw. Gamay ang saha. Pila lang nga butil ang mapuno inig ani.',
      causes: 'Scotinophara lurida ang mosuyop sa katas. Kasagaran sa dili maayo og pagpaagay og tubig.',
      control: '1. Lunopan ug arabuon dayon pagkahuman og ani.\n2. Likayi ang pagtanom duol sa sagbot.\n3. Gamit og light traps sa gabii.\n4. Spray sa punoan kung adunay invasion.'
    },
    ilo: {
      name: 'Rice Black Bug',
      localName: 'Nangisit nga Kutu / Black Bug',
      symptoms: 'Bugburn: panagduyaw ken panagbagi ti saringit. Bassit ti saringit. Kadawyan a bulos ti butil iti panagtaraok.',
      causes: 'Scotinophara lurida ti agsussop. Kaatiddog iti talon nga awanan ti nasayaat a dalusan.',
      control: '1. Binaen ken aradoen ti talon kalpasan ti panagtaraok.\n2. Liklikan ti panagmula asingay ti ruot.\n3. Agusar ti light traps iti rabii.\n4. Ag-spray iti puon no mailalaman ti invasyon.'
    }
  },
  {
    id: 'd13',
    imageUrl: whiteTipNematodeImg,
    en: {
      name: 'White Tip Nematode',
      localName: 'Puting Dulo / White Tip',
      symptoms: 'Leaf tips turn white or pale yellow and may twist or crinkle. At heading, grains may be partially filled, discolored, or misshapen.',
      causes: 'Caused by Aphelenchoides besseyi, a seed-borne nematode that migrates to leaf tips and the developing panicle.',
      control: '1. Use certified, nematode-free seeds.\n2. Hot water seed treatment at 52–54°C for 10 minutes before sowing.\n3. Destroy infected crop debris after harvest.\n4. Practice crop rotation with non-host crops.'
    },
    tl: {
      name: 'White Tip Nematode',
      localName: 'Puting Dulo',
      symptoms: 'Nagiging puti o maputlang dilaw ang dulo ng dahon at maaaring bumuluntid. Kulang ang pagpuno ng butil sa pag-ani.',
      causes: 'Dulot ng Aphelenchoides besseyi na nematode na mula sa binhi.',
      control: '1. Gumamit ng malinis at walang nematode na binhi.\n2. Ibabad ang binhi sa mainit na tubig (52–54°C ng 10 minuto).\n3. Sirain ang mga labi ng pananim pagkatapos ng ani.\n4. Mag-crop rotation.'
    },
    ceb: {
      name: 'White Tip Nematode',
      localName: 'Puting Tumoy',
      symptoms: 'Ang kinatumyan sa dahon mahimong puti o dalag ug mapilo. Sa ani, kaunti ang napuno nga butil.',
      causes: 'Aphelenchoides besseyi nga nematode gikan sa binhi.',
      control: '1. Gamit og putli ug libre nematode nga binhi.\n2. Isoak ang binhi sa init nga tubig (52–54°C sulod 10 min).\n3. Laglaga ang mga pabilin sa tanom pagkahuman og ani.\n4. Mag-crop rotation.'
    },
    ilo: {
      name: 'White Tip Nematode',
      localName: 'Puraw nga Tudo',
      symptoms: 'Pumaraw wenno agbalin a duyaw ti tudo ti bulong ken mabalin a kupkupen. Bulos ti butil iti panagtaraok.',
      causes: 'Aphelenchoides besseyi nga nematode, naggapu iti bin-i.',
      control: '1. Agusar ti nalinnis nga bin-i.\n2. Ibabad ti bin-i iti napintas nga danum (52–54°C, 10 minuto).\n3. Pukpukawen dagiti nabilin kalpasan panagtaraok.\n4. Agbalud ti panagmula.'
    }
  },
  {
    id: 'd14',
    imageUrl: bakanaeImg,
    en: {
      name: 'Bakanae Disease',
      localName: 'Bakanae / Saksak-patay / Foolish Seedling',
      symptoms: 'Infected plants are abnormally tall, pale green, and spindly compared to healthy neighbors. Some infected plants rot at the base and die before heading.',
      causes: 'Caused by Fusarium fujikuroi (seed-borne). The fungus produces gibberellins, causing abnormal stem elongation.',
      control: '1. Use clean, certified seeds from trusted sources.\n2. Hot water seed treatment at 57–60°C for 15 minutes.\n3. Remove and burn abnormally tall, pale seedlings from the nursery early.\n4. Do not reuse straw from infected fields as mulch or seed bed cover.'
    },
    tl: {
      name: 'Bakanae Disease',
      localName: 'Bakanae / Saksak-patay',
      symptoms: 'Ang may sakit na tanim ay hindi normal na matangkad, maputla, at manipis kumpara sa malusog. Ilang halaman ang nabubulok sa puno at namamatay bago mamuhay.',
      causes: 'Dulot ng Fusarium fujikuroi mula sa binhi. Gumagawa ng gibberellin na nagpapalaki nang hindi normal.',
      control: '1. Gumamit ng malinis at sertipikadong binhi.\n2. Ibabad ang binhi sa mainit na tubig (57–60°C ng 15 minuto).\n3. Bunutin at sunugin ang hindi karaniwang matangkad na punla.\n4. Huwag gamitin ang dayami mula sa apektadong palayan.'
    },
    ceb: {
      name: 'Bakanae Disease',
      localName: 'Bakanae',
      symptoms: 'Ang naapektuhang tanom dako kaayo og taas, pula, ug nipis kaysa sa maayo. Ang uban nabuok ug nangamatay sa wala pa mamunga.',
      causes: 'Fusarium fujikuroi gikan sa binhi. Naghimo og gibberellin nga nagpatubo sa dili normal.',
      control: '1. Gamit og limpyo ug sertipikadong binhi.\n2. Isoak ang binhi sa mainit nga tubig (57–60°C sulod 15 min).\n3. Ibta ug sunoga ang taas ug pula nga punla.\n4. Ayaw gamiti ang uhot gikan sa naapektuhang uma.'
    },
    ilo: {
      name: 'Bakanae Disease',
      localName: 'Bakanae / Saksak-patay',
      symptoms: 'Dagiti nasakit a mula naan-anus a kaatiddogen, nagdarayaw, ken nangisit no pannakipaginnaris iti malem. Dadduma nabubos iti puon ket matay sakbay a agbunga.',
      causes: 'Fusarium fujikuroi ti gapuanan, naggapu iti bin-i. Agpataud ti gibberellin a mangipaatiddeg.',
      control: '1. Agusar ti nalinnis nga bin-i.\n2. Ibabad ti bin-i iti napintas nga danum (57–60°C, 15 minuto).\n3. Pargaen ken puugen dagiti naan-anus a katkatangken nga agsabsabong.\n4. Saan nga agusar ti dayami manipud iti nasakit nga talon.'
    }
  },
  {
    id: 'd15',
    imageUrl: leafScaldImg,
    en: {
      name: 'Leaf Scald',
      localName: 'Atsay / Alat',
      symptoms: 'Zonate lesions starting from leaf tips and progressing downward. Alternating tan and brown bands across the leaf give a scalded or burned appearance. Severely affected leaves die.',
      causes: 'Caused by Microdochium oryzae. Favored by high humidity, dense plant canopy, and heavy dew. More common during wet season.',
      control: '1. Use resistant varieties.\n2. Proper plant spacing to improve air circulation.\n3. Avoid excess nitrogen which promotes dense canopy.\n4. Apply fungicide if disease is widespread across the field.'
    },
    tl: {
      name: 'Leaf Scald',
      localName: 'Atsay / Alat',
      symptoms: 'Mga banda ng kayumanggi at tan na halinhalinang nagmumula sa dulo ng dahon pababa. Mukhang nasunog ang dahon. Namamatay ang mabibigat na apektadong dahon.',
      causes: 'Dulot ng Microdochium oryzae. Mas malala kapag mahalumigmig at siksikan ang tanim.',
      control: '1. Gumamit ng matibay na uri.\n2. Tamang agwat ng pagtatanim para sa hangin.\n3. Iwasan ang sobrang nitroheno.\n4. Mag-spray ng fungicide kung malaganap.'
    },
    ceb: {
      name: 'Leaf Scald',
      localName: 'Atsay / Alat',
      symptoms: 'Gipintalan og lingin nga lainlaing kolor gikan sa tumoy sa dahon pabagsak. Morag nasunog. Nangamatay ang grabe og naapektuhang dahon.',
      causes: 'Microdochium oryzae ang hinungdan. Grabe kung umog ug dasok ang tanom.',
      control: '1. Gamit og lig-on nga binhi.\n2. Saktong distansya.\n3. Likayi ang sobra nga nitrogen.\n4. Spray og fungicide kung daghan na.'
    },
    ilo: {
      name: 'Leaf Scald',
      localName: 'Atsay / Alat',
      symptoms: 'Nagtimbukel nga banda ti kayumanggi ken tan manipud tudo ti bulong. Kasla nauram. Matay dagiti naan-anay a bulong.',
      causes: 'Microdochium oryzae ti gapuanan. Napigsa no naangep ken nasamek ti mula.',
      control: '1. Agusar ti matibay nga klase.\n2. Husto nga pannakaisalin ti mula.\n3. Liklikan ti sobra nga nitrogen.\n4. Ag-spray ti fungicide no sapasap ti sakit.'
    }
  },
  {
    id: 'd16',
    imageUrl: grainDiscolorationImg,
    en: {
      name: 'Grain Discoloration',
      localName: 'Manchang Butil',
      symptoms: 'Brown, black, pink, or gray discoloration on grain husks or the grain surface. Affected grains may be chalky, partially filled, or shriveled.',
      causes: 'Complex of fungal and bacterial pathogens (Helminthosporium, Fusarium, Curvularia, bacteria). Favored by wet weather at ripening, insect damage, and poor crop nutrition.',
      control: '1. Harvest on time — do not delay beyond maturity.\n2. Dry grains properly to below 14% moisture to prevent mold.\n3. Maintain balanced crop nutrition (potassium and silica) near heading.\n4. Control plant-piercing insects (bugs, hoppers) that create entry points for pathogens.'
    },
    tl: {
      name: 'Grain Discoloration',
      localName: 'Manchang Butil',
      symptoms: 'Kayumanggi, itim, pink, o abong kulay sa balat o katawan ng butil. Ang apektadong butil ay maaaring kulang ang laman o kunot.',
      causes: 'Maraming klase ng fungus at bacteria ang sanhi. Mas malala kapag maulan sa oras ng pag-hinog at kapag kulang ang sustansya.',
      control: '1. Anihin sa tamang oras, huwag hintayin na lumipas ang panahon ng pag-hinog.\n2. Patuyuin nang maayos ang butil hanggang mababa sa 14% moisture.\n3. Balanseng abono lalo na ang potasyum at silika.\n4. Kontrolin ang mga insektong sumusipsip na nagbibigay ng sugat sa butil.'
    },
    ceb: {
      name: 'Grain Discoloration',
      localName: 'Manchang Butil',
      symptoms: 'Brown, itom, pink o abu-abo nga kolor sa ipa o sa butil mismo. Mahimong kulang og sulod o kulubot ang naapektuhan.',
      causes: 'Lainlaing fungus ug bacteria ang hinungdan. Mas grabe kung ulan sa pag-hinog ug kulang ang sustansya.',
      control: '1. Pag-ani sa igo nga panahon.\n2. Patuyoa ang butil sa ubos sa 14% moisture.\n3. Balanse ang abono sa potassium ug silica.\n4. Kontrola ang mga insekto nga mosamad sa butil.'
    },
    ilo: {
      name: 'Grain Discoloration',
      localName: 'Manchang Butil',
      symptoms: 'Kayumanggi, nangisit, pink, wenno abo nga kolor iti kili wenno butil. Mabalin a bulos wenno kupkupen dagiti nasakit.',
      causes: 'Adu klase ti fungus ken bacteria ti gapuanan. Napigsa no umdas iti panagtaraok ken saan a naranud ti sustansya.',
      control: '1. Taraoken iti husto nga tiempo.\n2. Paluanen ti butil iti baba ti 14% moisture.\n3. Balansen ti panag-abono iti potassium ken silica.\n4. Kontrolen dagiti insekto nga agsasabsab iti butil.'
    }
  },
];

export const getDiseases = (lang: Language = 'en'): DiseaseInfo[] => {
  return diseaseDatabase.map(d => {
    const info = (d as any)[lang] || d.en;
    return { id: d.id, imageUrl: d.imageUrl, ...info };
  });
};

/**
 * Real ML analysis: sends the image to your FastAPI (or other) model backend.
 * No more hardcoded diagnosis or offline simulation.
 */
export const mockMLAnalysis = async (
  image: File,
  metadata: any,
  lang: Language = 'en'
): Promise<Partial<ScanResult>> => {
  const formData = new FormData();
  formData.append('file', image);
  if (metadata) {
    Object.entries(metadata).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, String(value));
      }
    });
  }
  formData.append('lang', lang);

  try {
    const response = await fetch(`${ML_API_BASE_URL}/predict`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`ML API error: ${response.status}`);
    }

    const data = await response.json();

    // Adjust these keys to match your actual FastAPI response
    return {
      aiDiagnosis: data.diagnosis,
      aiConfidence: data.confidence,
      aiRecommendation: data.recommendation,
    };
  } catch (error) {
    console.error('ML analysis failed:', error);
    // No hardcoded results; just return empty if model/connection fails
    return {};
  }
};

// --- EXTERNAL APIs ---
const OPENWEATHER_API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY || '';
const NEWS_API_KEY = import.meta.env.VITE_NEWS_API_KEY || '';

export const getWeatherData = async (locationQuery?: string) => {
  if (!OPENWEATHER_API_KEY) {
    throw new Error('OpenWeather API key is not configured');
  }
  const query = locationQuery && !locationQuery.includes("undefined")
    ? locationQuery
    : "Science City of Muñoz, PH";
  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${query}&appid=${OPENWEATHER_API_KEY}&units=metric`
    );
    if (!response.ok) throw new Error('Weather data fetch failed');
    return await response.json();
  } catch (error) {
    console.warn("Weather API Error:", error);
    return {
      coord: { lon: 120.98, lat: 14.59 },
      weather: [{ id: 804, main: "Clouds", description: "overcast clouds", icon: "04d" }],
      main: { temp: 29.5, feels_like: 33.2, humidity: 85, pressure: 1010 },
      wind: { speed: 12.1, deg: 120 },
      name: query,
      sys: { country: "PH" }
    };
  }
};

export const getWeatherNews = async () => {
  if (!NEWS_API_KEY) {
    throw new Error('News API key is not configured');
  }
  try {
    const q = encodeURIComponent(
      '(agriculture OR "rice farming" OR "rice farmers" OR "rice production" OR "crop disease" OR "farm inputs" OR fertilizer OR pesticide OR irrigation OR harvest OR "palay" OR "magsasaka" OR "PhilRice" OR "Bureau of Agriculture") AND Philippines'
    );
    const response = await fetch(
      `https://newsapi.org/v2/everything?q=${q}&sortBy=publishedAt&pageSize=20&language=en&apiKey=${NEWS_API_KEY}`
    );
    if (!response.ok) throw new Error('News fetch failed');
    const data = await response.json();
    return data.articles.map((article: any, index: number) => ({
      id: index,
      title: article.title,
      source: article.source.name || "News",
      date: new Date(article.publishedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      summary: article.description || '',
      content: (article.content || article.description || '').replace(/\[\+\d+ chars?\]$/, '').trim(),
      imageUrl: article.urlToImage || null,
      url: article.url,
    }));
  } catch (error) {
    return [];
  }
};
