import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Query: Get attendance records with filters
export const list = query({
  args: {
    employeeId: v.optional(v.id("employees")),
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
    status: v.optional(
      v.union(
        v.literal("present"),
        v.literal("absent"),
        v.literal("halfDay"),
        v.literal("leave"),
        v.literal("holiday"),
        v.literal("weekOff"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    let records = args.employeeId
      ? await ctx.db
          .query("attendance")
          .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId!))
          .collect()
      : await ctx.db.query("attendance").collect();

    // Filter by date range
    if (args.startDate) {
      records = records.filter((r) => r.date >= args.startDate!);
    }
    if (args.endDate) {
      records = records.filter((r) => r.date <= args.endDate!);
    }

    // Filter by status
    if (args.status) {
      records = records.filter((r) => r.status === args.status);
    }

    // Get employee details
    const recordsWithEmployee = await Promise.all(
      records.map(async (record) => {
        const employee = await ctx.db.get(record.employeeId);
        return {
          ...record,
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

    return recordsWithEmployee.sort((a, b) => b.date - a.date);
  },
});

// Query: Get today's attendance for an employee
export const getToday = query({
  args: { employeeId: v.id("employees") },
  handler: async (ctx, args) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();

    const attendance = await ctx.db
      .query("attendance")
      .withIndex("by_employee_and_date", (q) =>
        q.eq("employeeId", args.employeeId).eq("date", todayTimestamp),
      )
      .first();

    return attendance;
  },
});

// Mutation: Clock in
export const clockIn = mutation({
  args: {
    employeeId: v.id("employees"),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    address: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();

    // Check if already clocked in today
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_employee_and_date", (q) =>
        q.eq("employeeId", args.employeeId).eq("date", todayTimestamp),
      )
      .first();

    if (existing && existing.checkIn) {
      throw new Error("Already clocked in today");
    }

    const location =
      args.latitude && args.longitude
        ? {
            latitude: args.latitude,
            longitude: args.longitude,
            address: args.address,
          }
        : undefined;

    if (existing) {
      // Update existing record
      await ctx.db.patch(existing._id, {
        checkIn: now,
        checkInLocation: location,
        status: "present",
        updatedAt: now,
      });
      return existing._id;
    } else {
      // Create new record
      const attendanceId = await ctx.db.insert("attendance", {
        employeeId: args.employeeId,
        date: todayTimestamp,
        checkIn: now,
        checkInLocation: location,
        status: "present",
        isLate: false, // TODO: Calculate based on shift
        isOvertime: false,
        createdAt: now,
        updatedAt: now,
      });
      return attendanceId;
    }
  },
});

// Mutation: Clock out
export const clockOut = mutation({
  args: {
    employeeId: v.id("employees"),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    address: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();

    const attendance = await ctx.db
      .query("attendance")
      .withIndex("by_employee_and_date", (q) =>
        q.eq("employeeId", args.employeeId).eq("date", todayTimestamp),
      )
      .first();

    if (!attendance || !attendance.checkIn) {
      throw new Error("No check-in record found for today");
    }

    if (attendance.checkOut) {
      throw new Error("Already clocked out today");
    }

    const location =
      args.latitude && args.longitude
        ? {
            latitude: args.latitude,
            longitude: args.longitude,
            address: args.address,
          }
        : undefined;

    // Calculate working hours
    const workingHours = (now - attendance.checkIn) / (1000 * 60 * 60);

    await ctx.db.patch(attendance._id, {
      checkOut: now,
      checkOutLocation: location,
      workingHours,
      updatedAt: now,
    });

    return attendance._id;
  },
});

// Query: Get attendance summary for an employee
export const getSummary = query({
  args: {
    employeeId: v.id("employees"),
    month: v.number(),
    year: v.number(),
  },
  handler: async (ctx, args) => {
    const startDate = new Date(args.year, args.month - 1, 1).getTime();
    const endDate = new Date(args.year, args.month, 0, 23, 59, 59).getTime();

    const records = await ctx.db
      .query("attendance")
      .withIndex("by_employee", (q) => q.eq("employeeId", args.employeeId))
      .collect();

    const monthRecords = records.filter(
      (r) => r.date >= startDate && r.date <= endDate,
    );

    const present = monthRecords.filter((r) => r.status === "present").length;
    const absent = monthRecords.filter((r) => r.status === "absent").length;
    const halfDay = monthRecords.filter((r) => r.status === "halfDay").length;
    const leave = monthRecords.filter((r) => r.status === "leave").length;
    const late = monthRecords.filter((r) => r.isLate).length;
    const overtime = monthRecords.filter((r) => r.isOvertime).length;

    const totalWorkingHours = monthRecords.reduce(
      (sum, r) => sum + (r.workingHours || 0),
      0,
    );

    return {
      present,
      absent,
      halfDay,
      leave,
      late,
      overtime,
      totalWorkingHours: Math.round(totalWorkingHours * 100) / 100,
      totalDays: monthRecords.length,
    };
  },
});

// Mutation: Mark attendance manually (for HR/Admin)
export const markAttendance = mutation({
  args: {
    employeeId: v.id("employees"),
    date: v.number(),
    status: v.union(
      v.literal("present"),
      v.literal("absent"),
      v.literal("halfDay"),
      v.literal("leave"),
      v.literal("holiday"),
      v.literal("weekOff"),
    ),
    checkIn: v.optional(v.number()),
    checkOut: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { employeeId, date, status, checkIn, checkOut, notes } = args;

    // Check if attendance already exists for this date
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_employee_and_date", (q) =>
        q.eq("employeeId", employeeId).eq("date", date),
      )
      .first();

    const now = Date.now();
    const workingHours =
      checkIn && checkOut ? (checkOut - checkIn) / (1000 * 60 * 60) : undefined;

    if (existing) {
      await ctx.db.patch(existing._id, {
        status,
        checkIn,
        checkOut,
        workingHours,
        notes,
        isLate: false,
        isOvertime: false,
        updatedAt: now,
      });
      return existing._id;
    } else {
      const attendanceId = await ctx.db.insert("attendance", {
        employeeId,
        date,
        status,
        checkIn,
        checkOut,
        workingHours,
        notes,
        isLate: false,
        isOvertime: false,
        createdAt: now,
        updatedAt: now,
      });
      return attendanceId;
    }
  },
});
