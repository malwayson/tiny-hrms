import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Query: List job postings
export const listJobs = query({
  args: {
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("open"),
        v.literal("closed"),
        v.literal("onHold"),
      ),
    ),
    departmentId: v.optional(v.id("departments")),
  },
  handler: async (ctx, args) => {
    let jobs = await ctx.db.query("jobs").collect();

    if (args.status) {
      jobs = jobs.filter((job) => job.status === args.status);
    }

    if (args.departmentId) {
      jobs = jobs.filter((job) => job.departmentId === args.departmentId);
    }

    const jobsWithDetails = await Promise.all(
      jobs.map(async (job) => {
        const department = await ctx.db.get(job.departmentId);
        const applicantCount = await ctx.db
          .query("applicants")
          .withIndex("by_job", (q) => q.eq("jobId", job._id))
          .collect()
          .then((apps) => apps.length);

        return {
          ...job,
          department,
          applicantCount,
        };
      }),
    );

    return jobsWithDetails.sort((a, b) => b.createdAt - a.createdAt);
  },
});

// Query: Get public job postings (for job board)
export const getPublicJobs = query({
  handler: async (ctx) => {
    const jobs = await ctx.db
      .query("jobs")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .collect();

    const jobsWithDept = await Promise.all(
      jobs.map(async (job) => {
        const department = await ctx.db.get(job.departmentId);
        return {
          ...job,
          department,
        };
      }),
    );

    return jobsWithDept.sort((a, b) => b.createdAt - a.createdAt);
  },
});

// Query: Get job by ID
export const getJobById = query({
  args: { id: v.id("jobs") },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.id);
    if (!job) return null;

    const department = await ctx.db.get(job.departmentId);
    const applicants = await ctx.db
      .query("applicants")
      .withIndex("by_job", (q) => q.eq("jobId", args.id))
      .collect();

    return {
      ...job,
      department,
      applicants,
    };
  },
});

// Mutation: Create job posting
export const createJob = mutation({
  args: {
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
    openings: v.number(),
    postedById: v.id("users"),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const jobId = await ctx.db.insert("jobs", {
      ...args,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    });

    return jobId;
  },
});

// Mutation: Update job posting
export const updateJob = mutation({
  args: {
    id: v.id("jobs"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    employmentType: v.optional(
      v.union(
        v.literal("fullTime"),
        v.literal("partTime"),
        v.literal("contract"),
        v.literal("intern"),
      ),
    ),
    location: v.optional(v.string()),
    salaryRangeMin: v.optional(v.number()),
    salaryRangeMax: v.optional(v.number()),
    requirements: v.optional(v.array(v.string())),
    responsibilities: v.optional(v.array(v.string())),
    openings: v.optional(v.number()),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("open"),
        v.literal("closed"),
        v.literal("onHold"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;

    // If status is being changed to "open", set postedDate
    const patchData: typeof updates & { updatedAt: number; postedDate?: number } = {
      ...updates,
      updatedAt: Date.now(),
    };

    if (updates.status === "open") {
      const job = await ctx.db.get(id);
      if (job && !job.postedDate) {
        patchData.postedDate = Date.now();
      }
    }

    await ctx.db.patch(id, patchData);

    return id;
  },
});

// Query: List applicants
export const listApplicants = query({
  args: {
    jobId: v.optional(v.id("jobs")),
    stage: v.optional(
      v.union(
        v.literal("applied"),
        v.literal("screening"),
        v.literal("interview"),
        v.literal("offered"),
        v.literal("rejected"),
        v.literal("hired"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    let applicants;
    if (args.jobId) {
      applicants = await ctx.db
        .query("applicants")
        .withIndex("by_job", (q) => q.eq("jobId", args.jobId!))
        .collect();
    } else if (args.stage) {
      applicants = await ctx.db
        .query("applicants")
        .withIndex("by_stage", (q) => q.eq("stage", args.stage!))
        .collect();
    } else {
      applicants = await ctx.db.query("applicants").collect();
    }
    if (args.stage && args.jobId) {
      applicants = applicants.filter((app) => app.stage === args.stage);
    }

    const applicantsWithJob = await Promise.all(
      applicants.map(async (applicant) => {
        const job = await ctx.db.get(applicant.jobId);
        return {
          ...applicant,
          job,
        };
      }),
    );

    return applicantsWithJob.sort((a, b) => b.appliedDate - a.appliedDate);
  },
});

// Mutation: Submit application
export const submitApplication = mutation({
  args: {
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
  },
  handler: async (ctx, args) => {
    // Check if job is open
    const job = await ctx.db.get(args.jobId);
    if (!job || job.status !== "open") {
      throw new Error("Job is not available for applications");
    }

    const now = Date.now();
    const applicantId = await ctx.db.insert("applicants", {
      ...args,
      stage: "applied",
      appliedDate: now,
      updatedAt: now,
    });

    return applicantId;
  },
});

// Mutation: Update applicant stage
export const updateApplicantStage = mutation({
  args: {
    applicantId: v.id("applicants"),
    stage: v.union(
      v.literal("applied"),
      v.literal("screening"),
      v.literal("interview"),
      v.literal("offered"),
      v.literal("rejected"),
      v.literal("hired"),
    ),
    rating: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { applicantId, ...updates } = args;

    await ctx.db.patch(applicantId, {
      ...updates,
      updatedAt: Date.now(),
    });

    return applicantId;
  },
});

// Mutation: Schedule interview
export const scheduleInterview = mutation({
  args: {
    applicantId: v.id("applicants"),
    jobId: v.id("jobs"),
    round: v.string(),
    scheduledDate: v.number(),
    interviewerIds: v.array(v.id("employees")),
    mode: v.union(
      v.literal("inPerson"),
      v.literal("video"),
      v.literal("phone"),
    ),
    meetingLink: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const interviewId = await ctx.db.insert("interviews", {
      ...args,
      status: "scheduled",
      createdAt: now,
      updatedAt: now,
    });

    // Update applicant stage to interview
    await ctx.db.patch(args.applicantId, {
      stage: "interview",
      updatedAt: now,
    });

    return interviewId;
  },
});

// Mutation: Submit interview feedback
export const submitInterviewFeedback = mutation({
  args: {
    interviewId: v.id("interviews"),
    feedback: v.string(),
    rating: v.number(),
    status: v.union(v.literal("completed"), v.literal("cancelled")),
  },
  handler: async (ctx, args) => {
    const { interviewId, ...updates } = args;

    await ctx.db.patch(interviewId, {
      ...updates,
      updatedAt: Date.now(),
    });

    return interviewId;
  },
});
