import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Droplet,
  FileText,
  FlaskConical,
  HeartHandshake,
  History,
  Home,
  Info,
  Layers,
  LogOut,
  Menu,
  Package,
  Plus,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Truck,
  User,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { supabase } from "./lib/supabase";

/* ============================================================================
 * 1. DOMAIN TYPES & APPROVED ENUMS (SINGLE SOURCE OF TRUTH)
 * ========================================================================== */
export type UserRole =
  | "individual"
  | "blood_bank_officer"
  | "laboratory_staff"
  | "inventory_officer"
  | "hospital_representative"
  | "system_admin";

export type AccountStatus =
  | "Active"
  | "Pending Approval"
  | "Rejected"
  | "Deactivated";

export type BloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export type BloodComponent = "Whole Blood" | "PRBC" | "Platelets" | "FFP";

export type UrgencyLevel = "Normal" | "Urgent" | "Critical";

export type RequestStatus =
  | "Pending Review"
  | "Approved"
  | "Matching in Progress"
  | "No Donors Available"
  | "Completed"
  | "Rejected"
  | "Cancelled";

export type InvitationStatus = "Pending" | "Accepted" | "Declined";

export type LabStage = "Received" | "Processing" | "Released" | "Rejected";

export type UnitStatus =
  | "Available"
  | "Reserved"
  | "Dispatched"
  | "Expired"
  | "Damaged";

export type RequisitionStatus =
  | "Pending Review"
  | "Approved"
  | "Partially Approved"
  | "Rejected"
  | "Dispatched"
  | "Received"
  | "Discrepancy Reported"
  | "Resolved";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  accountStatus: AccountStatus;
  rejectionReason?: string;
  bloodGroup?: BloodGroup;
  bloodGroupVerified?: boolean;
  pendingBloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
  isAvailableToDonate?: boolean;
  availabilityUpdatedAt?: string;
  onboardingCompleted?: boolean;
  hospitalId?: string;
  hospitalName?: string;
  deactivationRequested?: boolean;
  deactivationReason?: string;
}

export interface RequestHistoryEntry {
  id: string;
  status: RequestStatus;
  note: string;
  actor: string;
  timestamp: string;
}

export interface BloodRequest {
  id: string;
  referenceCode: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string;
  patientName: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  quantity: number;
  requiredDate: string;
  urgency: UrgencyLevel;
  hospitalName: string;
  hospitalAddress: string;
  district: string;
  upazila: string;
  department: string;
  reason: string;
  supportingDocument?: string;
  status: RequestStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  batchCount: number;
  history: RequestHistoryEntry[];
}

export interface DonorInvitation {
  id: string;
  requestId: string;
  requestReference: string;
  donorId: string;
  donorName: string;
  donorEmail: string;
  donorPhone: string;
  donorBloodGroup: BloodGroup;
  donorDistrict: string;
  donorUpazila: string;
  matchRank: number;
  batchNumber: number;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  quantity: number;
  hospitalName: string;
  location: string;
  requiredDate: string;
  responseDeadline: string;
  deliveryStatus: "Sent" | "Delivered";
  status: InvitationStatus;
  createdAt: string;
  respondedAt?: string;
}

export interface AppointmentRecord {
  id: string;
  donorId: string;
  donorName: string;
  bloodGroup: BloodGroup;
  invitationId?: string;
  facilityName: string;
  scheduledDate: string;
  timeSlot: string;
  status: "Scheduled" | "Confirmed" | "Change Requested" | "Cancelled";
  changeNote?: string;
}

export interface DonationRecord {
  id: string;
  donorId: string;
  donorName: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  donationDate: string;
  facilityName: string;
  volumeMl: number;
  status: "Recorded";
}

export interface LabRecord {
  id: string;
  unitCode: string;
  donorCode: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  collectedAt: string;
  stage: LabStage;
  processingNotes: string;
  resultsNotes: string;
  updatedAt: string;
  history: { stage: LabStage; note: string; timestamp: string }[];
}

export interface BloodUnit {
  id: string;
  unitCode: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  collectedDate: string;
  expiryDate: string;
  status: UnitStatus;
  storageLocation: string;
  history: { action: string; timestamp: string; actor: string }[];
}

export interface InventoryMovement {
  id: string;
  unitCode: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  type: "Intake" | "Reservation" | "Dispatch" | "Expiry Write-off" | "Damage";
  reference: string;
  timestamp: string;
  actor: string;
}

export interface StockThreshold {
  bloodGroup: BloodGroup;
  component: BloodComponent;
  minUnits: number;
}

export interface HospitalOrganization {
  id: string;
  name: string;
  registrationNo: string;
  district: string;
  upazila: string;
  address: string;
  contactPerson: string;
  contactPhone: string;
  status: "Pending Approval" | "Approved" | "Rejected";
  submittedAt: string;
}

export interface HospitalRequisition {
  id: string;
  referenceCode: string;
  hospitalId: string;
  hospitalName: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  quantityRequested: number;
  quantityApproved?: number;
  quantityDispatched?: number;
  quantityReceived?: number;
  requiredDate: string;
  urgency: UrgencyLevel;
  department: string;
  notes: string;
  status: RequisitionStatus;
  createdAt: string;
  dispatchNote?: string;
  discrepancyNote?: string;
  timeline: { status: RequisitionStatus; note: string; timestamp: string }[];
}

export interface NotificationItem {
  id: string;
  targetRole: UserRole;
  userId?: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  linkPath?: string;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  details: string;
}

export interface PlatformSettings {
  donorInvitationBatchSize: number;
  donorResponseWindowHours: number;
}

/* ============================================================================
 * 2. ALL 64 BANGLADESH DISTRICTS & UPAZILAS DATASET
 * ========================================================================== */
export interface DistrictLocation {
  district: string;
  division: string;
  upazilas: string[];
}

export const BANGLADESH_LOCATIONS: DistrictLocation[] = [
  // Dhaka Division (13)
  {
    district: "Dhaka",
    division: "Dhaka",
    upazilas: [
      "Adabor",
      "Badda",
      "Banani",
      "Bangshal",
      "Bimanbandar",
      "Cantonment",
      "Chawkbazar",
      "Dakshinkhan",
      "Darus Salam",
      "Demra",
      "Dhamrai",
      "Dhanmondi",
      "Dohar",
      "Gendaria",
      "Gulshan",
      "Hazaribagh",
      "Jatrabari",
      "Kadamtali",
      "Kafrul",
      "Kalabagan",
      "Kamrangirchar",
      "Keraniganj",
      "Khilgaon",
      "Khilkhet",
      "Kotwali",
      "Lalbagh",
      "Mirpur",
      "Mohammadpur",
      "Motijheel",
      "Nawabganj",
      "New Market",
      "Pallabi",
      "Paltan",
      "Ramna",
      "Rampura",
      "Sabujbagh",
      "Savar",
      "Shah Ali",
      "Shahbagh",
      "Sher-e-Bangla Nagar",
      "Shyampur",
      "Sutrapur",
      "Tejgaon",
      "Turag",
      "Uttara",
      "Uttarkhan",
      "Vatara",
      "Wari",
    ],
  },
  {
    district: "Faridpur",
    division: "Dhaka",
    upazilas: [
      "Alfadanga",
      "Bhanga",
      "Boalmari",
      "Charbhadrasan",
      "Faridpur Sadar",
      "Madhukhali",
      "Nagarkanda",
      "Sadarpur",
      "Saltha",
    ],
  },
  {
    district: "Gazipur",
    division: "Dhaka",
    upazilas: [
      "Gazipur Sadar",
      "Kaliakair",
      "Kaliganj",
      "Kapasia",
      "Sreepur",
      "Tongi",
    ],
  },
  {
    district: "Gopalganj",
    division: "Dhaka",
    upazilas: [
      "Gopalganj Sadar",
      "Kashiani",
      "Kotalipara",
      "Muksudpur",
      "Tungipara",
    ],
  },
  {
    district: "Kishoreganj",
    division: "Dhaka",
    upazilas: [
      "Austagram",
      "Bajitpur",
      "Bhairab",
      "Hossainpur",
      "Itna",
      "Karimganj",
      "Katiadi",
      "Kishoreganj Sadar",
      "Kuliarchar",
      "Mithamain",
      "Nikli",
      "Pakundia",
      "Tarail",
    ],
  },
  {
    district: "Madaripur",
    division: "Dhaka",
    upazilas: ["Dasar", "Kalkini", "Madaripur Sadar", "Rajoir", "Shibchar"],
  },
  {
    district: "Manikganj",
    division: "Dhaka",
    upazilas: [
      "Daulatpur",
      "Ghior",
      "Harirampur",
      "Manikganj Sadar",
      "Saturia",
      "Shivalaya",
      "Singair",
    ],
  },
  {
    district: "Munshiganj",
    division: "Dhaka",
    upazilas: [
      "Gazaria",
      "Lohajang",
      "Munshiganj Sadar",
      "Sirajdikhan",
      "Sreenagar",
      "Tongibari",
    ],
  },
  {
    district: "Narayanganj",
    division: "Dhaka",
    upazilas: [
      "Araihazar",
      "Bandar",
      "Narayanganj Sadar",
      "Rupganj",
      "Sonargaon",
    ],
  },
  {
    district: "Narsingdi",
    division: "Dhaka",
    upazilas: [
      "Belabo",
      "Monohardi",
      "Narsingdi Sadar",
      "Palash",
      "Raipura",
      "Shibpur",
    ],
  },
  {
    district: "Rajbari",
    division: "Dhaka",
    upazilas: [
      "Baliakandi",
      "Goalandaghat",
      "Kalukhali",
      "Pangsha",
      "Rajbari Sadar",
    ],
  },
  {
    district: "Shariatpur",
    division: "Dhaka",
    upazilas: [
      "Bhedarganj",
      "Damudya",
      "Gosairhat",
      "Naria",
      "Shariatpur Sadar",
      "Zajira",
    ],
  },
  {
    district: "Tangail",
    division: "Dhaka",
    upazilas: [
      "Basail",
      "Bhuapur",
      "Delduar",
      "Dhanbari",
      "Ghatail",
      "Gopalpur",
      "Kalihati",
      "Madhupur",
      "Mirzapur",
      "Nagarpur",
      "Sakhipur",
      "Tangail Sadar",
    ],
  },
  // Chattogram Division (11)
  {
    district: "Bandarban",
    division: "Chattogram",
    upazilas: [
      "Ali Kadam",
      "Bandarban Sadar",
      "Lama",
      "Naikhongchhari",
      "Rowangchhari",
      "Ruma",
      "Thanchi",
    ],
  },
  {
    district: "Brahmanbaria",
    division: "Chattogram",
    upazilas: [
      "Akhaura",
      "Ashuganj",
      "Bancharampur",
      "Bijoynagar",
      "Brahmanbaria Sadar",
      "Kasba",
      "Nabinagar",
      "Nasirnagar",
      "Sarail",
    ],
  },
  {
    district: "Chandpur",
    division: "Chattogram",
    upazilas: [
      "Chandpur Sadar",
      "Faridganj",
      "Haimchar",
      "Haziganj",
      "Kachua",
      "Matlab Dakshin",
      "Matlab Uttar",
      "Shahrasti",
    ],
  },
  {
    district: "Chattogram",
    division: "Chattogram",
    upazilas: [
      "Anwara",
      "Banshkhali",
      "Boalkhali",
      "Chandanaish",
      "Chandgaon",
      "Double Mooring",
      "Fatikchhari",
      "Hathazari",
      "Karnaphuli",
      "Kotwali",
      "Lohagara",
      "Mirsharai",
      "Pahartali",
      "Panchlaish",
      "Patiya",
      "Patenga",
      "Rangunia",
      "Raozan",
      "Sandwip",
      "Satkania",
      "Sitakunda",
    ],
  },
  {
    district: "Cumilla",
    division: "Chattogram",
    upazilas: [
      "Barura",
      "Brahmanpara",
      "Burichang",
      "Chandina",
      "Chauddagram",
      "Cumilla Adarsha Sadar",
      "Cumilla Sadar Dakshin",
      "Daudkandi",
      "Debidwar",
      "Homna",
      "Laksam",
      "Lalmai",
      "Meghna",
      "Monohargonj",
      "Muradnagar",
      "Nangalkot",
      "Titas",
    ],
  },
  {
    district: "Cox's Bazar",
    division: "Chattogram",
    upazilas: [
      "Chakaria",
      "Cox's Bazar Sadar",
      "Eidgaon",
      "Kutubdia",
      "Maheshkhali",
      "Pekua",
      "Ramu",
      "Teknaf",
      "Ukhia",
    ],
  },
  {
    district: "Feni",
    division: "Chattogram",
    upazilas: [
      "Chhagalnaiya",
      "Daganbhuiyan",
      "Feni Sadar",
      "Fulgazi",
      "Parshuram",
      "Sonagazi",
    ],
  },
  {
    district: "Khagrachhari",
    division: "Chattogram",
    upazilas: [
      "Dighinala",
      "Guimara",
      "Khagrachhari Sadar",
      "Lakshmichhari",
      "Mahalchhari",
      "Manikchhari",
      "Matiranga",
      "Panchhari",
      "Ramgarh",
    ],
  },
  {
    district: "Lakshmipur",
    division: "Chattogram",
    upazilas: [
      "Kamalnagar",
      "Lakshmipur Sadar",
      "Raipur",
      "Ramganj",
      "Ramgati",
    ],
  },
  {
    district: "Noakhali",
    division: "Chattogram",
    upazilas: [
      "Begumganj",
      "Chatkhil",
      "Companiganj",
      "Hatiya",
      "Kabirhat",
      "Noakhali Sadar",
      "Senbagh",
      "Sonaimuri",
      "Subarnachar",
    ],
  },
  {
    district: "Rangamati",
    division: "Chattogram",
    upazilas: [
      "Bagaichhari",
      "Barkal",
      "Belaichhari",
      "Juraichhari",
      "Kaptai",
      "Kawkhali",
      "Langadu",
      "Naniarchar",
      "Rajasthali",
      "Rangamati Sadar",
    ],
  },
  // Rajshahi Division (8)
  {
    district: "Bogura",
    division: "Rajshahi",
    upazilas: [
      "Adamdighi",
      "Bogura Sadar",
      "Dhunat",
      "Dhupchanchia",
      "Gabtali",
      "Kahaloo",
      "Nandigram",
      "Sariakandi",
      "Shajahanpur",
      "Sherpur",
      "Shibganj",
      "Sonatala",
    ],
  },
  {
    district: "Chapainawabganj",
    division: "Rajshahi",
    upazilas: [
      "Bholahat",
      "Chapainawabganj Sadar",
      "Gomastapur",
      "Nachole",
      "Shibganj",
    ],
  },
  {
    district: "Joypurhat",
    division: "Rajshahi",
    upazilas: ["Akkelpur", "Joypurhat Sadar", "Kalai", "Khetlal", "Panchbibi"],
  },
  {
    district: "Naogaon",
    division: "Rajshahi",
    upazilas: [
      "Atrai",
      "Badalgachhi",
      "Dhamoirhat",
      "Manda",
      "Mohadevpur",
      "Naogaon Sadar",
      "Niamatpur",
      "Patnitala",
      "Porsha",
      "Raninagar",
      "Sapahar",
    ],
  },
  {
    district: "Natore",
    division: "Rajshahi",
    upazilas: [
      "Bagatipara",
      "Baraigram",
      "Gurudaspur",
      "Lalpur",
      "Naldanga",
      "Natore Sadar",
      "Singra",
    ],
  },
  {
    district: "Pabna",
    division: "Rajshahi",
    upazilas: [
      "Atgharia",
      "Bera",
      "Bhangura",
      "Chatmohar",
      "Faridpur",
      "Ishwardi",
      "Pabna Sadar",
      "Santhia",
      "Sujanagar",
    ],
  },
  {
    district: "Rajshahi",
    division: "Rajshahi",
    upazilas: [
      "Bagha",
      "Bagmara",
      "Boalia",
      "Charghat",
      "Durgapur",
      "Godagari",
      "Matihar",
      "Mohanpur",
      "Paba",
      "Puthia",
      "Rajpara",
      "Shah Makhdum",
      "Tanore",
    ],
  },
  {
    district: "Sirajganj",
    division: "Rajshahi",
    upazilas: [
      "Belkuchi",
      "Chauhali",
      "Kamarkhanda",
      "Kazipur",
      "Raiganj",
      "Shahjadpur",
      "Sirajganj Sadar",
      "Tarash",
      "Ullahpara",
    ],
  },
  // Khulna Division (10)
  {
    district: "Bagerhat",
    division: "Khulna",
    upazilas: [
      "Bagerhat Sadar",
      "Chitalmari",
      "Fakirhat",
      "Kachua",
      "Mollahat",
      "Mongla",
      "Morrelganj",
      "Rampal",
      "Sarankhola",
    ],
  },
  {
    district: "Chuadanga",
    division: "Khulna",
    upazilas: ["Alamdanga", "Chuadanga Sadar", "Damurhuda", "Jibannagar"],
  },
  {
    district: "Jashore",
    division: "Khulna",
    upazilas: [
      "Abhaynagar",
      "Bagherpara",
      "Chaugachha",
      "Jashore Sadar",
      "Jhikargachha",
      "Keshabpur",
      "Manirampur",
      "Sharsha",
    ],
  },
  {
    district: "Jhenaidah",
    division: "Khulna",
    upazilas: [
      "Harinakunda",
      "Jhenaidah Sadar",
      "Kaliganj",
      "Kotchandpur",
      "Maheshpur",
      "Shailkupa",
    ],
  },
  {
    district: "Khulna",
    division: "Khulna",
    upazilas: [
      "Batiaghata",
      "Dacope",
      "Daulatpur",
      "Dighalia",
      "Dumuria",
      "Khalishpur",
      "Khan Jahan Ali",
      "Koyra",
      "Paikgachha",
      "Phultala",
      "Rupsha",
      "Sonadanga",
      "Terokhada",
    ],
  },
  {
    district: "Kushtia",
    division: "Khulna",
    upazilas: [
      "Bheramara",
      "Daulatpur",
      "Khoksa",
      "Kumarkhali",
      "Kushtia Sadar",
      "Mirpur",
    ],
  },
  {
    district: "Magura",
    division: "Khulna",
    upazilas: ["Magura Sadar", "Mohammadpur", "Shalikha", "Sreepur"],
  },
  {
    district: "Meherpur",
    division: "Khulna",
    upazilas: ["Gangni", "Meherpur Sadar", "Mujibnagar"],
  },
  {
    district: "Narail",
    division: "Khulna",
    upazilas: ["Kalia", "Lohagara", "Narail Sadar"],
  },
  {
    district: "Satkhira",
    division: "Khulna",
    upazilas: [
      "Assasuni",
      "Debhata",
      "Kalaroa",
      "Kaliganj",
      "Satkhira Sadar",
      "Shyamnagar",
      "Tala",
    ],
  },
  // Barishal Division (6)
  {
    district: "Barguna",
    division: "Barishal",
    upazilas: [
      "Amtali",
      "Bamna",
      "Barguna Sadar",
      "Betagi",
      "Patharghata",
      "Taltali",
    ],
  },
  {
    district: "Barishal",
    division: "Barishal",
    upazilas: [
      "Agailjhara",
      "Babuganj",
      "Bakerganj",
      "Banaripara",
      "Barishal Sadar",
      "Gaurnadi",
      "Hizla",
      "Mehendiganj",
      "Muladi",
      "Wazirpur",
    ],
  },
  {
    district: "Bhola",
    division: "Barishal",
    upazilas: [
      "Bhola Sadar",
      "Burhanuddin",
      "Char Fasson",
      "Daulatkhan",
      "Lalmohan",
      "Manpura",
      "Tazumuddin",
    ],
  },
  {
    district: "Jhalokati",
    division: "Barishal",
    upazilas: ["Jhalokati Sadar", "Kathalia", "Nalchity", "Rajapur"],
  },
  {
    district: "Patuakhali",
    division: "Barishal",
    upazilas: [
      "Bauphal",
      "Dashmina",
      "Dumki",
      "Galachipa",
      "Kalapara",
      "Mirzaganj",
      "Patuakhali Sadar",
      "Rangabali",
    ],
  },
  {
    district: "Pirojpur",
    division: "Barishal",
    upazilas: [
      "Bhandaria",
      "Indurkani",
      "Kawkhali",
      "Mathbaria",
      "Nazirpur",
      "Nesarabad",
      "Pirojpur Sadar",
    ],
  },
  // Sylhet Division (4)
  {
    district: "Habiganj",
    division: "Sylhet",
    upazilas: [
      "Ajmiriganj",
      "Bahubal",
      "Baniachong",
      "Chunarughat",
      "Habiganj Sadar",
      "Lakhai",
      "Madhabpur",
      "Nabiganj",
      "Sayestaganj",
    ],
  },
  {
    district: "Moulvibazar",
    division: "Sylhet",
    upazilas: [
      "Barlekha",
      "Juri",
      "Kamalganj",
      "Kulaura",
      "Moulvibazar Sadar",
      "Rajnagar",
      "Sreemangal",
    ],
  },
  {
    district: "Sunamganj",
    division: "Sylhet",
    upazilas: [
      "Bishwamvarpur",
      "Chhatak",
      "Derai",
      "Dharamapasha",
      "Dowarabazar",
      "Jagannathpur",
      "Jamalganj",
      "Madhyanagar",
      "Shalla",
      "Sunamganj Sadar",
      "Tahirpur",
    ],
  },
  {
    district: "Sylhet",
    division: "Sylhet",
    upazilas: [
      "Balaganj",
      "Beanibazar",
      "Bishwanath",
      "Companiganj",
      "Dakshin Surma",
      "Fenchuganj",
      "Golapganj",
      "Gowainghat",
      "Jaintiapur",
      "Kanaighat",
      "Osmani Nagar",
      "Sylhet Sadar",
      "Zakiganj",
    ],
  },
  // Rangpur Division (8)
  {
    district: "Dinajpur",
    division: "Rangpur",
    upazilas: [
      "Birampur",
      "Birganj",
      "Biral",
      "Bochaganj",
      "Chirirbandar",
      "Dinajpur Sadar",
      "Fulbari",
      "Ghoraghat",
      "Hakimpur",
      "Kaharole",
      "Khansama",
      "Nawabganj",
      "Parbatipur",
    ],
  },
  {
    district: "Gaibandha",
    division: "Rangpur",
    upazilas: [
      "Fulchhari",
      "Gaibandha Sadar",
      "Gobindaganj",
      "Palashbari",
      "Sadullapur",
      "Saghata",
      "Sundarganj",
    ],
  },
  {
    district: "Kurigram",
    division: "Rangpur",
    upazilas: [
      "Bhurungamari",
      "Char Rajibpur",
      "Chilmari",
      "Kurigram Sadar",
      "Nageshwari",
      "Phulbari",
      "Rajarhat",
      "Raomari",
      "Ulipur",
    ],
  },
  {
    district: "Lalmonirhat",
    division: "Rangpur",
    upazilas: [
      "Aditmari",
      "Hatibandha",
      "Kaliganj",
      "Lalmonirhat Sadar",
      "Patgram",
    ],
  },
  {
    district: "Nilphamari",
    division: "Rangpur",
    upazilas: [
      "Dimla",
      "Domar",
      "Jaldhaka",
      "Kishoreganj",
      "Nilphamari Sadar",
      "Saidpur",
    ],
  },
  {
    district: "Panchagarh",
    division: "Rangpur",
    upazilas: ["Atwari", "Boda", "Debiganj", "Panchagarh Sadar", "Tetulia"],
  },
  {
    district: "Rangpur",
    division: "Rangpur",
    upazilas: [
      "Badarganj",
      "Gangachara",
      "Kaunia",
      "Mithapukur",
      "Pirgachha",
      "Pirganj",
      "Rangpur Sadar",
      "Taraganj",
    ],
  },
  {
    district: "Thakurgaon",
    division: "Rangpur",
    upazilas: [
      "Baliadangi",
      "Haripur",
      "Pirganj",
      "Ranisankail",
      "Thakurgaon Sadar",
    ],
  },
  // Mymensingh Division (4)
  {
    district: "Jamalpur",
    division: "Mymensingh",
    upazilas: [
      "Bakshiganj",
      "Dewanganj",
      "Islampur",
      "Jamalpur Sadar",
      "Madarganj",
      "Melandaha",
      "Sarishabari",
    ],
  },
  {
    district: "Mymensingh",
    division: "Mymensingh",
    upazilas: [
      "Bhaluka",
      "Dhobaura",
      "Fulbaria",
      "Gaffargaon",
      "Gauripur",
      "Haluaghat",
      "Ishwarganj",
      "Muktagachha",
      "Mymensingh Sadar",
      "Nandail",
      "Phulpur",
      "Tara Khanda",
      "Trishal",
    ],
  },
  {
    district: "Netrokona",
    division: "Mymensingh",
    upazilas: [
      "Atpara",
      "Barhatta",
      "Durgapur",
      "Kalmakanda",
      "Kendua",
      "Khaliajuri",
      "Madan",
      "Mohanganj",
      "Netrokona Sadar",
      "Purbadhala",
    ],
  },
  {
    district: "Sherpur",
    division: "Mymensingh",
    upazilas: [
      "Jhenaigati",
      "Nakla",
      "Nalitabari",
      "Sherpur Sadar",
      "Sreebardi",
    ],
  },
];

export const DISTRICT_NAMES: string[] = BANGLADESH_LOCATIONS.map(
  (item) => item.district,
).sort((a, b) => a.localeCompare(b));

export function getUpazilasByDistrict(district: string): string[] {
  const found = BANGLADESH_LOCATIONS.find(
    (item) => item.district.toLowerCase() === district.trim().toLowerCase(),
  );
  return found ? found.upazilas : [];
}

