export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { opdSchema } from '@/lib/validations';
import { Role } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const hospitalId = searchParams.get('hospitalId');
    const search = searchParams.get('search') || '';

    const opds = await prisma.opdDepartment.findMany({
      where: {
        isActive: true,
        ...(hospitalId && { hospitalId }),
        name: { contains: search, mode: 'insensitive' },
      },
      include: {
        hospital: { select: { name: true } },
        doctors: { where: { isActive: true }, select: { id: true, name: true, specialization: true } },
        workingDays: { orderBy: { dayOfWeek: 'asc' } },
        queueSettings: true,
        _count: { select: { appointments: true } },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ success: true, data: opds });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch OPDs' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (!session?.user || (userRole !== Role.HOSPITAL_ADMIN && userRole !== Role.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { hospitalId, workingDays, ...opdData } = body;
    const parsed = opdSchema.safeParse(opdData);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.errors }, { status: 400 });
    }

    const opd = await prisma.opdDepartment.create({
      data: {
        ...parsed.data,
        hospitalId,
        workingDays: workingDays?.length ? {
          create: workingDays.map((day: { dayOfWeek: number; startTime: string; endTime: string }) => ({
            dayOfWeek: day.dayOfWeek,
            startTime: day.startTime || '09:00',
            endTime: day.endTime || '17:00',
          })),
        } : undefined,
        queueSettings: {
          create: {
            allowCancellation: true,
            cancellationDeadlineMinutes: 30,
          },
        },
      },
    });

    return NextResponse.json({ success: true, data: opd }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to create OPD' }, { status: 500 });
  }
}

