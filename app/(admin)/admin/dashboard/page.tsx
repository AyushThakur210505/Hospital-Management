import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Clock, CalendarCheck, Stethoscope } from 'lucide-react';

export default async function AdminDashboard() {
  const session = await auth();
  const hospitalId = (session?.user as any)?.hospitalId;

  if (!hospitalId) return <div>No hospital assigned.</div>;

  const today = new Date();
  today.setHours(0,0,0,0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [hospital, opdsCount, doctorsCount, todayAppointments] = await Promise.all([
    prisma.hospital.findUnique({ where: { id: hospitalId } }),
    prisma.opdDepartment.count({ where: { hospitalId, isActive: true } }),
    prisma.doctor.count({ where: { hospitalId, isActive: true } }),
    prisma.appointment.findMany({
      where: { hospitalId, appointmentDate: { gte: today, lt: tomorrow }, status: { not: 'CANCELLED' } },
      include: { doctor: { select: { name: true } }, opd: { select: { name: true } } }
    })
  ]);

  const servedCount = todayAppointments.filter(a => a.status === 'SERVED').length;
  const waitingCount = todayAppointments.length - servedCount;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{hospital?.name}</h1>
        <p className="text-slate-500">Hospital Administration Dashboard</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Today's Total</CardTitle>
            <Users className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{todayAppointments.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Waiting</CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold text-amber-600">{waitingCount}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Served</CardTitle>
            <CalendarCheck className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold text-emerald-600">{servedCount}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Active Doctors</CardTitle>
            <Stethoscope className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{doctorsCount}</div></CardContent>
        </Card>
      </div>
    </div>
  );
}