/* ============================================================================
 * 3. INITIAL FIXTURE DATA (CLEARLY ISOLATED & LABELLED)
 * ========================================================================== */
const BLOOD_GROUPS: BloodGroup[] = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];
const BLOOD_COMPONENTS: BloodComponent[] = [
  "Whole Blood",
  "PRBC",
  "Platelets",
  "FFP",
];
const URGENCY_LEVELS: UrgencyLevel[] = ["Normal", "Urgent", "Critical"];

const INITIAL_USERS: UserProfile[] = [
  {
    id: "usr-ind-1",
    name: "Tanvir Ahmed",
    email: "tanvir.ahmed@example.com",
    phone: "01711-234567",
    role: "individual",
    accountStatus: "Active",
    bloodGroup: "O+",
    bloodGroupVerified: true,
    district: "Dhaka",
    upazila: "Dhanmondi",
    isAvailableToDonate: true,
    availabilityUpdatedAt: "2026-11-28T09:15:00Z",
    onboardingCompleted: true,
  },
  {
    id: "usr-ind-2",
    name: "Nusrat Jahan",
    email: "nusrat.jahan@example.com",
    phone: "01819-345678",
    role: "individual",
    accountStatus: "Active",
    bloodGroup: "O+",
    bloodGroupVerified: true,
    district: "Dhaka",
    upazila: "Dhanmondi",
    isAvailableToDonate: true,
    availabilityUpdatedAt: "2026-11-27T14:00:00Z",
    onboardingCompleted: true,
  },
  {
    id: "usr-ind-3",
    name: "Mahmudul Hasan",
    email: "mahmudul.hasan@example.com",
    phone: "01912-456789",
    role: "individual",
    accountStatus: "Active",
    bloodGroup: "O+",
    bloodGroupVerified: true,
    district: "Dhaka",
    upazila: "Uttara",
    isAvailableToDonate: true,
    availabilityUpdatedAt: "2026-11-26T10:30:00Z",
    onboardingCompleted: true,
  },
  {
    id: "usr-ind-4",
    name: "Sadia Rahman",
    email: "sadia.rahman@example.com",
    phone: "01611-567890",
    role: "individual",
    accountStatus: "Active",
    bloodGroup: "O+",
    bloodGroupVerified: false,
    pendingBloodGroup: "O-",
    district: "Gazipur",
    upazila: "Tongi",
    isAvailableToDonate: true,
    availabilityUpdatedAt: "2026-11-25T16:45:00Z",
    onboardingCompleted: true,
  },
  {
    id: "usr-ind-5",
    name: "Ariful Islam",
    email: "ariful.islam@example.com",
    phone: "01511-678901",
    role: "individual",
    accountStatus: "Active",
    bloodGroup: "A+",
    bloodGroupVerified: true,
    pendingBloodGroup: "AB+",
    district: "Chattogram",
    upazila: "Panchlaish",
    isAvailableToDonate: true,
    availabilityUpdatedAt: "2026-11-24T11:20:00Z",
    onboardingCompleted: true,
  },
  {
    id: "usr-bbo-1",
    name: "Dr. Farhana Kabir",
    email: "farhana.kabir@bloodconnect.bd",
    phone: "01700-100001",
    role: "blood_bank_officer",
    accountStatus: "Active",
  },
  {
    id: "usr-lab-1",
    name: "Kamrul Ahsan",
    email: "kamrul.lab@bloodconnect.bd",
    phone: "01700-100002",
    role: "laboratory_staff",
    accountStatus: "Active",
  },
  {
    id: "usr-inv-1",
    name: "Sharmin Akter",
    email: "sharmin.inv@bloodconnect.bd",
    phone: "01700-100003",
    role: "inventory_officer",
    accountStatus: "Active",
  },
  {
    id: "usr-hosp-1",
    name: "Dr. Rezaul Karim",
    email: "rezaul@squarehospital.example.bd",
    phone: "01700-200001",
    role: "hospital_representative",
    accountStatus: "Active",
    hospitalId: "hosp-1",
    hospitalName: "Square Hospital Ltd.",
  },
  {
    id: "usr-admin-1",
    name: "Nayeem Chowdhury",
    email: "admin@bloodconnect.bd",
    phone: "01700-900001",
    role: "system_admin",
    accountStatus: "Active",
  },
];

const INITIAL_REQUESTS: BloodRequest[] = [
  {
    id: "req-101",
    referenceCode: "REQ-2026-1041",
    requesterId: "usr-ind-1",
    requesterName: "Tanvir Ahmed",
    requesterEmail: "tanvir.ahmed@example.com",
    requesterPhone: "01711-234567",
    patientName: "Rafiqul Islam",
    bloodGroup: "O+",
    component: "PRBC",
    quantity: 2,
    requiredDate: "2026-12-03",
    urgency: "Urgent",
    hospitalName: "Dhaka Medical College Hospital",
    hospitalAddress: "Secretariat Road, Shahbagh",
    district: "Dhaka",
    upazila: "Shahbagh",
    department: "Hematology Ward 3",
    reason:
      "Pre-operative transfusion support for scheduled orthopedic surgery.",
    supportingDocument: "dmch_requisition_slip_1041.pdf",
    status: "Matching in Progress",
    createdAt: "2026-11-29T08:30:00Z",
    updatedAt: "2026-11-29T10:15:00Z",
    batchCount: 1,
    history: [
      {
        id: "h-1",
        status: "Pending Review",
        note: "Blood request submitted by requester.",
        actor: "Tanvir Ahmed",
        timestamp: "2026-11-29T08:30:00Z",
      },
      {
        id: "h-2",
        status: "Approved",
        note: "Clinical requisition verified by Blood Bank Officer.",
        actor: "Dr. Farhana Kabir",
        timestamp: "2026-11-29T09:45:00Z",
      },
      {
        id: "h-3",
        status: "Matching in Progress",
        note: "Batch 1 donor invitations dispatched (2 donors).",
        actor: "Dr. Farhana Kabir",
        timestamp: "2026-11-29T10:15:00Z",
      },
    ],
  },
  {
    id: "req-102",
    referenceCode: "REQ-2026-1042",
    requesterId: "usr-ind-1",
    requesterName: "Tanvir Ahmed",
    requesterEmail: "tanvir.ahmed@example.com",
    requesterPhone: "01711-234567",
    patientName: "Momena Begum",
    bloodGroup: "A+",
    component: "Whole Blood",
    quantity: 1,
    requiredDate: "2026-12-05",
    urgency: "Normal",
    hospitalName: "Bangabandhu Sheikh Mujib Medical University",
    hospitalAddress: "Shahbagh Avenue",
    district: "Dhaka",
    upazila: "Dhanmondi",
    department: "Internal Medicine",
    reason: "Severe anemia management.",
    status: "Pending Review",
    createdAt: "2026-11-30T07:20:00Z",
    updatedAt: "2026-11-30T07:20:00Z",
    batchCount: 0,
    history: [
      {
        id: "h-21",
        status: "Pending Review",
        note: "Blood request submitted and awaiting officer review.",
        actor: "Tanvir Ahmed",
        timestamp: "2026-11-30T07:20:00Z",
      },
    ],
  },
  {
    id: "req-103",
    referenceCode: "REQ-2026-1039",
    requesterId: "usr-ind-5",
    requesterName: "Ariful Islam",
    requesterEmail: "ariful.islam@example.com",
    requesterPhone: "01511-678901",
    patientName: "Jashim Uddin",
    bloodGroup: "B+",
    component: "Platelets",
    quantity: 3,
    requiredDate: "2026-12-02",
    urgency: "Critical",
    hospitalName: "Chattogram Medical College Hospital",
    hospitalAddress: "KB Fazlul Kader Road",
    district: "Chattogram",
    upazila: "Panchlaish",
    department: "Oncology Unit",
    reason: "Thrombocytopenia post-chemotherapy.",
    status: "Pending Review",
    createdAt: "2026-11-28T15:10:00Z",
    updatedAt: "2026-11-28T15:10:00Z",
    batchCount: 0,
    history: [
      {
        id: "h-31",
        status: "Pending Review",
        note: "Submitted by requester.",
        actor: "Ariful Islam",
        timestamp: "2026-11-28T15:10:00Z",
      },
    ],
  },
];

const INITIAL_INVITATIONS: DonorInvitation[] = [
  {
    id: "inv-201",
    requestId: "req-101",
    requestReference: "REQ-2026-1041",
    donorId: "usr-ind-2",
    donorName: "Nusrat Jahan",
    donorEmail: "nusrat.jahan@example.com",
    donorPhone: "01819-345678",
    donorBloodGroup: "O+",
    donorDistrict: "Dhaka",
    donorUpazila: "Dhanmondi",
    matchRank: 1,
    batchNumber: 1,
    bloodGroup: "O+",
    component: "PRBC",
    quantity: 2,
    hospitalName: "Dhaka Medical College Hospital",
    location: "Shahbagh, Dhaka",
    requiredDate: "2026-12-03",
    responseDeadline: "2026-12-01T18:00:00Z",
    deliveryStatus: "Delivered",
    status: "Accepted",
    createdAt: "2026-11-29T10:15:00Z",
    respondedAt: "2026-11-29T11:05:00Z",
  },
  {
    id: "inv-202",
    requestId: "req-101",
    requestReference: "REQ-2026-1041",
    donorId: "usr-ind-3",
    donorName: "Mahmudul Hasan",
    donorEmail: "mahmudul.hasan@example.com",
    donorPhone: "01912-456789",
    donorBloodGroup: "O+",
    donorDistrict: "Dhaka",
    donorUpazila: "Uttara",
    matchRank: 2,
    batchNumber: 1,
    bloodGroup: "O+",
    component: "PRBC",
    quantity: 2,
    hospitalName: "Dhaka Medical College Hospital",
    location: "Shahbagh, Dhaka",
    requiredDate: "2026-12-03",
    responseDeadline: "2026-12-01T18:00:00Z",
    deliveryStatus: "Delivered",
    status: "Pending",
    createdAt: "2026-11-29T10:15:00Z",
  },
  {
    id: "inv-203",
    requestId: "req-100",
    requestReference: "REQ-2026-1035",
    donorId: "usr-ind-1",
    donorName: "Tanvir Ahmed",
    donorEmail: "tanvir.ahmed@example.com",
    donorPhone: "01711-234567",
    donorBloodGroup: "O+",
    donorDistrict: "Dhaka",
    donorUpazila: "Dhanmondi",
    matchRank: 1,
    batchNumber: 1,
    bloodGroup: "O+",
    component: "Whole Blood",
    quantity: 1,
    hospitalName: "National Institute of Cardiovascular Diseases",
    location: "Sher-e-Bangla Nagar, Dhaka",
    requiredDate: "2026-12-04",
    responseDeadline: "2026-12-02T12:00:00Z",
    deliveryStatus: "Delivered",
    status: "Pending",
    createdAt: "2026-11-30T08:00:00Z",
  },
];

const INITIAL_APPOINTMENTS: AppointmentRecord[] = [
  {
    id: "APT-2026-088",
    donorId: "usr-ind-2",
    donorName: "Nusrat Jahan",
    bloodGroup: "O+",
    invitationId: "inv-201",
    facilityName: "Central Blood Bank — Dhaka Facility",
    scheduledDate: "2026-12-02",
    timeSlot: "10:00 AM – 11:00 AM",
    status: "Confirmed",
  },
];

const INITIAL_DONATIONS: DonationRecord[] = [
  {
    id: "DON-2026-041",
    donorId: "usr-ind-1",
    donorName: "Tanvir Ahmed",
    bloodGroup: "O+",
    component: "Whole Blood",
    donationDate: "2026-08-14",
    facilityName: "Central Blood Bank — Dhaka Facility",
    volumeMl: 450,
    status: "Recorded",
  },
];

const INITIAL_LAB_RECORDS: LabRecord[] = [
  {
    id: "LAB-2026-301",
    unitCode: "UNIT-BD-8801",
    donorCode: "DNR-4012",
    bloodGroup: "O+",
    component: "PRBC",
    collectedAt: "2026-11-29T09:30:00Z",
    stage: "Processing",
    processingNotes: "Centrifugation and component separation logged.",
    resultsNotes: "Awaiting final serological validation sign-off.",
    updatedAt: "2026-11-30T08:40:00Z",
    history: [
      {
        stage: "Received",
        note: "Sample bag received from collection bay.",
        timestamp: "2026-11-29T09:45:00Z",
      },
      {
        stage: "Processing",
        note: "Routine grouping and screening workflow initiated.",
        timestamp: "2026-11-30T08:40:00Z",
      },
    ],
  },
  {
    id: "LAB-2026-302",
    unitCode: "UNIT-BD-8802",
    donorCode: "DNR-4019",
    bloodGroup: "A-",
    component: "Whole Blood",
    collectedAt: "2026-11-30T07:50:00Z",
    stage: "Received",
    processingNotes: "Logged at intake bench.",
    resultsNotes: "Pending laboratory processing.",
    updatedAt: "2026-11-30T08:00:00Z",
    history: [
      {
        stage: "Received",
        note: "Incoming donation sample accessioned.",
        timestamp: "2026-11-30T08:00:00Z",
      },
    ],
  },
  {
    id: "LAB-2026-299",
    unitCode: "UNIT-BD-8795",
    donorCode: "DNR-3988",
    bloodGroup: "B+",
    component: "FFP",
    collectedAt: "2026-11-27T11:00:00Z",
    stage: "Released",
    processingNotes: "Standard component preparation complete.",
    resultsNotes: "Cleared for inventory release.",
    updatedAt: "2026-11-28T15:20:00Z",
    history: [
      {
        stage: "Received",
        note: "Intake logged.",
        timestamp: "2026-11-27T11:15:00Z",
      },
      {
        stage: "Processing",
        note: "Screening in progress.",
        timestamp: "2026-11-28T09:00:00Z",
      },
      {
        stage: "Released",
        note: "Released to cold-chain stock.",
        timestamp: "2026-11-28T15:20:00Z",
      },
    ],
  },
  {
    id: "LAB-2026-298",
    unitCode: "UNIT-BD-8791",
    donorCode: "DNR-3974",
    bloodGroup: "AB+",
    component: "Platelets",
    collectedAt: "2026-11-26T14:00:00Z",
    stage: "Rejected",
    processingNotes: "Non-conforming sample integrity observed.",
    resultsNotes: "Rejected and quarantined per SOP.",
    updatedAt: "2026-11-27T10:10:00Z",
    history: [
      {
        stage: "Received",
        note: "Intake logged.",
        timestamp: "2026-11-26T14:20:00Z",
      },
      {
        stage: "Processing",
        note: "Verification check.",
        timestamp: "2026-11-27T09:00:00Z",
      },
      {
        stage: "Rejected",
        note: "Rejected from release.",
        timestamp: "2026-11-27T10:10:00Z",
      },
    ],
  },
];

const INITIAL_UNITS: BloodUnit[] = [
  {
    id: "u-1",
    unitCode: "UNIT-BD-8795",
    bloodGroup: "B+",
    component: "FFP",
    collectedDate: "2026-11-27",
    expiryDate: "2027-11-27",
    status: "Available",
    storageLocation: "Freezer F-02 / Shelf A",
    history: [
      {
        action: "Released from Lab",
        timestamp: "2026-11-28T15:20:00Z",
        actor: "Kamrul Ahsan",
      },
    ],
  },
  {
    id: "u-2",
    unitCode: "UNIT-BD-8780",
    bloodGroup: "O+",
    component: "PRBC",
    collectedDate: "2026-10-25",
    expiryDate: "2026-12-06",
    status: "Available",
    storageLocation: "Refrigerator R-01 / Rack 3",
    history: [
      {
        action: "Stored in Cold Room",
        timestamp: "2026-10-26T11:00:00Z",
        actor: "Sharmin Akter",
      },
    ],
  },
  {
    id: "u-3",
    unitCode: "UNIT-BD-8774",
    bloodGroup: "O-",
    component: "Whole Blood",
    collectedDate: "2026-11-20",
    expiryDate: "2026-12-25",
    status: "Reserved",
    storageLocation: "Refrigerator R-01 / Rack 1",
    history: [
      {
        action: "Reserved for REQ-2026-1038",
        timestamp: "2026-11-29T16:00:00Z",
        actor: "Sharmin Akter",
      },
    ],
  },
  {
    id: "u-4",
    unitCode: "UNIT-BD-8761",
    bloodGroup: "A+",
    component: "Platelets",
    collectedDate: "2026-11-26",
    expiryDate: "2026-12-01",
    status: "Available",
    storageLocation: "Agitator A-01 / Tray 2",
    history: [
      {
        action: "Released from Lab",
        timestamp: "2026-11-27T09:10:00Z",
        actor: "Kamrul Ahsan",
      },
    ],
  },
  {
    id: "u-5",
    unitCode: "UNIT-BD-8710",
    bloodGroup: "AB-",
    component: "Whole Blood",
    collectedDate: "2026-10-10",
    expiryDate: "2026-11-15",
    status: "Expired",
    storageLocation: "Quarantine Bin Q-01",
    history: [
      {
        action: "Marked Expired",
        timestamp: "2026-11-16T08:00:00Z",
        actor: "Sharmin Akter",
      },
    ],
  },
  {
    id: "u-6",
    unitCode: "UNIT-BD-8742",
    bloodGroup: "B-",
    component: "PRBC",
    collectedDate: "2026-11-18",
    expiryDate: "2026-12-23",
    status: "Dispatched",
    storageLocation: "Dispatched — Square Hospital",
    history: [
      {
        action: "Dispatched for HOSP-REQ-501",
        timestamp: "2026-11-28T13:30:00Z",
        actor: "Sharmin Akter",
      },
    ],
  },
  {
    id: "u-7",
    unitCode: "UNIT-BD-8755",
    bloodGroup: "A-",
    component: "FFP",
    collectedDate: "2026-11-22",
    expiryDate: "2027-11-22",
    status: "Damaged",
    storageLocation: "Quarantine Bin Q-02",
    history: [
      {
        action: "Bag seal damage noted",
        timestamp: "2026-11-24T12:15:00Z",
        actor: "Sharmin Akter",
      },
    ],
  },
];

const INITIAL_MOVEMENTS: InventoryMovement[] = [
  {
    id: "MOV-901",
    unitCode: "UNIT-BD-8795",
    bloodGroup: "B+",
    component: "FFP",
    type: "Intake",
    reference: "LAB-2026-299",
    timestamp: "2026-11-28T15:20:00Z",
    actor: "Kamrul Ahsan",
  },
  {
    id: "MOV-902",
    unitCode: "UNIT-BD-8742",
    bloodGroup: "B-",
    component: "PRBC",
    type: "Dispatch",
    reference: "HOSP-REQ-501",
    timestamp: "2026-11-28T13:30:00Z",
    actor: "Sharmin Akter",
  },
  {
    id: "MOV-903",
    unitCode: "UNIT-BD-8774",
    bloodGroup: "O-",
    component: "Whole Blood",
    type: "Reservation",
    reference: "REQ-2026-1038",
    timestamp: "2026-11-29T16:00:00Z",
    actor: "Sharmin Akter",
  },
];

const INITIAL_THRESHOLDS: StockThreshold[] = BLOOD_GROUPS.flatMap((bg) =>
  BLOOD_COMPONENTS.map((comp) => ({
    bloodGroup: bg,
    component: comp,
    minUnits: bg === "O-" || bg === "O+" ? 3 : 2,
  })),
);

const INITIAL_HOSPITALS: HospitalOrganization[] = [
  {
    id: "hosp-1",
    name: "Square Hospital Ltd.",
    registrationNo: "DGHS-HOSP-1104",
    district: "Dhaka",
    upazila: "Kalabagan",
    address: "18/F Bir Uttam Qazi Nuruzzaman Sarak, West Panthapath",
    contactPerson: "Dr. Rezaul Karim",
    contactPhone: "01700-200001",
    status: "Approved",
    submittedAt: "2026-10-12T10:00:00Z",
  },
  {
    id: "hosp-2",
    name: "Evercare Hospital Dhaka",
    registrationNo: "DGHS-HOSP-1189",
    district: "Dhaka",
    upazila: "Vatara",
    address: "Plot 81, Block E, Bashundhara R/A",
    contactPerson: "Dr. Samira Haque",
    contactPhone: "01700-200045",
    status: "Pending Approval",
    submittedAt: "2026-11-29T11:30:00Z",
  },
];

const INITIAL_REQUISITIONS: HospitalRequisition[] = [
  {
    id: "hreq-501",
    referenceCode: "HOSP-REQ-501",
    hospitalId: "hosp-1",
    hospitalName: "Square Hospital Ltd.",
    bloodGroup: "O+",
    component: "PRBC",
    quantityRequested: 4,
    quantityApproved: 4,
    quantityDispatched: 4,
    requiredDate: "2026-12-01",
    urgency: "Urgent",
    department: "Cardiac Surgery",
    notes: "Scheduled CABG cases requiring cross-matched units.",
    status: "Dispatched",
    createdAt: "2026-11-28T09:00:00Z",
    dispatchNote:
      "Dispatched via cold-box courier #CB-14 with temperature logger.",
    timeline: [
      {
        status: "Pending Review",
        note: "Requisition submitted by Square Hospital.",
        timestamp: "2026-11-28T09:00:00Z",
      },
      {
        status: "Approved",
        note: "Approved 4 units of O+ PRBC.",
        timestamp: "2026-11-28T11:15:00Z",
      },
      {
        status: "Dispatched",
        note: "Cold-box courier #CB-14 dispatched.",
        timestamp: "2026-11-29T14:00:00Z",
      },
    ],
  },
  {
    id: "hreq-502",
    referenceCode: "HOSP-REQ-502",
    hospitalId: "hosp-1",
    hospitalName: "Square Hospital Ltd.",
    bloodGroup: "A-",
    component: "Platelets",
    quantityRequested: 2,
    requiredDate: "2026-12-03",
    urgency: "Normal",
    department: "Hematology",
    notes: "Routine ward replenishment.",
    status: "Pending Review",
    createdAt: "2026-11-30T08:15:00Z",
    timeline: [
      {
        status: "Pending Review",
        note: "Submitted by Square Hospital Representative.",
        timestamp: "2026-11-30T08:15:00Z",
      },
    ],
  },
];

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    targetRole: "individual",
    userId: "usr-ind-1",
    title: "New Donor Matching Invitation",
    message:
      "Your O+ blood group matches request REQ-2026-1035 at National Institute of Cardiovascular Diseases.",
    read: false,
    createdAt: "2026-11-30T08:00:00Z",
    linkPath: "/app/invitations/inv-203",
  },
  {
    id: "notif-2",
    targetRole: "individual",
    userId: "usr-ind-1",
    title: "Request REQ-2026-1041 Matching in Progress",
    message:
      "Batch 1 donor invitations have been sent for patient Rafiqul Islam.",
    read: true,
    createdAt: "2026-11-29T10:15:00Z",
    linkPath: "/app/requests/req-101",
  },
  {
    id: "notif-3",
    targetRole: "blood_bank_officer",
    title: "New Blood Request Pending Review",
    message:
      "REQ-2026-1042 (A+ Whole Blood) submitted for Bangabandhu Sheikh Mujib Medical University.",
    read: false,
    createdAt: "2026-11-30T07:20:00Z",
    linkPath: "/bbo/requests/req-102",
  },
  {
    id: "notif-4",
    targetRole: "laboratory_staff",
    title: "Incoming Donation Sample Logged",
    message: "LAB-2026-302 (UNIT-BD-8802) received at accessioning bench.",
    read: false,
    createdAt: "2026-11-30T08:00:00Z",
    linkPath: "/lab/incoming",
  },
  {
    id: "notif-5",
    targetRole: "inventory_officer",
    title: "Approaching Expiry Alert",
    message: "UNIT-BD-8761 (A+ Platelets) expires on 01 Dec 2026.",
    read: false,
    createdAt: "2026-11-30T06:00:00Z",
    linkPath: "/inventory/units",
  },
  {
    id: "notif-6",
    targetRole: "hospital_representative",
    title: "Requisition HOSP-REQ-501 Dispatched",
    message: "4 units of O+ PRBC dispatched via cold-box courier #CB-14.",
    read: false,
    createdAt: "2026-11-29T14:00:00Z",
    linkPath: "/hospital/requisitions/hreq-501",
  },
  {
    id: "notif-7",
    targetRole: "system_admin",
    title: "Platform Audit Log Active",
    message:
      "All role access guards and Feature 1 matching parameters are active.",
    read: false,
    createdAt: "2026-11-30T07:00:00Z",
    linkPath: "/admin/audit",
  },
];

const INITIAL_AUDIT_LOGS: AuditLogItem[] = [
  {
    id: "AUD-1001",
    timestamp: "2026-11-29T10:15:00Z",
    actorName: "Dr. Farhana Kabir",
    actorRole: "blood_bank_officer",
    action: "INVITE_DONOR_BATCH",
    target: "REQ-2026-1041",
    details: "Dispatched Batch 1 (2 O+ donors) ranked by Upazila/District.",
  },
  {
    id: "AUD-1002",
    timestamp: "2026-11-29T11:05:00Z",
    actorName: "Nusrat Jahan",
    actorRole: "individual",
    action: "ACCEPT_INVITATION",
    target: "inv-201",
    details: "Donor accepted invitation for REQ-2026-1041.",
  },
  {
    id: "AUD-1003",
    timestamp: "2026-11-28T15:20:00Z",
    actorName: "Kamrul Ahsan",
    actorRole: "laboratory_staff",
    action: "LAB_RELEASE_SAMPLE",
    target: "LAB-2026-299",
    details: "Sample fixture state recorded as Released.",
  },
];

/* ============================================================================
 * 4. SHARED SERVICE LAYER & APPLICATION CONTEXT
 * ========================================================================== */
interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface AppContextValue {
  // Routing & Auth State
  path: string;
  navigate: (to: string) => void;
  currentUser: UserProfile | null;
  setPreviewUserById: (userId: string | null) => void;
  setPreviewAccountState: (state: AccountStatus | null) => void;
  previewAccountState: AccountStatus | null;

  // Domain Stores
  users: UserProfile[];
  requests: BloodRequest[];
  invitations: DonorInvitation[];
  appointments: AppointmentRecord[];
  donations: DonationRecord[];
  labRecords: LabRecord[];
  bloodUnits: BloodUnit[];
  movements: InventoryMovement[];
  thresholds: StockThreshold[];
  hospitals: HospitalOrganization[];
  requisitions: HospitalRequisition[];
  notifications: NotificationItem[];
  auditLogs: AuditLogItem[];
  settings: PlatformSettings;

  // Feature 1 Working Operations
  createBloodRequest: (
    input: Omit<
      BloodRequest,
      | "id"
      | "referenceCode"
      | "status"
      | "createdAt"
      | "updatedAt"
      | "batchCount"
      | "history"
    >,
  ) => Promise<BloodRequest>;
  updateBloodRequest: (
    id: string,
    updates: Partial<
      Pick<
        BloodRequest,
        | "quantity"
        | "requiredDate"
        | "urgency"
        | "reason"
        | "hospitalName"
        | "department"
      >
    >,
  ) => Promise<void>;
  cancelBloodRequest: (id: string) => Promise<void>;
  officerApproveRequest: (requestId: string) => Promise<void>;
  officerRejectRequest: (requestId: string, reason: string) => Promise<void>;
  officerCompleteRequest: (requestId: string) => Promise<void>;
  getEligibleDonorsForRequest: (request: BloodRequest) => {
    donor: UserProfile;
    rank: number;
    locationTier: "Same Upazila" | "Same District" | "Other District";
    alreadyInvited: boolean;
    invitation?: DonorInvitation;
  }[];
  inviteNextBatch: (requestId: string) => Promise<number>;
  respondToInvitation: (
    invitationId: string,
    decision: "Accepted" | "Declined",
  ) => Promise<void>;
  getAuthorizedContactForInvitation: (invitationId: string) => {
    donorName: string;
    donorPhone: string;
    requesterName: string;
    requesterPhone: string;
  } | null;
  toggleDonorAvailability: (
    userId: string,
    available: boolean,
  ) => Promise<void>;
  updateIndividualProfile: (
    userId: string,
    updates: Partial<UserProfile>,
  ) => Promise<void>;
  requestAccountDeactivation: (userId: string, reason: string) => Promise<void>;

  // Officer Verification Queues (Frontend State)
  resolveBloodGroupVerification: (
    userId: string,
    approve: boolean,
  ) => Promise<void>;
  resolveHospitalVerification: (
    hospitalId: string,
    approve: boolean,
  ) => Promise<void>;

  // Admin Operations
  createStaffAccount: (input: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
  }) => Promise<void>;
  updateStaffRoleOrStatus: (
    userId: string,
    updates: {
      role?: UserRole;
      accountStatus?: AccountStatus;
      deactivationRequested?: boolean;
    },
  ) => Promise<void>;
  updatePlatformSettings: (next: PlatformSettings) => Promise<void>;

  // Notifications & Toasts
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: UserRole, userId?: string) => void;
  addToast: (message: string, type?: "success" | "error" | "info") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
};

const ROLE_DEFAULT_HOME: Record<UserRole, string> = {
  individual: "/app",
  blood_bank_officer: "/bbo",
  laboratory_staff: "/lab",
  inventory_officer: "/inventory",
  hospital_representative: "/hospital",
  system_admin: "/admin",
};

const ROLE_LABELS: Record<UserRole, string> = {
  individual: "Individual (Donor & Requester)",
  blood_bank_officer: "Blood Bank Officer",
  laboratory_staff: "Laboratory Staff",
  inventory_officer: "Inventory Officer",
  hospital_representative: "Hospital Representative",
  system_admin: "System Administrator",
};

