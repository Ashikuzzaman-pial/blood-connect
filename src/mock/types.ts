// src/mock/types.ts
// Consolidated domain model for Blood Connect (v1)

// ============================================================================
// 1. Core Primitives, Enums & Locations
// ============================================================================

export type UUID = string;
export type ISODateTime = string; // e.g., "2026-11-27T15:57:00.000Z"
export type ISODate = string; // e.g., "2026-11-28"

export interface AuditableEntity {
  id: UUID;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface FacilityScopedEntity extends AuditableEntity {
  facilityId: UUID;
}

// Blood Groups & Components
export type BloodGroup =
  | "A+"
  | "A−"
  | "B+"
  | "B−"
  | "AB+"
  | "AB−"
  | "O+"
  | "O−";

export type BloodComponent = "Whole Blood" | "PRBC" | "Platelets" | "FFP";

export type RequestUrgency = "Routine" | "Urgent";

// Location Hierarchy (Demo dataset: Dhaka, Gazipur, Narayanganj, Chattogram, Cumilla)
export type DistrictId =
  | "dhaka"
  | "gazipur"
  | "narayanganj"
  | "chattogram"
  | "cumilla";

export interface District {
  id: DistrictId;
  name: string;
}

export interface Upazila {
  id: string;
  districtId: DistrictId;
  name: string;
}

export interface LocationSelection {
  districtId: DistrictId;
  districtName: string;
  upazilaId: string;
  upazilaName: string;
  addressLine?: string;
}

// Shared uploaded document metadata (used by requests & hospital verification)
export interface UploadedDocument {
  id: UUID;
  fileName: string;
  mimeType: string;
  fileUrl: string;
  uploadedAt: ISODateTime;
}

// Facility Context (Single active facility in v1, extensible later)
export interface Facility extends AuditableEntity {
  name: string; // v1: "Blood Connect Central Blood Bank — Dhaka"
  code: string;
  location: LocationSelection;
  contactPhone: string;
  isActive: boolean;
}

// ============================================================================
// 2. Users, Roles & Donor Privacy Projections
// ============================================================================

export type UserRole =
  | "Individual"
  | "Blood Bank Officer"
  | "Laboratory Staff"
  | "Inventory Officer"
  | "Hospital Representative"
  | "System Administrator";

export type AccountStatus = "Active" | "Inactive";

export type DemoAccountState =
  | "Active"
  | "Pending"
  | "Rejected"
  | "Deactivated"
  | "Denied";

export interface UserAccount extends AuditableEntity {
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  /** Assigned facility for Blood Bank staff roles; null for Individual & Hospital Representative */
  facilityId: UUID | null;
  /** Linked hospital organization for Hospital Representative role */
  hospitalId: UUID | null;
}

/**
 * Extended profile for Individual users.
 * An Individual can act as a requester, a donor, or both.
 */
export interface IndividualProfile extends AuditableEntity {
  userId: UUID;
  location: LocationSelection;
  isDonorRegistered: boolean;
  /** Populated once the user registers as a donor */
  donorProfileId: UUID | null;
}

/**
 * Donor-specific operational profile.
 * Stores no direct contact fields; contact details remain strictly on UserAccount
 * and are served only through AcceptedDonorContact after invitation acceptance.
 */
export interface DonorProfile extends AuditableEntity {
  userId: UUID;
  individualProfileId: UUID;
  donorCode: string; // e.g., "DNR-1042"
  bloodGroup: BloodGroup;
  location: LocationSelection;
  /** Manually controlled by the donor; no automatic medical/cooldown lockout */
  isAvailable: boolean;
  totalCompletedDonations: number;
  lastDonatedAt: ISODateTime | null;
}

export type LocationMatchRank =
  | "Same Upazila"
  | "Same District"
  | "Other District";

/**
 * Privacy-safe donor representation used during Blood Bank Officer matching
 * and for any non-accepted invitation state. Contains zero contact details.
 */
export interface MaskedDonorCandidate {
  donorProfileId: UUID;
  donorCode: string;
  /** Masked display name, e.g., "Tariqul I." */
  maskedName: string;
  bloodGroup: BloodGroup;
  location: LocationSelection;
  locationRank: LocationMatchRank;
  isAvailable: boolean;
}

/**
 * Separate contact representation returned by the mock API ONLY when
 * an invitation has responseStatus === 'Accepted'.
 */
export interface AcceptedDonorContact {
  invitationId: UUID;
  donorProfileId: UUID;
  donorCode: string;
  fullName: string;
  phone: string;
  email: string;
  location: LocationSelection;
}

// ============================================================================
// 3. Individual Blood Requests & Donor Invitations
// ============================================================================

export type IndividualRequestStatus =
  | "Pending Review"
  | "Approved"
  | "Matching in Progress"
  | "No Donors Available"
  | "Completed"
  | "Rejected"
  | "Cancelled";

export interface IndividualBloodRequest extends FacilityScopedEntity {
  requestCode: string; // e.g., "REQ-2026-0041"
  requesterUserId: UUID;
  requesterName: string;
  requesterPhone: string;

