"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export default function AdminsPage() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', password: '', hospitalId: '' });

  useEffect(() => {
    fetch('/api/admin/users').then(r=>r.json()).then(d => { if(d.success) setAdmins(d.data); });
    fetch('/api/hospitals').then(r=>r.json()).then(d => { if(d.success) setHospitals(d.data); });
  }, []);

  const handleCreate = async () => {
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    if(res.ok) {
      setOpen(false);
      window.location.reload();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Hospital Admins</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button>Add Admin</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Admin Credentials</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <Input placeholder="Name" value={formData.name} onChange={e=>setFormData({...formData, name: e.target.value})} />
              <Input placeholder="Email" value={formData.email} onChange={e=>setFormData({...formData, email: e.target.value})} />
              <Input placeholder="Phone" value={formData.phone} onChange={e=>setFormData({...formData, phone: e.target.value})} />
              <Input placeholder="Password" type="password" value={formData.password} onChange={e=>setFormData({...formData, password: e.target.value})} />
              <Select value={formData.hospitalId} onValueChange={val => setFormData({...formData, hospitalId: val})}>
                <SelectTrigger><SelectValue placeholder="Assign to Hospital" /></SelectTrigger>
                <SelectContent>
                  {hospitals.map(h => <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button className="w-full" onClick={handleCreate}>Create Admin</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {admins.map(a => (
          <Card key={a.id}>
            <CardContent className="p-6">
              <h3 className="font-bold text-lg">{a.name}</h3>
              <p className="text-sm text-slate-500">{a.email} | {a.phone}</p>
              <p className="text-sm font-medium mt-2">Hospital: {a.managedHospital?.name || 'Unassigned'}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
