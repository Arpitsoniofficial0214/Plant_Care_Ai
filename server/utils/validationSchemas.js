const { z } = require('zod');

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).optional(),
    username: z.string().trim().min(2, 'Username must be at least 2 characters').max(100).optional(),
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
    confirm_password: z.string().optional(),
  })
  .refine((data) => Boolean(data.name || data.username), {
    message: 'Name is required',
    path: ['name'],
  })
  .refine(
    (data) => data.confirm_password === undefined || data.password === data.confirm_password,
    {
      message: 'Passwords do not match',
      path: ['confirm_password'],
    }
  );

const loginSchema = z
  .object({
    email: z.string().trim().optional(),
    email_or_username: z.string().trim().optional(),
    username: z.string().trim().optional(),
    password: z.string().min(1, 'Password is required'),
  })
  .refine((data) => Boolean(data.email || data.email_or_username || data.username), {
    message: 'Email or username is required',
    path: ['email'],
  });

const createPlantSchema = z.object({
  name: z.string().trim().min(1, 'Plant name is required').max(120),
  species: z.string().trim().max(120).optional().default(''),
  photoUrl: z.string().trim().optional().default(''),
  location: z.string().trim().max(120).optional().default(''),
  wateringFrequencyDays: z.coerce
    .number()
    .int()
    .min(1, 'Watering frequency must be at least 1 day')
    .max(365)
    .optional()
    .default(7),
  sunlight: z.string().trim().max(120).optional().default('Indirect sunlight'),
  lastWatered: z.union([z.string(), z.date(), z.null()]).optional().default(null),
  notes: z.string().trim().max(2000).optional().default(''),
});

const updatePlantSchema = createPlantSchema.partial();

const createCareLogSchema = z.object({
  type: z.enum(['watered', 'fertilized', 'pruned', 'repotted']),
  note: z.string().trim().max(1000).optional().default(''),
  date: z.union([z.string(), z.date()]).optional(),
});

const aiChatSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(4000),
  plantId: z.string().trim().optional().nullable(),
});

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  subject: z.string().trim().min(1, 'Subject is required').max(200),
  message: z.string().trim().min(1, 'Message is required').max(4000),
});

module.exports = {
  registerSchema,
  loginSchema,
  createPlantSchema,
  updatePlantSchema,
  createCareLogSchema,
  aiChatSchema,
  contactSchema,
};