  // Patient & Clinical Context
  patientName: string;
  hospitalName: string;
  location: LocationSelection;

  // Blood Requirement
  bloodGroup: BloodGroup;
  component: BloodComponent;
  quantityUnits: number;
  fulfilledUnits: number;
  requiredDate: ISODate;
  urgency: RequestUrgency;
  reason: string;
  supportingDocument: UploadedDocument | null;

  // Workflow & Assignment (Editable/Cancellable ONLY while status === 'Pending Review')
  status: IndividualRequestStatus;
  assignedOfficerId: UUID | null;
  assignedOfficerName: string | null;
  reviewNotes: string | null;
  rejectionReason: string | null;
  cancellationReason: string | null;
  reviewedAt: ISODateTime | null;
  completedAt: ISODateTime | null;
  cancelledAt: ISODateTime | null;
}

// Donor Invitations
export type DeliveryStatus = "Sent" | "Failed";

export type ResponseStatus =
  | "Pending"
  | "Accepted"
  | "Declined"
  | "No Response";

/**
 * Invitation record. Contains only masked donor metadata—never phone or email.
 * - Failed delivery -> responseStatus must be null.
 * - Successful delivery -> responseStatus starts as Pending.
 * - After successful delivery, responseStatus can become Accepted, Declined, or No Response.
 * Accepted contact details must be fetched via the separate AcceptedDonorContact endpoint/selector
 * and only when responseStatus === 'Accepted'.
 */
export interface DonorInvitation extends FacilityScopedEntity {
  invitationCode: string;
  requestId: UUID;
  requestCode: string;
  donorProfileId: UUID;
  donorUserId: UUID;
  donorCode: string;
  maskedDonorName: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  locationRank: LocationMatchRank;
  batchNumber: number;
  sentAt: ISODateTime;
  responseDeadline: ISODateTime;
  respondedAt: ISODateTime | null;
  deliveryStatus: DeliveryStatus;
  responseStatus: ResponseStatus | null;
  appointmentId: UUID | null;
}

// ============================================================================
// 4. Appointments & Donation Outcomes
// ============================================================================

export type AppointmentStatus =
  | "Pending Confirmation"
  | "Confirmed"
  | "Completed"
  | "Cancelled"
  | "Missed";

export type DonationOutcome = "Donated" | "Not Donated";

/**
 * Time slots published by the blood bank facility for donor selection.
 */
export interface DonationSlot extends FacilityScopedEntity {
  slotDate: ISODate;
  startTime: string; // "09:00"
  endTime: string; // "10:00"
  capacity: number;
  bookedCount: number;
  isActive: boolean;
}

export interface DonationAppointment extends FacilityScopedEntity {
  appointmentCode: string; // e.g., "APT-2026-0089"
  donorProfileId: UUID;
  donorUserId: UUID;
  donorCode: string;
  donorName: string;
  donorPhone: string;
  bloodGroup: BloodGroup;
  targetComponent: BloodComponent;

