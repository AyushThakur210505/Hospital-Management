export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { bookAppointmentSchema } from '@/lib/validations';
import { getNextQueueToken, calculateEstimatedTime, emitQueueUpdate, getQueueStatus } from '@/lib/queue';
import { sendBookingConfirmation } from '@/lib/email';
import { Role } from '@prisma/client';
import { format } from 'date-fns';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const userId = (session.user as any).id;
    const userRole = (session.user as any).role;
    const userHospitalId = (session.user as any).hospitalId;

    let where: any = {};

    if (userRole === Role.PATIENT) {
      where.patientId = userId;
    } else if (userRole === Role.HOSPITAL_ADMIN) {
      where.hospitalId = userHospitalId;
      const dateParam = searchParams.get('date');
      if (dateParam) {
        const date = new Date(dateParam);
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);
        where.appointmentDate = { gte: date, lt: nextDate };
      }
    }

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        patient: { select: { name: true, email: true, phone: true } },
        doctor: { select: { name: true, specialization: true } },
        opd: { select: { name: true, avgConsultationTime: true } },
        hospital: { select: { name: true } },
        queueEntry: true,
      },
      orderBy: [{ appointmentDate: 'desc' }, { queueToken: 'asc' }],
    });

    return NextResponse.json({ success: true, data: appointments });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch appointments' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== Role.PATIENT) {
      return NextResponse.json({ success: false, error: 'Only patients can book appointments' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = bookAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.errors }, { status: 400 });
    }

    const { hospitalId, opdId, doctorId, appointmentDate, notes } = parsed.data;
    const patientId = (session.user as any).id;
    const date = new Date(appointmentDate);

    // Check if doctor is available on this date
    const availability = await prisma.doctorAvailability.findUnique({
      where: { doctorId_date: { doctorId, date } },
    });
    if (availability && !availability.isAvailable) {
      return NextResponse.json({ success: false, error: 'Doctor is not available on this date' }, { status: 400 });
    }

    // Check OPD max patients
    const opd = await prisma.opdDepartment.findUnique({ where: { id: opdId } });
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);
    const existingCount = await prisma.appointment.count({
      where: {
        opdId,
        doctorId,
        appointmentDate: { gte: date, lt: nextDate },
        status: { not: 'CANCELLED' },
      },
    });
    if (opd && existingCount >= opd.maxDailyPatients) {
      return NextResponse.json({ success: false, error: 'This OPD is fully booked for the selected date' }, { status: 400 });
    }

    // Check for duplicate booking
    const duplicate = await prisma.appointment.findFirst({
      where: { patientId, doctorId, appointmentDate: { gte: date, lt: nextDate }, status: { not: 'CANCELLED' } },
    });
    if (duplicate) {
      return NextResponse.json({ success: false, error: 'You already have an appointment with this doctor on this date' }, { status: 400 });
    }

    const queueToken = await getNextQueueToken(doctorId, date);
    const estimatedTime = await calculateEstimatedTime(doctorId, opdId, date, queueToken);

    const appointment = await prisma.appointment.create({
      data: {
        patientId,
        doctorId,
        opdId,
        hospitalId,
        appointmentDate: date,
        queueToken,
        estimatedTime,
        notes,
        queueEntry: {
          create: {
            opdId,
            doctorId,
            queueDate: date,
            position: queueToken,
          },
        },
      },
      include: {
        patient: { select: { name: true, email: true } },
        doctor: { select: { name: true } },
        opd: { select: { name: true } },
        hospital: { select: { name: true } },
      },
    });

    // Create in-app notification
    await prisma.notification.create({
      data: {
        userId: patientId,
        title: 'Appointment Confirmed!',
        message: `Your appointment with ${appointment.doctor.name} at ${appointment.hospital.name} has been confirmed. Queue Token: #${queueToken}`,
        type: 'BOOKING_CONFIRMATION',
      },
    });

    // Send email confirmation
    await sendBookingConfirmation({
      patientName: appointment.patient.name,
      patientEmail: appointment.patient.email,
      hospitalName: appointment.hospital.name,
      opdName: appointment.opd.name,
      doctorName: appointment.doctor.name,
      appointmentDate: format(date, 'MMMM d, yyyy'),
      queueToken,
      estimatedTime: format(estimatedTime, 'h:mm a'),
    });

    // Emit queue update via SSE
    const queueStatus = await getQueueStatus(doctorId, date);
    emitQueueUpdate(doctorId, { ...queueStatus, date: appointmentDate });

    return NextResponse.json({ success: true, data: appointment }, { status: 201 });
  } catch (error) {
    console.error('Booking error:', error);
    return NextResponse.json({ success: false, error: 'Failed to book appointment' }, { status: 500 });
  }
}

