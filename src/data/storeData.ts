export const STOCK_STATUSES = ["in_stock", "low_stock", "out_of_stock"] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];

export const SCHEDULE_TYPES = ["OTC", "H", "H1", "C/C1"] as const;
export type ScheduleType = (typeof SCHEDULE_TYPES)[number];

export const MEDICINE_CATEGORIES = [
  "Antibiotics",
  "Cardiac & BP",
  "Diabetes Care",
  "Pain & Fever",
  "Gastrointestinal",
  "Vitamins & Nutrition",
  "Cold Chain / Insulin",
  "Surgical & OTC",
] as const;
export type MedicineCategory = (typeof MEDICINE_CATEGORIES)[number];

/** Bilingual label, e.g. a formatted date shown on the public site. */
export interface BilingualText {
  en: string;
  hi: string;
}

/** Only brand name and quantity are always known; "" or null means not recorded. */
export interface MedicineItem {
  id: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  category: MedicineCategory | "";
  packSize: string;
  schedule: ScheduleType | "";
  batchNo: string;
  expiryDate: string;
  /** Units (tablets, capsules, bottles…). */
  quantity: number;
  status: StockStatus;
  mrp: number | null;
  /** Per pack. */
  purchaseRate: number | null;
  saleRate: number | null;
}

/** Everything the public medicine list needs. */
export interface StockSnapshot {
  items: MedicineItem[];
  lastUpdate: BilingualText;
  nextUpdate: BilingualText;
}

export interface DrugLicense {
  id: string;
  formName: string;
  formNameHi: string;
  licenseNumber: string;
  oldNumber: string;
  category: string;
  categoryHi: string;
  issueDate: string;
  validUpto: string;
  /** Retention certificate issued by FSDA UP for this licence. */
  certificate: { number: string; date: string };
}

/**
 * Everything here is taken from the store's drug licence certificates, GST registration
 * certificate and the pharmacist's registration card. Add nothing that is not on a document.
 */
export const STORE_PROFILE = {
  name: "Rama Medical and General Stores",
  nameHi: "रामा मेडिकल एंड जनरल स्टोर्स",
  tagline: "Licensed Retail Pharmacy • Since 1989",
  taglineHi: "लाइसेंस प्राप्त रिटेल फार्मेसी • 1989 से",
  /** Shows PTR (the purchase rate) on the public website. With false it is visible in the admin only. */
  showPtrPublicly: true as boolean,
  /** As on the GST certificate (Form GST REG-06). */
  address: "B-38/1, Rathyatra Mahmoorganj Road, Mahmoorganj, Sigra, Varanasi, Uttar Pradesh - 221010",
  addressHi: "बी-38/1, रथयात्रा महमूरगंज रोड, महमूरगंज, सिगरा, वाराणसी, उत्तर प्रदेश - 221010",
  /** "Get Directions" searches Google Maps for this. */
  mapQuery: "Rama Medical and General Stores, B-38/1 Mahmoorganj Road, Sigra, Varanasi 221010",
  district: "Varanasi",
  districtHi: "वाराणसी",
  state: "Uttar Pradesh",
  stateHi: "उत्तर प्रदेश",
  /**
   * The shop's phone number. Empty until the owner confirms one: the call buttons
   * appear once it is filled in, written like "+91 98765 43210".
   */
  phone: "",
  gstin: "09AALPC6537D1ZS",
  gstSince: "01 Jul 2017",
  proprietor: { name: "Anup Kumar Chaurasia", nameHi: "अनूप कुमार चौरसिया" },
  /** From the Uttar Pradesh Pharmacy Council registration card (renewed 10/02/2023). */
  pharmacist: {
    name: "Kaustubham Chaurasia",
    nameHi: "कौस्तुभम चौरसिया",
    qualification: "D.Pharma",
    registrationNo: "REG/050922/0037575",
    validUpto: "31 Dec 2027",
  },
};

export const DRUG_LICENSES: DrugLicense[] = [
  {
    id: "form-20",
    formName: "Form 20 (Retail Drug Licence)",
    formNameHi: "प्रपत्र 20 (रिटेल ड्रग लाइसेंस)",
    licenseNumber: "UP65200000429",
    oldNumber: "R/17/4/89",
    category: "Retail sale of drugs other than those in Schedules C, C(1) and X",
    categoryHi: "अनुसूची C, C(1) व X के अतिरिक्त औषधियों की फुटकर बिक्री",
    issueDate: "11 Apr 1989",
    validUpto: "31 Dec 2027",
    certificate: { number: "ACVA139843L", date: "05 Feb 2025" },
  },
  {
    id: "form-21",
    formName: "Form 21 (Retail Drug Licence)",
    formNameHi: "प्रपत्र 21 (रिटेल ड्रग लाइसेंस)",
    licenseNumber: "UP65210000429",
    oldNumber: "R/17/4/89",
    category: "Retail sale of drugs in Schedules C and C(1), excluding Schedule X",
    categoryHi: "अनुसूची C व C(1) की औषधियों की फुटकर बिक्री (अनुसूची X के अतिरिक्त)",
    issueDate: "11 Apr 1989",
    validUpto: "31 Dec 2027",
    certificate: { number: "ACVA139844L", date: "05 Feb 2025" },
  },
];