  /** Optional link if booked in response to a specific request invitation */
  invitationId: UUID | null;
  requestId: UUID | null;

  // Slot Details
  slotId: UUID;
  scheduledDate: ISODate;
  startTime: string;
  endTime: string;

  // Status & Officer Confirmation
  status: AppointmentStatus;
  confirmedByOfficerId: UUID | null;
  confirmedAt: ISODateTime | null;

  // Cancellation / Reschedule Tracking
  cancellationReason: string | null;
  cancelledByRole: "Individual" | "Blood Bank Officer" | null;
  cancelledAt: ISODateTime | null;
  rescheduledFromAppointmentId: UUID | null;

  // Outcome Recording
  donationOutcome: DonationOutcome | null;
  outcomeNotes: string | null;
  outcomeRecordedById: UUID | null;
  outcomeRecordedAt: ISODateTime | null;

  /** Created once outcome === 'Donated' and sample enters Lab workflow */
  labRecordId: UUID | null;
}

export interface DonationRecord extends FacilityScopedEntity {
  donationCode: string;
  appointmentId: UUID;
  donorProfileId: UUID;
  donorUserId: UUID;
  donorCode: string;
  donorName: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  volumeMl: number;
  donatedAt: ISODateTime;
  outcome: DonationOutcome;
  requestId: UUID | null;
  requestCode: string | null;
  labRecordId: UUID | null;
  sampleCode: string | null;
  recordedByOfficerId: UUID;
  recordedByOfficerName: string;
  notes: string | null;
}

// ============================================================================
// 5. Laboratory Processing
// ============================================================================

export type LabStage = "Received" | "Processing" | "Released" | "Rejected";

export interface LabRecord extends FacilityScopedEntity {
  sampleCode: string; // e.g., "SMP-2026-0312"
  appointmentId: UUID;
  donorProfileId: UUID;
  donorUserId: UUID;
  requestId: UUID | null;

  bloodGroup: BloodGroup;
  component: BloodComponent;
  volumeMl: number;
  collectedAt: ISODateTime;
  expiryDate: ISODate;

  // Lab Workflow Stages
  stage: LabStage;
  receivedAt: ISODateTime;
  processingStartedAt: ISODateTime | null;
  completedAt: ISODateTime | null;

  processedByStaffId: UUID | null;
  processedByStaffName: string | null;
  labNotes: string | null;
  rejectionReason: string | null;

  /** Populated ONLY when stage === 'Released' and unit enters Inventory */
  releasedInventoryUnitId: UUID | null;
}

// ============================================================================
// 6. Inventory, Reservations, Dispatches & Movements
// ============================================================================

export type InventoryUnitStatus =
  | "Available"
  | "Reserved"
  | "Dispatched"
  | "Expired"
  | "Damaged";

export type InventoryMovementType =
  | "Addition"
  | "Reservation"
  | "Dispatch"
  | "Expiry"
  | "Damage"
  | "Return to Available"
  | "Correction";

export interface BloodUnit extends FacilityScopedEntity {
  unitCode: string; // e.g., "UNT-2026-0504"
  labRecordId: UUID;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  volumeMl: number;
  collectionDate: ISODate;
  expiryDate: ISODate;
  status: InventoryUnitStatus;

