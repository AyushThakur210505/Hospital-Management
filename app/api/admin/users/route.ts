export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { adminAccountSchema } from '@/lib/validations';
import { Role } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== Role.SUPER_ADMIN) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const admins = await prisma.user.findMany({
      where: { role: Role.HOSPITAL_ADMIN },
      select: {
        id: true, name: true, email: true, phone: true, createdAt: true,
        managedHospital: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ success: true, data: admins });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch admins' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== Role.SUPER_ADMIN) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = adminAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.errors }, { status: 400 });
    }

    const { name, email, phone, password, hospitalId } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ success: false, error: 'Email already in use' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const admin = await prisma.user.create({
      data: { name, email, phone, password: hashedPassword, role: Role.HOSPITAL_ADMIN },
    });

    await prisma.hospital.update({
      where: { id: hospitalId },
      data: { adminId: admin.id },
    });

    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        action: 'CREATE_HOSPITAL_ADMIN',
        entity: 'user',
        entityId: admin.id,
        details: { adminEmail: email, hospitalId },
      },
    });

    return NextResponse.json({ success: true, data: { id: admin.id, name: admin.name, email: admin.email } }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to create admin' }, { status: 500 });
  }
}

