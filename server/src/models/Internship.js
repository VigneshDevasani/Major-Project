import mongoose from 'mongoose';

const internshipSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: [true, 'Internship id is required'],
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Internship title is required'],
      trim: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    companyLogo: {
      type: String,
      default: '',
      trim: true,
    },
    companyColor: {
      type: String,
      default: '#2563eb',
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    workMode: {
      type: String,
      required: [true, 'Work mode is required'],
      enum: ['Remote', 'Hybrid', 'On-site'],
    },
    stipend: {
      type: String,
      required: [true, 'Stipend label is required'],
      trim: true,
    },
    stipendAmount: {
      type: Number,
      required: [true, 'Numeric stipend amount is required'],
      default: 0,
      min: 0,
    },
    duration: {
      type: String,
      required: [true, 'Duration label is required'],
      trim: true,
    },
    durationMonths: {
      type: Number,
      required: [true, 'Duration in months is required'],
      default: 3,
      min: 1,
    },
    skills: {
      type: [String],
      default: [],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    experienceLevel: {
      type: String,
      default: 'Fresher / Student',
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    eligibility: {
      type: [String],
      default: [],
    },
    responsibilities: {
      type: [String],
      default: [],
    },
    benefits: {
      type: [String],
      default: [],
    },
    source: {
      type: String,
      required: [true, 'Source platform is required'],
      enum: [
        'Internshala',
        'LinkedIn',
        'Indeed',
        'Wellfound',
        'Naukri',
        'Company Career Page',
      ],
    },
    applicationUrl: {
      type: String,
      required: [true, 'Application URL is required'],
      trim: true,
    },
    postedDate: {
      type: String,
      required: [true, 'Posted date is required'],
      trim: true,
    },
    deadline: {
      type: String,
      required: [true, 'Application deadline is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Expired', 'Closed'],
      default: 'Active',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for fast filtering and sorting
internshipSchema.index({ category: 1, workMode: 1, source: 1 });
internshipSchema.index({ stipendAmount: -1 });
internshipSchema.index({ postedDate: -1 });

const Internship = mongoose.model('Internship', internshipSchema);

export default Internship;