  /** Active reservation reference when status === 'Reserved' */
  activeReservationId: UUID | null;
  /** Dispatch reference when status === 'Dispatched' */
  dispatchId: UUID | null;
  statusNotes: string | null;
}

export type AllocationTargetType = "IndividualRequest" | "HospitalRequisition";

export interface StockReservation extends FacilityScopedEntity {
  reservationCode: string; // e.g., "RSV-2026-0071"
  targetType: AllocationTargetType;
  targetId: UUID;
  targetReferenceCode: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  unitIds: UUID[];
  reservedByOfficerId: UUID;
  reservedAt: ISODateTime;
  releasedAt: ISODateTime | null;
  isActive: boolean;
}

export interface StockDispatch extends FacilityScopedEntity {
  dispatchCode: string; // e.g., "DSP-2026-0044"
  targetType: AllocationTargetType;
  targetId: UUID;
  targetReferenceCode: string;
  recipientName: string;
  unitIds: UUID[];
  dispatchedByOfficerId: UUID;
  dispatchedByOfficerName: string;
  dispatchedAt: ISODateTime;
  handoverNotes: string | null;
}

export interface InventoryMovement extends FacilityScopedEntity {
  unitId: UUID;
  unitCode: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  movementType: InventoryMovementType;
  previousStatus: InventoryUnitStatus | null;
  newStatus: InventoryUnitStatus;
  referenceId: UUID | null;
  performedByUserId: UUID;
  performedByName: string;
  notes: string | null;
  occurredAt: ISODateTime;
}

export interface StockThreshold extends FacilityScopedEntity {
  bloodGroup: BloodGroup;
  component: BloodComponent;
  minimumUnits: number;
  criticalUnits: number;
}

// ============================================================================
// 7. Hospital Profiles & Requisitions
// ============================================================================

export type HospitalVerificationStatus =
  | "Pending Verification"
  | "Approved"
  | "Rejected";

export interface HospitalProfile extends AuditableEntity {
  name: string;
  registrationNumber: string;
  hospitalType: "Public" | "Private" | "Specialized Clinic";
  location: LocationSelection;
  contactPersonName: string;
  contactEmail: string;
  contactPhone: string;

  // Document submission & Blood Bank Officer approval workflow
  verificationDocument: UploadedDocument | null;
  verificationStatus: HospitalVerificationStatus;
  reviewedByOfficerId: UUID | null;
  reviewedByOfficerName: string | null;
  reviewedAt: ISODateTime | null;
  verificationNotes: string | null;
}

export type RequisitionStatus =
  | "Pending Review"
  | "Approved"
  | "Partially Approved"
  | "Rejected"
  | "Dispatched"
  | "Received"
  | "Discrepancy Reported"
  | "Resolved";

export interface RequisitionLineItem {
  id: UUID;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  requestedUnits: number;
  approvedUnits: number;
  fulfilledUnits: number;
  outstandingUnits: number; // requestedUnits - fulfilledUnits
}

export interface HospitalRequisition extends FacilityScopedEntity {
  requisitionCode: string; // e.g., "HRQ-2026-0029"
  hospitalId: UUID;
  hospitalName: string;
  submittedByUserId: UUID;
  submittedByName: string;

  requiredDate: ISODate;
  urgency: RequestUrgency;
  clinicalNotes: string | null;
  items: RequisitionLineItem[];

  status: RequisitionStatus;

  // Officer Review & Partial Fulfillment
  reviewedByOfficerId: UUID | null;
  reviewedByOfficerName: string | null;
  reviewedAt: ISODateTime | null;
  reviewNotes: string | null;
  rejectionReason: string | null;

  // Dispatch & Receipt
  dispatchId: UUID | null;
  dispatchedAt: ISODateTime | null;
  receivedByUserId: UUID | null;
  receivedAt: ISODateTime | null;

