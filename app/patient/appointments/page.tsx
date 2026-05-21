"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, MapPin, AlertCircle } from 'lucide-react';
import { formatDateTime, getStatusColor } from '@/lib/utils';
import Link from 'next/link';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/appointments')
      .then(res => res.json())
      .then(data => {
        if(data.success) setAppointments(data.data);
        setLoading(false);
      });
  }, []);

  const handleCancel = async (id: string) => {
    if(!confirm('Are you sure you want to cancel this appointment?')) return;
    const res = await fetch(`/api/appointments/${id}`, {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ action: 'cancel' })
    });
    if(res.ok) {
      setAppointments(appointments.map(a => a.id === id ? {...a, status: 'CANCELLED'} : a));
    }
  };

  if (loading) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Appointments</h1>
          <p className="text-slate-500">View your history and manage upcoming visits</p>
        </div>
        <Link href="/patient/book">
          <Button>Book New</Button>
        </Link>
      </div>

      <div className="grid gap-4">
        {appointments.length === 0 ? (
          <Card className="bg-slate-50 border-dashed"><CardContent className="p-12 text-center text-slate-500">No appointments found.</CardContent></Card>
        ) : (
          appointments.map((apt) => (
            <Card key={apt.id} className="overflow-hidden">
              <div className="flex flex-col sm:flex-row border-l-4 border-blue-600">
                <div className="p-6 flex-1">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{apt.doctor.name}</h3>
                      <p className="text-sm text-slate-500">{apt.opd.name}</p>
                    </div>
                    <Badge className={getStatusColor(apt.status)} variant="outline">{apt.status}</Badge>
                  </div>
                  
                  <div className="grid sm:grid-cols-2 gap-3 text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      {formatDateTime(apt.appointmentDate).split(' ')[0]}
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      {apt.hospital.name}
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                      Est. Time: {apt.estimatedTime ? formatDateTime(apt.estimatedTime).split(' ').slice(1).join(' ') : 'TBD'}
                    </div>
                    <div className="flex items-center gap-2 font-semibold text-blue-600">
                      Token Number: #{apt.queueToken}
                    </div>
                  </div>
                </div>
                
                <div className="bg-slate-50 p-6 flex sm:flex-col items-center justify-center gap-3 border-t sm:border-t-0 sm:border-l border-slate-100 min-w-[150px]">
                  {apt.status === 'BOOKED' || apt.status === 'SERVING' ? (
                    <>
                      <Link href={`/patient/queue/${apt.id}`} className="w-full">
                        <Button className="w-full" variant="default">Track Queue</Button>
                      </Link>
                      <Button className="w-full" variant="outline" onClick={() => handleCancel(apt.id)}>Cancel</Button>
                    </>
                  ) : (
                    <div className="text-center text-sm font-medium text-slate-500">
                      Appointment<br/>{apt.status.toLowerCase()}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
