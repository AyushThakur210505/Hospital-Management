export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { doctorSchema } from '@/lib/validations';
import { Role } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const opdId = searchParams.get('opdId');
    const hospitalId = searchParams.get('hospitalId');
    const date = searchParams.get('date');

    const doctors = await prisma.doctor.findMany({
      where: {
        isActive: true,
        ...(opdId && { opdId }),
        ...(hospitalId && { hospitalId }),
      },
      include: {
        opd: { select: { name: true, avgConsultationTime: true } },
        availability: date
          ? { where: { date: new Date(date) } }
          : { where: { date: { gte: new Date() } } },
        _count: {
          select: {
            appointments: {
              where: {
                status: { notIn: ['CANCELLED'] },
                ...(date && { appointmentDate: new Date(date) }),
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ success: true, data: doctors });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch doctors' }, { status: 500 });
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
    const { hospitalId, ...doctorData } = body;
    const parsed = doctorSchema.safeParse(doctorData);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.errors }, { status: 400 });
    }

    const doctor = await prisma.doctor.create({
      data: { ...parsed.data, hospitalId },
    });

    return NextResponse.json({ success: true, data: doctor }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to create doctor' }, { status: 500 });
  }
}

