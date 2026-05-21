export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { emitQueueUpdate, getQueueStatus } from '@/lib/queue';
import { sendCancellationEmail } from '@/lib/email';
import { Role } from '@prisma/client';
import { format } from 'date-fns';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const appointment = await prisma.appointment.findUnique({
      where: { id: params.id },
      include: {
        patient: { select: { name: true, email: true, phone: true } },
        doctor: { select: { name: true, specialization: true } },
        opd: { select: { name: true, avgConsultationTime: true } },
        hospital: { select: { name: true, address: true } },
        queueEntry: true,
      },
    });

    if (!appointment) return NextResponse.json({ success: false, error: 'Appointment not found' }, { status: 404 });

    const userId = (session.user as any).id;
    const userRole = (session.user as any).role;
    const userHospitalId = (session.user as any).hospitalId;

    if (userRole === Role.PATIENT && appointment.patientId !== userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (userRole === Role.HOSPITAL_ADMIN && appointment.hospitalId !== userHospitalId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({ success: true, data: appointment });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch appointment' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { action } = body;
    const userId = (session.user as any).id;
    const userRole = (session.user as any).role;

    const appointment = await prisma.appointment.findUnique({
      where: { id: params.id },
      include: {
        patient: { select: { name: true, email: true } },
        doctor: { select: { name: true } },
        hospital: { select: { name: true } },
        opd: { select: { queueSettings: true } },
      },
    });

    if (!appointment) return NextResponse.json({ success: false, error: 'Appointment not found' }, { status: 404 });

    if (action === 'cancel') {
      // Patients can only cancel their own appointments
      if (userRole === Role.PATIENT && appointment.patientId !== userId) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }

      // Check cancellation deadline
      const settings = appointment.opd.queueSettings;
      if (settings && appointment.estimatedTime) {
        const deadline = new Date(appointment.estimatedTime.getTime() - settings.cancellationDeadlineMinutes * 60 * 1000);
        if (new Date() > deadline && userRole === Role.PATIENT) {
          return NextResponse.json({ success: false, error: 'Cancellation deadline has passed' }, { status: 400 });
        }
      }

      const updated = await prisma.appointment.update({
        where: { id: params.id },
        data: { status: 'CANCELLED' },
      });

      await prisma.notification.create({
        data: {
          userId: appointment.patientId,
          title: 'Appointment Cancelled',
          message: `Your appointment (Token #${appointment.queueToken}) has been cancelled.`,
          type: 'BOOKING_CANCELLATION',
        },
      });

      await sendCancellationEmail({
        patientName: appointment.patient.name,
        patientEmail: appointment.patient.email,
        hospitalName: appointment.hospital.name,
        doctorName: appointment.doctor.name,
        appointmentDate: format(appointment.appointmentDate, 'MMMM d, yyyy'),
        queueToken: appointment.queueToken,
      });

      const queueStatus = await getQueueStatus(appointment.doctorId, appointment.appointmentDate);
      emitQueueUpdate(appointment.doctorId, { ...queueStatus });

      return NextResponse.json({ success: true, data: updated });
    }

    if (action === 'serve') {
      // Only hospital admin can mark as served
      if (userRole !== Role.HOSPITAL_ADMIN && userRole !== Role.SUPER_ADMIN) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }

      const updated = await prisma.appointment.update({
        where: { id: params.id },
        data: { status: 'SERVED' },
      });

      await prisma.queueEntry.update({
        where: { appointmentId: params.id },
        data: { isServed: true, servedAt: new Date() },
      });

      const queueStatus = await getQueueStatus(appointment.doctorId, appointment.appointmentDate);
      emitQueueUpdate(appointment.doctorId, { ...queueStatus, currentlyServingToken: appointment.queueToken + 1 });

      return NextResponse.json({ success: true, data: updated });
    }

    if (action === 'serving') {
      if (userRole !== Role.HOSPITAL_ADMIN && userRole !== Role.SUPER_ADMIN) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }
      // Set all other SERVING to BOOKED first
      await prisma.appointment.updateMany({
        where: { doctorId: appointment.doctorId, appointmentDate: appointment.appointmentDate, status: 'SERVING' },
        data: { status: 'BOOKED' },
      });
      const updated = await prisma.appointment.update({
        where: { id: params.id },
        data: { status: 'SERVING' },
      });
      const queueStatus = await getQueueStatus(appointment.doctorId, appointment.appointmentDate);
      emitQueueUpdate(appointment.doctorId, { ...queueStatus, currentlyServingToken: appointment.queueToken });
      return NextResponse.json({ success: true, data: updated });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Appointment update error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update appointment' }, { status: 500 });
  }
}
