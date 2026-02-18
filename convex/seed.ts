// Seed script to populate initial data for Tiny HRMS
// Run this in the Convex dashboard Functions tab or create as an action

import { mutation } from "./_generated/server";

// This is an example seed function - customize based on your needs
export const seedInitialData = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    // 1. Create Departments
    const itDept = await ctx.db.insert("departments", {
      name: "Information Technology",
      code: "IT",
      description: "Technology and software development",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    const hrDept = await ctx.db.insert("departments", {
      name: "Human Resources",
      code: "HR",
      description: "HR and people operations",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    const financeDept = await ctx.db.insert("departments", {
      name: "Finance",
      code: "FIN",
      description: "Finance and accounting",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    // 2. Create Leave Types
    await ctx.db.insert("leaveTypes", {
      name: "Casual Leave",
      code: "CL",
      description: "For personal matters",
      maxDaysPerYear: 12,
      carryForward: false,
      isPaid: true,
      requiresApproval: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("leaveTypes", {
      name: "Sick Leave",
      code: "SL",
      description: "For medical reasons",
      maxDaysPerYear: 12,
      carryForward: false,
      isPaid: true,
      requiresApproval: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("leaveTypes", {
      name: "Earned Leave",
      code: "EL",
      description: "Earned annual leave",
      maxDaysPerYear: 15,
      carryForward: true,
      maxCarryForward: 5,
      isPaid: true,
      requiresApproval: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    // 3. Create Expense Categories
    await ctx.db.insert("expenseCategories", {
      name: "Travel",
      code: "TRV",
      description: "Travel expenses",
      maxAmount: 50000,
      requiresReceipt: true,
      isActive: true,
      createdAt: now,
    });

    await ctx.db.insert("expenseCategories", {
      name: "Food & Beverages",
      code: "FNB",
      description: "Meals and refreshments",
      maxAmount: 2000,
      requiresReceipt: true,
      isActive: true,
      createdAt: now,
    });

    await ctx.db.insert("expenseCategories", {
      name: "Office Supplies",
      code: "SUP",
      description: "Office supplies and equipment",
      maxAmount: 10000,
      requiresReceipt: true,
      isActive: true,
      createdAt: now,
    });

    // 4. Create Salary Structure Template
    await ctx.db.insert("salaryStructures", {
      name: "Standard Software Engineer",
      templateFor: "Software Engineer",
      basicSalary: 50000,
      hra: 20000,
      specialAllowance: 10000,
      conveyanceAllowance: 2000,
      medicalAllowance: 1500,
      otherAllowances: 1500,
      providentFund: 12, // 12% of basic
      employerPF: 12,
      esi: 0.75, // 0.75% of gross
      professionalTax: 200,
      grossSalary: 85000,
      totalDeductions: 6000 + 637.5 + 200, // PF + ESI + PT
      netSalary: 85000 - 6837.5,
      ctc: 85000 + 6000, // Gross + Employer PF
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("salaryStructures", {
      name: "Standard HR Manager",
      templateFor: "HR Manager",
      basicSalary: 60000,
      hra: 24000,
      specialAllowance: 12000,
      conveyanceAllowance: 2400,
      medicalAllowance: 1800,
      otherAllowances: 1800,
      providentFund: 12,
      employerPF: 12,
      esi: 0.75,
      professionalTax: 200,
      grossSalary: 102000,
      totalDeductions: 7200 + 765 + 200,
      netSalary: 102000 - 8165,
      ctc: 102000 + 7200,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    // 5. Create Holidays (India - Common holidays)
    const year = new Date().getFullYear();

    await ctx.db.insert("holidays", {
      name: "Republic Day",
      date: new Date(year, 0, 26).getTime(),
      type: "national",
      description: "National holiday",
      createdAt: now,
    });

    await ctx.db.insert("holidays", {
      name: "Independence Day",
      date: new Date(year, 7, 15).getTime(),
      type: "national",
      description: "National holiday",
      createdAt: now,
    });

    await ctx.db.insert("holidays", {
      name: "Gandhi Jayanti",
      date: new Date(year, 9, 2).getTime(),
      type: "national",
      description: "National holiday",
      createdAt: now,
    });

    await ctx.db.insert("holidays", {
      name: "Diwali",
      date: new Date(year, 10, 12).getTime(), // Approximate - adjust based on year
      type: "national",
      description: "Festival of lights",
      createdAt: now,
    });

    // 6. Create Shifts
    const morningShift = await ctx.db.insert("shifts", {
      name: "Morning Shift",
      startTime: "09:00",
      endTime: "18:00",
      gracePeriod: 15,
      isFlexible: false,
      workingDays: [1, 2, 3, 4, 5], // Monday to Friday
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("shifts", {
      name: "Night Shift",
      startTime: "21:00",
      endTime: "06:00",
      gracePeriod: 15,
      isFlexible: false,
      workingDays: [1, 2, 3, 4, 5],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("shifts", {
      name: "Flexible Hours",
      startTime: "10:00",
      endTime: "19:00",
      gracePeriod: 30,
      isFlexible: true,
      workingDays: [1, 2, 3, 4, 5],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    // 7. Create Tax Slabs (India - New Regime FY 2024-25)
    await ctx.db.insert("taxSlabs", {
      financialYear: "2024-25",
      regime: "new",
      slabs: [
        { minIncome: 0, maxIncome: 300000, taxRate: 0 },
        { minIncome: 300000, maxIncome: 600000, taxRate: 5 },
        { minIncome: 600000, maxIncome: 900000, taxRate: 10 },
        { minIncome: 900000, maxIncome: 1200000, taxRate: 15 },
        { minIncome: 1200000, maxIncome: 1500000, taxRate: 20 },
        { minIncome: 1500000, taxRate: 30 },
      ],
      rebateLimit: 700000,
      standardDeduction: 50000,
      isActive: true,
      createdAt: now,
    });

    return {
      success: true,
      message: "Initial data seeded successfully",
      departments: 3,
      leaveTypes: 3,
      expenseCategories: 3,
      salaryStructures: 2,
      holidays: 4,
      shifts: 3,
      taxSlabs: 1,
    };
  },
});
