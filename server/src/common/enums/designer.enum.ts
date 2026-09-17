/** Onboarding state of a designer/vendor storefront. */
export enum DesignerStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  SUSPENDED = 'suspended',
  REJECTED = 'rejected',
}

export enum DesignerVerificationLevel {
  UNVERIFIED = 'unverified',
  IDENTITY_VERIFIED = 'identity_verified',
  BUSINESS_VERIFIED = 'business_verified',
}
