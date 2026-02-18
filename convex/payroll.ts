import { v } from "convex/values";
import { action, mutation, query } from "./_generated/server";

// Query: List salary structures
export const listSalaryStructures = query({
  args: {
    includeInactive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    let structures = await ctx.db.query("salaryStructures").collect();

    if (!args.includeInactive) {
      structures = structures.filter((s) => s.isActive);
    }

    return structures;
  },
});

// Mutation: Create salary structure
export const createSalaryStructure = mutation({
  args: {
    name: v.string(),
    templateFor: v.optional(v.string()),
    basicSalary: v.number(),
    hra: v.number(),
    specialAllowance: v.optional(v.number()),
    conveyanceAllowance: v.optional(v.number()),
    medicalAllowance: v.optional(v.number()),
    otherAllowances: v.optional(v.number()),
    providentFund: v.number(),
    employerPF: v.number(),
    esi: v.optional(v.number()),
    professionalTax: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Calculate totals
    const grossSalary =
      args.basicSalary +
      args.hra +
      (args.specialAllowance || 0) +
      (args.conveyanceAllowance || 0) +
      (args.medicalAllowance || 0) +
      (args.otherAllowances || 0);

    const pfDeduction = (args.basicSalary * args.providentFund) / 100;
    const esiDeduction = args.esi ? (grossSalary * args.esi) / 100 : 0;
    const totalDeductions =
      pfDeduction + esiDeduction + (args.professionalTax || 0);

    const netSalary = grossSalary - totalDeductions;

    const employerPFAmount = (args.basicSalary * args.employerPF) / 100;
    const ctc = grossSalary + employerPFAmount;

    const now = Date.now();
    const structureId = await ctx.db.insert("salaryStructures", {
      ...args,
      grossSalary,
      totalDeductions,
      netSalary,
      ctc,
      specialAllowance: args.specialAllowance || 0,
      conveyanceAllowance: args.conveyanceAllowance || 0,
      medicalAllowance: args.medicalAllowance || 0,
      otherAllowances: args.otherAllowances || 0,
      esi: args.esi || 0,
      professionalTax: args.professionalTax || 0,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return structureId;
  },
});

// Query: List payrolls
export const listPayrolls = query({
  args: {
    year: v.optional(v.number()),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("processing"),
        v.literal("completed"),
        v.literal("paid"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    let payrolls = await ctx.db.query("payrolls").collect();

    if (args.year) {
      payrolls = payrolls.filter((p) => p.year === args.year);
    }

    if (args.status) {
      payrolls = payrolls.filter((p) => p.status === args.status);
    }

    return payrolls.sort((a, b) => b.createdAt - a.createdAt);
  },
});

// Action: Process payroll for a month
export const processPayroll = action({
  args: {
    month: v.number(),
    year: v.number(),
    processedById: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Check if payroll already exists
    const existing = await ctx.runQuery(api.payroll.getPayrollByMonthYear, {
      month: args.month,
      year: args.year,
    });

    if (existing) {
      throw new Error("Payroll already exists for this month");
    }

    // Get period dates
    const periodStart = new Date(args.year, args.month - 1, 1).getTime();
    const periodEnd = new Date(args.year, args.month, 0, 23, 59, 59).getTime();

    // Get all active employees
    const employees = await ctx.runQuery(api.employees.list, {
      status: "active",
    });

    const now = Date.now();

    // Create payroll
    const payrollId = await ctx.runMutation(api.payroll.createPayrollRecord, {
      month: args.month,
      year: args.year,
      periodStart,
      periodEnd,
      totalEmployees: employees.length,
      processedById: args.processedById,
    });

    // Process each employee
    let totalGross = 0;
    let totalDeductions = 0;
    let totalNet = 0;

    for (const emp of employees) {
      if (!emp.salaryStructureId) continue;

      // Get salary structure
      const salaryStructure = await ctx.runQuery(
        api.payroll.getSalaryStructure,
        {
          id: emp.salaryStructureId,
        },
      );

      if (!salaryStructure) continue;

      // Get attendance for the month
      const attendance = await ctx.runQuery(api.attendance.getSummary, {
        employeeId: emp._id,
        month: args.month,
        year: args.year,
      });

      // Calculate working days and paid days
      const workingDays = new Date(args.year, args.month, 0).getDate();
      const presentDays = attendance?.present || 0;
      const paidDays =
        presentDays +
        (attendance?.halfDay || 0) * 0.5 +
        (attendance?.leave || 0);
      const lop = workingDays - paidDays;

      // Calculate pro-rated salary
      const dailyRate = salaryStructure.grossSalary / workingDays;
      const lopAmount = dailyRate * lop;
      const grossEarnings = salaryStructure.grossSalary - lopAmount;

      // Calculate deductions
      const pfAmount =
        (salaryStructure.basicSalary * salaryStructure.providentFund) / 100;
      const esiAmount = (salaryStructure.esi * grossEarnings) / 100;
      const tds = 0; // TODO: Calculate TDS based on tax slabs

      const totalDed =
        pfAmount + esiAmount + salaryStructure.professionalTax + tds;
      const netSalary = grossEarnings - totalDed;

      // Create payslip
      await ctx.runMutation(api.payroll.createPayslip, {
        payrollId,
        employeeId: emp._id,
        employeeIdNumber: emp.employeeId,
        month: args.month,
        year: args.year,
        basicSalary: salaryStructure.basicSalary,
        hra: salaryStructure.hra,
        specialAllowance: salaryStructure.specialAllowance,
        conveyanceAllowance: salaryStructure.conveyanceAllowance,
        medicalAllowance: salaryStructure.medicalAllowance,
        otherAllowances: salaryStructure.otherAllowances,
        grossEarnings,
        providentFund: pfAmount,
        esi: esiAmount,
        professionalTax: salaryStructure.professionalTax,
        tds,
        otherDeductions: 0,
        totalDeductions: totalDed,
        netSalary,
        workingDays,
        presentDays,
        paidDays,
        lossOfPay: lopAmount,
      });

      totalGross += grossEarnings;
      totalDeductions += totalDed;
      totalNet += netSalary;
    }

    // Update payroll totals
    await ctx.runMutation(api.payroll.updatePayrollTotals, {
      payrollId,
      totalGross,
      totalDeductions,
      totalNet,
    });

    return payrollId;
  },
});

// Helper query: Get payroll by month/year
export const getPayrollByMonthYear = query({
  args: {
    month: v.number(),
    year: v.number(),
  },
  handler: async (ctx, args) => {
    const payroll = await ctx.db
      .query("payrolls")
      .withIndex("by_month_year", (q) =>
        q.eq("year", args.year).eq("month", args.month),
      )
      .first();

    return payroll;
  },
});

// Helper mutation: Create payroll record
export const createPayrollRecord = mutation({
  args: {
    month: v.number(),
    year: v.number(),
    periodStart: v.number(),
    periodEnd: v.number(),
    totalEmployees: v.number(),
    processedById: v.id("users"),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const payrollId = await ctx.db.insert("payrolls", {
      ...args,
      status: "processing",
      totalGross: 0,
      totalDeductions: 0,
      totalNet: 0,
      createdAt: now,
      updatedAt: now,
    });

    return payrollId;
  },
});

// Helper query: Get salary structure
export const getSalaryStructure = query({
  args: { id: v.id("salaryStructures") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// Helper mutation: Create payslip
export const createPayslip = mutation({
  args: {
    payrollId: v.id("payrolls"),
    employeeId: v.id("employees"),
    employeeIdNumber: v.string(),
    month: v.number(),
    year: v.number(),
    basicSalary: v.number(),
    hra: v.number(),
    specialAllowance: v.number(),
    conveyanceAllowance: v.number(),
    medicalAllowance: v.number(),
    otherAllowances: v.number(),
    grossEarnings: v.number(),
    providentFund: v.number(),
    esi: v.number(),
    professionalTax: v.number(),
    tds: v.number(),
    otherDeductions: v.number(),
    totalDeductions: v.number(),
    netSalary: v.number(),
    workingDays: v.number(),
    presentDays: v.number(),
    paidDays: v.number(),
    lossOfPay: v.number(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const payslipId = await ctx.db.insert("payslips", {
      ...args,
      status: "draft",
      createdAt: now,
    });

    return payslipId;
  },
});

// Helper mutation: Update payroll totals
export const updatePayrollTotals = mutation({
  args: {
    payrollId: v.id("payrolls"),
    totalGross: v.number(),
    totalDeductions: v.number(),
    totalNet: v.number(),
  },
  handler: async (ctx, args) => {
    const { payrollId, ...updates } = args;

    await ctx.db.patch(payrollId, {
      ...updates,
      status: "completed",
      processedDate: Date.now(),
      updatedAt: Date.now(),
    });

    return payrollId;
  },
});

// Query: Get payslips for an employee
export const getEmployeePayslips = query({
  args: {
    employeeId: v.id("employees"),
    year: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let payslips = await ctx.db
      .query("payslips")
      .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId))
      .collect();

    if (args.year) {
      payslips = payslips.filter((p) => p.year === args.year);
    }

    return payslips.sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.month - a.month;
    });
  },
});

// Query: Get payslips for a payroll
export const getPayrollPayslips = query({
  args: {
    payrollId: v.id("payrolls"),
  },
  handler: async (ctx, args) => {
    const payslips = await ctx.db
      .query("payslips")
      .withIndex("by_payroll", (q) => q.eq("payrollId", args.payrollId))
      .collect();

    const payslipsWithEmployee = await Promise.all(
      payslips.map(async (payslip) => {
        const employee = await ctx.db.get(payslip.employeeId);
        return {
          ...payslip,
          employee: employee
            ? {
                _id: employee._id,
                name: `${employee.firstName} ${employee.lastName}`,
                employeeId: employee.employeeId,
              }
            : null,
        };
      }),
    );

    return payslipsWithEmployee;
  },
});

// Import api reference
import { api } from "./_generated/api";
