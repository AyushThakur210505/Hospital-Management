import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create Super Admin
  const hashedPassword = await bcrypt.hash(
    process.env.SEED_ADMIN_PASSWORD || 'Admin@123456',
    12
  );

  const superAdmin = await prisma.user.upsert({
    where: { email: process.env.SEED_ADMIN_EMAIL || 'superadmin@hospitalopd.com' },
    update: {},
    create: {
      name: 'Super Admin',
      email: process.env.SEED_ADMIN_EMAIL || 'superadmin@hospitalopd.com',
      password: hashedPassword,
      role: Role.SUPER_ADMIN,
      phone: '+91-9999999999',
    },
  });
  console.log('Super Admin created:', superAdmin.email);

  // Create Hospital Admin
  const adminPassword = await bcrypt.hash('HospAdmin@123', 12);
  const hospitalAdmin = await prisma.user.upsert({
    where: { email: 'admin@cityhospital.com' },
    update: {},
    create: {
      name: 'City Hospital Admin',
      email: 'admin@cityhospital.com',
      password: adminPassword,
      role: Role.HOSPITAL_ADMIN,
      phone: '+91-9988776655',
    },
  });
  console.log('Hospital Admin created:', hospitalAdmin.email);

  // Create Hospital
  const hospital = await prisma.hospital.upsert({
    where: { adminId: hospitalAdmin.id },
    update: {},
    create: {
      name: 'City General Hospital',
      address: '123 Medical Avenue, Health District, Mumbai - 400001',
      phone: '+91-22-12345678',
      email: 'contact@cityhospital.com',
      description: 'A leading multi-specialty hospital providing world-class healthcare services.',
      isActive: true,
      adminId: hospitalAdmin.id,
    },
  });
  console.log('Hospital created:', hospital.name);

  // Create OPD Departments
  const cardiology = await prisma.opdDepartment.create({
    data: {
      name: 'Cardiology',
      description: 'Heart and cardiovascular disease treatment',
      hospitalId: hospital.id,
      avgConsultationTime: 15,
      maxDailyPatients: 20,
    },
  });

  const orthopedics = await prisma.opdDepartment.create({
    data: {
      name: 'Orthopedics',
      description: 'Bone, joint, and muscle treatment',
      hospitalId: hospital.id,
      avgConsultationTime: 10,
      maxDailyPatients: 25,
    },
  });

  const generalMedicine = await prisma.opdDepartment.create({
    data: {
      name: 'General Medicine',
      description: 'General health consultations and checkups',
      hospitalId: hospital.id,
      avgConsultationTime: 8,
      maxDailyPatients: 40,
    },
  });
  console.log('OPD Departments created');

  // Create Working Days for each OPD
  for (const opd of [cardiology, orthopedics, generalMedicine]) {
    for (let day = 1; day <= 6; day++) { // Mon-Sat
      await prisma.workingDay.create({
        data: {
          opdId: opd.id,
          dayOfWeek: day,
          startTime: '09:00',
          endTime: '17:00',
        },
      });
    }
    await prisma.queueSettings.create({
      data: {
        opdId: opd.id,
        allowCancellation: true,
        cancellationDeadlineMinutes: 30,
      },
    });
  }

  // Create Doctors
  const doctor1 = await prisma.doctor.create({
    data: {
      name: 'Dr. Rajesh Kumar',
      specialization: 'Cardiologist',
      qualification: 'MBBS, MD (Cardiology)',
      opdId: cardiology.id,
      hospitalId: hospital.id,
    },
  });

  const doctor2 = await prisma.doctor.create({
    data: {
      name: 'Dr. Priya Sharma',
      specialization: 'Cardiologist',
      qualification: 'MBBS, DM (Cardiology)',
      opdId: cardiology.id,
      hospitalId: hospital.id,
    },
  });

  const doctor3 = await prisma.doctor.create({
    data: {
      name: 'Dr. Amit Patel',
      specialization: 'Orthopedic Surgeon',
      qualification: 'MBBS, MS (Orthopedics)',
      opdId: orthopedics.id,
      hospitalId: hospital.id,
    },
  });

  const doctor4 = await prisma.doctor.create({
    data: {
      name: 'Dr. Sunita Verma',
      specialization: 'General Physician',
      qualification: 'MBBS, MD',
      opdId: generalMedicine.id,
      hospitalId: hospital.id,
    },
  });

  const doctor5 = await prisma.doctor.create({
    data: {
      name: 'Dr. Vikram Singh',
      specialization: 'General Physician',
      qualification: 'MBBS',
      opdId: generalMedicine.id,
      hospitalId: hospital.id,
    },
  });

  console.log('Doctors created');

  // Create sample patient
  const patientPassword = await bcrypt.hash('Patient@123', 12);
  await prisma.user.upsert({
    where: { email: 'patient@example.com' },
    update: {},
    create: {
      name: 'Rahul Mehta',
      email: 'patient@example.com',
      password: patientPassword,
      role: Role.PATIENT,
      phone: '+91-9876543210',
    },
  });

  console.log('Sample patient created');
  console.log('\n=== SEED COMPLETE ===');
  console.log('Super Admin:', process.env.SEED_ADMIN_EMAIL || 'superadmin@hospitalopd.com');
  console.log('Hospital Admin: admin@cityhospital.com / HospAdmin@123');
  console.log('Patient: patient@example.com / Patient@123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
