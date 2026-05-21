import { prisma } from '@/lib/db';
import { AppointmentStatus } from '@prisma/client';

export async function getNextQueueToken(
  doctorId: string,
  date: Date
): Promise<number> {
  const dateOnly = new Date(date);
  dateOnly.setHours(0, 0, 0, 0);
  const nextDate = new Date(dateOnly);
  nextDate.setDate(nextDate.getDate() + 1);

  const lastAppointment = await prisma.appointment.findFirst({
    where: {
      doctorId,
      appointmentDate: {
        gte: dateOnly,
        lt: nextDate,
      },
      status: { not: AppointmentStatus.CANCELLED },
    },
    orderBy: { queueToken: 'desc' },
  });

  return (lastAppointment?.queueToken ?? 0) + 1;
}

export async function calculateEstimatedTime(
  doctorId: string,
  opdId: string,
  date: Date,
  queueToken: number
): Promise<Date> {
  const dateOnly = new Date(date);
  dateOnly.setHours(0, 0, 0, 0);
  const nextDate = new Date(dateOnly);
  nextDate.setDate(nextDate.getDate() + 1);

  const opd = await prisma.opdDepartment.findUnique({
    where: { id: opdId },
  });

  const avgTime = opd?.avgConsultationTime ?? 10;

  // Get current serving token
  const lastServed = await prisma.queueEntry.findFirst({
    where: {
      doctorId,
      queueDate: { gte: dateOnly, lt: nextDate },
      isServed: true,
    },
    orderBy: { position: 'desc' },
  });

  const currentServing = (lastServed?.position ?? 0) + 1;
  const patientsAhead = Math.max(0, queueToken - currentServing);

  const now = new Date();
  const estimatedMs = patientsAhead * avgTime * 60 * 1000;
  return new Date(now.getTime() + estimatedMs);
}

export async function getCurrentServingToken(
  doctorId: string,
  date: Date
): Promise<number> {
  const dateOnly = new Date(date);
  dateOnly.setHours(0, 0, 0, 0);
  const nextDate = new Date(dateOnly);
  nextDate.setDate(nextDate.getDate() + 1);

  const lastServed = await prisma.queueEntry.findFirst({
    where: {
      doctorId,
      queueDate: { gte: dateOnly, lt: nextDate },
      isServed: true,
    },
    orderBy: { position: 'desc' },
  });

  return lastServed ? lastServed.position + 1 : 1;
}

export async function getQueueStatus(doctorId: string, date: Date) {
  const dateOnly = new Date(date);
  dateOnly.setHours(0, 0, 0, 0);
  const nextDate = new Date(dateOnly);
  nextDate.setDate(nextDate.getDate() + 1);

  const [totalInQueue, servedCount, currentlyServing] = await Promise.all([
    prisma.appointment.count({
      where: {
        doctorId,
        appointmentDate: { gte: dateOnly, lt: nextDate },
        status: { notIn: [AppointmentStatus.CANCELLED] },
      },
    }),
    prisma.queueEntry.count({
      where: {
        doctorId,
        queueDate: { gte: dateOnly, lt: nextDate },
        isServed: true,
      },
    }),
    prisma.appointment.findFirst({
      where: {
        doctorId,
        appointmentDate: { gte: dateOnly, lt: nextDate },
        status: AppointmentStatus.SERVING,
      },
      select: { queueToken: true },
    }),
  ]);

  return {
    totalInQueue,
    servedCount,
    currentlyServingToken: currentlyServing?.queueToken ?? null,
    waitingCount: totalInQueue - servedCount,
  };
}

// SSE event emitter (in-memory for single instance; use Redis pub/sub for multi-instance)
type QueueListener = (data: object) => void;
const listeners = new Map<string, Set<QueueListener>>();

export function subscribeToQueue(doctorId: string, listener: QueueListener) {
  if (!listeners.has(doctorId)) {
    listeners.set(doctorId, new Set());
  }
  listeners.get(doctorId)!.add(listener);
  return () => {
    listeners.get(doctorId)?.delete(listener);
  };
}

export function emitQueueUpdate(doctorId: string, data: object) {
  listeners.get(doctorId)?.forEach((listener) => listener(data));
}
