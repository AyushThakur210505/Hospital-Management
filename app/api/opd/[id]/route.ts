export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { opdSchema } from '@/lib/validations';
import { Role } from '@prisma/client';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const opd = await prisma.opdDepartment.findUnique({
      where: { id: params.id },
      include: {
        hospital: true,
        doctors: { include: { availability: true } },
        workingDays: { orderBy: { dayOfWeek: 'asc' } },
        queueSettings: true,
      },
    });
    if (!opd) return NextResponse.json({ success: false, error: 'OPD not found' }, { status: 404 });
    return NextResponse.json({ success: true, data: opd });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch OPD' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (!session?.user || (userRole !== Role.HOSPITAL_ADMIN && userRole !== Role.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const parsed = opdSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.errors }, { status: 400 });
    }
    const opd = await prisma.opdDepartment.update({
      where: { id: params.id },
      data: parsed.data,
    });
    return NextResponse.json({ success: true, data: opd });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to update OPD' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (!session?.user || (userRole !== Role.HOSPITAL_ADMIN && userRole !== Role.SUPER_ADMIN)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    await prisma.opdDepartment.update({
      where: { id: params.id },
      data: { isActive: false },
    });
    return NextResponse.json({ success: true, message: 'OPD deactivated' });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to delete OPD' }, { status: 500 });
  }
}
