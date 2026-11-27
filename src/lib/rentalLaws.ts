/**
 * Indian Rental Tenancy Norms & Model Tenancy Act (MTA) Reference
 * Focuses on Bengaluru, Karnataka & Urban Indian Rental Disputes
 */

export const RENTAL_GUIDELINES = {
  jurisdiction: "Bengaluru, Karnataka (Karnataka Rent Control & Model Tenancy Act)",
  wearAndTearDefinition: 
    "Wear and tear refers to natural deterioration of the property caused by normal, reasonable usage and exposure to aging over time (e.g. wall paint fading, hairline plaster shrinkage, sunlight discoloration, minor tap scale). It is NOT tenant negligence or damage.",
  
  paintingRules: {
    standardPractice: "Landlords frequently claim full repainting deductions (often 1 full month rent, ₹30,000–₹60,000).",
    legalPosition: "Under Model Tenancy Act guidelines and consumer forum precedents, landlords cannot deduct 100% repainting costs after a standard tenancy of 1-3 years if walls only show normal fading or minor picture hanger marks.",
    maximumFairDeduction: "If agreed in lease, painting is capped at actual touch-ups or maximum 50% pro-rated wear. Routine repainting between tenancies is landlord capital maintenance.",
  },

  maintenanceCharges: {
    societyMaintenance: "Society maintenance, lift usage, generator fuel, and sinking fund charges are building overheads and cannot be deducted from security deposit unless specifically unpaid monthly by the tenant.",
    deepCleaning: "Standard end-of-tenancy deep cleaning in Bengaluru costs ₹2,500–₹4,500 for a 2BHK. Deductions exceeding ₹6,000 are excessive and disallowable.",
  },

  statutoryTimeline: {
    depositRefundPeriod: "Security deposit must be refunded within 30 days of handing over vacant possession after deducting legitimate mutual dues.",
  }
};
