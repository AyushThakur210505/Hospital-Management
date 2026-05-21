"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';

export default function AdminQueuePage() {
  const { toast } = useToast();
  const [opds, setOpds] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [selectedOpd, setSelectedOpd] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/opd').then(res => res.json()).then(data => {
      if(data.success) setOpds(data.data);
    });
  }, []);

  useEffect(() => {
    if(!selectedOpd) return;
    fetch(`/api/doctors?opdId=${selectedOpd}`).then(res => res.json()).then(data => {
      if(data.success) setDoctors(data.data);
    });
  }, [selectedOpd]);

  const loadQueue = async () => {
    if(!selectedDoctor) return;
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];
    const res = await fetch(`/api/appointments?date=${today}`);
    const data = await res.json();
    if(data.success) {
      setAppointments(data.data.filter((a: any) => a.doctorId === selectedDoctor && a.status !== 'CANCELLED'));
    }
    setLoading(false);
  };

  useEffect(() => {
    loadQueue();
  }, [selectedDoctor]);

  const handleServe = async (id: string, action: 'serve' | 'serving') => {
    const res = await fetch(`/api/appointments/${id}`, {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ action })
    });
    if(res.ok) {
      toast({ title: 'Success', description: `Patient marked as ${action === 'serve' ? 'served' : 'serving'}` });
      loadQueue();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Live Queue Management</h1>
        <div className="flex gap-4">
          <Select value={selectedOpd} onValueChange={setSelectedOpd}>
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="Select OPD" /></SelectTrigger>
            <SelectContent>
              {opds.map(o => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={selectedDoctor} onValueChange={setSelectedDoctor} disabled={!selectedOpd}>
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="Select Doctor" /></SelectTrigger>
            <SelectContent>
              {doctors.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {!selectedDoctor ? (
        <Card><CardContent className="p-12 text-center text-slate-500">Select an OPD and Doctor to manage the queue.</CardContent></Card>
      ) : (
        <Card>
          <div className="divide-y">
            {appointments.length === 0 ? <div className="p-8 text-center text-slate-500">No appointments for today.</div> : null}
            {appointments.map(apt => (
              <div key={apt.id} className={`p-4 flex items-center justify-between ${apt.status === 'SERVING' ? 'bg-amber-50' : apt.status === 'SERVED' ? 'bg-emerald-50 opacity-60' : ''}`}>
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 rounded bg-slate-100 flex items-center justify-center font-bold text-xl">
                    #{apt.queueToken}
                  </div>
                  <div>
                    <h3 className="font-bold">{apt.patient.name}</h3>
                    <p className="text-sm text-slate-500">{apt.patient.phone}</p>
                    <Badge variant="outline" className="mt-1">{apt.status}</Badge>
                  </div>
                </div>
                <div className="flex gap-2">
                  {apt.status === 'BOOKED' && (
                    <Button onClick={() => handleServe(apt.id, 'serving')} variant="outline" className="border-amber-500 text-amber-600 hover:bg-amber-50">Call Next</Button>
                  )}
                  {apt.status === 'SERVING' && (
                    <Button onClick={() => handleServe(apt.id, 'serve')} className="bg-emerald-600 hover:bg-emerald-700">Mark Served</Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
