import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email'),
  phone: z.string().regex(/^[+]?[0-9]{10,14}$/, 'Please enter a valid phone number'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export const bookAppointmentSchema = z.object({
  hospitalId: z.string().min(1, 'Please select a hospital'),
  opdId: z.string().min(1, 'Please select an OPD department'),
  doctorId: z.string().min(1, 'Please select a doctor'),
  appointmentDate: z.string().min(1, 'Please select a date'),
  notes: z.string().optional(),
});

export const hospitalSchema = z.object({
  name: z.string().min(2, 'Hospital name must be at least 2 characters'),
  address: z.string().min(5, 'Please enter a complete address'),
  phone: z.string().min(10, 'Please enter a valid phone number'),
  email: z.string().email('Please enter a valid email').optional().or(z.literal('')),
  description: z.string().optional(),
});

export const opdSchema = z.object({
  name: z.string().min(2, 'Department name must be at least 2 characters'),
  description: z.string().optional(),
  avgConsultationTime: z.number().int().min(1).max(120),
  maxDailyPatients: z.number().int().min(1).max(200),
});

export const doctorSchema = z.object({
  name: z.string().min(2, 'Doctor name must be at least 2 characters'),
  specialization: z.string().min(2, 'Please enter a specialization'),
  qualification: z.string().optional(),
  opdId: z.string().min(1, 'Please select an OPD department'),
});

export const adminAccountSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
  password: z.string().min(8),
  hospitalId: z.string().min(1, 'Please select a hospital to assign'),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type BookAppointmentInput = z.infer<typeof bookAppointmentSchema>;
export type HospitalInput = z.infer<typeof hospitalSchema>;
export type OpdInput = z.infer<typeof opdSchema>;
export type DoctorInput = z.infer<typeof doctorSchema>;
export type AdminAccountInput = z.infer<typeof adminAccountSchema>;
