import { auth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Building, Users, ShieldAlert, Plus } from 'lucide-react';

export default async function SuperAdminDashboard() {
  const [hospitalsCount, adminsCount, totalPatients] = await Promise.all([
    prisma.hospital.count(),
    prisma.user.count({ where: { role: 'HOSPITAL_ADMIN' } }),
    prisma.user.count({ where: { role: 'PATIENT' } }),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold">Platform Overview</h1>
        <div className="flex gap-3">
          <Link href="/superadmin/hospitals">
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="mr-2 h-4 w-4" /> Add Hospital
            </Button>
          </Link>
          <Link href="/superadmin/admins">
            <Button className="bg-purple-600 hover:bg-purple-700">
              <Plus className="mr-2 h-4 w-4" /> Add Admin
            </Button>
          </Link>
        </div>
      </div>
      
      <div className="grid sm:grid-cols-3 gap-6">
        <Card className="border-l-4 border-l-blue-600">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total Hospitals</CardTitle>
            <Building className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent><div className="text-3xl font-bold">{hospitalsCount}</div></CardContent>
        </Card>
        <Card className="border-l-4 border-l-purple-600">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Hospital Admins</CardTitle>
            <ShieldAlert className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent><div className="text-3xl font-bold">{adminsCount}</div></CardContent>
        </Card>
        <Card className="border-l-4 border-l-emerald-600">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Registered Patients</CardTitle>
            <Users className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent><div className="text-3xl font-bold">{totalPatients}</div></CardContent>
        </Card>
      </div>
    </div>
  );
}
