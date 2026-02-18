import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ==================== CORE ENTITIES ====================

  // Users table for authentication
  users: defineTable({
    email: v.string(),
    emailVerified: v.optional(v.boolean()),
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    role: v.union(
      v.literal("admin"),
      v.literal("hr"),
      v.literal("manager"),
      v.literal("employee"),
    ),
    createdAt: v.number(),
  }).index("by_email", ["email"]),

  // Employee records
  employees: defineTable({
    userId: v.optional(v.id("users")),
    employeeId: v.string(), // Unique employee ID (e.g., EMP001)
    firstName: v.string(),
    lastName: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    dateOfBirth: v.optional(v.number()),
    gender: v.optional(
      v.union(v.literal("male"), v.literal("female"), v.literal("other")),
    ),

    // Employment details
    designation: v.string(),
    departmentId: v.optional(v.id("departments")),
    managerId: v.optional(v.id("employees")),
    joinDate: v.number(),
    confirmationDate: v.optional(v.number()),
    employmentType: v.union(
      v.literal("fullTime"),
      v.literal("partTime"),
      v.literal("contract"),
      v.literal("intern"),
    ),
    status: v.union(
      v.literal("active"),
      v.literal("onNotice"),
      v.literal("inactive"),
      v.literal("terminated"),
    ),

    // Personal details
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    state: v.optional(v.string()),
    country: v.optional(v.string()),
    pincode: v.optional(v.string()),

    // India-specific compliance
    pan: v.optional(v.string()),
    aadhaar: v.optional(v.string()),
    uan: v.optional(v.string()), // Universal Account Number for PF

    // Salary & Payroll
    salaryStructureId: v.optional(v.id("salaryStructures")),
    bankAccountNumber: v.optional(v.string()),
    bankName: v.optional(v.string()),
    ifscCode: v.optional(v.string()),

    // Documents
    profileImage: v.optional(v.string()),
    resumeStorageId: v.optional(v.id("_storage")),

    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_employeeId", ["employeeId"])
    .index("by_department", ["departmentId"])
    .index("by_manager", ["managerId"])
    .index("by_status", ["status"]),

  // Departments
  departments: defineTable({
    name: v.string(),
    code: v.string(),
    description: v.optional(v.string()),
    headId: v.optional(v.id("employees")),
    parentDepartmentId: v.optional(v.id("departments")),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_code", ["code"])
    .index("by_parent", ["parentDepartmentId"]),

  // ==================== RECRUITMENT MODULE ====================

  // Job postings
  jobs: defineTable({
    title: v.string(),
    description: v.string(),
    departmentId: v.id("departments"),
    employmentType: v.union(
      v.literal("fullTime"),
      v.literal("partTime"),
      v.literal("contract"),
      v.literal("intern"),
    ),
    location: v.string(),
    salaryRangeMin: v.optional(v.number()),
    salaryRangeMax: v.optional(v.number()),
    requirements: v.array(v.string()),
    responsibilities: v.array(v.string()),
    status: v.union(
      v.literal("draft"),
      v.literal("open"),
      v.literal("closed"),
      v.literal("onHold"),
    ),
    openings: v.number(),
    postedById: v.id("users"),
    postedDate: v.optional(v.number()),
    closingDate: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_department", ["departmentId"]),

  // Job applicants
  applicants: defineTable({
    jobId: v.id("jobs"),
    firstName: v.string(),
    lastName: v.string(),
    email: v.string(),
    phone: v.string(),
    resumeStorageId: v.id("_storage"),
    coverLetter: v.optional(v.string()),
    currentLocation: v.optional(v.string()),
    expectedSalary: v.optional(v.number()),
    noticePeriod: v.optional(v.string()),

    // Application tracking
    stage: v.union(
      v.literal("applied"),
      v.literal("screening"),
      v.literal("interview"),
      v.literal("offered"),
      v.literal("rejected"),
      v.literal("hired"),
    ),
    rating: v.optional(v.number()), // 1-5
    notes: v.optional(v.string()),

    appliedDate: v.number(),
    updatedAt: v.number(),
  })
    .index("by_job", ["jobId"])
    .index("by_email", ["email"])
    .index("by_stage", ["stage"]),

  // Interview schedules
  interviews: defineTable({
    applicantId: v.id("applicants"),
    jobId: v.id("jobs"),
    round: v.string(), // e.g., "Technical Round 1", "HR Round"
    scheduledDate: v.number(),
    interviewerIds: v.array(v.id("employees")),
    mode: v.union(
      v.literal("inPerson"),
      v.literal("video"),
      v.literal("phone"),
    ),
    meetingLink: v.optional(v.string()),
    status: v.union(
      v.literal("scheduled"),
      v.literal("completed"),
      v.literal("cancelled"),
      v.literal("rescheduled"),
    ),
    feedback: v.optional(v.string()),
    rating: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_applicant", ["applicantId"])
    .index("by_date", ["scheduledDate"]),

  // ==================== ATTENDANCE MODULE ====================

  // Shifts
  shifts: defineTable({
    name: v.string(),
    startTime: v.string(), // HH:mm format
    endTime: v.string(),
    gracePeriod: v.number(), // minutes
    isFlexible: v.boolean(),
    workingDays: v.array(v.number()), // 0-6 (Sun-Sat)
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }),

  // Shift assignments
  shiftAssignments: defineTable({
    employeeId: v.id("employees"),
    shiftId: v.id("shifts"),
    effectiveFrom: v.number(),
    effectiveTo: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_employee", ["employeeId"])
    .index("by_shift", ["shiftId"]),

  // Attendance records
  attendance: defineTable({
    employeeId: v.id("employees"),
    date: v.number(), // Start of day timestamp
    checkIn: v.optional(v.number()),
    checkOut: v.optional(v.number()),
    checkInLocation: v.optional(
      v.object({
        latitude: v.number(),
        longitude: v.number(),
        address: v.optional(v.string()),
      }),
    ),
    checkOutLocation: v.optional(
      v.object({
        latitude: v.number(),
        longitude: v.number(),
        address: v.optional(v.string()),
      }),
    ),
    status: v.union(
      v.literal("present"),
      v.literal("absent"),
      v.literal("halfDay"),
      v.literal("leave"),
      v.literal("holiday"),
      v.literal("weekOff"),
    ),
    workingHours: v.optional(v.number()),
    isLate: v.boolean(),
    isOvertime: v.boolean(),
    overtimeHours: v.optional(v.number()),
    notes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_employee", ["employeeId"])
    .index("by_date", ["date"])
    .index("by_employee_and_date", ["employeeId", "date"]),

  // Holidays
  holidays: defineTable({
    name: v.string(),
    date: v.number(),
    type: v.union(
      v.literal("national"),
      v.literal("regional"),
      v.literal("optional"),
    ),
    description: v.optional(v.string()),
    applicableTo: v.optional(v.array(v.id("departments"))), // null means all
    createdAt: v.number(),
  }).index("by_date", ["date"]),

  // ==================== LEAVE MANAGEMENT MODULE ====================

  // Leave types
  leaveTypes: defineTable({
    name: v.string(),
    code: v.string(),
    description: v.optional(v.string()),
    maxDaysPerYear: v.number(),
    carryForward: v.boolean(),
    maxCarryForward: v.optional(v.number()),
    isPaid: v.boolean(),
    requiresApproval: v.boolean(),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_code", ["code"]),

  // Leave allocations
  leaveAllocations: defineTable({
    employeeId: v.id("employees"),
    leaveTypeId: v.id("leaveTypes"),
    year: v.number(),
    totalDays: v.number(),
    usedDays: v.number(),
    pendingDays: v.number(),
    availableDays: v.number(),
    carriedForward: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_employee", ["employeeId"])
    .index("by_employee_and_year", ["employeeId", "year"]),

  // Leave applications
  leaveApplications: defineTable({
    employeeId: v.id("employees"),
    leaveTypeId: v.id("leaveTypes"),
    fromDate: v.number(),
    toDate: v.number(),
    totalDays: v.number(),
    halfDay: v.boolean(),
    reason: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("rejected"),
      v.literal("cancelled"),
    ),
    approverId: v.optional(v.id("employees")),
    approvedDate: v.optional(v.number()),
    rejectionReason: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_employee", ["employeeId"])
    .index("by_status", ["status"])
    .index("by_approver", ["approverId"]),

  // ==================== EXPENSE MANAGEMENT MODULE ====================

  // Expense categories
  expenseCategories: defineTable({
    name: v.string(),
    code: v.string(),
    description: v.optional(v.string()),
    maxAmount: v.optional(v.number()),
    requiresReceipt: v.boolean(),
    isActive: v.boolean(),
    createdAt: v.number(),
  }).index("by_code", ["code"]),

  // Expense claims
  expenses: defineTable({
    employeeId: v.id("employees"),
    categoryId: v.id("expenseCategories"),
    amount: v.number(),
    currency: v.string(),
    expenseDate: v.number(),
    description: v.string(),
    receiptStorageId: v.optional(v.id("_storage")),
    status: v.union(
      v.literal("draft"),
      v.literal("submitted"),
      v.literal("approved"),
      v.literal("rejected"),
      v.literal("paid"),
    ),
    approverId: v.optional(v.id("employees")),
    approvedDate: v.optional(v.number()),
    rejectionReason: v.optional(v.string()),
    paymentDate: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_employee", ["employeeId"])
    .index("by_status", ["status"])
    .index("by_approver", ["approverId"]),

  // ==================== PERFORMANCE MANAGEMENT MODULE ====================

  // Goals/KRAs
  goals: defineTable({
    employeeId: v.id("employees"),
    title: v.string(),
    description: v.string(),
    category: v.union(
      v.literal("individual"),
      v.literal("team"),
      v.literal("organizational"),
    ),
    targetDate: v.number(),
    targetValue: v.optional(v.number()),
    currentValue: v.optional(v.number()),
    unit: v.optional(v.string()),
    progress: v.number(), // 0-100
    status: v.union(
      v.literal("draft"),
      v.literal("active"),
      v.literal("completed"),
      v.literal("cancelled"),
    ),
    priority: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_employee", ["employeeId"])
    .index("by_status", ["status"]),

  // Appraisal cycles
  appraisalCycles: defineTable({
    name: v.string(),
    startDate: v.number(),
    endDate: v.number(),
    reviewPeriodStart: v.number(),
    reviewPeriodEnd: v.number(),
    status: v.union(
      v.literal("draft"),
      v.literal("active"),
      v.literal("completed"),
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  }),

  // Appraisals
  appraisals: defineTable({
    cycleId: v.id("appraisalCycles"),
    employeeId: v.id("employees"),
    reviewerId: v.id("employees"),
    selfRating: v.optional(v.number()), // 1-5
    managerRating: v.optional(v.number()),
    finalRating: v.optional(v.number()),
    selfComments: v.optional(v.string()),
    managerComments: v.optional(v.string()),
    strengths: v.optional(v.array(v.string())),
    areasOfImprovement: v.optional(v.array(v.string())),
    status: v.union(
      v.literal("pending"),
      v.literal("selfCompleted"),
      v.literal("managerCompleted"),
      v.literal("completed"),
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_cycle", ["cycleId"])
    .index("by_employee", ["employeeId"])
    .index("by_reviewer", ["reviewerId"]),

  // ==================== PAYROLL MODULE ====================

  // Salary structures
  salaryStructures: defineTable({
    name: v.string(),
    templateFor: v.optional(v.string()), // designation or level

    // Earnings
    basicSalary: v.number(),
    hra: v.number(), // House Rent Allowance
    specialAllowance: v.optional(v.number()),
    conveyanceAllowance: v.optional(v.number()),
    medicalAllowance: v.optional(v.number()),
    otherAllowances: v.optional(v.number()),

    // Deductions
    providentFund: v.number(), // Employee PF %
    employerPF: v.number(), // Employer PF %
    esi: v.optional(v.number()), // Employee State Insurance %
    professionalTax: v.optional(v.number()),

    // Total
    grossSalary: v.number(),
    totalDeductions: v.number(),
    netSalary: v.number(),
    ctc: v.number(), // Cost to Company

    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }),

  // Payroll runs
  payrolls: defineTable({
    month: v.number(), // 1-12
    year: v.number(),
    periodStart: v.number(),
    periodEnd: v.number(),
    status: v.union(
      v.literal("draft"),
      v.literal("processing"),
      v.literal("completed"),
      v.literal("paid"),
    ),
    totalEmployees: v.number(),
    totalGross: v.number(),
    totalDeductions: v.number(),
    totalNet: v.number(),
    processedById: v.id("users"),
    processedDate: v.optional(v.number()),
    paidDate: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_month_year", ["year", "month"]),

  // Payslips
  payslips: defineTable({
    payrollId: v.id("payrolls"),
    employeeId: v.id("employees"),
    employeeIdNumber: v.string(),
    month: v.number(),
    year: v.number(),

    // Earnings
    basicSalary: v.number(),
    hra: v.number(),
    specialAllowance: v.number(),
    conveyanceAllowance: v.number(),
    medicalAllowance: v.number(),
    otherAllowances: v.number(),
    grossEarnings: v.number(),

    // Deductions
    providentFund: v.number(),
    esi: v.number(),
    professionalTax: v.number(),
    tds: v.number(), // Tax Deducted at Source
    loanDeduction: v.optional(v.number()),
    otherDeductions: v.number(),
    totalDeductions: v.number(),

    // Final
    netSalary: v.number(),

    // Attendance impact
    workingDays: v.number(),
    presentDays: v.number(),
    paidDays: v.number(),
    lossOfPay: v.number(),

    status: v.union(
      v.literal("draft"),
      v.literal("generated"),
      v.literal("sent"),
      v.literal("paid"),
    ),
    generatedDate: v.optional(v.number()),
    paidDate: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_employee", ["employeeId"])
    .index("by_payroll", ["payrollId"])
    .index("by_month_year", ["year", "month"]),

  // Tax slabs (India)
  taxSlabs: defineTable({
    financialYear: v.string(), // e.g., "2024-25"
    regime: v.union(v.literal("old"), v.literal("new")),
    slabs: v.array(
      v.object({
        minIncome: v.number(),
        maxIncome: v.optional(v.number()),
        taxRate: v.number(),
      }),
    ),
    rebateLimit: v.optional(v.number()),
    standardDeduction: v.optional(v.number()),
    isActive: v.boolean(),
    createdAt: v.number(),
  }).index("by_year", ["financialYear"]),

  // ==================== NOTIFICATIONS ====================

  notifications: defineTable({
    userId: v.id("users"),
    title: v.string(),
    message: v.string(),
    type: v.union(
      v.literal("info"),
      v.literal("success"),
      v.literal("warning"),
      v.literal("error"),
    ),
    category: v.optional(
      v.union(
        v.literal("leave"),
        v.literal("attendance"),
        v.literal("expense"),
        v.literal("payroll"),
        v.literal("recruitment"),
        v.literal("performance"),
      ),
    ),
    link: v.optional(v.string()),
    isRead: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_read", ["userId", "isRead"]),

  // ==================== AUDIT LOGS ====================

  auditLogs: defineTable({
    userId: v.id("users"),
    action: v.string(),
    entity: v.string(),
    entityId: v.string(),
    changes: v.optional(v.any()),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    timestamp: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_entity", ["entity", "entityId"])
    .index("by_timestamp", ["timestamp"]),
});
