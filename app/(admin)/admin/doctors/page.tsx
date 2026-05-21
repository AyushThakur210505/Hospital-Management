"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';

export default function DoctorsManagementPage() {
  const { toast } = useToast();
  const [doctors, setDoctors] = useState<any[]>([]);
  const [opds, setOpds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [hospitalId, setHospitalId] = useState('');
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', specialization: '', qualification: '', opdId: '' });

  useEffect(() => {
    fetch('/api/auth/session').then(res => res.json()).then(session => {
      const hId = session?.user?.hospitalId || '';
      setHospitalId(hId);
      if(hId) {
        fetchDoctors(hId);
        fetch(`/api/opd?hospitalId=${hId}`).then(r=>r.json()).then(d => { if(d.success) setOpds(d.data); });
      }
    });
  }, []);

  const fetchDoctors = async (hId: string) => {
    const res = await fetch(`/api/doctors?hospitalId=${hId}`);
    const data = await res.json();
    if(data.success) setDoctors(data.data);
    setLoading(false);
  };

  const handleCreate = async () => {
    const res = await fetch('/api/doctors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...formData, hospitalId })
    });
    const data = await res.json();
    if(res.ok && data.success) {
      toast({ title: 'Success', description: 'Doctor Added' });
      setOpen(false);
      fetchDoctors(hospitalId);
    } else {
      toast({ title: 'Error', description: data.error, variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Doctor Management</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button>Add Doctor</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add New Doctor</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Dr. Name" />
              <Input value={formData.specialization} onChange={e => setFormData({...formData, specialization: e.target.value})} placeholder="Specialization" />
              <Input value={formData.qualification} onChange={e => setFormData({...formData, qualification: e.target.value})} placeholder="Qualification" />
              <Select value={formData.opdId} onValueChange={val => setFormData({...formData, opdId: val})}>
                <SelectTrigger><SelectValue placeholder="Select OPD" /></SelectTrigger>
                <SelectContent>
                  {opds.map(o => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button className="w-full" onClick={handleCreate}>Save Doctor</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? <p>Loading...</p> : (
        <div className="grid gap-4">
          {doctors.map(doc => (
            <Card key={doc.id}>
              <CardContent className="p-6">
                <h3 className="font-bold text-lg">{doc.name}</h3>
                <p className="text-slate-500">{doc.specialization} • {doc.qualification}</p>
                <p className="text-sm font-medium text-blue-600 mt-1">{doc.opd.name}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
