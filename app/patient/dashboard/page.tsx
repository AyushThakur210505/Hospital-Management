import Link from 'next/link';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Activity, ArrowRight, MapPin } from 'lucide-react';
import { formatDateTime, getStatusColor } from '@/lib/utils';

export default async function PatientDashboard() {
  const session = await auth();
  const userId = (session?.user as any)?.id;

  const upcomingAppointments = await prisma.appointment.findMany({
    where: {
      patientId: userId,
      status: { in: ['BOOKED', 'SERVING'] },
      appointmentDate: { gte: new Date(new Date().setHours(0,0,0,0)) }
    },
    include: {
      doctor: { select: { name: true, specialization: true } },
      hospital: { select: { name: true, address: true } },
      opd: { select: { name: true } }
    },
    orderBy: { appointmentDate: 'asc' },
    take: 3
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Hello, {session?.user?.name}</h1>
        <p className="text-slate-500 mt-1">Welcome back to your health dashboard.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 shadow-sm border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="space-y-1">
              <CardTitle>Upcoming Appointments</CardTitle>
              <CardDescription>Your scheduled hospital visits</CardDescription>
            </div>
            <Link href="/patient/book">
              <Button size="sm">Book New</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <div className="text-center py-12 px-4 bg-slate-50 rounded-lg border border-dashed border-slate-200 mt-4">
                <Calendar className="h-10 w-10 text-slate-400 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-slate-900">No upcoming appointments</h3>
                <p className="text-slate-500 mb-4 text-sm mt-1">You don't have any appointments scheduled.</p>
                <Link href="/patient/book">
                  <Button variant="outline">Book an Appointment</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4 mt-4">
                {upcomingAppointments.map((apt) => (
                  <div key={apt.id} className="flex flex-col sm:flex-row gap-4 p-4 border rounded-xl hover:shadow-md transition-shadow bg-white">
                    <div className="bg-blue-50 text-blue-700 font-bold w-16 h-16 rounded-xl flex items-center justify-center text-xl shrink-0 border border-blue-100">
                      #{apt.queueToken}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-bold text-slate-900">{apt.doctor.name}</h4>
                          <p className="text-sm text-slate-500">{apt.opd.name} • {apt.doctor.specialization}</p>
                        </div>
                        <Badge className={getStatusColor(apt.status)} variant="outline">{apt.status}</Badge>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600 font-medium">
                        <div className="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-md">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDateTime(apt.appointmentDate).split(' ')[0]}
                        </div>
                        <div className="flex items-center gap-1.5 bg-amber-50 text-amber-700 px-2 py-1 rounded-md">
                          <Clock className="h-3.5 w-3.5" />
                          Est: {apt.estimatedTime ? formatDateTime(apt.estimatedTime).split(' ').slice(1).join(' ') : 'TBD'}
                        </div>
                        <div className="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-md max-w-[200px] truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{apt.hospital.name}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex sm:flex-col justify-end gap-2 shrink-0">
                      <Link href={`/patient/queue/${apt.id}`}>
                        <Button variant="default" size="sm" className="w-full">Track Queue <ArrowRight className="ml-1 h-3.5 w-3.5"/></Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="bg-gradient-to-br from-blue-600 to-blue-800 text-white shadow-md border-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-white flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-200" /> Live Queue Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-blue-100 text-sm mb-4">
                Track your position in real-time before you leave home.
              </p>
              <Link href="/patient/appointments" className="block w-full text-center bg-white/20 hover:bg-white/30 text-white py-2 rounded-lg text-sm font-medium transition-colors">
                View All Appointments
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
