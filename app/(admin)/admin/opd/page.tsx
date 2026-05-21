"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';

export default function OpdManagementPage() {
  const { toast } = useToast();
  const [opds, setOpds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ name: '', description: '', avgConsultationTime: 10, maxDailyPatients: 30 });
  const [open, setOpen] = useState(false);

  // We are skipping the hospitalId logic here for brevity, 
  // since the API route extracts it from the session, but POST requires it in the body.
  // Wait, let's fetch session to get hospitalId.
  const [hospitalId, setHospitalId] = useState('');

  useEffect(() => {
    fetch('/api/auth/session').then(res => res.json()).then(session => {
      setHospitalId(session?.user?.hospitalId || '');
      fetchOpds(session?.user?.hospitalId);
    });
  }, []);

  const fetchOpds = async (hId: string) => {
    if(!hId) return;
    const res = await fetch(`/api/opd?hospitalId=${hId}`);
    const data = await res.json();
    if (data.success) {
      setOpds(data.data);
    }
    setLoading(false);
  };

  const handleCreate = async () => {
    const res = await fetch('/api/opd', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...formData, hospitalId })
    });
    const data = await res.json();
    if(res.ok && data.success) {
      toast({ title: 'Success', description: 'OPD Created' });
      setOpen(false);
      fetchOpds(hospitalId);
    } else {
      toast({ title: 'Error', description: data.error, variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">OPD Management</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button>Add OPD</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create New OPD</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm">Name</label>
                <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Cardiology" />
              </div>
              <div>
                <label className="text-sm">Description</label>
                <Input value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm">Avg Time (mins)</label>
                  <Input type="number" value={formData.avgConsultationTime} onChange={e => setFormData({...formData, avgConsultationTime: parseInt(e.target.value)})} />
                </div>
                <div>
                  <label className="text-sm">Max Patients/Day</label>
                  <Input type="number" value={formData.maxDailyPatients} onChange={e => setFormData({...formData, maxDailyPatients: parseInt(e.target.value)})} />
                </div>
              </div>
              <Button className="w-full" onClick={handleCreate}>Save OPD</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? <p>Loading...</p> : (
        <div className="grid gap-4">
          {opds.map(opd => (
            <Card key={opd.id}>
              <CardContent className="p-6 flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-lg">{opd.name}</h3>
                  <p className="text-slate-500">{opd.description}</p>
                  <p className="text-sm text-slate-400 mt-2">Time: {opd.avgConsultationTime}m | Max: {opd.maxDailyPatients}/day | Doctors: {opd._count.appointments}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