  // Discrepancy & Resolution
  discrepancyNotes: string | null;
  discrepancyReportedAt: ISODateTime | null;
  resolutionNotes: string | null;
  resolvedByOfficerId: UUID | null;
  resolvedAt: ISODateTime | null;
}

// ============================================================================
// 8. In-App Notifications, Audit Logs & System Settings
// ============================================================================

/**
 * Approved recipient mapping rules:
 * - DONOR_INVITATION_SENT -> relevant Donor (Individual)
 * - REQUEST_APPROVED | REQUEST_MATCHING_STARTED | REQUEST_COMPLETED | REQUEST_REJECTED -> Requester (Individual)
 * - REQUEST_NO_DONORS_AVAILABLE -> Requester (Individual) and Blood Bank Officer
 * - APPOINTMENT_CONFIRMED | APPOINTMENT_CANCELLED | APPOINTMENT_RESCHEDULED -> relevant Donor (Individual)
 * - LOW_STOCK_ALERT -> Inventory Officer and Blood Bank Officer
 * - REQUISITION_SUBMITTED | REQUISITION_APPROVED | REQUISITION_PARTIALLY_APPROVED | REQUISITION_REJECTED
 *   | REQUISITION_DISPATCHED | REQUISITION_RECEIVED | REQUISITION_DISCREPANCY_REPORTED | REQUISITION_RESOLVED
 *   -> relevant Hospital Representative and Blood Bank Officer
 * - LAB_SAMPLE_RECEIVED | LAB_SAMPLE_PROCESSING | LAB_SAMPLE_RELEASED | LAB_SAMPLE_REJECTED -> Blood Bank Officer
 */
export type NotificationEventType =
  // Donor invitations -> relevant donors
  | "DONOR_INVITATION_SENT"
  // Individual request status updates -> requesters
  | "REQUEST_APPROVED"
  | "REQUEST_MATCHING_STARTED"
  | "REQUEST_COMPLETED"
  | "REQUEST_REJECTED"
  // Batch exhaustion -> requester and Blood Bank Officer
  | "REQUEST_NO_DONORS_AVAILABLE"
  // Appointment confirmations and updates -> relevant donors
  | "APPOINTMENT_CONFIRMED"
  | "APPOINTMENT_CANCELLED"
  | "APPOINTMENT_RESCHEDULED"
  // Low-stock alerts -> Inventory Officer and Blood Bank Officer
  | "LOW_STOCK_ALERT"
  // Hospital requisition updates -> relevant Hospital Representative and Blood Bank Officer
  | "REQUISITION_SUBMITTED"
  | "REQUISITION_APPROVED"
  | "REQUISITION_PARTIALLY_APPROVED"
  | "REQUISITION_REJECTED"
  | "REQUISITION_DISPATCHED"
  | "REQUISITION_RECEIVED"
  | "REQUISITION_DISCREPANCY_REPORTED"
  | "REQUISITION_RESOLVED"
  // Laboratory status updates -> Blood Bank Officer
  | "LAB_SAMPLE_RECEIVED"
  | "LAB_SAMPLE_PROCESSING"
  | "LAB_SAMPLE_RELEASED"
  | "LAB_SAMPLE_REJECTED";

export type NotificationEntityReferenceType =
  | "IndividualBloodRequest"
  | "DonorInvitation"
  | "DonationAppointment"
  | "LabRecord"
  | "BloodUnit"
  | "HospitalRequisition";

export interface AppNotification extends AuditableEntity {
  recipientUserId: UUID;
  recipientRole: UserRole;
  eventType: NotificationEventType;
  title: string;
  message: string;
  referenceType: NotificationEntityReferenceType | null;
  referenceId: UUID | null;
  isRead: boolean;
  readAt: ISODateTime | null;
}

export type AuditActionCategory =
  | "Request"
  | "Invitation"
  | "Appointment"
  | "Donation"
  | "Laboratory"
  | "Inventory"
  | "Hospital"
  | "Requisition"
  | "UserAccount"
  | "SystemSettings";

export type EntityReferenceType =
  | "IndividualBloodRequest"
  | "DonorInvitation"
  | "DonationAppointment"
  | "DonationRecord"
  | "LabRecord"
  | "BloodUnit"
  | "HospitalProfile"
  | "HospitalRequisition"
  | "UserAccount"
  | "SystemSettings";

export interface AuditEntry extends FacilityScopedEntity {
  auditCode: string;
  actorUserId: UUID;
  actorName: string;
  actorRole: UserRole;
  category: AuditActionCategory;
  action: string;
  targetType: EntityReferenceType;
  targetId: UUID;
  targetReferenceCode: string;
  summary: string;
  occurredAt: ISODateTime;
}

export interface SystemSettings extends FacilityScopedEntity {
  /** Number of matched donors invited per batch (closest location rank first) */
  invitationBatchSize: number;
  /** Hours a donor has to respond before invitation expires (default: 12) */
  donorResponseWindowHours: number;
  updatedByUserId: UUID;
}