function formatDate(dateStr?: string): string {
  if (!dateStr) return "Not set";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(dateStr?: string): string {
  if (!dateStr) return "Not available";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* ============================================================================
 * 5. SHARED DESIGN-SYSTEM PRIMITIVES (RED & WHITE IDENTITY, ACCESSIBLE)
 * ========================================================================== */
type BadgeTone = "red" | "green" | "amber" | "slate" | "blue";

const Badge: React.FC<{
  tone?: BadgeTone;
  children: React.ReactNode;
}> = ({ tone = "slate", children }) => {
  const styles: Record<BadgeTone, string> = {
    red: "border-red-200 bg-red-50 text-[#B91C1C]",
    green: "border-emerald-200 bg-emerald-50 text-emerald-800",
    amber: "border-amber-200 bg-amber-50 text-amber-800",
    blue: "border-sky-200 bg-sky-50 text-sky-800",
    slate: "border-slate-200 bg-slate-100 text-slate-700",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${styles[tone]}`}
    >
      {children}
    </span>
  );
};

const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "danger" | "ghost";
    size?: "sm" | "md";
  }
> = ({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}) => {
  const base =
    "inline-flex items-center justify-center rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#B91C1C] focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50";
  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
  };
  const variants = {
    primary: "bg-[#B91C1C] text-white hover:bg-[#991B1B]",
    secondary:
      "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
    danger: "border border-red-300 bg-red-50 text-[#B91C1C] hover:bg-red-100",
    ghost: "text-slate-700 hover:bg-slate-100",
  };

  return (
    <button
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = "", onClick }) => (
  <div
    onClick={onClick}
    role={onClick ? "button" : undefined}
    tabIndex={onClick ? 0 : undefined}
    onKeyDown={
      onClick
        ? (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onClick();
            }
          }
        : undefined
    }
    className={`rounded-xl border border-slate-200 bg-white ${
      onClick ? "cursor-pointer transition-colors hover:border-slate-300" : ""
    } ${className}`}
  >
    {children}
  </div>
);

const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  backTo?: string;
  backLabel?: string;
}> = ({ title, subtitle, actions, backTo, backLabel }) => {
  const { navigate } = useApp();
  return (
    <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
      <div>
        {backTo && (
          <button
            type="button"
            onClick={() => navigate(backTo)}
            className="mb-1.5 inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#B91C1C] focus:outline-none focus:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backLabel || "Back"}
          </button>
        )}
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      )}
    </div>
  );
};

const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center">
    <Info className="h-8 w-8 text-slate-400" />
    <h3 className="mt-3 text-sm font-semibold text-slate-900">{title}</h3>
    <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-600">
      {description}
    </p>
    {actionLabel && onAction && (
      <Button className="mt-4" size="sm" onClick={onAction}>
        {actionLabel}
      </Button>
    )}
  </div>
);

const PendingBackendBanner: React.FC<{
  featureLabel: string;
  detail: string;
}> = ({ featureLabel, detail }) => (
  <div
    role="status"
    className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
  >
    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
    <div>
      <p className="font-semibold text-amber-900">
        {featureLabel} — Awaiting Backend Integration
      </p>
      <p className="mt-0.5 leading-relaxed text-amber-800">{detail}</p>
    </div>
  </div>
);

const ModalDialog: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, onClose, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 id="modal-title" className="text-base font-bold text-slate-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 6. CASCADING SEARCHABLE BANGLADESH LOCATION SELECT (64 DISTRICTS)
 * ========================================================================== */
const LocationSelect: React.FC<{
  district: string;
  upazila: string;
  onDistrictChange: (d: string) => void;
  onUpazilaChange: (u: string) => void;
  districtError?: string;
  upazilaError?: string;
  disabled?: boolean;
}> = ({
  district,
  upazila,
  onDistrictChange,
  onUpazilaChange,
  districtError,
  upazilaError,
  disabled = false,
}) => {
  const [districtFilter, setDistrictFilter] = useState("");

  const filteredDistricts = useMemo(() => {
    const q = districtFilter.trim().toLowerCase();
    if (!q) return DISTRICT_NAMES;
    return DISTRICT_NAMES.filter((d) => d.toLowerCase().includes(q));
  }, [districtFilter]);

  const upazilas = useMemo(() => getUpazilasByDistrict(district), [district]);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-700">
          District (All 64 Districts) <span className="text-[#B91C1C]">*</span>
        </label>
        <input
          type="text"
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          disabled={disabled}
          placeholder="Search district..."
          aria-label="Search Bangladesh district"
          className="mb-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:border-[#B91C1C] focus:bg-white focus:outline-none"
        />
        <select
          value={district}
          disabled={disabled}
          onChange={(e) => {
            onDistrictChange(e.target.value);
            onUpazilaChange("");
          }}
          aria-label="Select District"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none"
        >
          <option value="">Select District ({filteredDistricts.length})</option>
          {filteredDistricts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        {districtError && (
          <p className="mt-1 text-xs text-[#B91C1C]" role="alert">
            {districtError}
          </p>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-700">
          Upazila / Area <span className="text-[#B91C1C]">*</span>
        </label>
        <div className="pt-[31px]">
          <select
            value={upazila}
            disabled={disabled || !district}
            onChange={(e) => onUpazilaChange(e.target.value)}
            aria-label="Select Upazila or Area"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">
              {district
                ? `Select Upazila / Area (${upazilas.length})`
                : "Select district first"}
            </option>
            {upazilas.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
        {upazilaError && (
          <p className="mt-1 text-xs text-[#B91C1C]" role="alert">
            {upazilaError}
          </p>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 7. PUBLIC, SIGN-IN, ACCOUNT-STATE & 403 ACCESS DENIED PAGES
 * ========================================================================== */
const PublicLandingPage: React.FC = () => {
  const { navigate, currentUser } = useApp();
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#B91C1C] text-white">
              <Droplet className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                Blood Connect
              </span>
              <span className="ml-2 hidden rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline">
                Bangladesh Blood Bank Operations
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate("/hospital/register")}
            >
              Hospital Registration
            </Button>
            {currentUser ? (
              <Button
                size="sm"
                onClick={() => navigate(ROLE_DEFAULT_HOME[currentUser.role])}
              >
                Open Workspace
              </Button>
            ) : (
              <Button size="sm" onClick={() => navigate("/signin")}>
                Sign In
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <Badge tone="red">
              Single Operating Blood Bank Facility • Release 1
            </Badge>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Coordinated Blood Request, Donor Matching, and Blood Bank
              Operations
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Blood Connect connects patients, voluntary donors, blood bank
              officers, laboratory personnel, inventory teams, and registered
              hospitals across all 64 districts of Bangladesh through a
              structured, privacy-protected workflow.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button onClick={() => navigate("/signin")}>
                Register as Individual
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate("/hospital/register")}
              >
                Register a Partner Hospital
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900">
                Operational Scope & Safeguards
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                  <span>
                    <strong>Verified Blood Requests:</strong> Officer-reviewed
                    requests with duplicate detection across patient, blood
                    group, hospital, and date.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                  <span>
                    <strong>Privacy-Protected Donor Matching:</strong> Exact
                    blood-group matching ranked by Upazila and District;
                    contacts remain hidden until acceptance.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                  <span>
                    <strong>
                      Hospital Requisition & Cold-Chain Oversight:
                    </strong>{" "}
                    Structured hospital registration, requisition lifecycle
                    tracking, and inventory threshold monitoring.
                  </span>
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

const SignInPage: React.FC = () => {
  const { navigate, currentUser } = useApp();
  const [oauthLoading, setOauthLoading] = useState(false);
  const [oauthError, setOauthError] = useState("");

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-4 sm:px-8">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-2.5"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#B91C1C] text-white">
            <Droplet className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Blood Connect
          </span>
        </button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate("/hospital/register")}
        >
          <Building2 className="mr-2 h-4 w-4" /> Hospital Registration
        </Button>
      </header>

      <main className="flex min-h-[calc(100vh-73px)] items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#B91C1C] text-white shadow-sm">
              <Droplet className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              Sign in as an Individual
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Access blood requests and donor services with one secure account.
            </p>
          </div>

          <Card className="space-y-5 p-6 sm:p-7">
            <div className="text-center">
              <h2 className="text-base font-semibold text-slate-900">
                Welcome to Blood Connect
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                New here? Your individual account will be created when you
                continue with Google. Returning users can sign in with the same
                Google account.
              </p>
            </div>

            <button
              type="button"
              disabled={oauthLoading}
              onClick={async () => {
                setOauthError("");
                setOauthLoading(true);
                const { error } = await supabase.auth.signInWithOAuth({
                  provider: "google",
                  options: {
                    redirectTo: `${window.location.origin}/`,
                    queryParams: { prompt: "select_account" },
                  },
                });
                if (error) {
                  setOauthError(error.message);
                  setOauthLoading(false);
                }
              }}
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-3.5 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:border-[#B91C1C] hover:bg-red-50/40 focus:outline-none focus:ring-2 focus:ring-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.63 5.92c4.45-4.1 7.14-10.14 7.14-17.57Z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.9-5.88l-7.63-5.92c-2.12 1.42-4.84 2.26-8.27 2.26-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
                />
              </svg>
              {oauthLoading ? "Connecting to Google…" : "Continue with Google"}
            </button>

            {oauthError && (
              <div
                role="alert"
                className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-800"
              >
                Google sign-in could not start: {oauthError}
              </div>
            )}

            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="h-px flex-1 bg-slate-200" />
              <span>SECURE GOOGLE AUTHENTICATION</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>
            <p className="text-center text-xs leading-relaxed text-slate-500">
              Google verifies your identity. You do not need to create a
              separate Blood Connect password. New individual users will
              complete their profile after signing in.
            </p>
            {currentUser && (
              <Button
                className="w-full"
                onClick={() => navigate(ROLE_DEFAULT_HOME[currentUser.role])}
              >
                Open my workspace <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </Card>

          <p className="mt-5 text-center text-xs text-slate-500">
            Staff accounts are created by the System Administrator. Hospital
            organizations must use the separate Hospital Registration process.
          </p>
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Return to Home
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

const IndividualRegistrationView: React.FC = () => {
  const { navigate } = useApp();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | "">("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [donorInterest, setDonorInterest] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
      <PageHeader
        title="Create an Individual Account"
        subtitle="Complete your individual profile after signing in with Google. One account can be used for both blood requests and donor participation."
        backTo="/signin"
        backLabel="Sign In"
      />
      <Card className="space-y-5 p-6">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
          Your Google account is authenticated. Complete this individual profile
          to start using Blood Connect. Your account role is assigned by the
          system, not selected from a role list.
        </div>
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setProfileError("");
            setSavingProfile(true);
            try {
              const { data: authData, error: authError } =
                await supabase.auth.getUser();
              if (authError || !authData.user) {
                throw new Error(
                  "Your Google session was not found. Please sign in again.",
                );
              }
              const { error: updateError } = await supabase
                .from("profiles")
                .update({
                  full_name: name.trim(),
                  phone: phone.trim(),
                  blood_group: bloodGroup || null,
                  district,
                  upazila: upazila || null,
                  interested_to_donate: donorInterest,
                  onboarding_completed: true,
                })
                .eq("id", authData.user.id);
              if (updateError) throw updateError;
              window.location.assign("/app");
            } catch (error) {
              setProfileError(
                error instanceof Error
                  ? error.message
                  : "Your profile could not be saved. Please try again.",
              );
            } finally {
              setSavingProfile(false);
            }
          }}
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Full Name <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              placeholder="Enter your full name"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#B91C1C] focus:outline-none focus:ring-1 focus:ring-[#B91C1C]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Contact Number <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              required
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              autoComplete="tel"
              placeholder="+8801XXXXXXXXX"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#B91C1C] focus:outline-none focus:ring-1 focus:ring-[#B91C1C]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Blood Group <span className="text-slate-400">(Optional)</span>
            </label>
            <select
              value={bloodGroup}
              onChange={(event) =>
                setBloodGroup(event.target.value as BloodGroup | "")
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B91C1C] focus:outline-none"
            >
              <option value="">Select blood group</option>
              {(
                [
                  "A+",
                  "A-",
                  "B+",
                  "B-",
                  "AB+",
                  "AB-",
                  "O+",
                  "O-",
                ] as BloodGroup[]
              ).map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-500">
              Any submitted blood group may require verification before being
              treated as verified.
            </p>
          </div>
          <LocationSelect
            district={district}
            upazila={upazila}
            onDistrictChange={setDistrict}
            onUpazilaChange={setUpazila}
          />
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3">
            <input
              type="checkbox"
              checked={donorInterest}
              onChange={(event) => setDonorInterest(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#B91C1C]"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-800">
                I am interested in donating blood
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                You can also submit blood requests using this same individual
                account. Donor availability can be managed later from your
                profile.
              </span>
            </span>
          </label>
          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/signin")}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingProfile}>
              {savingProfile
                ? "Saving profile…"
                : "Complete Individual Registration"}
            </Button>
          </div>
        </form>
        {profileError && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs leading-relaxed text-red-800"
          >
            {profileError}
          </div>
        )}
      </Card>
    </div>
  );
};

const AccountStatusPage: React.FC<{
  status: Exclude<AccountStatus, "Active">;
  reason?: string;
}> = ({ status, reason }) => {
  const { navigate } = useApp();

  const meta = {
    "Pending Approval": {
      tone: "amber" as BadgeTone,
      title: "Account Pending Administrative Approval",
      desc: "Your account profile or organization registration has been submitted and is currently awaiting verification by Blood Connect administrators.",
    },
    Rejected: {
      tone: "red" as BadgeTone,
      title: "Account Application Rejected",
      desc:
        reason ||
        "Your account registration did not meet verification requirements. Contact the Blood Bank desk for clarification.",
    },
    Deactivated: {
      tone: "slate" as BadgeTone,
      title: "Account Deactivated",
      desc: "This account has been deactivated. Portal actions and donor matching are disabled.",
    },
  }[status];

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-lg p-6 text-center sm:p-8">
        <Badge tone={meta.tone}>{status}</Badge>
        <h1 className="mt-3 text-xl font-bold text-slate-900">{meta.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {meta.desc}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="secondary" onClick={() => navigate("/")}>
            Return to Landing Page
          </Button>
          <Button onClick={() => navigate("/signin")}>Sign-In Screen</Button>
        </div>
      </Card>
    </div>
  );
};

const Forbidden403Page: React.FC = () => {
  const { navigate, currentUser } = useApp();
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card className="w-full max-w-md p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#B91C1C]">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <p className="mt-3 font-mono text-xs font-bold uppercase text-[#B91C1C]">
          Error 403 — Access Denied
        </p>
        <h1 className="mt-1 text-xl font-bold text-slate-900">
          Unauthorized Route Access
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Your current authenticated role does not have permission to view this
          section.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Button
            onClick={() =>
              navigate(
                currentUser ? ROLE_DEFAULT_HOME[currentUser.role] : "/signin",
              )
            }
          >
            Go to Permitted Workspace
          </Button>
        </div>
      </Card>
    </div>
  );
};

/* ============================================================================
 * 8. ROLE-BASED APP SHELL (NO VISIBLE ROLE SWITCHER INSIDE APPLICATION UI)
 * ========================================================================== */
interface NavLinkItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

const ROLE_NAVIGATION: Record<UserRole, NavLinkItem[]> = {
  individual: [
    { label: "Dashboard", path: "/app", icon: <Home className="h-4 w-4" /> },
    {
      label: "My Blood Requests",
      path: "/app/requests",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      label: "Donor Invitations",
      path: "/app/invitations",
      icon: <HeartHandshake className="h-4 w-4" />,
    },
    {
      label: "My Appointments",
      path: "/app/appointments",
      icon: <Calendar className="h-4 w-4" />,
    },
    {
      label: "Donation History",
      path: "/app/donations",
      icon: <History className="h-4 w-4" />,
    },
    {
      label: "Notifications",
      path: "/app/notifications",
      icon: <Bell className="h-4 w-4" />,
    },
    {
      label: "Profile & Verification",
      path: "/app/profile",
      icon: <User className="h-4 w-4" />,
    },
    {
      label: "Account Settings",
      path: "/app/settings",
      icon: <Settings className="h-4 w-4" />,
    },
  ],
  blood_bank_officer: [
    { label: "Dashboard", path: "/bbo", icon: <Home className="h-4 w-4" /> },
    {
      label: "Blood Request Queue",
      path: "/bbo/requests",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      label: "Matching & Invitations",
      path: "/bbo/matching",
      icon: <HeartHandshake className="h-4 w-4" />,
    },
    {
      label: "Appointments",
      path: "/bbo/appointments",
      icon: <Calendar className="h-4 w-4" />,
    },
    {
      label: "Blood-Group Verification",
      path: "/bbo/verifications",
      icon: <ShieldCheck className="h-4 w-4" />,
    },
    {
      label: "Hospital Verification",
      path: "/bbo/hospitals",
      icon: <Building2 className="h-4 w-4" />,
    },
    {
      label: "Hospital Requisitions",
      path: "/bbo/requisitions",
      icon: <Truck className="h-4 w-4" />,
    },
    {
      label: "Reports",
      path: "/bbo/reports",
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      label: "Notifications",
      path: "/bbo/notifications",
      icon: <Bell className="h-4 w-4" />,
    },
  ],
  laboratory_staff: [
    {
      label: "Lab Dashboard",
      path: "/lab",
      icon: <Home className="h-4 w-4" />,
    },
    {
      label: "Lab Records",
      path: "/lab/records",
      icon: <FlaskConical className="h-4 w-4" />,
    },
    {
      label: "Incoming Donations",
      path: "/lab/incoming",
      icon: <Droplet className="h-4 w-4" />,
    },
    {
      label: "Reports",
      path: "/lab/reports",
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      label: "Notifications",
      path: "/lab/notifications",
      icon: <Bell className="h-4 w-4" />,
    },
  ],
  inventory_officer: [
    {
      label: "Inventory Dashboard",
      path: "/inventory",
      icon: <Home className="h-4 w-4" />,
    },
    {
      label: "Stock Overview (8×4)",
      path: "/inventory/overview",
      icon: <Layers className="h-4 w-4" />,
    },
    {
      label: "Blood Unit List",
      path: "/inventory/units",
      icon: <Package className="h-4 w-4" />,
    },
    {
      label: "Inventory Movements",
      path: "/inventory/movements",
      icon: <Activity className="h-4 w-4" />,
    },
    {
      label: "Stock Thresholds",
      path: "/inventory/thresholds",
      icon: <Sliders className="h-4 w-4" />,
    },
    {
      label: "Reports",
      path: "/inventory/reports",
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      label: "Notifications",
      path: "/inventory/notifications",
      icon: <Bell className="h-4 w-4" />,
    },
  ],
  hospital_representative: [
    {
      label: "Hospital Dashboard",
      path: "/hospital",
      icon: <Home className="h-4 w-4" />,
    },
    {
      label: "Requisition List",
      path: "/hospital/requisitions",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      label: "New Requisition",
      path: "/hospital/requisitions/new",
      icon: <Plus className="h-4 w-4" />,
    },
    {
      label: "Fulfilment & Receipt",
      path: "/hospital/fulfilment",
      icon: <Truck className="h-4 w-4" />,
    },
    {
      label: "Reports",
      path: "/hospital/reports",
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      label: "Notifications",
      path: "/hospital/notifications",
      icon: <Bell className="h-4 w-4" />,
    },
  ],
  system_admin: [
    {
      label: "Admin Dashboard",
      path: "/admin",
      icon: <Home className="h-4 w-4" />,
    },
    {
      label: "Staff Management",
      path: "/admin/staff",
      icon: <Users className="h-4 w-4" />,
    },
    {
      label: "Platform Settings",
      path: "/admin/settings",
      icon: <Settings className="h-4 w-4" />,
    },
    {
      label: "Deactivation Requests",
      path: "/admin/deactivations",
      icon: <UserCheck className="h-4 w-4" />,
    },
    {
      label: "Audit Log",
      path: "/admin/audit",
      icon: <Database className="h-4 w-4" />,
    },
    {
      label: "Reports",
      path: "/admin/reports",
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      label: "Notifications",
      path: "/admin/notifications",
      icon: <Bell className="h-4 w-4" />,
    },
  ],
};

const ROLE_NOTIFICATION_PATH: Record<UserRole, string> = {
  individual: "/app/notifications",
  blood_bank_officer: "/bbo/notifications",
  laboratory_staff: "/lab/notifications",
  inventory_officer: "/inventory/notifications",
  hospital_representative: "/hospital/notifications",
  system_admin: "/admin/notifications",
};

const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, path, navigate, notifications, markNotificationRead } =
    useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  if (!currentUser) return <>{children}</>;

  const navItems = ROLE_NAVIGATION[currentUser.role] || [];
  const roleNotifications = notifications.filter(
    (n) =>
      n.targetRole === currentUser.role &&
      (!n.userId || n.userId === currentUser.id),
  );
  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  const isNavActive = (itemPath: string) => {
    if (
      itemPath === "/app" ||
      itemPath === "/bbo" ||
      itemPath === "/lab" ||
      itemPath === "/inventory" ||
      itemPath === "/hospital" ||
      itemPath === "/admin"
    ) {
      return path === itemPath;
    }
    return path === itemPath || path.startsWith(`${itemPath}/`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="flex h-15 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              aria-label="Toggle navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate(ROLE_DEFAULT_HOME[currentUser.role])}
              className="flex items-center gap-2.5 text-left focus:outline-none"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B91C1C] text-white">
                <Droplet className="h-4 w-4" />
              </div>
              <div>
                <span className="text-base font-bold tracking-tight text-slate-900">
                  Blood Connect
                </span>
                <span className="hidden text-xs text-slate-500 sm:block">
                  {ROLE_LABELS[currentUser.role]}
                </span>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen(!bellOpen)}
                aria-label="Notifications"
                className="relative rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B91C1C] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-900">
                      Notifications ({unreadCount} unread)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setBellOpen(false);
                        navigate(ROLE_NOTIFICATION_PATH[currentUser.role]);
                      }}
                      className="text-xs font-semibold text-[#B91C1C] hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto">
                    {roleNotifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">
                        No notifications
                      </p>
                    ) : (
                      roleNotifications.slice(0, 4).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setBellOpen(false);
                            if (n.linkPath) navigate(n.linkPath);
                          }}
                          className={`block w-full py-2.5 text-left text-xs hover:bg-slate-50 ${
                            n.read
                              ? "text-slate-600"
                              : "font-semibold text-slate-900"
                          }`}
                        >
                          <p>{n.title}</p>
                          <p className="mt-0.5 line-clamp-2 font-normal text-slate-500">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Authenticated Account Info */}
            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-900">
                  {currentUser.name}
                </p>
                <p className="text-[11px] text-slate-500">
                  {currentUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const { error } = await supabase.auth.signOut();
                  if (error) {
                    console.error("Sign out failed:", error.message);
                    return;
                  }
                  navigate("/signin");
                }}
                title="Sign out"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-[#B91C1C]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
          <nav aria-label="Role Navigation" className="space-y-1 p-4">
            {navItems.map((item) => {
              const active = isNavActive(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#B91C1C] ${
                    active
                      ? "bg-red-50 font-semibold text-[#B91C1C]"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="relative z-10 w-64 bg-white p-4">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm font-bold text-slate-900">
                  {ROLE_LABELS[currentUser.role]}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded p-1 text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const active = isNavActive(item.path);
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setMobileNavOpen(false);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium ${
                        active
                          ? "bg-red-50 font-semibold text-[#B91C1C]"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
};

/* ============================================================================
 * 9. SHARED NOTIFICATIONS PAGE FOR ALL ROLES
 * ========================================================================== */
const RoleNotificationsPage: React.FC<{ role: UserRole }> = ({ role }) => {
  const {
    currentUser,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    navigate,
  } = useApp();

  const items = useMemo(
    () =>
      notifications
        .filter(
          (n) =>
            n.targetRole === role &&
            (!n.userId || n.userId === currentUser?.id),
        )
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [notifications, role, currentUser],
  );

  const unread = items.filter((i) => !i.read).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle="In-app operational alerts and status updates."
        actions={
          <Button
            variant="secondary"
            size="sm"
            disabled={unread === 0}
            onClick={() => markAllNotificationsRead(role, currentUser?.id)}
          >
            Mark All Read ({unread})
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="There are no activity notifications for this role yet."
        />
      ) : (
        <Card className="divide-y divide-slate-100">
          {items.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center ${
                n.read ? "bg-white" : "bg-red-50/30"
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {n.title}
                  </p>
                  {!n.read && <Badge tone="red">Unread</Badge>}
                </div>
                <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {formatDateTime(n.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!n.read && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => markNotificationRead(n.id)}
                  >
                    Mark Read
                  </Button>
                )}
                {n.linkPath && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      markNotificationRead(n.id);
                      navigate(n.linkPath!);
                    }}
                  >
                    Open
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
};

/* ============================================================================
 * 10. INDIVIDUAL PORTAL PAGES (/app/*)
 * ========================================================================== */
const IndividualPortal: React.FC = () => {
  const {
    path,
    navigate,
    currentUser,
    requests,
    invitations,
    appointments,
    donations,
    toggleDonorAvailability,
    addToast,
  } = useApp();

  if (!currentUser) return null;

  const myRequests = requests.filter((r) => r.requesterId === currentUser.id);
  const activeRequests = myRequests.filter(
    (r) => !["Completed", "Rejected", "Cancelled"].includes(r.status),
  );
  const myInvitations = invitations.filter((i) => i.donorId === currentUser.id);
  const openInvitations = myInvitations.filter((i) => i.status === "Pending");
  const myAppointments = appointments.filter(
    (a) => a.donorId === currentUser.id,
  );
  const myDonations = donations.filter((d) => d.donorId === currentUser.id);

  // Route: /app/onboarding
  if (path === "/app/onboarding") {
    return <IndividualOnboardingView />;
  }

  // Route: /app/profile
  if (path === "/app/profile") {
    return <IndividualProfileView />;
  }

  // Route: /app/settings
  if (path === "/app/settings") {
    return <IndividualAccountSettingsView />;
  }

  // Route: /app/requests/new
  if (path === "/app/requests/new") {
    return <NewBloodRequestView />;
  }

  // Route: /app/requests/:id
  const reqMatch = path.match(/^\/app\/requests\/([^/]+)$/);
  if (reqMatch && reqMatch[1] !== "new") {
    return (
      <IndividualRequestDetailView
        requestId={decodeURIComponent(reqMatch[1])}
      />
    );
  }

  // Route: /app/requests
  if (path === "/app/requests") {
    return <IndividualRequestsListView />;
  }

  // Route: /app/invitations/:id
  const invMatch = path.match(/^\/app\/invitations\/([^/]+)$/);
  if (invMatch) {
    return (
      <IndividualInvitationDetailView
        invitationId={decodeURIComponent(invMatch[1])}
      />
    );
  }

  // Route: /app/invitations
  if (path === "/app/invitations") {
    return <IndividualInvitationsListView />;
  }

  // Route: /app/appointments/book/:invitationId
  const aptBookMatch = path.match(/^\/app\/appointments\/book\/([^/]+)$/);
  if (aptBookMatch) {
    return (
      <IndividualAppointmentBookingView
        invitationId={decodeURIComponent(aptBookMatch[1])}
      />
    );
  }

  // Route: /app/appointments/:id
  const aptDetailMatch = path.match(/^\/app\/appointments\/([^/]+)$/);
  if (aptDetailMatch && aptDetailMatch[1] !== "book") {
    return (
      <IndividualAppointmentDetailView
        appointmentId={decodeURIComponent(aptDetailMatch[1])}
      />
    );
  }

  // Route: /app/appointments
  if (path === "/app/appointments") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My Appointments"
          subtitle="Scheduled donation appointments linked to your donor profile."
        />
        <PendingBackendBanner
          featureLabel="Feature 2 — Appointment Booking & Management"
          detail="Online appointment scheduling, rescheduling, and cancellation requests are awaiting Feature 2 backend integration. Genuine existing appointment records are shown below."
        />
        {myAppointments.length === 0 ? (
          <EmptyState
            title="No scheduled appointments"
            description="You have no active donation appointments on file. Accept a compatible donor invitation first."
            actionLabel="View Donor Invitations"
            onAction={() => navigate("/app/invitations")}
          />
        ) : (
          <div className="space-y-3">
            {myAppointments.map((apt) => (
              <Card key={apt.id} className="p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-700">
                        {apt.id}
                      </span>
                      <Badge tone="green">{apt.status}</Badge>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {apt.facilityName}
                    </p>
                    <p className="text-xs text-slate-600">
                      {formatDate(apt.scheduledDate)} • {apt.timeSlot}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/app/appointments/${apt.id}`)}
                  >
                    View Details
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Route: /app/donations
  if (path === "/app/donations") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Donation History"
          subtitle="Verified blood donations recorded under your account."
        />
        <PendingBackendBanner
          featureLabel="Feature 2 — Donation Recording"
          detail="Automated donation recording and digital certificates will be enabled when Feature 2 backend services are integrated."
        />
        {myDonations.length === 0 ? (
          <EmptyState
            title="No donation records found"
            description="No completed donation records exist for your account."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Donation ID</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Facility</th>
                    <th className="px-4 py-3">Blood & Component</th>
                    <th className="px-4 py-3">Volume</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myDonations.map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        {d.id}
                      </td>
                      <td className="px-4 py-3">
                        {formatDate(d.donationDate)}
                      </td>
                      <td className="px-4 py-3">{d.facilityName}</td>
                      <td className="px-4 py-3">
                        <Badge tone="red">
                          {d.bloodGroup} • {d.component}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">{d.volumeMl} mL</td>
                      <td className="px-4 py-3">
                        <Badge tone="green">{d.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    );
  }

  // Route: /app/notifications
  if (path === "/app/notifications") {
    return <RoleNotificationsPage role="individual" />;
  }

  // Default Route: /app (Individual Dashboard)
  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${currentUser.name}`}
        subtitle="Manage blood requests, donor matching invitations, and your donor availability."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate("/app/onboarding")}
            >
              Onboarding Details
            </Button>
            <Button size="sm" onClick={() => navigate("/app/requests/new")}>
              <Plus className="mr-1.5 h-4 w-4" />
              New Blood Request
            </Button>
          </>
        }
      />

      {/* Donor Availability Control */}
      <Card className="p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Donor Matching Availability
              </h2>
              <Badge tone={currentUser.isAvailableToDonate ? "green" : "slate"}>
                {currentUser.isAvailableToDonate ? "Available" : "Unavailable"}
              </Badge>
              {currentUser.bloodGroup && (
                <Badge tone="red">
                  {currentUser.bloodGroup}{" "}
                  {currentUser.bloodGroupVerified
                    ? "(Verified)"
                    : "(Unverified)"}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Location:{" "}
              {[currentUser.upazila, currentUser.district]
                .filter(Boolean)
                .join(", ") || "Not set"}
              {currentUser.availabilityUpdatedAt &&
                ` • Last updated: ${formatDateTime(currentUser.availabilityUpdatedAt)}`}
            </p>
          </div>
          <Button
            variant={currentUser.isAvailableToDonate ? "secondary" : "primary"}
            size="sm"
            onClick={async () => {
              await toggleDonorAvailability(
                currentUser.id,
                !currentUser.isAvailableToDonate,
              );
              addToast("Donor availability updated.", "success");
            }}
          >
            {currentUser.isAvailableToDonate
              ? "Set Unavailable"
              : "Set Available"}
          </Button>
        </div>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4" onClick={() => navigate("/app/requests")}>
          <p className="text-xs font-medium text-slate-500">Active Requests</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {activeRequests.length}
          </p>
          <p className="mt-1 text-xs text-[#B91C1C]">View My Requests →</p>
        </Card>

        <Card className="p-4" onClick={() => navigate("/app/invitations")}>
          <p className="text-xs font-medium text-slate-500">Open Invitations</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {openInvitations.length}
          </p>
          <p className="mt-1 text-xs text-[#B91C1C]">Review Invitations →</p>
        </Card>

        <Card className="p-4" onClick={() => navigate("/app/appointments")}>
          <p className="text-xs font-medium text-slate-500">Appointments</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {myAppointments.length}
          </p>
          <p className="mt-1 text-xs text-slate-600">View Schedule →</p>
        </Card>

        <Card className="p-4" onClick={() => navigate("/app/donations")}>
          <p className="text-xs font-medium text-slate-500">
            Recorded Donations
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {myDonations.length}
          </p>
          <p className="mt-1 text-xs text-slate-600">Donation History →</p>
        </Card>
      </div>

      {/* Active Requests & Open Invitations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Active Blood Requests
            </h2>
            <button
              type="button"
              onClick={() => navigate("/app/requests")}
              className="text-xs font-semibold text-[#B91C1C] hover:underline"
            >
              All Requests
            </button>
          </div>
          {activeRequests.length === 0 ? (
            <EmptyState
              title="No active blood requests"
              description="Submit a blood request when a patient requires compatible blood."
              actionLabel="Create Request"
              onAction={() => navigate("/app/requests/new")}
            />
          ) : (
            <div className="space-y-2.5">
              {activeRequests.slice(0, 3).map((r) => (
                <div
                  key={r.id}
                  onClick={() => navigate(`/app/requests/${r.id}`)}
                  className="cursor-pointer rounded-lg border border-slate-200 p-3 hover:border-[#B91C1C]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-700">
                      {r.referenceCode}
                    </span>
                    <Badge
                      tone={r.status === "Pending Review" ? "amber" : "green"}
                    >
                      {r.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {r.patientName} • {r.bloodGroup} ({r.component})
                  </p>
                  <p className="text-xs text-slate-500">
                    {r.hospitalName} • Required {formatDate(r.requiredDate)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Open Donor Invitations
            </h2>
            <button
              type="button"
              onClick={() => navigate("/app/invitations")}
              className="text-xs font-semibold text-[#B91C1C] hover:underline"
            >
              All Invitations
            </button>
          </div>
          {openInvitations.length === 0 ? (
            <EmptyState
              title="No pending invitations"
              description="Invitations matched to your blood group will appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {openInvitations.map((inv) => (
                <div
                  key={inv.id}
                  onClick={() => navigate(`/app/invitations/${inv.id}`)}
                  className="cursor-pointer rounded-lg border border-slate-200 p-3 hover:border-[#B91C1C]"
                >
                  <div className="flex items-center justify-between">
                    <Badge tone="red">
                      {inv.bloodGroup} • {inv.component}
                    </Badge>
                    <Badge tone="amber">Pending Response</Badge>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {inv.hospitalName}
                  </p>
                  <p className="text-xs text-slate-500">
                    Required: {formatDate(inv.requiredDate)} • Deadline:{" "}
                    {formatDateTime(inv.responseDeadline)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

/* --- Individual Sub-Views --- */
const IndividualOnboardingView: React.FC = () => {
  const { currentUser, updateIndividualProfile, addToast, navigate } = useApp();
  const [name, setName] = useState(currentUser?.name || "");
  const [phone, setPhone] = useState(currentUser?.phone || "");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | "">(
    currentUser?.bloodGroup || "",
  );
  const [district, setDistrict] = useState(currentUser?.district || "");
  const [upazila, setUpazila] = useState(currentUser?.upazila || "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Full name is required.";
    if (!phone.trim()) next.phone = "Phone number is required.";
    if (!bloodGroup) next.bloodGroup = "Blood group is required.";
    if (!district) next.district = "District is required.";
    if (!upazila) next.upazila = "Upazila is required.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    await updateIndividualProfile(currentUser.id, {
      name: name.trim(),
      phone: phone.trim(),
      bloodGroup: bloodGroup as BloodGroup,
      district,
      upazila,
      onboardingCompleted: true,
    });
    addToast("Onboarding profile completed.", "success");
    navigate("/app");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Individual Onboarding"
        subtitle="Set up your personal contact, blood group, and Bangladesh district/upazila."
        backTo="/app"
        backLabel="Dashboard"
      />
      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Full Name <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-[#B91C1C]">{errors.name}</p>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Phone Number <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-[#B91C1C]">{errors.phone}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Blood Group <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Select Blood Group</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
              {errors.bloodGroup && (
                <p className="mt-1 text-xs text-[#B91C1C]">
                  {errors.bloodGroup}
                </p>
              )}
            </div>
          </div>
          <LocationSelect
            district={district}
            upazila={upazila}
            onDistrictChange={setDistrict}
            onUpazilaChange={setUpazila}
            districtError={errors.district}
            upazilaError={errors.upazila}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="submit">Save Onboarding Profile</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

const IndividualProfileView: React.FC = () => {
  const {
    currentUser,
    updateIndividualProfile,
    toggleDonorAvailability,
    addToast,
  } = useApp();
  if (!currentUser) return null;

  const [name, setName] = useState(currentUser.name);
  const [phone, setPhone] = useState(currentUser.phone);
  const [district, setDistrict] = useState(currentUser.district || "");
  const [upazila, setUpazila] = useState(currentUser.upazila || "");
  const [selectedBg, setSelectedBg] = useState<BloodGroup>(
    currentUser.pendingBloodGroup || currentUser.bloodGroup || "O+",
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updates: Partial<UserProfile> = {
      name: name.trim(),
      phone: phone.trim(),
      district,
      upazila,
    };
    if (selectedBg !== currentUser.bloodGroup) {
      if (currentUser.bloodGroupVerified) {
        updates.pendingBloodGroup = selectedBg;
      } else {
        updates.bloodGroup = selectedBg;
      }
    }
    await updateIndividualProfile(currentUser.id, updates);
    addToast(
      currentUser.bloodGroupVerified && selectedBg !== currentUser.bloodGroup
        ? "Profile saved. Blood group change queued for Officer verification."
        : "Profile updated.",
      "success",
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Profile & Verification"
        subtitle="A single Individual account supports both blood requesting and voluntary donation."
      />
      <Card className="p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Donor Availability
              </h2>
              <Badge tone={currentUser.isAvailableToDonate ? "green" : "slate"}>
                {currentUser.isAvailableToDonate ? "Available" : "Unavailable"}
              </Badge>
            </div>
            {currentUser.availabilityUpdatedAt && (
              <p className="mt-1 text-xs text-slate-500">
                Last availability update:{" "}
                {formatDateTime(currentUser.availabilityUpdatedAt)}
              </p>
            )}
          </div>
          <Button
            variant={currentUser.isAvailableToDonate ? "secondary" : "primary"}
            size="sm"
            onClick={async () => {
              await toggleDonorAvailability(
                currentUser.id,
                !currentUser.isAvailableToDonate,
              );
              addToast("Availability updated.", "success");
            }}
          >
            {currentUser.isAvailableToDonate
              ? "Set Unavailable"
              : "Set Available"}
          </Button>
        </div>
      </Card>

      <Card className="p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Blood Group
              </label>
              <Badge tone={currentUser.bloodGroupVerified ? "green" : "amber"}>
                {currentUser.bloodGroupVerified
                  ? `Verified: ${currentUser.bloodGroup}`
                  : "Unverified"}
              </Badge>
            </div>
            <select
              value={selectedBg}
              onChange={(e) => setSelectedBg(e.target.value as BloodGroup)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
            {currentUser.pendingBloodGroup &&
              currentUser.pendingBloodGroup !== currentUser.bloodGroup && (
                <p className="mt-1.5 text-xs font-medium text-amber-800">
                  Pending Officer Verification for change to{" "}
                  <strong>{currentUser.pendingBloodGroup}</strong>. Approved
                  group <strong>{currentUser.bloodGroup}</strong> remains
                  active.
                </p>
              )}
          </div>

          <LocationSelect
            district={district}
            upazila={upazila}
            onDistrictChange={setDistrict}
            onUpazilaChange={setUpazila}
          />

          <div className="flex justify-end pt-2">
            <Button type="submit">Save Profile Changes</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

const IndividualAccountSettingsView: React.FC = () => {
  const { currentUser, requestAccountDeactivation, addToast } = useApp();
  const [reason, setReason] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!currentUser) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Account Settings & Deactivation"
        subtitle="Manage account status or submit a deactivation request to System Administration."
      />
      <Card className="p-6">
        <h2 className="text-base font-bold text-slate-900">
          Request Account Deactivation
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Submitting a deactivation request flags your profile for System
          Administrator review and removes you from active donor matching.
        </p>

        {currentUser.deactivationRequested ? (
          <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            <strong>Deactivation Request Pending:</strong> Your request has been
            recorded and is visible in the System Administrator queue.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Reason for Deactivation
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Optional explanation for administrator review"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Submit Deactivation Request
            </Button>
          </div>
        )}
      </Card>

      <ModalDialog
        open={confirmOpen}
        title="Confirm Deactivation Request"
        onClose={() => setConfirmOpen(false)}
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to submit an account deactivation request?
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              await requestAccountDeactivation(
                currentUser.id,
                reason.trim() || "Requested by user",
              );
              setConfirmOpen(false);
              addToast(
                "Deactivation request submitted to System Admin.",
                "success",
              );
            }}
          >
            Confirm Request
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
};

const IndividualRequestsListView: React.FC = () => {
  const { currentUser, requests, navigate } = useApp();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [bgFilter, setBgFilter] = useState("ALL");

  const mine = useMemo(
    () =>
      requests
        .filter((r) => r.requesterId === currentUser?.id)
        .filter((r) => {
          const matchesQ =
            !search.trim() ||
            r.referenceCode.toLowerCase().includes(search.toLowerCase()) ||
            r.patientName.toLowerCase().includes(search.toLowerCase()) ||
            r.hospitalName.toLowerCase().includes(search.toLowerCase());
          const matchesS = statusFilter === "ALL" || r.status === statusFilter;
          const matchesB = bgFilter === "ALL" || r.bloodGroup === bgFilter;
          return matchesQ && matchesS && matchesB;
        }),
    [requests, currentUser, search, statusFilter, bgFilter],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Blood Requests"
        subtitle="All blood requests submitted under your account."
        actions={
          <Button size="sm" onClick={() => navigate("/app/requests/new")}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Blood Request
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, patient, hospital..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Approved">Approved</option>
            <option value="Matching in Progress">Matching in Progress</option>
            <option value="No Donors Available">No Donors Available</option>
            <option value="Completed">Completed</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <select
            value={bgFilter}
            onChange={(e) => setBgFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Blood Groups</option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {mine.length === 0 ? (
        <EmptyState
          title="No blood requests found"
          description="Submit a new blood request or adjust your filter selection."
          actionLabel="New Blood Request"
          onAction={() => navigate("/app/requests/new")}
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Patient & Hospital</th>
                  <th className="px-4 py-3">Blood & Component</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Required Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mine.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-bold">
                      {r.referenceCode}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {r.patientName}
                      </p>
                      <p className="text-xs text-slate-500">{r.hospitalName}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="red">
                        {r.bloodGroup} • {r.component}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">{r.quantity}</td>
                    <td className="px-4 py-3">{formatDate(r.requiredDate)}</td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          r.status === "Pending Review"
                            ? "amber"
                            : r.status === "Rejected" ||
                                r.status === "Cancelled"
                              ? "red"
                              : "green"
                        }
                      >
                        {r.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate(`/app/requests/${r.id}`)}
                      >
                        Track
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="space-y-3 md:hidden">
            {mine.map((r) => (
              <Card
                key={r.id}
                className="p-4"
                onClick={() => navigate(`/app/requests/${r.id}`)}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold">
                    {r.referenceCode}
                  </span>
                  <Badge
                    tone={r.status === "Pending Review" ? "amber" : "green"}
                  >
                    {r.status}
                  </Badge>
                </div>
                <p className="mt-1 font-semibold text-slate-900">
                  {r.patientName} — {r.bloodGroup} ({r.component})
                </p>
                <p className="text-xs text-slate-600">
                  {r.hospitalName} • Qty: {r.quantity} •{" "}
                  {formatDate(r.requiredDate)}
                </p>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const NewBloodRequestView: React.FC = () => {
  const { currentUser, requests, createBloodRequest, navigate, addToast } =
    useApp();
  const todayISO = new Date().toISOString().split("T")[0];

  const [patientName, setPatientName] = useState("");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | "">("");
  const [component, setComponent] = useState<BloodComponent>("Whole Blood");
  const [quantity, setQuantity] = useState("1");
  const [requiredDate, setRequiredDate] = useState("");
  const [urgency, setUrgency] = useState<UrgencyLevel>("Urgent");
  const [hospitalName, setHospitalName] = useState("");
  const [hospitalAddress, setHospitalAddress] = useState("");
  const [department, setDepartment] = useState("");
  const [district, setDistrict] = useState(currentUser?.district || "");
  const [upazila, setUpazila] = useState(currentUser?.upazila || "");
  const [requesterName, setRequesterName] = useState(currentUser?.name || "");
  const [requesterPhone, setRequesterPhone] = useState(
    currentUser?.phone || "",
  );
  const [reason, setReason] = useState("");
  const [supportingDocument, setSupportingDocument] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [duplicateWarning, setDuplicateWarning] = useState<BloodRequest | null>(
    null,
  );
  const [submittedRef, setSubmittedRef] = useState<BloodRequest | null>(null);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!patientName.trim()) next.patientName = "Patient name is required.";
    if (!bloodGroup) next.bloodGroup = "Blood group is required.";
    const qty = Number(quantity);
    if (!quantity.trim() || !Number.isInteger(qty) || qty <= 0) {
      next.quantity = "Quantity must be a positive whole number.";
    }
    if (!requiredDate) next.requiredDate = "Required date is required.";
    else if (requiredDate < todayISO)
      next.requiredDate = "Required date cannot be in the past.";
    if (!hospitalName.trim()) next.hospitalName = "Hospital name is required.";
    if (!hospitalAddress.trim())
      next.hospitalAddress = "Hospital address is required.";
    if (!department.trim()) next.department = "Department is required.";
    if (!district) next.district = "District is required.";
    if (!upazila) next.upazila = "Upazila/area is required.";
    if (!requesterName.trim())
      next.requesterName = "Requester name is required.";
    if (!requesterPhone.trim())
      next.requesterPhone = "Requester contact is required.";
    if (!reason.trim()) next.reason = "Short reason is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const executeCreate = async () => {
    if (!currentUser || !bloodGroup) return;
    const created = await createBloodRequest({
      requesterId: currentUser.id,
      requesterName: requesterName.trim(),
      requesterEmail: currentUser.email,
      requesterPhone: requesterPhone.trim(),
      patientName: patientName.trim(),
      bloodGroup,
      component,
      quantity: Number(quantity),
      requiredDate,
      urgency,
      hospitalName: hospitalName.trim(),
      hospitalAddress: hospitalAddress.trim(),
      district,
      upazila,
      department: department.trim(),
      reason: reason.trim(),
      supportingDocument: supportingDocument || undefined,
    });
    setSubmittedRef(created);
    addToast(`Request ${created.referenceCode} submitted.`, "success");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const dup = requests.find(
      (r) =>
        !["Cancelled", "Rejected"].includes(r.status) &&
        r.patientName.trim().toLowerCase() ===
          patientName.trim().toLowerCase() &&
        r.bloodGroup === bloodGroup &&
        r.hospitalName.trim().toLowerCase() ===
          hospitalName.trim().toLowerCase() &&
        r.requiredDate === requiredDate,
    );

    if (dup && !duplicateWarning) {
      setDuplicateWarning(dup);
      return;
    }

    await executeCreate();
  };

  if (submittedRef) {
    return (
      <div className="mx-auto max-w-xl">
        <Card className="p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">
            Blood Request Submitted
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Reference Number:{" "}
            <strong className="font-mono text-[#B91C1C]">
              {submittedRef.referenceCode}
            </strong>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Initial Status: <Badge tone="amber">Pending Review</Badge>
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Button
              onClick={() => navigate(`/app/requests/${submittedRef.id}`)}
            >
              Track Request
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate("/app/requests")}
            >
              My Requests
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="New Blood Request"
        subtitle="Submit a patient blood request to the Blood Bank Officer queue."
        backTo="/app/requests"
        backLabel="My Blood Requests"
      />

      {duplicateWarning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
        >
          <p className="font-bold text-amber-900">
            Possible Duplicate Request Warning
          </p>
          <p className="mt-1">
            An existing request ({duplicateWarning.referenceCode}) matches
            patient <strong>{duplicateWarning.patientName}</strong>, blood group{" "}
            <strong>{duplicateWarning.bloodGroup}</strong>, hospital{" "}
            <strong>{duplicateWarning.hospitalName}</strong>, and required date{" "}
            <strong>{formatDate(duplicateWarning.requiredDate)}</strong>.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate(`/app/requests/${duplicateWarning.id}`)}
            >
              View Existing Request
            </Button>
            <Button size="sm" onClick={executeCreate}>
              Continue as Separate Request
            </Button>
          </div>
        </div>
      )}

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="space-y-4">
            <h2 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-900">
              1. Patient & Blood Requirement
            </h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Patient Name <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              {errors.patientName && (
                <p className="mt-1 text-xs text-[#B91C1C]">
                  {errors.patientName}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Blood Group <span className="text-[#B91C1C]">*</span>
                </label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
                {errors.bloodGroup && (
                  <p className="mt-1 text-xs text-[#B91C1C]">
                    {errors.bloodGroup}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Component <span className="text-[#B91C1C]">*</span>
                </label>
                <select
                  value={component}
                  onChange={(e) =>
                    setComponent(e.target.value as BloodComponent)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {BLOOD_COMPONENTS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Quantity (Units) <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.quantity && (
                  <p className="mt-1 text-xs text-[#B91C1C]">
                    {errors.quantity}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Required Date <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  type="date"
                  min={todayISO}
                  value={requiredDate}
                  onChange={(e) => setRequiredDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.requiredDate && (
                  <p className="mt-1 text-xs text-[#B91C1C]">
                    {errors.requiredDate}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Urgency <span className="text-[#B91C1C]">*</span>
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {URGENCY_LEVELS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-900">
              2. Hospital & Location
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Hospital Name <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  type="text"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.hospitalName && (
                  <p className="mt-1 text-xs text-[#B91C1C]">
                    {errors.hospitalName}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Department <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.department && (
                  <p className="mt-1 text-xs text-[#B91C1C]">
                    {errors.department}
                  </p>
                )}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Hospital Address <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                type="text"
                value={hospitalAddress}
                onChange={(e) => setHospitalAddress(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              {errors.hospitalAddress && (
                <p className="mt-1 text-xs text-[#B91C1C]">
                  {errors.hospitalAddress}
                </p>
              )}
            </div>
            <LocationSelect
              district={district}
              upazila={upazila}
              onDistrictChange={setDistrict}
              onUpazilaChange={setUpazila}
              districtError={errors.district}
              upazilaError={errors.upazila}
            />
          </div>

          <div className="space-y-4">
            <h2 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-900">
              3. Requester & Reason
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Requester Name <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  type="text"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.requesterName && (
                  <p className="mt-1 text-xs text-[#B91C1C]">
                    {errors.requesterName}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Requester Contact <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  type="tel"
                  value={requesterPhone}
                  onChange={(e) => setRequesterPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.requesterPhone && (
                  <p className="mt-1 text-xs text-[#B91C1C]">
                    {errors.requesterPhone}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Short Reason <span className="text-[#B91C1C]">*</span>
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              {errors.reason && (
                <p className="mt-1 text-xs text-[#B91C1C]">{errors.reason}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Optional Supporting Document
              </label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) =>
                  setSupportingDocument(e.target.files?.[0]?.name || "")
                }
                className="block w-full text-xs text-slate-600"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/app/requests")}
            >
              Cancel
            </Button>
            <Button type="submit">Submit Blood Request</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

const IndividualRequestDetailView: React.FC<{ requestId: string }> = ({
  requestId,
}) => {
  const { requests, updateBloodRequest, cancelBloodRequest, addToast } =
    useApp();

  const request = requests.find((r) => r.id === requestId);
  const [editing, setEditing] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [qty, setQty] = useState(String(request?.quantity || 1));
  const [reqDate, setReqDate] = useState(request?.requiredDate || "");
  const [matchingProgress, setMatchingProgress] = useState<{
    totalInvitations: number;
    acceptedCount: number;
    pendingCount: number;
    declinedCount: number;
  } | null>(null);

  useEffect(() => {
    let isActive = true;

    const loadMatchingProgress = async () => {
      setMatchingProgress(null);

      if (!request?.id) return;

      const { data, error } = await supabase.rpc(
        "get_my_blood_request_matching_progress",
        {
          p_request_id: request.id,
        },
      );

      if (!isActive) return;

      if (error) {
        console.error("Failed to load matching progress:", error);
        return;
      }

      const row = Array.isArray(data) ? data[0] : data;

      if (!row) return;

      setMatchingProgress({
        totalInvitations: Number(row.total_invitations ?? 0),
        acceptedCount: Number(row.accepted_count ?? 0),
        pendingCount: Number(row.pending_count ?? 0),
        declinedCount: Number(row.declined_count ?? 0),
      });
    };

    void loadMatchingProgress();

    return () => {
      isActive = false;
    };
  }, [requestId, request?.id]);

  if (!request) {
    return (
      <EmptyState
        title="Request not found"
        description="The blood request identifier could not be located."
      />
    );
  }

  const isPendingReview = request.status === "Pending Review";
  const acceptedCount = matchingProgress?.acceptedCount ?? 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={`${request.referenceCode} — ${request.patientName}`}
        subtitle={`Submitted ${formatDateTime(request.createdAt)}`}
        backTo="/app/requests"
        backLabel="My Blood Requests"
        actions={
          isPendingReview ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setQty(String(request.quantity));
                  setReqDate(request.requiredDate);
                  setEditing(!editing);
                }}
              >
                Edit Request
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setCancelOpen(true)}
              >
                Cancel Request
              </Button>
            </>
          ) : undefined
        }
      />

      {!isPendingReview && request.status !== "Cancelled" && (
        <div className="rounded-xl border border-slate-300 bg-slate-100 p-4 text-xs text-slate-800">
          <strong>Request Processed by Blood Bank:</strong> Editing and
          cancellation are only permitted while status is{" "}
          <em>Pending Review</em>. Further coordination is handled directly
          through the Blood Bank.
        </div>
      )}

      {editing && isPendingReview && (
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-bold text-slate-900">
            Edit Pending Request
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Required Date
              </label>
              <input
                type="date"
                value={reqDate}
                onChange={(e) => setReqDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setEditing(false)}
            >
              Discard
            </Button>
            <Button
              size="sm"
              onClick={async () => {
                const parsed = Number(qty);
                if (!Number.isInteger(parsed) || parsed <= 0) {
                  addToast("Quantity must be a positive integer.", "error");
                  return;
                }
                await updateBloodRequest(request.id, {
                  quantity: parsed,
                  requiredDate: reqDate,
                });
                setEditing(false);
                addToast("Request updated.", "success");
              }}
            >
              Save
            </Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-bold text-slate-900">
            Request Summary
          </h2>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Status</dt>
              <dd>
                <Badge tone={isPendingReview ? "amber" : "green"}>
                  {request.status}
                </Badge>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Blood & Component</dt>
              <dd>
                <Badge tone="red">
                  {request.bloodGroup} • {request.component}
                </Badge>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Quantity</dt>
              <dd className="font-semibold">{request.quantity} unit(s)</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Required Date & Urgency</dt>
              <dd className="font-semibold">
                {formatDate(request.requiredDate)} ({request.urgency})
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Hospital</dt>
              <dd className="font-semibold">{request.hospitalName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Location</dt>
              <dd>
                {request.upazila}, {request.district}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-bold text-slate-900">
            Status History
          </h2>
          <div className="space-y-3">
            {request.history.map((h) => (
              <div
                key={h.id}
                className="border-l-2 border-[#B91C1C] pl-3 text-xs"
              >
                <p className="font-semibold text-slate-900">{h.status}</p>
                <p className="text-slate-600">{h.note}</p>
                <p className="text-[11px] text-slate-400">
                  {h.actor} • {formatDateTime(h.timestamp)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Matching Progress & Donor Privacy */}
      {/* Matching Progress */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Donor Matching Progress
            </h2>
            <p className="text-xs text-slate-500">
              Invitation progress is shown without revealing individual donor
              information.
            </p>
          </div>
          <Badge tone="green">
            Accepted: {acceptedCount} / {request.quantity} units
          </Badge>
        </div>

        {!matchingProgress ? (
          <p className="text-xs text-slate-600">Loading matching progress...</p>
        ) : matchingProgress.totalInvitations === 0 ? (
          <p className="text-xs text-slate-600">
            No donor invitations issued yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Invitations Sent</p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {matchingProgress.totalInvitations}
              </p>
            </div>

            <div className="rounded-lg bg-emerald-50 p-3">
              <p className="text-xs text-emerald-700">Accepted</p>
              <p className="mt-1 text-lg font-bold text-emerald-800">
                {matchingProgress.acceptedCount}
              </p>
            </div>

            <div className="rounded-lg bg-amber-50 p-3">
              <p className="text-xs text-amber-700">Awaiting Response</p>
              <p className="mt-1 text-lg font-bold text-amber-800">
                {matchingProgress.pendingCount}
              </p>
            </div>
          </div>
        )}

        {matchingProgress && matchingProgress.declinedCount > 0 && (
          <p className="mt-3 text-xs text-slate-500">
            Declined invitations: {matchingProgress.declinedCount}
          </p>
        )}
      </Card>

      <ModalDialog
        open={cancelOpen}
        title="Cancel Blood Request"
        onClose={() => setCancelOpen(false)}
      >
        <p className="text-sm text-slate-600">
          Confirm cancellation of <strong>{request.referenceCode}</strong>?
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setCancelOpen(false)}>
            Keep
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              await cancelBloodRequest(request.id);
              setCancelOpen(false);
              addToast("Request cancelled.", "success");
            }}
          >
            Confirm Cancel
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
};

const IndividualInvitationsListView: React.FC = () => {
  const { currentUser, invitations, navigate } = useApp();
  const mine = invitations.filter((i) => i.donorId === currentUser?.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Donor Invitations"
        subtitle="Respond to blood bank matching invitations for your blood group."
      />
      {mine.length === 0 ? (
        <EmptyState
          title="No donor invitations"
          description="Keep your donor availability set to Available in your profile."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {mine.map((inv) => (
            <Card key={inv.id} className="p-5">
              <div className="flex items-center justify-between">
                <Badge tone="red">
                  {inv.bloodGroup} • {inv.component}
                </Badge>
                <Badge
                  tone={
                    inv.status === "Accepted"
                      ? "green"
                      : inv.status === "Declined"
                        ? "red"
                        : "amber"
                  }
                >
                  {inv.status}
                </Badge>
              </div>
              <h2 className="mt-2 text-base font-bold text-slate-900">
                {inv.hospitalName}
              </h2>
              <p className="text-xs text-slate-600">{inv.location}</p>
              <p className="mt-2 text-xs text-slate-600">
                Quantity: {inv.quantity} • Required:{" "}
                {formatDate(inv.requiredDate)}
              </p>
              <p className="text-xs text-amber-800">
                Deadline: {formatDateTime(inv.responseDeadline)}
              </p>
              <Button
                className="mt-4 w-full"
                size="sm"
                variant={inv.status === "Pending" ? "primary" : "secondary"}
                onClick={() => navigate(`/app/invitations/${inv.id}`)}
              >
                {inv.status === "Pending" ? "Review & Respond" : "View Details"}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

const IndividualInvitationDetailView: React.FC<{ invitationId: string }> = ({
  invitationId,
}) => {
  const {
    invitations,
    respondToInvitation,
    getAuthorizedContactForInvitation,
    addToast,
    navigate,
  } = useApp();

  const invitation = invitations.find((i) => i.id === invitationId);
  if (!invitation) {
    return (
      <EmptyState
        title="Invitation not found"
        description="Invalid donor invitation reference."
      />
    );
  }

  const contact = getAuthorizedContactForInvitation(invitation.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Donor Invitation Details"
        subtitle={`Reference: ${invitation.requestReference}`}
        backTo="/app/invitations"
        backLabel="Donor Invitations"
      />
      <Card className="p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <Badge tone="red">
            {invitation.bloodGroup} • {invitation.component} (
            {invitation.quantity} unit)
          </Badge>
          <Badge
            tone={
              invitation.status === "Accepted"
                ? "green"
                : invitation.status === "Declined"
                  ? "red"
                  : "amber"
            }
          >
            {invitation.status}
          </Badge>
        </div>

        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">Hospital</dt>
            <dd className="font-semibold">{invitation.hospitalName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Location</dt>
            <dd>{invitation.location}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Required Date</dt>
            <dd>{formatDate(invitation.requiredDate)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Response Deadline</dt>
            <dd className="font-medium text-amber-800">
              {formatDateTime(invitation.responseDeadline)}
            </dd>
          </div>
        </dl>

        {invitation.status === "Pending" && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-600">
              Requester contact details are protected until you accept this
              invitation.
            </p>
            <div className="mt-3 flex gap-3">
              <Button
                onClick={async () => {
                  await respondToInvitation(invitation.id, "Accepted");
                  addToast("Invitation accepted.", "success");
                }}
              >
                Accept Invitation
              </Button>
              <Button
                variant="danger"
                onClick={async () => {
                  await respondToInvitation(invitation.id, "Declined");
                  addToast("Invitation declined.", "info");
                }}
              >
                Decline
              </Button>
            </div>
          </div>
        )}

        {invitation.status === "Accepted" && contact && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
              <p className="font-bold">Authorized Coordination Contact</p>
              <p className="mt-1">
                Requester: <strong>{contact.requesterName}</strong> • Phone:{" "}
                <strong>{contact.requesterPhone}</strong>
              </p>
            </div>
            <div className="flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  navigate(`/app/appointments/book/${invitation.id}`)
                }
              >
                Proceed to Appointment Booking (Feature 2 Preview)
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

const IndividualAppointmentBookingView: React.FC<{ invitationId: string }> = ({
  invitationId,
}) => {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Appointment Booking"
        subtitle={`Invitation: ${invitationId}`}
        backTo={`/app/invitations/${invitationId}`}
        backLabel="Invitation Details"
      />
      <PendingBackendBanner
        featureLabel="Feature 2 — Appointment Booking"
        detail="Slot selection and appointment confirmation are intentionally disabled until Feature 2 backend integration is completed. Coordinate through the Blood Bank desk."
      />
      <Card className="p-6 space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Preferred Collection Date
          </label>
          <input
            type="date"
            disabled
            className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-400"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Preferred Time Window
          </label>
          <select
            disabled
            className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-400"
          >
            <option>10:00 AM – 11:00 AM</option>
          </select>
        </div>
        <div className="flex justify-end">
          <Button disabled>Confirm Booking (Awaiting Backend)</Button>
        </div>
      </Card>
    </div>
  );
};

const IndividualAppointmentDetailView: React.FC<{ appointmentId: string }> = ({
  appointmentId,
}) => {
  const { appointments } = useApp();
  const apt = appointments.find((a) => a.id === appointmentId);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Appointment Details"
        subtitle={appointmentId}
        backTo="/app/appointments"
        backLabel="My Appointments"
      />
      <PendingBackendBanner
        featureLabel="Feature 2 — Reschedule & Cancellation"
        detail="Submitting reschedule or cancellation requests is awaiting Feature 2 backend integration."
      />
      {!apt ? (
        <EmptyState
          title="Appointment not found"
          description="No matching genuine appointment record found."
        />
      ) : (
        <Card className="p-6">
          <p className="text-base font-bold text-slate-900">
            {apt.facilityName}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {formatDate(apt.scheduledDate)} • {apt.timeSlot}
          </p>
          <div className="mt-6 flex gap-3">
            <Button variant="secondary" disabled>
              Request Reschedule (Awaiting Backend)
            </Button>
            <Button variant="danger" disabled>
              Request Cancellation (Awaiting Backend)
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};

/* ============================================================================
 * 11. BLOOD BANK OFFICER PORTAL (/bbo/*)
 * ========================================================================== */
const BloodBankOfficerPortal: React.FC = () => {
  const {
    path,
    navigate,
    requests,
    invitations,
    appointments,
    users,
    hospitals,
    requisitions,
    settings,
    getEligibleDonorsForRequest,
    resolveBloodGroupVerification,
    resolveHospitalVerification,
    addToast,
  } = useApp();

  // Route: /bbo/requests/:id
  const reqMatch = path.match(/^\/bbo\/requests\/([^/]+)$/);
  if (reqMatch) {
    return (
      <OfficerRequestDetailView requestId={decodeURIComponent(reqMatch[1])} />
    );
  }

  // Route: /bbo/requests
  if (path === "/bbo/requests") {
    return <OfficerRequestQueueView />;
  }

  // Route: /bbo/matching
  if (path === "/bbo/matching") {
    const activeReqs = requests.filter((r) =>
      ["Approved", "Matching in Progress", "Matching in Progress"].includes(
        r.status,
      ),
    );
    return (
      <div className="space-y-6">
        <PageHeader
          title="Donor Matching & Invitations"
          subtitle={`Batch Size: ${settings.donorInvitationBatchSize} donors • Response Window: ${settings.donorResponseWindowHours} hours`}
        />
        {activeReqs.length === 0 ? (
          <EmptyState
            title="No approved requests in active matching"
            description="Approve a Pending Review request from the Request Queue to initiate donor matching."
            actionLabel="Open Request Queue"
            onAction={() => navigate("/bbo/requests")}
          />
        ) : (
          <div className="space-y-4">
            {activeReqs.map((r) => {
              const eligible = getEligibleDonorsForRequest(r);
              const accepted = invitations.filter(
                (i) => i.requestId === r.id && i.status === "Accepted",
              ).length;
              return (
                <Card key={r.id} className="p-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold">
                          {r.referenceCode}
                        </span>
                        <Badge tone="red">
                          {r.bloodGroup} • {r.component}
                        </Badge>
                        <Badge tone="green">
                          Accepted: {accepted} / {r.quantity}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {r.patientName} — {r.hospitalName} ({r.upazila},{" "}
                        {r.district})
                      </p>
                      <p className="text-xs text-slate-500">
                        Batches Sent: {r.batchCount} • Total Eligible Available
                        Donors: {eligible.length}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => navigate(`/bbo/requests/${r.id}`)}
                    >
                      Manage Matching
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Route: /bbo/appointments/:id
  const aptMatch = path.match(/^\/bbo\/appointments\/([^/]+)$/);
  if (aptMatch) {
    const apt = appointments.find(
      (a) => a.id === decodeURIComponent(aptMatch[1]),
    );
    return (
      <div className="space-y-6">
        <PageHeader
          title="Appointment Details"
          subtitle={apt?.id || "Record"}
          backTo="/bbo/appointments"
          backLabel="Appointments"
        />
        <PendingBackendBanner
          featureLabel="Feature 2 — Officer Appointment Confirmation"
          detail="Confirming slots, approving reschedules, and recording collections are frontend-only in this release."
        />
        {apt ? (
          <Card className="p-6">
            <p className="font-bold text-slate-900">
              Donor: {apt.donorName} ({apt.bloodGroup})
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {formatDate(apt.scheduledDate)} • {apt.timeSlot} • Status:{" "}
              {apt.status}
            </p>
            <div className="mt-4 flex gap-2">
              <Button size="sm" disabled>
                Confirm Slot (Awaiting Backend)
              </Button>
              <Button variant="secondary" size="sm" disabled>
                Approve Change Request (Awaiting Backend)
              </Button>
            </div>
          </Card>
        ) : (
          <EmptyState
            title="Appointment not found"
            description="No appointment matches this reference."
          />
        )}
      </div>
    );
  }

  // Route: /bbo/appointments
  if (path === "/bbo/appointments") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Appointment Management"
          subtitle="Collection slots, pending confirmations, and donor change requests."
        />
        <PendingBackendBanner
          featureLabel="Feature 2 — Appointment Operations"
          detail="Slot confirmation and collection check-in are awaiting Feature 2 backend integration."
        />
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Donor</th>
                <th className="px-4 py-3">Date & Slot</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    {a.id}
                  </td>
                  <td className="px-4 py-3">
                    {a.donorName} ({a.bloodGroup})
                  </td>
                  <td className="px-4 py-3">
                    {formatDate(a.scheduledDate)} • {a.timeSlot}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="green">{a.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/bbo/appointments/${a.id}`)}
                    >
                      Open
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  // Route: /bbo/verifications
  if (path === "/bbo/verifications") {
    const pendingBgUsers = users.filter(
      (u) => u.pendingBloodGroup && u.pendingBloodGroup !== u.bloodGroup,
    );
    return (
      <div className="space-y-6">
        <PageHeader
          title="Blood-Group Verification Queue"
          subtitle="Verify donor blood group updates before updating approved records."
        />
        {pendingBgUsers.length === 0 ? (
          <EmptyState
            title="No pending blood-group verifications"
            description="All donor blood group change requests have been reviewed."
          />
        ) : (
          <div className="space-y-3">
            {pendingBgUsers.map((u) => (
              <Card key={u.id} className="p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-bold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-600">
                      Current: <strong>{u.bloodGroup || "None"}</strong> →
                      Requested:{" "}
                      <strong className="text-[#B91C1C]">
                        {u.pendingBloodGroup}
                      </strong>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={async () => {
                        await resolveBloodGroupVerification(u.id, true);
                        addToast("Blood group change approved.", "success");
                      }}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        await resolveBloodGroupVerification(u.id, false);
                        addToast("Blood group change rejected.", "info");
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Route: /bbo/hospitals
  if (path === "/bbo/hospitals") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Hospital Verification"
          subtitle="Review partner hospital registrations before granting requisition privileges."
        />
        <div className="space-y-3">
          {hospitals.map((h) => (
            <Card key={h.id} className="p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-slate-900">{h.name}</h2>
                    <Badge
                      tone={
                        h.status === "Approved"
                          ? "green"
                          : h.status === "Rejected"
                            ? "red"
                            : "amber"
                      }
                    >
                      {h.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Reg: {h.registrationNo} • {h.upazila}, {h.district} •
                    Contact: {h.contactPerson} ({h.contactPhone})
                  </p>
                </div>
                {h.status === "Pending Approval" && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={async () => {
                        await resolveHospitalVerification(h.id, true);
                        addToast(`${h.name} approved.`, "success");
                      }}
                    >
                      Approve Hospital
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        await resolveHospitalVerification(h.id, false);
                        addToast(`${h.name} rejected.`, "info");
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Route: /bbo/requisitions
  if (path === "/bbo/requisitions") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Hospital Requisition Review"
          subtitle="Review incoming blood requisitions from verified partner hospitals."
        />
        <PendingBackendBanner
          featureLabel="Hospital Requisition Approval & Stock Reservation"
          detail="Screen-level review interface. Requisition approval, unit reservation, and dispatch execution require backend integration."
        />
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Hospital</th>
                <th className="px-4 py-3">Requirement</th>
                <th className="px-4 py-3">Required Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requisitions.map((req) => (
                <tr key={req.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    {req.referenceCode}
                  </td>
                  <td className="px-4 py-3">{req.hospitalName}</td>
                  <td className="px-4 py-3">
                    <Badge tone="red">
                      {req.bloodGroup} • {req.component} (
                      {req.quantityRequested})
                    </Badge>
                  </td>
                  <td className="px-4 py-3">{formatDate(req.requiredDate)}</td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={req.status === "Pending Review" ? "amber" : "blue"}
                    >
                      {req.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="secondary" disabled>
                      Approve / Dispatch (Pending Backend)
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  // Route: /bbo/reports
  if (path === "/bbo/reports") {
    return (
      <RoleReportView
        role="blood_bank_officer"
        title="Officer Operations Reports"
      />
    );
  }

  // Route: /bbo/notifications
  if (path === "/bbo/notifications") {
    return <RoleNotificationsPage role="blood_bank_officer" />;
  }

  // Default Route: /bbo (Officer Dashboard)
  const pendingCount = requests.filter(
    (r) => r.status === "Pending Review",
  ).length;
  const activeMatchingCount = requests.filter((r) =>
    ["Approved", "Matching in Progress", "Matching in Progress"].includes(
      r.status,
    ),
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blood Bank Officer Dashboard"
        subtitle="Central facility operational queue, donor matching, and verification oversight."
        actions={
          <Button size="sm" onClick={() => navigate("/bbo/requests")}>
            Open Blood Request Queue ({pendingCount} Pending)
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4" onClick={() => navigate("/bbo/requests")}>
          <p className="text-xs font-medium text-slate-500">
            Pending Review Requests
          </p>
          <p className="mt-1 text-2xl font-bold text-[#B91C1C]">
            {pendingCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">Review Queue →</p>
        </Card>
        <Card className="p-4" onClick={() => navigate("/bbo/matching")}>
          <p className="text-xs font-medium text-slate-500">
            Active Donor Matching
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {activeMatchingCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">Manage Batches →</p>
        </Card>
        <Card className="p-4" onClick={() => navigate("/bbo/verifications")}>
          <p className="text-xs font-medium text-slate-500">
            Blood-Group Verifications
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {users.filter((u) => u.pendingBloodGroup).length}
          </p>
          <p className="mt-1 text-xs text-slate-600">Verify Donors →</p>
        </Card>
        <Card className="p-4" onClick={() => navigate("/bbo/hospitals")}>
          <p className="text-xs font-medium text-slate-500">
            Pending Hospitals
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {hospitals.filter((h) => h.status === "Pending Approval").length}
          </p>
          <p className="mt-1 text-xs text-slate-600">Review Organizations →</p>
        </Card>
      </div>
    </div>
  );
};

/* --- Officer Sub-Views --- */
const OfficerRequestQueueView: React.FC = () => {
  const { requests, navigate } = useApp();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [urgencyFilter, setUrgencyFilter] = useState("ALL");
  const [bgFilter, setBgFilter] = useState("ALL");

  const isDuplicateCandidate = (req: BloodRequest) =>
    requests.some(
      (other) =>
        other.id !== req.id &&
        !["Cancelled", "Rejected"].includes(other.status) &&
        other.patientName.trim().toLowerCase() ===
          req.patientName.trim().toLowerCase() &&
        other.bloodGroup === req.bloodGroup &&
        other.hospitalName.trim().toLowerCase() ===
          req.hospitalName.trim().toLowerCase() &&
        other.requiredDate === req.requiredDate,
    );

  // Oldest-first sorting enforced per specification
  const filtered = useMemo(
    () =>
      [...requests]
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        )
        .filter((r) => {
          const matchesQ =
            !search.trim() ||
            r.referenceCode.toLowerCase().includes(search.toLowerCase()) ||
            r.patientName.toLowerCase().includes(search.toLowerCase()) ||
            r.hospitalName.toLowerCase().includes(search.toLowerCase());
          const matchesS = statusFilter === "ALL" || r.status === statusFilter;
          const matchesU =
            urgencyFilter === "ALL" || r.urgency === urgencyFilter;
          const matchesB = bgFilter === "ALL" || r.bloodGroup === bgFilter;
          return matchesQ && matchesS && matchesU && matchesB;
        }),
    [requests, search, statusFilter, urgencyFilter, bgFilter],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blood Request Queue (Oldest-First)"
        subtitle="Sorted oldest-first so earlier submissions are reviewed promptly."
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, patient, hospital..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Approved">Approved</option>
            <option value="Matching in Progress">Matching in Progress</option>
            <option value="No Donors Available">No Donors Available</option>
            <option value="Completed">Completed</option>
            <option value="Rejected">Rejected</option>
          </select>
          <select
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Urgencies</option>
            {URGENCY_LEVELS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          <select
            value={bgFilter}
            onChange={(e) => setBgFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Blood Groups</option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Group & Component</th>
                <th className="px-4 py-3">Urgency</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs font-bold">
                      {r.referenceCode}
                    </span>
                    {isDuplicateCandidate(r) && (
                      <div className="mt-1">
                        <Badge tone="amber">Possible Duplicate</Badge>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">
                      {r.patientName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {r.hospitalName} ({r.district})
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="red">
                      {r.bloodGroup} • {r.component} ({r.quantity})
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={
                        r.urgency === "Critical"
                          ? "red"
                          : r.urgency === "Urgent"
                            ? "amber"
                            : "slate"
                      }
                    >
                      {r.urgency}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={
                        r.status === "Pending Review"
                          ? "amber"
                          : r.status === "Rejected"
                            ? "red"
                            : "green"
                      }
                    >
                      {r.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      onClick={() => navigate(`/bbo/requests/${r.id}`)}
                    >
                      Review
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

const OfficerRequestDetailView: React.FC<{ requestId: string }> = ({
  requestId,
}) => {
  const {
    requests,
    invitations,
    settings,
    officerApproveRequest,
    officerRejectRequest,
    officerCompleteRequest,
    getEligibleDonorsForRequest,
    inviteNextBatch,
    addToast,
  } = useApp();

  const request = requests.find((r) => r.id === requestId);
  const [activeTab, setActiveTab] = useState<
    "details" | "matching" | "history"
  >("details");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [completeOpen, setCompleteOpen] = useState(false);

  if (!request) {
    return (
      <EmptyState
        title="Request not found"
        description="Unable to locate this blood request."
      />
    );
  }

  const rankedDonors = getEligibleDonorsForRequest(request);
  const uninvitedDonors = rankedDonors.filter((d) => !d.alreadyInvited);
  const reqInvitations = invitations.filter((i) => i.requestId === request.id);
  const acceptedCount = reqInvitations.filter(
    (i) => i.status === "Accepted",
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${request.referenceCode} — ${request.patientName}`}
        subtitle={`${request.bloodGroup} ${request.component} (${request.quantity} units) • ${request.hospitalName}`}
        backTo="/bbo/requests"
        backLabel="Blood Request Queue"
        actions={
          <div className="flex flex-wrap gap-2">
            {request.status === "Pending Review" && (
              <>
                <Button
                  size="sm"
                  onClick={async () => {
                    try {
                      await officerApproveRequest(request.id);
                      setActiveTab("matching");
                      addToast(
                        "Request approved for donor matching.",
                        "success",
                      );
                    } catch (error) {
                      console.error("Approval failed:", error);
                      addToast(
                        error instanceof Error
                          ? error.message
                          : "Could not approve request.",
                        "error",
                      );
                    }
                  }}
                >
                  Approve Request
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setRejectOpen(true)}
                >
                  Reject Request
                </Button>
              </>
            )}
            {[
              "Approved",
              "Matching in Progress",
              "Matching in Progress",
            ].includes(request.status) && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCompleteOpen(true)}
              >
                Mark Completed
              </Button>
            )}
          </div>
        }
      />

      {/* Tabs: 1. Details, 2. Matching, 3. History */}
      <div className="flex gap-2 border-b border-slate-200">
        {[
          { id: "details", label: "1. Details" },
          { id: "matching", label: "2. Matching" },
          { id: "history", label: "3. History" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? "border-[#B91C1C] text-[#B91C1C]"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "details" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-bold text-slate-900">
              Clinical & Patient Information
            </h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Status</dt>
                <dd>
                  <Badge tone="green">{request.status}</Badge>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Patient Name</dt>
                <dd className="font-semibold">{request.patientName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Blood Requirement</dt>
                <dd>
                  <Badge tone="red">
                    {request.bloodGroup} • {request.component} (
                    {request.quantity})
                  </Badge>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Required Date</dt>
                <dd>{formatDate(request.requiredDate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Urgency</dt>
                <dd>{request.urgency}</dd>
              </div>
              <div className="border-t border-slate-100 pt-2">
                <dt className="text-slate-500">Clinical Reason</dt>
                <dd className="mt-1 text-slate-800">{request.reason}</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 text-sm font-bold text-slate-900">
              Hospital, Requester & Supporting Document
            </h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Hospital</dt>
                <dd className="font-semibold">{request.hospitalName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Department</dt>
                <dd>{request.department}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">District / Upazila</dt>
                <dd>
                  {request.upazila}, {request.district}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Requester</dt>
                <dd>
                  {request.requesterName} ({request.requesterPhone})
                </dd>
              </div>
              <div className="border-t border-slate-100 pt-2">
                <dt className="text-slate-500">Supporting Document</dt>
                <dd className="mt-1 rounded border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs">
                  {request.supportingDocument || "No document attached"}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      )}

      {activeTab === "matching" && (
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Exact Blood-Group Matching ({request.bloodGroup} Only)
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Ranked: 1. Same Upazila ({request.upazila}) → 2. Same District
                  ({request.district}) → 3. Other Districts. Batch size:{" "}
                  {settings.donorInvitationBatchSize}.
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <Badge tone="slate">Batches Sent: {request.batchCount}</Badge>
                  <Badge tone="blue">
                    Invitations: {reqInvitations.length}
                  </Badge>
                  <Badge tone="green">
                    Accepted: {acceptedCount} / {request.quantity}
                  </Badge>
                  <Badge tone="amber">
                    Remaining Uninvited: {uninvitedDonors.length}
                  </Badge>
                </div>
              </div>

              {[
                "Approved",
                "Matching in Progress",
                "Matching in Progress",
              ].includes(request.status) && (
                <Button
                  size="sm"
                  onClick={async () => {
                    const count = await inviteNextBatch(request.id);
                    if (count > 0) {
                      addToast(
                        `Invited next batch of ${count} donor(s).`,
                        "success",
                      );
                    } else {
                      addToast(
                        "No remaining eligible donors available.",
                        "info",
                      );
                    }
                  }}
                >
                  Invite Next Batch ({settings.donorInvitationBatchSize})
                </Button>
              )}
            </div>
          </Card>

          {rankedDonors.length === 0 ? (
            <EmptyState
              title="No Donors Available"
              description={`No available donors currently match exact blood group ${request.bloodGroup}.`}
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Rank</th>
                      <th className="px-4 py-3">Donor Name</th>
                      <th className="px-4 py-3">Blood Group</th>
                      <th className="px-4 py-3">District / Upazila</th>
                      <th className="px-4 py-3">Delivery Status</th>
                      <th className="px-4 py-3">Response Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rankedDonors.map((item) => (
                      <tr key={item.donor.id}>
                        <td className="px-4 py-3 font-mono text-xs font-bold">
                          #{item.rank} ({item.locationTier})
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {item.donor.name}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="red">{item.donor.bloodGroup}</Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {item.donor.district} / {item.donor.upazila}
                        </td>
                        <td className="px-4 py-3">
                          {item.invitation ? (
                            <Badge tone="blue">
                              {item.invitation.deliveryStatus} (Batch{" "}
                              {item.invitation.batchNumber})
                            </Badge>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Not Yet Invited
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {item.invitation ? (
                            <Badge
                              tone={
                                item.invitation.status === "Accepted"
                                  ? "green"
                                  : item.invitation.status === "Declined"
                                    ? "red"
                                    : "amber"
                              }
                            >
                              {item.invitation.status}
                            </Badge>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {activeTab === "history" && (
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-bold text-slate-900">
            Audit & Status History
          </h2>
          <div className="space-y-3">
            {request.history.map((h) => (
              <div
                key={h.id}
                className="border-l-2 border-[#B91C1C] pl-3 text-xs"
              >
                <p className="font-semibold text-slate-900">{h.status}</p>
                <p className="text-slate-600">{h.note}</p>
                <p className="text-[11px] text-slate-400">
                  {h.actor} • {formatDateTime(h.timestamp)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Reject Modal */}
      <ModalDialog
        open={rejectOpen}
        title="Reject Blood Request"
        onClose={() => setRejectOpen(false)}
      >
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700">
            Rejection Reason <span className="text-[#B91C1C]">*</span>
          </label>
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Provide reason for rejection"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (!rejectReason.trim()) {
                  addToast("A rejection reason is required.", "error");
                  return;
                }
                await officerRejectRequest(request.id, rejectReason.trim());
                setRejectOpen(false);
                addToast("Request rejected.", "info");
              }}
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </ModalDialog>

      {/* Mark Completed Modal */}
      <ModalDialog
        open={completeOpen}
        title="Mark Request Completed"
        onClose={() => setCompleteOpen(false)}
      >
        <p className="text-sm text-slate-600">
          Confirm marking <strong>{request.referenceCode}</strong> as Completed?
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setCompleteOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={async () => {
              await officerCompleteRequest(request.id);
              setCompleteOpen(false);
              addToast("Request marked Completed.", "success");
            }}
          >
            Confirm Completed
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
};

/* ============================================================================
 * 12. LABORATORY STAFF PORTAL (/lab/*) — FEATURE 3 FRONTEND ONLY
 * ========================================================================== */
const LaboratoryPortal: React.FC = () => {
  const { path, navigate, labRecords } = useApp();

  const detailMatch = path.match(/^\/lab\/records\/([^/]+)$/);
  if (detailMatch) {
    const rec = labRecords.find(
      (r) => r.id === decodeURIComponent(detailMatch[1]),
    );
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Lab Record — ${rec?.id || "Not Found"}`}
          subtitle="Lifecycle: Received → Processing → Released / Rejected"
          backTo="/lab/records"
          backLabel="Lab Records"
        />
        <PendingBackendBanner
          featureLabel="Feature 3 — Laboratory Stage Progression & Release"
          detail="Advancing laboratory stages and executing final release or rejection are awaiting Feature 3 backend integration."
        />
        {!rec ? (
          <EmptyState
            title="Lab record not found"
            description="No laboratory record matches this identifier."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold">
                  {rec.unitCode}
                </span>
                <Badge
                  tone={
                    rec.stage === "Released"
                      ? "green"
                      : rec.stage === "Rejected"
                        ? "red"
                        : "amber"
                  }
                >
                  {rec.stage}
                </Badge>
              </div>
              <p className="text-sm font-semibold">
                {rec.bloodGroup} • {rec.component} (Donor {rec.donorCode})
              </p>
              <p className="text-xs text-slate-600">
                Collected: {formatDateTime(rec.collectedAt)}
              </p>
              <div className="border-t border-slate-100 pt-2 text-xs">
                <p className="font-semibold text-slate-800">Processing Notes</p>
                <p className="text-slate-600">{rec.processingNotes}</p>
              </div>
              <div className="text-xs">
                <p className="font-semibold text-slate-800">Results Notes</p>
                <p className="text-slate-600">{rec.resultsNotes}</p>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <p className="mb-2 text-[11px] font-semibold uppercase text-slate-500">
                  Authorized Staff Release Controls (Awaiting Backend)
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" disabled>
                    Advance Stage
                  </Button>
                  <Button size="sm" disabled>
                    Authorize Release
                  </Button>
                  <Button size="sm" variant="danger" disabled>
                    Authorize Rejection
                  </Button>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="mb-3 text-sm font-bold text-slate-900">
                Stage History
              </h2>
              <div className="space-y-3">
                {rec.history.map((h, idx) => (
                  <div
                    key={idx}
                    className="border-l-2 border-slate-300 pl-3 text-xs"
                  >
                    <p className="font-semibold text-slate-900">{h.stage}</p>
                    <p className="text-slate-600">{h.note}</p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateTime(h.timestamp)}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    );
  }

  if (path === "/lab/incoming") {
    const incoming = labRecords.filter((r) => r.stage === "Received");
    return (
      <div className="space-y-6">
        <PageHeader
          title="Incoming Donations"
          subtitle="Newly collected samples awaiting laboratory intake confirmation."
        />
        <PendingBackendBanner
          featureLabel="Feature 3 — Incoming Donation Accessioning"
          detail="Confirming receipt of new collection bags into laboratory processing is awaiting Feature 3 backend integration."
        />
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Lab ID</th>
                <th className="px-4 py-3">Unit Code</th>
                <th className="px-4 py-3">Blood & Component</th>
                <th className="px-4 py-3">Collected</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {incoming.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    {r.id}
                  </td>
                  <td className="px-4 py-3">{r.unitCode}</td>
                  <td className="px-4 py-3">
                    <Badge tone="red">
                      {r.bloodGroup} • {r.component}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">{formatDateTime(r.collectedAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate(`/lab/records/${r.id}`)}
                    >
                      Inspect
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  if (path === "/lab/records") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Laboratory Records"
          subtitle="Sample records across Received, Processing, Released, and Rejected stages."
        />
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Lab ID</th>
                <th className="px-4 py-3">Unit Code</th>
                <th className="px-4 py-3">Blood & Component</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {labRecords.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    {r.id}
                  </td>
                  <td className="px-4 py-3">{r.unitCode}</td>
                  <td className="px-4 py-3">
                    <Badge tone="red">
                      {r.bloodGroup} • {r.component}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={
                        r.stage === "Released"
                          ? "green"
                          : r.stage === "Rejected"
                            ? "red"
                            : "amber"
                      }
                    >
                      {r.stage}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate(`/lab/records/${r.id}`)}
                    >
                      Open
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  if (path === "/lab/reports") {
    return (
      <RoleReportView role="laboratory_staff" title="Laboratory Reports" />
    );
  }

  if (path === "/lab/notifications") {
    return <RoleNotificationsPage role="laboratory_staff" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laboratory Staff Dashboard"
        subtitle="Sample stage overview (Sample/Fixture Data — Feature 3 Backend Pending)."
      />
      <PendingBackendBanner
        featureLabel="Feature 3 — Laboratory Operations"
        detail="Displayed laboratory records are sample fixtures. Real sample accessioning and release workflows will be enabled in Feature 3."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {(["Received", "Processing", "Released", "Rejected"] as LabStage[]).map(
          (st) => (
            <Card
              key={st}
              className="p-4"
              onClick={() => navigate("/lab/records")}
            >
              <p className="text-xs font-medium text-slate-500">{st}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {labRecords.filter((r) => r.stage === st).length}
              </p>
            </Card>
          ),
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 13. INVENTORY OFFICER PORTAL (/inventory/*) — FEATURE 3 FRONTEND ONLY
 * ========================================================================== */
const InventoryPortal: React.FC = () => {
  const { path, navigate, bloodUnits, movements, thresholds } = useApp();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const unitDetailMatch = path.match(/^\/inventory\/units\/([^/]+)$/);
  if (unitDetailMatch) {
    const unit = bloodUnits.find(
      (u) => u.id === decodeURIComponent(unitDetailMatch[1]),
    );
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Blood Unit — ${unit?.unitCode || "Not Found"}`}
          subtitle="Unit status and cold-chain lifecycle history (Sample Data)."
          backTo="/inventory/units"
          backLabel="Blood Unit List"
        />
        <PendingBackendBanner
          featureLabel="Feature 3 — Unit Status Transitions"
          detail="Reserving, dispatching, or marking blood units expired/damaged is awaiting Feature 3 backend integration."
        />
        {unit ? (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Badge tone="red">
                {unit.bloodGroup} • {unit.component}
              </Badge>
              <Badge tone={unit.status === "Available" ? "green" : "amber"}>
                {unit.status}
              </Badge>
            </div>
            <p className="text-sm text-slate-700">
              Storage: <strong>{unit.storageLocation}</strong> • Expiry:{" "}
              <strong>{formatDate(unit.expiryDate)}</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" disabled>
                Reserve Unit
              </Button>
              <Button size="sm" variant="secondary" disabled>
                Mark Dispatched
              </Button>
              <Button size="sm" variant="danger" disabled>
                Mark Expired / Damaged
              </Button>
            </div>
          </Card>
        ) : (
          <EmptyState
            title="Blood unit not found"
            description="Invalid blood unit reference."
          />
        )}
      </div>
    );
  }

  if (path === "/inventory/overview") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Stock Overview (8 × 4 Matrix — Sample Data)"
          subtitle="Available sample units compared against configured minimum thresholds."
        />
        <PendingBackendBanner
          featureLabel="Sample Inventory Display"
          detail="All stock counts below are sample fixtures and do not represent live physical blood bank inventory."
        />
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Blood Group</th>
                  {BLOOD_COMPONENTS.map((c) => (
                    <th key={c} className="px-4 py-3">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {BLOOD_GROUPS.map((bg) => (
                  <tr key={bg}>
                    <td className="px-4 py-3 font-bold text-[#B91C1C]">{bg}</td>
                    {BLOOD_COMPONENTS.map((comp) => {
                      const avail = bloodUnits.filter(
                        (u) =>
                          u.bloodGroup === bg &&
                          u.component === comp &&
                          u.status === "Available",
                      ).length;
                      const min =
                        thresholds.find(
                          (t) => t.bloodGroup === bg && t.component === comp,
                        )?.minUnits || 2;
                      const low = avail < min;
                      return (
                        <td key={comp} className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold">
                              {avail} / {min}
                            </span>
                            <Badge tone={low ? "red" : "green"}>
                              {low ? "LOW" : "OK"}
                            </Badge>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  }

  if (path === "/inventory/units") {
    const filtered = bloodUnits.filter((u) => {
      const matchesS = statusFilter === "ALL" || u.status === statusFilter;
      const matchesQ =
        !search.trim() ||
        u.unitCode.toLowerCase().includes(search.toLowerCase()) ||
        u.bloodGroup.toLowerCase().includes(search.toLowerCase());
      return matchesS && matchesQ;
    });

    return (
      <div className="space-y-6">
        <PageHeader
          title="Blood Unit List (Sample Data)"
          subtitle="Unit statuses: Available, Reserved, Dispatched, Expired, Damaged."
        />
        <Card className="p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search unit code or blood group..."
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">All Unit Statuses</option>
              {(
                [
                  "Available",
                  "Reserved",
                  "Dispatched",
                  "Expired",
                  "Damaged",
                ] as UnitStatus[]
              ).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Unit Code</th>
                <th className="px-4 py-3">Group & Component</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    {u.unitCode}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="red">
                      {u.bloodGroup} • {u.component}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">{formatDate(u.expiryDate)}</td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={
                        u.status === "Available"
                          ? "green"
                          : u.status === "Expired" || u.status === "Damaged"
                            ? "red"
                            : "amber"
                      }
                    >
                      {u.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate(`/inventory/units/${u.id}`)}
                    >
                      Open
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  if (path === "/inventory/movements") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Inventory Movements (Sample Data)"
          subtitle="Chronological intake, reservation, and dispatch log."
        />
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Movement ID</th>
                <th className="px-4 py-3">Unit</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    {m.id}
                  </td>
                  <td className="px-4 py-3">
                    {m.unitCode} ({m.bloodGroup} {m.component})
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="blue">{m.type}</Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{m.reference}</td>
                  <td className="px-4 py-3">{formatDateTime(m.timestamp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  if (path === "/inventory/thresholds") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Stock Thresholds"
          subtitle="Minimum stock alert levels across all 8 blood groups and 4 components."
        />
        <PendingBackendBanner
          featureLabel="Feature 3 — Threshold Persistence"
          detail="Threshold edits are displayed as a frontend preview and will persist once Feature 3 backend integration is enabled."
        />
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Blood Group</th>
                <th className="px-4 py-3">Component</th>
                <th className="px-4 py-3">Minimum Threshold (Units)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {thresholds.slice(0, 12).map((t) => (
                <tr key={`${t.bloodGroup}-${t.component}`}>
                  <td className="px-4 py-3 font-bold text-[#B91C1C]">
                    {t.bloodGroup}
                  </td>
                  <td className="px-4 py-3">{t.component}</td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      defaultValue={t.minUnits}
                      disabled
                      className="w-20 rounded border border-slate-200 bg-slate-100 px-2 py-1 text-xs text-slate-500"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  if (path === "/inventory/reports") {
    return (
      <RoleReportView role="inventory_officer" title="Inventory Reports" />
    );
  }

  if (path === "/inventory/notifications") {
    return <RoleNotificationsPage role="inventory_officer" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Officer Dashboard (Sample Data)"
        subtitle="Cold-chain unit visibility, approaching-expiry alerts, and threshold overview."
      />
      <PendingBackendBanner
        featureLabel="Feature 3 — Sample Inventory Fixtures"
        detail="Inventory counts and alerts shown here use sample fixture data while Feature 3 backend services are postponed."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4" onClick={() => navigate("/inventory/units")}>
          <p className="text-xs font-medium text-slate-500">
            Sample Available Units
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {bloodUnits.filter((u) => u.status === "Available").length}
          </p>
        </Card>
        <Card className="p-4" onClick={() => navigate("/inventory/units")}>
          <p className="text-xs font-medium text-slate-500">
            Approaching Expiry (Sample)
          </p>
          <p className="mt-1 text-2xl font-bold text-[#B91C1C]">2</p>
        </Card>
        <Card className="p-4" onClick={() => navigate("/inventory/overview")}>
          <p className="text-xs font-medium text-slate-500">
            8 × 4 Stock Matrix
          </p>
          <p className="mt-1 text-sm font-semibold text-[#B91C1C]">
            View Matrix →
          </p>
        </Card>
      </div>
    </div>
  );
};

/* ============================================================================
 * 14. HOSPITAL REPRESENTATIVE PORTAL (/hospital/*) — SCREEN-LEVEL FRONTEND
 * ========================================================================== */
const HospitalPortal: React.FC = () => {
  const { path, navigate, requisitions } = useApp();

  if (path === "/hospital/register") {
    return <HospitalRegistrationView />;
  }

  if (path === "/hospital/pending") {
    return <AccountStatusPage status="Pending Approval" />;
  }

  if (path === "/hospital/requisitions/new") {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <PageHeader
          title="New Hospital Blood Requisition"
          subtitle="Submit a facility blood requisition to the Blood Bank."
          backTo="/hospital/requisitions"
          backLabel="Requisition List"
        />
        <PendingBackendBanner
          featureLabel="Hospital Requisition Submission"
          detail="Screen-level frontend form. Live requisition submission and inventory reservation will be connected during backend integration."
        />
        <Card className="p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Blood Group
              </label>
              <select className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Component
              </label>
              <select className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                {BLOOD_COMPONENTS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                defaultValue={2}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Required Date
              </label>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Urgency
              </label>
              <select className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                {URGENCY_LEVELS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Department
            </label>
            <input
              type="text"
              placeholder="e.g., Surgery / ICU"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Notes</label>
            <textarea
              rows={2}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end">
            <Button disabled>Submit Requisition (Awaiting Backend)</Button>
          </div>
        </Card>
      </div>
    );
  }

  const reqDetailMatch = path.match(/^\/hospital\/requisitions\/([^/]+)$/);
  if (reqDetailMatch && reqDetailMatch[1] !== "new") {
    const req = requisitions.find(
      (r) => r.id === decodeURIComponent(reqDetailMatch[1]),
    );
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Requisition — ${req?.referenceCode || "Not Found"}`}
          subtitle="Lifecycle: Pending Review → Approved / Partially Approved / Rejected → Dispatched → Received / Discrepancy Reported → Resolved"
          backTo="/hospital/requisitions"
          backLabel="Requisition List"
        />
        {!req ? (
          <EmptyState
            title="Requisition not found"
            description="Invalid requisition reference."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="p-5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <Badge tone="red">
                  {req.bloodGroup} • {req.component} ({req.quantityRequested})
                </Badge>
                <Badge tone="blue">{req.status}</Badge>
              </div>
              <p className="pt-2">
                <strong>Department:</strong> {req.department}
              </p>
              <p>
                <strong>Required Date:</strong> {formatDate(req.requiredDate)}
              </p>
              <p>
                <strong>Notes:</strong> {req.notes}
              </p>
            </Card>
            <Card className="p-5">
              <h2 className="mb-3 text-sm font-bold text-slate-900">
                Requisition Timeline
              </h2>
              <div className="space-y-3">
                {req.timeline.map((t, i) => (
                  <div
                    key={i}
                    className="border-l-2 border-[#B91C1C] pl-3 text-xs"
                  >
                    <p className="font-semibold text-slate-900">{t.status}</p>
                    <p className="text-slate-600">{t.note}</p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateTime(t.timestamp)}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    );
  }

  if (path === "/hospital/requisitions") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Hospital Requisition List"
          subtitle="Track blood requisitions submitted by your hospital."
          actions={
            <Button
              size="sm"
              onClick={() => navigate("/hospital/requisitions/new")}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              New Requisition
            </Button>
          }
        />
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Blood & Component</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requisitions.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    {r.referenceCode}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="red">
                      {r.bloodGroup} • {r.component}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">{r.quantityRequested}</td>
                  <td className="px-4 py-3">{r.department}</td>
                  <td className="px-4 py-3">
                    <Badge tone="blue">{r.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate(`/hospital/requisitions/${r.id}`)}
                    >
                      Details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  if (path === "/hospital/fulfilment") {
    const dispatched = requisitions.filter((r) => r.status === "Dispatched");
    return (
      <div className="space-y-6">
        <PageHeader
          title="Fulfilment & Sent-vs-Received Comparison"
          subtitle="Inspect dispatched cold-chain consignments and compare Sent vs. Received quantities."
        />
        <PendingBackendBanner
          featureLabel="Receipt Confirmation & Discrepancy Reporting"
          detail="Screen-level fulfilment view. Live receipt sign-off and discrepancy resolution are awaiting backend integration."
        />
        {dispatched.map((d) => (
          <Card key={d.id} className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold">
                {d.referenceCode}
              </span>
              <Badge tone="blue">{d.status}</Badge>
            </div>
            <p className="text-xs text-slate-600">{d.dispatchNote}</p>
            <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <div>
                <p className="text-slate-500">Sent by Blood Bank</p>
                <p className="text-base font-bold text-slate-900">
                  {d.quantityDispatched || d.quantityRequested} Units
                </p>
              </div>
              <div>
                <p className="text-slate-500">Received at Hospital</p>
                <p className="text-base font-bold text-slate-900">
                  Awaiting Receipt Confirmation
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" disabled>
                Confirm Receipt (Awaiting Backend)
              </Button>
              <Button size="sm" variant="danger" disabled>
                Report Discrepancy (Awaiting Backend)
              </Button>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (path === "/hospital/reports") {
    return (
      <RoleReportView
        role="hospital_representative"
        title="Hospital Requisition Reports"
      />
    );
  }

  if (path === "/hospital/notifications") {
    return <RoleNotificationsPage role="hospital_representative" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hospital Representative Dashboard"
        subtitle="Square Hospital Ltd. — Blood requisition tracking and dispatch fulfilment."
        actions={
          <Button
            size="sm"
            onClick={() => navigate("/hospital/requisitions/new")}
          >
            New Blood Requisition
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card
          className="p-4"
          onClick={() => navigate("/hospital/requisitions")}
        >
          <p className="text-xs font-medium text-slate-500">
            Total Requisitions
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {requisitions.length}
          </p>
        </Card>
        <Card className="p-4" onClick={() => navigate("/hospital/fulfilment")}>
          <p className="text-xs font-medium text-slate-500">
            In Transit / Dispatched
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {requisitions.filter((r) => r.status === "Dispatched").length}
          </p>
        </Card>
        <Card className="p-4" onClick={() => navigate("/hospital/register")}>
          <p className="text-xs font-medium text-slate-500">
            Organization Status
          </p>
          <p className="mt-1 text-sm font-bold text-emerald-800">Approved</p>
        </Card>
      </div>
    </div>
  );
};

const HospitalRegistrationView: React.FC = () => {
  const { navigate } = useApp();
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [address, setAddress] = useState("");
  const [department, setDepartment] = useState("");
  const [representativeName, setRepresentativeName] = useState("");
  const [representativeEmail, setRepresentativeEmail] = useState("");
  const [representativePhone, setRepresentativePhone] = useState("");
  const [selectedDocument, setSelectedDocument] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState("");

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      <PageHeader
        title="Hospital Organization Registration"
        subtitle="Hospitals register as separate organizations. A Blood Bank Officer must verify and approve the registration before requisition access is granted."
        backTo="/signin"
        backLabel="Sign In"
      />
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs leading-relaxed text-blue-900">
        Sign in with Google before submitting. Your registration document will
        be uploaded privately and sent to the Blood Bank Officer for review.
      </div>
      <Card className="space-y-5 p-6">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Organization Details
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Enter the hospital's official registration information.
          </p>
        </div>
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setSubmissionError("");
            if (!selectedDocument) {
              setSubmissionError(
                "Please select the hospital registration document.",
              );
              return;
            }
            setIsSubmitting(true);
            try {
              const { data: authData, error: authError } =
                await supabase.auth.getUser();
              if (authError || !authData.user) {
                throw new Error(
                  "Please sign in with Google before submitting your hospital application.",
                );
              }

              const allowedTypes = [
                "application/pdf",
                "image/jpeg",
                "image/png",
              ];
              if (!allowedTypes.includes(selectedDocument.type)) {
                throw new Error(
                  "Only PDF, JPG, and PNG documents are accepted.",
                );
              }
              if (selectedDocument.size > 10 * 1024 * 1024) {
                throw new Error("The document must be 10 MB or smaller.");
              }

              const safeFileName = selectedDocument.name
                .normalize("NFKD")
                .replace(/[^a-zA-Z0-9._-]/g, "-")
                .replace(/-+/g, "-");
              const documentPath = `${authData.user.id}/${crypto.randomUUID()}-${safeFileName}`;

              const { error: uploadError } = await supabase.storage
                .from("hospital-documents")
                .upload(documentPath, selectedDocument, {
                  contentType: selectedDocument.type,
                  upsert: false,
                });
              if (uploadError) throw uploadError;

              const { error: applicationError } = await supabase.rpc(
                "submit_hospital_application",
                {
                  p_hospital_name: hospitalName,
                  p_registration_number: registrationNumber,
                  p_hospital_address: address,
                  p_district: district,
                  p_upazila: upazila || null,
                  p_representative_name: representativeName,
                  p_representative_email: representativeEmail
                    .trim()
                    .toLowerCase(),
                  p_representative_phone: representativePhone,
                  p_representative_department: department || null,
                  p_document_path: documentPath,
                },
              );
              if (applicationError) throw applicationError;

              navigate("/hospital/pending");
            } catch (error) {
              setSubmissionError(
                error instanceof Error
                  ? error.message
                  : "The application could not be submitted. Please try again.",
              );
            } finally {
              setIsSubmitting(false);
            }
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Official Hospital Name <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                required
                value={hospitalName}
                onChange={(event) => setHospitalName(event.target.value)}
                placeholder="Registered hospital name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                DGHS Registration Number{" "}
                <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                required
                value={registrationNumber}
                onChange={(event) => setRegistrationNumber(event.target.value)}
                placeholder="Official registration number"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Department / Unit <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                required
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                placeholder="e.g. Blood Transfusion Department"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Full Hospital Address <span className="text-[#B91C1C]">*</span>
              </label>
              <textarea
                required
                rows={2}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Street, area, building and other address details"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
          </div>
          <LocationSelect
            district={district}
            upazila={upazila}
            onDistrictChange={setDistrict}
            onUpazilaChange={setUpazila}
          />

          <div className="border-t border-slate-100 pt-4">
            <h2 className="text-sm font-bold text-slate-900">
              Authorized Representative
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              This person will manage the hospital's Blood Connect account after
              approval.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Representative Full Name{" "}
                <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                required
                value={representativeName}
                onChange={(event) => setRepresentativeName(event.target.value)}
                placeholder="Full name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Official Email <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                required
                type="email"
                value={representativeEmail}
                onChange={(event) => setRepresentativeEmail(event.target.value)}
                placeholder="name@hospital.org"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Contact Number <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                required
                type="tel"
                value={representativePhone}
                onChange={(event) => setRepresentativePhone(event.target.value)}
                placeholder="+8801XXXXXXXXX"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Supporting Registration Document{" "}
                <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                required
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(event) =>
                  setSelectedDocument(event.target.files?.[0] ?? null)
                }
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-red-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#B91C1C]"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                PDF, JPG or PNG, maximum 10 MB. Uploaded to private storage.
              </p>
              {selectedDocument && (
                <p className="mt-1 truncate text-[11px] text-slate-600">
                  Selected: {selectedDocument.name}
                </p>
              )}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
            After secure submission, the hospital representative account will
            remain <strong className="text-slate-800">Pending Approval</strong>{" "}
            until a Blood Bank Officer verifies the organization and
            registration documents. Approval is not automatic.
          </div>
          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/signin")}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting…" : "Submit for Verification"}
            </Button>
          </div>
        </form>
        {submissionError && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs leading-relaxed text-red-900"
          >
            <strong>Submission failed.</strong> {submissionError}
          </div>
        )}
      </Card>
    </div>
  );
};

/* ============================================================================
 * 15. SYSTEM ADMINISTRATOR PORTAL (/admin/*)
 * ========================================================================== */
const SystemAdminPortal: React.FC = () => {
  const {
    path,
    navigate,
    users,
    settings,
    auditLogs,
    createStaffAccount,
    updateStaffRoleOrStatus,
    updatePlatformSettings,
    addToast,
  } = useApp();

  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPhone, setStaffPhone] = useState("");
  const [staffRole, setStaffRole] = useState<UserRole>("blood_bank_officer");
  const [batchSize, setBatchSize] = useState(
    String(settings.donorInvitationBatchSize),
  );
  const [windowHours, setWindowHours] = useState(
    String(settings.donorResponseWindowHours),
  );

  if (path === "/admin/staff") {
    const staffMembers = users.filter((u) => u.role !== "individual");
    return (
      <div className="space-y-6">
        <PageHeader
          title="Staff Management & Role Assignment"
          subtitle="Provision staff accounts and assign operational roles. Public role selection is disabled."
        />

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-bold text-slate-900">
            Create Staff Account
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!staffName.trim() || !staffEmail.trim()) {
                addToast("Name and email are required.", "error");
                return;
              }
              try {
                await createStaffAccount({
                  name: staffName.trim(),
                  email: staffEmail.trim(),
                  phone: staffPhone.trim(),
                  role: staffRole,
                });
                setStaffName("");
                setStaffEmail("");
                setStaffPhone("");
                addToast("Staff invitation created successfully.", "success");
              } catch (error) {
                addToast(
                  error instanceof Error
                    ? error.message
                    : "Failed to create staff account.",
                  "error",
                );
              }
            }}
            className="grid grid-cols-1 gap-3 sm:grid-cols-4"
          >
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Staff full name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder="Official email"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as UserRole)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="blood_bank_officer">Blood Bank Officer</option>
              <option value="laboratory_staff">Laboratory Staff</option>
              <option value="inventory_officer">Inventory Officer</option>
              <option value="hospital_representative">
                Hospital Representative
              </option>
              <option value="system_admin">System Administrator</option>
            </select>
            <Button type="submit">Create Staff Account</Button>
          </form>
        </Card>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Staff Member</th>
                  <th className="px-4 py-3">Assigned Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staffMembers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={async (e) => {
                          await updateStaffRoleOrStatus(u.id, {
                            role: e.target.value as UserRole,
                          });
                          addToast("Staff role updated.", "success");
                        }}
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        <option value="blood_bank_officer">
                          Blood Bank Officer
                        </option>
                        <option value="laboratory_staff">
                          Laboratory Staff
                        </option>
                        <option value="inventory_officer">
                          Inventory Officer
                        </option>
                        <option value="hospital_representative">
                          Hospital Representative
                        </option>
                        <option value="system_admin">
                          System Administrator
                        </option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={u.accountStatus === "Active" ? "green" : "red"}
                      >
                        {u.accountStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant={
                          u.accountStatus === "Active" ? "danger" : "secondary"
                        }
                        onClick={async () => {
                          await updateStaffRoleOrStatus(u.id, {
                            accountStatus:
                              u.accountStatus === "Active"
                                ? "Deactivated"
                                : "Active",
                          });
                          addToast("Account status updated.", "success");
                        }}
                      >
                        {u.accountStatus === "Active"
                          ? "Deactivate"
                          : "Activate"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  }

  if (path === "/admin/settings") {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <PageHeader
          title="Platform Settings"
          subtitle="Configure Feature 1 donor matching batch size and response window parameters."
        />
        <Card className="p-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const b = Math.max(1, Number(batchSize) || 3);
              const w = Math.max(1, Number(windowHours) || 12);
              await updatePlatformSettings({
                donorInvitationBatchSize: b,
                donorResponseWindowHours: w,
              });
              addToast("Matching settings updated.", "success");
            }}
            className="space-y-4"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Donor Invitation Batch Size
              </label>
              <input
                type="number"
                min={1}
                value={batchSize}
                onChange={(e) => setBatchSize(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Donor Response Window (Hours)
              </label>
              <input
                type="number"
                min={1}
                value={windowHours}
                onChange={(e) => setWindowHours(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit">Save Settings</Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  if (path === "/admin/deactivations") {
    const deactivationQueue = users.filter((u) => u.deactivationRequested);
    return (
      <div className="space-y-6">
        <PageHeader
          title="Account Deactivation Requests"
          subtitle="Review user-submitted account deactivation requests."
        />
        {deactivationQueue.length === 0 ? (
          <EmptyState
            title="No pending deactivation requests"
            description="User deactivation requests submitted from Individual Settings appear here."
          />
        ) : (
          <div className="space-y-3">
            {deactivationQueue.map((u) => (
              <Card key={u.id} className="p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-bold text-slate-900">
                      {u.name} ({u.email})
                    </p>
                    <p className="text-xs text-slate-600">
                      Reason: {u.deactivationReason || "Not specified"}
                    </p>
                  </div>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={async () => {
                      await updateStaffRoleOrStatus(u.id, {
                        accountStatus: "Deactivated",
                        deactivationRequested: false,
                      });
                      addToast(`Account ${u.name} deactivated.`, "success");
                    }}
                  >
                    Approve Deactivation
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (path === "/admin/audit") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Read-Only Audit Log"
          subtitle="Immutable operational trace across Blood Connect roles."
        />
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td className="px-4 py-3 font-medium">{log.actorName}</td>
                  <td className="px-4 py-3 font-mono text-xs">{log.action}</td>
                  <td className="px-4 py-3 font-mono text-xs">{log.target}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {log.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  if (path === "/admin/reports") {
    return (
      <RoleReportView role="system_admin" title="System Governance Reports" />
    );
  }

  if (path === "/admin/notifications") {
    return <RoleNotificationsPage role="system_admin" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Administrator Dashboard"
        subtitle="Staff role provisioning, donor matching parameters, and audit oversight."
        actions={
          <Button size="sm" onClick={() => navigate("/admin/staff")}>
            Manage Staff Accounts
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4" onClick={() => navigate("/admin/staff")}>
          <p className="text-xs font-medium text-slate-500">
            Total Users & Staff
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {users.length}
          </p>
        </Card>
        <Card className="p-4" onClick={() => navigate("/admin/settings")}>
          <p className="text-xs font-medium text-slate-500">
            Donor Batch Size / Window
          </p>
          <p className="mt-1 text-lg font-bold text-slate-900">
            {settings.donorInvitationBatchSize} donors /{" "}
            {settings.donorResponseWindowHours}h
          </p>
        </Card>
        <Card className="p-4" onClick={() => navigate("/admin/audit")}>
          <p className="text-xs font-medium text-slate-500">
            Audit Log Entries
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {auditLogs.length}
          </p>
        </Card>
      </div>
    </div>
  );
};

/* ============================================================================
 * 16. SHARED ROLE REPORT PAGE (TABLES + FILTERS, NO DECORATIVE CHARTS)
 * ========================================================================== */
const RoleReportView: React.FC<{ role: UserRole; title: string }> = ({
  role,
  title,
}) => {
  const { requests, labRecords, bloodUnits, requisitions, auditLogs } =
    useApp();
  const [dateFrom, setDateFrom] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const rows = useMemo(() => {
    if (role === "blood_bank_officer") {
      return requests
        .filter((r) => statusFilter === "ALL" || r.status === statusFilter)
        .filter((r) => !dateFrom || r.createdAt.slice(0, 10) >= dateFrom)
        .map((r) => ({
          ref: r.referenceCode,
          subject: `${r.patientName} (${r.bloodGroup} ${r.component})`,
          status: r.status,
          date: formatDate(r.createdAt),
        }));
    }
    if (role === "laboratory_staff") {
      return labRecords
        .filter((r) => statusFilter === "ALL" || r.stage === statusFilter)
        .map((r) => ({
          ref: r.id,
          subject: `${r.unitCode} — ${r.bloodGroup} ${r.component}`,
          status: r.stage,
          date: formatDate(r.collectedAt),
        }));
    }
    if (role === "inventory_officer") {
      return bloodUnits
        .filter((u) => statusFilter === "ALL" || u.status === statusFilter)
        .map((u) => ({
          ref: u.unitCode,
          subject: `${u.bloodGroup} ${u.component} (${u.storageLocation})`,
          status: u.status,
          date: formatDate(u.expiryDate),
        }));
    }
    if (role === "hospital_representative") {
      return requisitions
        .filter((r) => statusFilter === "ALL" || r.status === statusFilter)
        .map((r) => ({
          ref: r.referenceCode,
          subject: `${r.bloodGroup} ${r.component} (${r.quantityRequested} units)`,
          status: r.status,
          date: formatDate(r.createdAt),
        }));
    }
    return auditLogs.map((a) => ({
      ref: a.id,
      subject: `${a.action} — ${a.target}`,
      status: a.actorRole,
      date: formatDate(a.timestamp),
    }));
  }, [
    role,
    requests,
    labRecords,
    bloodUnits,
    requisitions,
    auditLogs,
    dateFrom,
    statusFilter,
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle="Filtered operational summary table (no decorative charts)."
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              From Date
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Status Filter
            </label>
            <input
              type="text"
              value={statusFilter === "ALL" ? "" : statusFilter}
              onChange={(e) => setStatusFilter(e.target.value.trim() || "ALL")}
              placeholder="All statuses (or type exact status)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="flex items-end">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800">
              Matching Records: {rows.length}
            </div>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Details</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.ref}>
                <td className="px-4 py-3 font-mono text-xs font-bold">
                  {row.ref}
                </td>
                <td className="px-4 py-3">{row.subject}</td>
                <td className="px-4 py-3">
                  <Badge tone="slate">{row.status}</Badge>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{row.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

/* ============================================================================
 * 17. APPLICATION PROVIDER & ROLE-GUARDED ROUTER
 * ========================================================================== */
const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [path, setPath] = useState<string>(() =>
    typeof window !== "undefined" ? window.location.pathname : "/",
  );

  useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname);
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);
  const [users, setUsers] = useState<UserProfile[]>(INITIAL_USERS);
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [previewAccountState, setPreviewAccountState] =
    useState<AccountStatus | null>(null);

  const [requests, setRequests] = useState<BloodRequest[]>(INITIAL_REQUESTS);
  const [invitations, setInvitations] =
    useState<DonorInvitation[]>(INITIAL_INVITATIONS);
  const [appointments] = useState<AppointmentRecord[]>(INITIAL_APPOINTMENTS);
  const [donations] = useState<DonationRecord[]>(INITIAL_DONATIONS);
  const [labRecords] = useState<LabRecord[]>(INITIAL_LAB_RECORDS);
  const [bloodUnits] = useState<BloodUnit[]>(INITIAL_UNITS);
  const [movements] = useState<InventoryMovement[]>(INITIAL_MOVEMENTS);
  const [thresholds] = useState<StockThreshold[]>(INITIAL_THRESHOLDS);
  const [hospitals, setHospitals] =
    useState<HospitalOrganization[]>(INITIAL_HOSPITALS);
  const [requisitions] = useState<HospitalRequisition[]>(INITIAL_REQUISITIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS,
  );
  const [auditLogs, setAuditLogs] =
    useState<AuditLogItem[]>(INITIAL_AUDIT_LOGS);
  const [settings, setSettings] = useState<PlatformSettings>({
    donorInvitationBatchSize: 2,
    donorResponseWindowHours: 12,
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const currentUser = useMemo(
    () => users.find((u) => u.id === activeUserId) || null,
    [users, activeUserId],
  );

  // Restore the authenticated Supabase user and load their database-backed role/profile.
  // Mock accounts remain available only through the development preview inspector.
  useEffect(() => {
    let alive = true;

    const loadAuthenticatedProfile = async (authUser: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) => {
      // Check whether this Google account has a pending staff invitation.
      const { data: acceptanceData, error: acceptanceError } =
        await supabase.functions.invoke("accept-staff-invitation", {
          body: {},
        });

      if (!alive) return;

      const acceptanceStatus = (
        acceptanceError as { context?: { status?: number } } | null
      )?.context?.status;

      if (acceptanceError && acceptanceStatus !== 404) {
        console.error(
          "Staff invitation acceptance check failed:",
          acceptanceError,
        );
        addAuthNotice(
          "We couldn't verify your staff invitation. Your existing account role will be retained.",
        );
      }

      if (acceptanceData?.result?.success) {
        console.log("Staff invitation accepted:", acceptanceData.result);
      }
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, role, account_status, full_name, phone, blood_group, district, upazila, interested_to_donate, is_available_to_donate, availability_updated_at, onboarding_completed",
        )
        .eq("id", authUser.id)
        .maybeSingle();

      if (!alive) return;
      if (error || !data) {
        setActiveUserId(null);
        addAuthNotice(
          error?.message ||
            "Your account profile could not be found. Please contact support.",
        );
        return;
      }

      const roleMap: Record<string, UserRole> = {
        individual: "individual",
        hospital_representative: "hospital_representative",
        blood_bank_officer: "blood_bank_officer",
        laboratory_staff: "laboratory_staff",
        inventory_officer: "inventory_officer",
        system_administrator: "system_admin",
        system_admin: "system_admin",
      };
      const statusMap: Record<string, AccountStatus> = {
        active: "Active",
        pending_approval: "Pending Approval",
        rejected: "Rejected",
        deactivated: "Deactivated",
      };
      const role = roleMap[String(data.role)] || "individual";
      const profile: UserProfile = {
        id: String(data.id),
        name: String(
          data.full_name ||
            authUser.user_metadata?.full_name ||
            authUser.user_metadata?.name ||
            authUser.email?.split("@")[0] ||
            "Blood Connect User",
        ),
        email: authUser.email || "",
        phone: String(data.phone || ""),
        role,
        accountStatus:
          statusMap[String(data.account_status)] || "Pending Approval",
        bloodGroup: data.blood_group || undefined,
        district: data.district || undefined,
        upazila: data.upazila || undefined,
        isAvailableToDonate: Boolean(data.is_available_to_donate),
        availabilityUpdatedAt: data.availability_updated_at || undefined,
        onboardingCompleted: Boolean(data.onboarding_completed),
      };

      setUsers((previous) => [
        ...previous.filter((user) => user.id !== profile.id),
        profile,
      ]);
      setActiveUserId(profile.id);
      // Load this individual's saved blood requests from Supabase.
      if (
        (role === "individual" && profile.onboardingCompleted) ||
        role === "blood_bank_officer"
      ) {
        const requestQuery = supabase.from("blood_requests").select("*");
        const { data: requestRows, error: requestsError } =
          role === "individual"
            ? await requestQuery
                .eq("requester_id", profile.id)
                .order("created_at", { ascending: false })
            : await requestQuery.order("created_at", { ascending: false });

        if (!alive) return;

        if (requestsError) {
          console.error("Failed to load blood requests:", requestsError);
          addAuthNotice("Your saved blood requests could not be loaded.");
        } else {
          const rows = requestRows ?? [];
          let historyRows = [];

          if (rows.length > 0) {
            const { data: savedHistory, error: historyError } = await supabase
              .from("blood_request_history")
              .select("*")
              .in(
                "request_id",
                rows.map((request) => request.id),
              )
              .order("created_at", { ascending: true });

            if (!alive) return;

            if (historyError) {
              console.error("Failed to load request history:", historyError);
              addAuthNotice("Request history could not be loaded.");
            } else {
              historyRows = savedHistory ?? [];
            }
          }

          const loadedRequests: BloodRequest[] = rows.map((row) => ({
            id: row.id,
            referenceCode: row.reference_code,
            requesterId: row.requester_id,
            requesterName: row.requester_name,
            requesterEmail: row.requester_email,
            requesterPhone: row.requester_phone,
            patientName: row.patient_name,
            bloodGroup: row.blood_group,
            component: row.component,
            quantity: row.quantity,
            requiredDate: row.required_date,
            urgency: row.urgency,
            hospitalName: row.hospital_name,
            hospitalAddress: row.hospital_address,
            district: row.district,
            upazila: row.upazila,
            department: row.department,
            reason: row.reason,
            supportingDocument: row.supporting_document_path ?? undefined,
            status: row.status,
            rejectionReason: row.rejection_reason ?? undefined,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            batchCount: row.batch_count,
            history: historyRows
              .filter((entry) => entry.request_id === row.id)
              .map((entry) => ({
                id: entry.id,
                status: entry.status,
                note: entry.note,
                actor: entry.actor_name,
                timestamp: entry.created_at,
              })),
          }));

          if (!alive) return;

          if (role === "blood_bank_officer") {
            setRequests(loadedRequests);
          } else {
            setRequests((previous) => [
              ...loadedRequests,
              ...previous.filter(
                (request) => request.requesterId !== profile.id,
              ),
            ]);
          }
        }
      }

      if (
        profile.accountStatus === "Pending Approval" &&
        role === "hospital_representative"
      ) {
        setPath("/hospital/pending");
      }
      // Load saved donor invitations for the signed-in individual.
      if (role === "individual" && profile.onboardingCompleted) {
        const { data: invitationRows, error: invitationsError } =
          await supabase.rpc("get_my_donor_invitations");

        if (!alive) return;

        if (invitationsError) {
          console.error("Failed to load donor invitations:", invitationsError);
          addAuthNotice("Your donor invitations could not be loaded.");
        } else {
          const loadedInvitations: DonorInvitation[] = (
            (invitationRows ?? []) as Record<string, any>[]
          ).map((row) => ({
            id: row.id,
            requestId: row.request_id,
            requestReference: row.reference_code,
            donorId: row.donor_id,
            donorName: profile.name,
            donorEmail: profile.email,
            donorPhone: profile.phone,
            donorBloodGroup: row.blood_group,
            donorDistrict: profile.district || "",
            donorUpazila: profile.upazila || "",
            matchRank: row.match_rank,
            batchNumber: row.batch_number,
            bloodGroup: row.blood_group,
            component: row.component,
            quantity: row.quantity,
            hospitalName: row.hospital_name,
            location: `${row.upazila}, ${row.district}`,
            requiredDate: row.required_date,
            responseDeadline: row.response_deadline,
            deliveryStatus: "Delivered",
            status: row.status as DonorInvitation["status"],
            createdAt: row.created_at,
            respondedAt: row.responded_at,
          }));

          setInvitations((previous) => [
            ...loadedInvitations,
            ...previous.filter(
              (invitation) =>
                !loadedInvitations.some(
                  (loaded) => loaded.id === invitation.id,
                ),
            ),
          ]);
        }
      } else if (role === "individual" && !profile.onboardingCompleted) {
        setPath("/register/individual");
      } else if (
        window.location.pathname === "/" ||
        window.location.pathname === "/signin" ||
        window.location.pathname === "/hospital/register"
      ) {
        setPath(ROLE_DEFAULT_HOME[role]);
      }
    };

    const addAuthNotice = (message: string) => {
      setToasts((previous) => [
        ...previous,
        {
          id: `auth-${Date.now()}`,
          message,
          type: "error",
        },
      ]);
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) {
        addAuthNotice(error.message);
        return;
      }
      if (data.session?.user) void loadAuthenticatedProfile(data.session.user);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_OUT" || !session?.user) {
          if (alive) setActiveUserId(null);
          return;
        }
        // Defer database work until after the auth callback returns.
        Promise.resolve().then(() => {
          if (alive) void loadAuthenticatedProfile(session.user);
        });
      },
    );

    return () => {
      alive = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const navigate = (to: string) => {
    setPreviewAccountState(null);
    if (typeof window !== "undefined" && window.location.pathname !== to) {
      window.history.pushState({}, "", to);
    }
    setPath(to);
  };

  const addToast = (
    message: string,
    type: "success" | "error" | "info" = "info",
  ) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const appendAudit = (action: string, target: string, details: string) => {
    setAuditLogs((prev) => [
      {
        id: `AUD-${1000 + prev.length + 1}`,
        timestamp: new Date().toISOString(),
        actorName: currentUser?.name || "System",
        actorRole: currentUser?.role || "system_admin",
        action,
        target,
        details,
      },
      ...prev,
    ]);
  };

  const setPreviewUserById = (userId: string | null) => {
    setPreviewAccountState(null);
    setActiveUserId(userId);
    if (!userId) {
      setPath("/");
      return;
    }
    const found = users.find((u) => u.id === userId);
    if (found) {
      setPath(ROLE_DEFAULT_HOME[found.role]);
    }
  };

  // Feature 1: Create Blood Request -> Pending Review -> Shared Store

  const createBloodRequest: AppContextValue["createBloodRequest"] = async (
    input,
  ) => {
    const { data: requestId, error } = await supabase.rpc(
      "create_blood_request",
      {
        p_requester_name: input.requesterName,
        p_requester_email: input.requesterEmail,
        p_requester_phone: input.requesterPhone,
        p_patient_name: input.patientName,
        p_blood_group: input.bloodGroup,
        p_component: input.component,
        p_quantity: input.quantity,
        p_required_date: input.requiredDate,
        p_urgency: input.urgency,
        p_hospital_name: input.hospitalName,
        p_hospital_address: input.hospitalAddress,
        p_district: input.district,
        p_upazila: input.upazila,
        p_department: input.department,
        p_reason: input.reason,
        p_supporting_document_path: input.supportingDocument ?? null,
      },
    );

    if (error) {
      console.error("Failed to create blood request:", error);
      throw new Error(error.message);
    }

    const { data: savedRequest, error: fetchError } = await supabase
      .from("blood_requests")
      .select("*")
      .eq("id", requestId)
      .single();

    if (fetchError) {
      console.error("Request created but could not be loaded:", fetchError);
      throw new Error(fetchError.message);
    }

    const { data: history, error: historyError } = await supabase
      .from("blood_request_history")
      .select("*")
      .eq("request_id", requestId)
      .order("created_at", { ascending: true });

    if (historyError) {
      console.error("Could not load request history:", historyError);
      throw new Error(historyError.message);
    }

    const newReq: BloodRequest = {
      id: savedRequest.id,
      referenceCode: savedRequest.reference_code,
      requesterId: savedRequest.requester_id,
      requesterName: savedRequest.requester_name,
      requesterEmail: savedRequest.requester_email,
      requesterPhone: savedRequest.requester_phone,
      patientName: savedRequest.patient_name,
      bloodGroup: savedRequest.blood_group,
      component: savedRequest.component,
      quantity: savedRequest.quantity,
      requiredDate: savedRequest.required_date,
      urgency: savedRequest.urgency,
      hospitalName: savedRequest.hospital_name,
      hospitalAddress: savedRequest.hospital_address,
      district: savedRequest.district,
      upazila: savedRequest.upazila,
      department: savedRequest.department,
      reason: savedRequest.reason,
      supportingDocument: savedRequest.supporting_document_path ?? undefined,
      status: savedRequest.status,
      rejectionReason: savedRequest.rejection_reason ?? undefined,
      createdAt: savedRequest.created_at,
      updatedAt: savedRequest.updated_at,
      batchCount: savedRequest.batch_count,
      history: (history ?? []).map((entry) => ({
        id: entry.id,
        status: entry.status,
        note: entry.note,
        actor: entry.actor_name,
        timestamp: entry.created_at,
      })),
    };

    setRequests((prev) => [newReq, ...prev]);

    appendAudit(
      "CREATE_BLOOD_REQUEST",
      newReq.referenceCode,
      "Status: Pending Review",
    );

    return newReq;
  };

  const updateBloodRequest: AppContextValue["updateBloodRequest"] = async (
    id,
    updates,
  ) => {
    const existingRequest = requests.find((request) => request.id === id);

    if (!existingRequest) {
      throw new Error("Blood request not found.");
    }

    if (existingRequest.status !== "Pending Review") {
      throw new Error("Only pending requests can be edited.");
    }

    const { error } = await supabase.rpc("update_blood_request", {
      p_request_id: id,
      p_quantity: updates.quantity ?? existingRequest.quantity,
      p_required_date: updates.requiredDate ?? existingRequest.requiredDate,
      p_urgency: updates.urgency ?? existingRequest.urgency,
      p_reason: updates.reason ?? existingRequest.reason,
      p_department: updates.department ?? existingRequest.department,
    });

    if (error) {
      console.error("Failed to update blood request:", error);
      throw new Error(error.message);
    }

    const now = new Date().toISOString();

    setRequests((prev) =>
      prev.map((request) =>
        request.id === id
          ? {
              ...request,
              ...updates,
              updatedAt: now,
              history: [
                ...request.history,
                {
                  id: `h-${Date.now()}`,
                  status: "Pending Review",
                  note: "Request details updated by requester while Pending Review.",
                  actor: currentUser?.name || request.requesterName,
                  timestamp: now,
                },
              ],
            }
          : request,
      ),
    );
  };

  const cancelBloodRequest: AppContextValue["cancelBloodRequest"] = async (
    id,
  ) => {
    const existingRequest = requests.find((request) => request.id === id);

    if (!existingRequest) {
      throw new Error("Blood request not found.");
    }

    if (existingRequest.status !== "Pending Review") {
      throw new Error("Only pending requests can be cancelled.");
    }

    const { error } = await supabase.rpc("cancel_blood_request", {
      p_request_id: id,
    });

    if (error) {
      console.error("Failed to cancel blood request:", error);
      throw new Error(error.message);
    }

    const now = new Date().toISOString();

    setRequests((prev) =>
      prev.map((request) =>
        request.id === id
          ? {
              ...request,
              status: "Cancelled",
              updatedAt: now,
              history: [
                ...request.history,
                {
                  id: `h-${Date.now()}`,
                  status: "Cancelled",
                  note: "Cancelled by requester while Pending Review.",
                  actor: currentUser?.name || request.requesterName,
                  timestamp: now,
                },
              ],
            }
          : request,
      ),
    );
  };

  const officerApproveRequest = async (requestId: string) => {
    const { error } = await supabase.rpc("approve_blood_request", {
      p_request_id: requestId,
    });

    if (error) {
      console.error("Failed to approve blood request:", error);
      throw new Error(error.message || "Could not approve request.");
    }

    const now = new Date().toISOString();

    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: "Approved",
              updatedAt: now,
              history: [
                ...r.history,
                {
                  id: `h-${Date.now()}`,
                  status: "Approved",
                  note: "Approved by Blood Bank Officer for donor matching.",
                  actor: currentUser?.name || "Blood Bank Officer",
                  timestamp: now,
                },
              ],
            }
          : r,
      ),
    );

    appendAudit("APPROVE_REQUEST", requestId, "Approved by Blood Bank Officer");
  };

  const officerRejectRequest = async (requestId: string, reason: string) => {
    const { error } = await supabase.rpc("reject_blood_request", {
      p_request_id: requestId,
      p_reason: reason,
    });

    if (error) {
      console.error("Failed to reject blood request:", error);
      window.alert(`Could not reject request: ${error.message}`);
      return;
    }

    const now = new Date().toISOString();

    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: "Rejected",
              rejectionReason: reason,
              updatedAt: now,
              history: [
                ...r.history,
                {
                  id: `h-${Date.now()}`,
                  status: "Rejected",
                  note: `Rejected: ${reason}`,
                  actor: currentUser?.name || "Blood Bank Officer",
                  timestamp: now,
                },
              ],
            }
          : r,
      ),
    );

    appendAudit("REJECT_REQUEST", requestId, reason);
  };

  const officerCompleteRequest = async (requestId: string) => {
    const { error } = await supabase.rpc("complete_blood_request", {
      p_request_id: requestId,
    });

    if (error) {
      console.error("Failed to complete blood request:", error);
      window.alert(`Could not complete request: ${error.message}`);
      return;
    }

    const now = new Date().toISOString();

    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: "Completed",
              updatedAt: now,
              history: [
                ...r.history,
                {
                  id: `h-${Date.now()}`,
                  status: "Completed",
                  note: "Marked Completed by Blood Bank Officer.",
                  actor: currentUser?.name || "Blood Bank Officer",
                  timestamp: now,
                },
              ],
            }
          : r,
      ),
    );

    appendAudit("COMPLETE_REQUEST", requestId, "Marked Completed");
  };

  // Exact blood group match + Available + Ranked: Same Upazila -> Same District -> Other Districts
  const getEligibleDonorsForRequest: AppContextValue["getEligibleDonorsForRequest"] =
    (request) => {
      const reqInvitations = invitations.filter(
        (i) => i.requestId === request.id,
      );

      const candidates = users.filter(
        (u) =>
          u.role === "individual" &&
          u.accountStatus === "Active" &&
          u.id !== request.requesterId &&
          u.bloodGroup === request.bloodGroup &&
          Boolean(u.isAvailableToDonate),
      );

      const tierScore = (donor: UserProfile): number => {
        if (
          donor.district?.toLowerCase() === request.district.toLowerCase() &&
          donor.upazila?.toLowerCase() === request.upazila.toLowerCase()
        ) {
          return 1;
        }
        if (donor.district?.toLowerCase() === request.district.toLowerCase()) {
          return 2;
        }
        return 3;
      };

      const sorted = [...candidates].sort(
        (a, b) => tierScore(a) - tierScore(b),
      );

      return sorted.map((donor, idx) => {
        const t = tierScore(donor);
        const existingInv = reqInvitations.find((i) => i.donorId === donor.id);
        return {
          donor,
          rank: idx + 1,
          locationTier:
            t === 1
              ? "Same Upazila"
              : t === 2
                ? "Same District"
                : "Other District",
          alreadyInvited: Boolean(existingInv),
          invitation: existingInv,
        };
      });
    };

  const inviteNextBatch = async (requestId: string): Promise<number> => {
    const req = requests.find((r) => r.id === requestId);

    if (!req) {
      throw new Error("Blood request not found.");
    }

    const { data, error } = await supabase.rpc(
      "dispatch_donor_invitation_batch",
      {
        p_request_id: requestId,
        p_batch_size: settings.donorInvitationBatchSize,
        p_response_window_hours: settings.donorResponseWindowHours,
      },
    );

    if (error) {
      console.error("Failed to dispatch donor invitation batch:", error);
      throw new Error(error.message || "Could not dispatch donor invitations.");
    }

    const createdCount = Number(data ?? 0);

    // Refresh the request from Supabase so its database status and batch count
    // are reflected in the frontend.
    const { data: updatedRequest, error: requestError } = await supabase
      .from("blood_requests")
      .select("*")
      .eq("id", requestId)
      .single();

    if (requestError) {
      console.error("Failed to refresh blood request:", requestError);
      throw new Error(
        requestError.message || "Could not refresh blood request.",
      );
    }

    const { data: historyRows, error: historyError } = await supabase
      .from("blood_request_history")
      .select("*")
      .eq("request_id", requestId)
      .order("created_at", { ascending: true });

    if (historyError) {
      console.error("Failed to refresh request history:", historyError);
      throw new Error(
        historyError.message || "Could not refresh request history.",
      );
    }

    // Keep the local request state synchronized with the database.
    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: updatedRequest.status,
              batchCount: updatedRequest.batch_count,
              updatedAt: updatedRequest.updated_at,
              history: (historyRows ?? []).map((h) => ({
                id: h.id,
                status: h.status,
                note: h.note,
                actor: h.actor_name,
                timestamp: h.created_at,
              })),
            }
          : r,
      ),
    );

    return createdCount;
  };

  const respondToInvitation = async (
    invitationId: string,
    decision: "Accepted" | "Declined",
  ) => {
    const { error } = await supabase.rpc("respond_to_donor_invitation", {
      p_invitation_id: invitationId,
      p_response: decision,
    });

    if (error) {
      console.error("Failed to respond to invitation:", error);
      throw new Error(error.message || "Could not submit your response.");
    }

    const now = new Date().toISOString();

    setInvitations((prev) =>
      prev.map((inv) =>
        inv.id === invitationId
          ? {
              ...inv,
              status: decision,
              respondedAt: now,
            }
          : inv,
      ),
    );
  };

  // Privacy Guard: Never expose raw contact info before explicit acceptance
  const getAuthorizedContactForInvitation: AppContextValue["getAuthorizedContactForInvitation"] =
    (invitationId) => {
      const inv = invitations.find((i) => i.id === invitationId);
      if (!inv || inv.status !== "Accepted") return null;
      const req = requests.find((r) => r.id === inv.requestId);
      return {
        donorName: inv.donorName,
        donorPhone: inv.donorPhone,
        requesterName: req?.requesterName || "Blood Bank Coordination Desk",
        requesterPhone: req?.requesterPhone || "01700-100001",
      };
    };

  const toggleDonorAvailability = async (
    userId: string,
    available: boolean,
  ) => {
    // Update Supabase first.
    const { error } = await supabase.rpc("set_donor_availability", {
      p_available: available,
    });

    if (error) {
      console.error("Failed to update donor availability:", error.message);
      alert(`Could not update availability: ${error.message}`);
      return;
    }

    // Update the frontend only after the database succeeds.
    const now = new Date().toISOString();

    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              isAvailableToDonate: available,
              availabilityUpdatedAt: now,
            }
          : u,
      ),
    );
  };

  const updateIndividualProfile = async (
    userId: string,
    updates: Partial<UserProfile>,
  ) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, ...updates } : u)),
    );
  };

  const requestAccountDeactivation = async (userId: string, reason: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              deactivationRequested: true,
              deactivationReason: reason,
              isAvailableToDonate: false,
            }
          : u,
      ),
    );
    appendAudit("DEACTIVATION_REQUEST", userId, reason);
  };

  const resolveBloodGroupVerification = async (
    userId: string,
    approve: boolean,
  ) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        if (approve && u.pendingBloodGroup) {
          return {
            ...u,
            bloodGroup: u.pendingBloodGroup,
            bloodGroupVerified: true,
            pendingBloodGroup: undefined,
          };
        }
        return { ...u, pendingBloodGroup: undefined };
      }),
    );
  };

  const resolveHospitalVerification = async (
    hospitalId: string,
    approve: boolean,
  ) => {
    setHospitals((prev) =>
      prev.map((h) =>
        h.id === hospitalId
          ? { ...h, status: approve ? "Approved" : "Rejected" }
          : h,
      ),
    );
  };

  const createStaffAccount: AppContextValue["createStaffAccount"] = async (
    input,
  ) => {
    if (input.role === "hospital_representative") {
      throw new Error(
        "Hospital Representatives must use the hospital registration process.",
      );
    }

    const databaseRole =
      input.role === "system_admin" ? "system_administrator" : input.role;
    console.log("CREATE STAFF FUNCTION CALLED", input);
    const { data, error } = await supabase.functions.invoke("provision-staff", {
      body: {
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        role: databaseRole,
      },
    });
    console.log("PROVISION STAFF RESPONSE", { data, error });

    if (error) {
      throw new Error(error.message || "Staff invitation failed.");
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    appendAudit(
      "CREATE_STAFF_INVITATION",
      input.email,
      `Role: ${databaseRole}`,
    );
  };

  const updateStaffRoleOrStatus: AppContextValue["updateStaffRoleOrStatus"] =
    async (userId, updates) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, ...updates } : u)),
      );
      appendAudit("UPDATE_STAFF_ACCOUNT", userId, JSON.stringify(updates));
    };

  const updatePlatformSettings = async (next: PlatformSettings) => {
    setSettings(next);
    appendAudit(
      "UPDATE_SETTINGS",
      "PlatformSettings",
      `Batch=${next.donorInvitationBatchSize}, Window=${next.donorResponseWindowHours}h`,
    );
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
  };

  const markAllNotificationsRead = (role: UserRole, userId?: string) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.targetRole === role && (!n.userId || n.userId === userId)
          ? { ...n, read: true }
          : n,
      ),
    );
  };

  return (
    <AppContext.Provider
      value={{
        path,
        navigate,
        currentUser,
        setPreviewUserById,
        setPreviewAccountState,
        previewAccountState,
        users,
        requests,
        invitations,
        appointments,
        donations,
        labRecords,
        bloodUnits,
        movements,
        thresholds,
        hospitals,
        requisitions,
        notifications,
        auditLogs,
        settings,
        createBloodRequest,
        updateBloodRequest,
        cancelBloodRequest,
        officerApproveRequest,
        officerRejectRequest,
        officerCompleteRequest,
        getEligibleDonorsForRequest,
        inviteNextBatch,
        respondToInvitation,
        getAuthorizedContactForInvitation,
        toggleDonorAvailability,
        updateIndividualProfile,
        requestAccountDeactivation,
        resolveBloodGroupVerification,
        resolveHospitalVerification,
        createStaffAccount,
        updateStaffRoleOrStatus,
        updatePlatformSettings,
        markNotificationRead,
        markAllNotificationsRead,
        addToast,
      }}
    >
      {children}

      {/* Toast Feed */}
      <div
        aria-live="polite"
        className="fixed bottom-14 right-4 z-50 flex flex-col gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-lg border px-4 py-2.5 text-xs font-medium ${
              t.type === "error"
                ? "border-red-300 bg-red-50 text-[#B91C1C]"
                : t.type === "success"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-slate-300 bg-white text-slate-900"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

/* ============================================================================
 * 18. GUARDED ROUTE RESOLVER + EXTERNAL CANVAS PREVIEW BAR
 * ========================================================================== */
const MainRouterView: React.FC = () => {
  const { path, currentUser, previewAccountState } = useApp();

  // Simulated account states for Canvas inspection
  if (previewAccountState && previewAccountState !== "Active") {
    return <AccountStatusPage status={previewAccountState} />;
  }

  // Public routes
  if (path === "/") return <PublicLandingPage />;
  if (path === "/signin") return <SignInPage />;
  if (path === "/register/individual") return <IndividualRegistrationView />;
  if (path === "/hospital/register") return <HospitalRegistrationView />;
  if (path === "/hospital/pending")
    return <AccountStatusPage status="Pending Approval" />;
  if (path === "/403") {
    return (
      <AppShell>
        <Forbidden403Page />
      </AppShell>
    );
  }

  // Require authenticated user for protected role routes
  if (!currentUser) {
    return <SignInPage />;
  }

  if (currentUser.accountStatus !== "Active") {
    return (
      <AccountStatusPage
        status={currentUser.accountStatus}
        reason={currentUser.rejectionReason}
      />
    );
  }

  // Strict Role-Based Route Guards -> 403 on unauthorized direct URL
  const isAllowed = (role: UserRole, p: string): boolean => {
    if (role === "individual") return p === "/app" || p.startsWith("/app/");
    if (role === "blood_bank_officer")
      return p === "/bbo" || p.startsWith("/bbo/");
    if (role === "laboratory_staff")
      return p === "/lab" || p.startsWith("/lab/");
    if (role === "inventory_officer")
      return p === "/inventory" || p.startsWith("/inventory/");
    if (role === "hospital_representative")
      return p === "/hospital" || p.startsWith("/hospital/");
    if (role === "system_admin")
      return p === "/admin" || p.startsWith("/admin/");
    return false;
  };

  if (!isAllowed(currentUser.role, path)) {
    return (
      <AppShell>
        <Forbidden403Page />
      </AppShell>
    );
  }

  return (
    <AppShell>
      {currentUser.role === "individual" && <IndividualPortal />}
      {currentUser.role === "blood_bank_officer" && <BloodBankOfficerPortal />}
      {currentUser.role === "laboratory_staff" && <LaboratoryPortal />}
      {currentUser.role === "inventory_officer" && <InventoryPortal />}
      {currentUser.role === "hospital_representative" && <HospitalPortal />}
      {currentUser.role === "system_admin" && <SystemAdminPortal />}
    </AppShell>
  );
};

/**
 * Development-only external Canvas preview bar (outside the product UI shell).
 * Strip this component when deploying to production with live Supabase Auth.
 */
const CanvasExternalPreviewBar: React.FC = () => {
  const { currentUser, setPreviewUserById, setPreviewAccountState, navigate } =
    useApp();
  const [open, setOpen] = useState(false);

  const presets: { label: string; userId: string }[] = [
    { label: "1. Individual (Tanvir)", userId: "usr-ind-1" },
    { label: "2. Blood Bank Officer", userId: "usr-bbo-1" },
    { label: "3. Laboratory Staff", userId: "usr-lab-1" },
    { label: "4. Inventory Officer", userId: "usr-inv-1" },
    { label: "5. Hospital Rep", userId: "usr-hosp-1" },
    { label: "6. System Admin", userId: "usr-admin-1" },
  ];

  return (
    <div className="fixed bottom-3 right-3 z-50">
      {open ? (
        <div className="w-72 rounded-xl border border-slate-300 bg-white p-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="font-bold text-slate-900">
              Canvas Preview Inspector
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded p-1 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            Dev-only preview harness (outside product UI):
          </p>
          <div className="mt-2 space-y-1">
            {presets.map((p) => (
              <button
                key={p.userId}
                type="button"
                onClick={() => {
                  setPreviewUserById(p.userId);
                  setOpen(false);
                }}
                className={`block w-full rounded px-2.5 py-1.5 text-left font-medium ${
                  currentUser?.id === p.userId
                    ? "bg-red-50 font-semibold text-[#B91C1C]"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="mt-2 border-t border-slate-100 pt-2">
            <p className="mb-1 text-[11px] font-semibold text-slate-600">
              Auth & Guard States
            </p>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => {
                  navigate("/");
                  setOpen(false);
                }}
                className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50"
              >
                Landing
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate("/signin");
                  setOpen(false);
                }}
                className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50"
              >
                Sign-In
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate("/403");
                  setOpen(false);
                }}
                className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50"
              >
                403 Guard
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewAccountState("Pending Approval");
                  setOpen(false);
                }}
                className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50"
              >
                Pending
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewAccountState("Deactivated");
                  setOpen(false);
                }}
                className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50"
              >
                Deactivated
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-full border border-slate-300 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Preview Roles / States
        </button>
      )}
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainRouterView />
      {import.meta.env.DEV && <CanvasExternalPreviewBar />}
    </AppProvider>
  );
}

export default App;
