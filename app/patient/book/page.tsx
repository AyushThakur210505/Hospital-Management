"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { Calendar, Building, Stethoscope, User, Clock, ArrowRight, ArrowLeft, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function BookAppointmentPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  // Data states
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [opds, setOpds] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  
  // Selection states
  const [selectedHospital, setSelectedHospital] = useState('');
  const [selectedOpd, setSelectedOpd] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [notes, setNotes] = useState('');

  // Initial fetch for hospitals
  useEffect(() => {
    fetch('/api/hospitals').then(res => res.json()).then(data => {
      if(data.success) setHospitals(data.data);
    });
  }, []);

  // Fetch OPDs when hospital selected
  useEffect(() => {
    if(!selectedHospital) return;
    setFetching(true);
    fetch(`/api/opd?hospitalId=${selectedHospital}`).then(res => res.json()).then(data => {
      if(data.success) setOpds(data.data);
      setFetching(false);
    });
  }, [selectedHospital]);

  // Fetch doctors when OPD selected
  useEffect(() => {
    if(!selectedOpd) return;
    setFetching(true);
    fetch(`/api/doctors?opdId=${selectedOpd}`).then(res => res.json()).then(data => {
      if(data.success) setDoctors(data.data);
      setFetching(false);
    });
  }, [selectedOpd]);

  const handleBooking = async () => {
    if(!selectedHospital || !selectedOpd || !selectedDoctor || !selectedDate) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId: selectedHospital,
          opdId: selectedOpd,
          doctorId: selectedDoctor,
          appointmentDate: selectedDate,
          notes
        })
      });
      const data = await res.json();
      if(res.ok && data.success) {
        toast({ title: 'Success!', description: 'Appointment booked successfully' });
        router.push(`/patient/queue/${data.data.id}`);
      } else {
        toast({ title: 'Booking Failed', description: data.error || 'An error occurred', variant: 'destructive' });
      }
    } catch(e) {
      toast({ title: 'Error', description: 'Network error occurred', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  };

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Book Appointment</h1>
        <p className="text-slate-500">Skip the queue by booking your token in advance</p>
      </div>

      <div className="flex justify-between mb-8 relative">
        <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-200 -z-10 -translate-y-1/2"></div>
        <div className="absolute top-1/2 left-0 h-1 bg-blue-600 -z-10 -translate-y-1/2 transition-all duration-300" style={{ width: `${(step - 1) * 50}%` }}></div>
        
        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-white border-2 border-slate-200 text-slate-400'}`}>1</div>
        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-white border-2 border-slate-200 text-slate-400'}`}>2</div>
        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${step >= 3 ? 'bg-blue-600 text-white' : 'bg-white border-2 border-slate-200 text-slate-400'}`}>3</div>
      </div>

      <Card className="shadow-lg border-0 bg-white/60 backdrop-blur-md">
        <CardContent className="p-8">
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <h2 className="text-xl font-semibold flex items-center gap-2"><Building className="text-blue-600 h-5 w-5"/> Select Hospital & Department</h2>
              
              <div className="grid gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Select Hospital</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {hospitals.map(h => (
                      <div 
                        key={h.id} 
                        onClick={() => { setSelectedHospital(h.id); setSelectedOpd(''); setSelectedDoctor(''); }}
                        className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${selectedHospital === h.id ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:border-blue-300'}`}
                      >
                        <h3 className="font-bold text-slate-900">{h.name}</h3>
                        <p className="text-sm text-slate-500 mt-1 line-clamp-1">{h.address}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedHospital && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Select Department (OPD)</label>
                    {fetching && opds.length === 0 ? <p className="text-sm text-slate-500">Loading departments...</p> : null}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {opds.map(o => (
                        <div 
                          key={o.id} 
                          onClick={() => { setSelectedOpd(o.id); setSelectedDoctor(''); }}
                          className={`p-3 rounded-lg border cursor-pointer text-center transition-all ${selectedOpd === o.id ? 'border-blue-600 bg-blue-600 text-white shadow-md' : 'border-slate-200 hover:border-blue-300 bg-white'}`}
                        >
                          <p className="font-medium">{o.name}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end mt-8">
                <Button onClick={() => setStep(2)} disabled={!selectedHospital || !selectedOpd}>
                  Continue to Doctor Selection <ArrowRight className="ml-2 h-4 w-4"/>
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <h2 className="text-xl font-semibold flex items-center gap-2"><Stethoscope className="text-blue-600 h-5 w-5"/> Select Doctor & Date</h2>
              
              <div className="grid gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Appointment Date</label>
                  <Input 
                    type="date" 
                    value={selectedDate} 
                    onChange={(e) => setSelectedDate(e.target.value)} 
                    min={getMinDate()}
                    max={getMaxDate()}
                    className="max-w-md h-12 text-lg"
                  />
                </div>

                {selectedDate && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Available Doctors</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {doctors.map(d => {
                        // Check if doctor has specific unavailablity for selected date
                        const isUnavailable = d.availability?.some((a: any) => 
                          new Date(a.date).toISOString().split('T')[0] === selectedDate && !a.isAvailable
                        );

                        if(isUnavailable) {
                          return (
                            <div key={d.id} className="p-4 rounded-xl border-2 border-slate-200 bg-slate-50 opacity-60">
                              <div className="flex items-start justify-between">
                                <div>
                                  <h3 className="font-bold text-slate-700">{d.name}</h3>
                                  <p className="text-sm text-slate-500">{d.specialization}</p>
                                </div>
                                <span className="text-xs font-semibold bg-slate-200 text-slate-600 px-2 py-1 rounded">Unavailable</span>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div 
                            key={d.id} 
                            onClick={() => setSelectedDoctor(d.id)}
                            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${selectedDoctor === d.id ? 'border-blue-600 bg-blue-50 shadow-md' : 'border-slate-200 hover:border-blue-300 bg-white'}`}
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <h3 className="font-bold text-slate-900">{d.name}</h3>
                                <p className="text-sm text-blue-600 font-medium">{d.specialization}</p>
                                <p className="text-xs text-slate-500 mt-2">{d.qualification}</p>
                              </div>
                              {selectedDoctor === d.id && <CheckCircle className="h-5 w-5 text-blue-600"/>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-between mt-8">
                <Button variant="outline" onClick={() => setStep(1)}><ArrowLeft className="mr-2 h-4 w-4"/> Back</Button>
                <Button onClick={() => setStep(3)} disabled={!selectedDoctor || !selectedDate}>
                  Review & Confirm <ArrowRight className="ml-2 h-4 w-4"/>
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <h2 className="text-xl font-semibold flex items-center gap-2"><CheckCircle className="text-emerald-600 h-5 w-5"/> Review Details</h2>
              
              <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-4">
                <div className="grid grid-cols-2 gap-y-4">
                  <div>
                    <p className="text-sm text-slate-500">Hospital</p>
                    <p className="font-semibold text-slate-900">{hospitals.find(h => h.id === selectedHospital)?.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Department</p>
                    <p className="font-semibold text-slate-900">{opds.find(o => o.id === selectedOpd)?.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Doctor</p>
                    <p className="font-semibold text-slate-900">{doctors.find(d => d.id === selectedDoctor)?.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Date</p>
                    <p className="font-semibold text-slate-900">{selectedDate ? format(new Date(selectedDate), 'MMMM d, yyyy') : ''}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Additional Notes (Optional)</label>
                  <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any specific symptoms or reasons for visit?" />
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
                <Clock className="text-blue-600 h-5 w-5 shrink-0 mt-0.5" />
                <p className="text-sm text-blue-800">
                  By confirming this appointment, a queue token will be generated immediately. You can track your estimated consultation time live from your dashboard.
                </p>
              </div>

              <div className="flex justify-between mt-8">
                <Button variant="outline" onClick={() => setStep(2)}><ArrowLeft className="mr-2 h-4 w-4"/> Back</Button>
                <Button size="lg" onClick={handleBooking} disabled={loading} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  {loading ? 'Confirming...' : 'Confirm Booking'} <CheckCircle className="ml-2 h-5 w-5"/>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
