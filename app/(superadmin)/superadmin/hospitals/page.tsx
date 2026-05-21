"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export default function HospitalsPage() {
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', address: '', phone: '', email: '', description: '' });

  useEffect(() => {
    fetch('/api/hospitals').then(r=>r.json()).then(d => { if(d.success) setHospitals(d.data); });
  }, []);

  const handleCreate = async () => {
    const res = await fetch('/api/hospitals', {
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
        <h1 className="text-2xl font-bold">Hospitals</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button>Add Hospital</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Hospital</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <Input placeholder="Name" value={formData.name} onChange={e=>setFormData({...formData, name: e.target.value})} />
              <Input placeholder="Address" value={formData.address} onChange={e=>setFormData({...formData, address: e.target.value})} />
              <Input placeholder="Phone" value={formData.phone} onChange={e=>setFormData({...formData, phone: e.target.value})} />
              <Input placeholder="Email" value={formData.email} onChange={e=>setFormData({...formData, email: e.target.value})} />
              <Input placeholder="Description" value={formData.description} onChange={e=>setFormData({...formData, description: e.target.value})} />
              <Button className="w-full" onClick={handleCreate}>Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {hospitals.map(h => (
          <Card key={h.id}>
            <CardContent className="p-6">
              <h3 className="font-bold text-lg">{h.name}</h3>
              <p className="text-sm text-slate-500">{h.address}</p>
              <p className="text-sm mt-2">Admin: {h.admin ? h.admin.name : 'None Assigned'}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
