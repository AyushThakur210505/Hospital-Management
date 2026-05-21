export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Role } from '@prisma/client';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (!session?.user || (userRole !== Role.HOSPITAL_ADMIN && userRole !== Role.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { date, startTime, endTime, isAvailable, leaveReason } = body;

    const availability = await prisma.doctorAvailability.upsert({
      where: { doctorId_date: { doctorId: params.id, date: new Date(date) } },
      update: { startTime, endTime, isAvailable, leaveReason },
      create: {
        doctorId: params.id,
        date: new Date(date),
        startTime: startTime || '09:00',
        endTime: endTime || '17:00',
        isAvailable: isAvailable ?? true,
        leaveReason,
      },
    });

    return NextResponse.json({ success: true, data: availability });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to update availability' }, { status: 500 });
  }
}
