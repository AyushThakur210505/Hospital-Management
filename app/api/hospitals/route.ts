export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { hospitalSchema } from '@/lib/validations';
import { Role } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';

    const hospitals = await prisma.hospital.findMany({
      where: {
        isActive: true,
        name: { contains: search, mode: 'insensitive' },
      },
      include: {
        admin: { select: { name: true, email: true } },
        _count: { select: { opds: true, doctors: true } },
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ success: true, data: hospitals });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch hospitals' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== Role.SUPER_ADMIN) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = hospitalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.errors }, { status: 400 });
    }

    const hospital = await prisma.hospital.create({
      data: parsed.data,
    });

    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        action: 'CREATE_HOSPITAL',
        entity: 'hospital',
        entityId: hospital.id,
        details: { hospitalName: hospital.name },
      },
    });

    return NextResponse.json({ success: true, data: hospital }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to create hospital' }, { status: 500 });
  }
}

