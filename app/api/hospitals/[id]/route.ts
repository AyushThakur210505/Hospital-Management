export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { hospitalSchema } from '@/lib/validations';
import { Role } from '@prisma/client';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const hospital = await prisma.hospital.findUnique({
      where: { id: params.id },
      include: {
        opds: {
          include: {
            doctors: { include: { availability: true } },
            workingDays: true,
            _count: { select: { appointments: true } },
          },
        },
        admin: { select: { name: true, email: true, phone: true } },
      },
    });

    if (!hospital) {
      return NextResponse.json({ success: false, error: 'Hospital not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: hospital });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch hospital' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    const userHospitalId = (session?.user as any)?.hospitalId;

    if (!session?.user || (userRole !== Role.SUPER_ADMIN && userHospitalId !== params.id)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = hospitalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.errors }, { status: 400 });
    }

    const hospital = await prisma.hospital.update({
      where: { id: params.id },
      data: parsed.data,
    });

    return NextResponse.json({ success: true, data: hospital });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to update hospital' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== Role.SUPER_ADMIN) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await prisma.hospital.update({
      where: { id: params.id },
      data: { isActive: false },
    });

    return NextResponse.json({ success: true, message: 'Hospital deactivated' });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to delete hospital' }, { status: 500 });
  }
}
