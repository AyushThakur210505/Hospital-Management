"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Clock, Users, ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';
import Link from 'next/link';

export default function LiveQueuePage() {
  const { appointmentId } = useParams();
  const [appointment, setAppointment] = useState<any>(null);
  const [queueStatus, setQueueStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAppointment = async () => {
      try {
        const res = await fetch(`/api/appointments/${appointmentId}`);
        const json = await res.json();
        if (json.success) {
          setAppointment(json.data);
          fetchInitialQueueStatus(json.data.doctorId, json.data.appointmentDate);
        } else {
          setError(json.error);
          setLoading(false);
        }
      } catch (err) {
        setError('Failed to load appointment details');
        setLoading(false);
      }
    };
    fetchAppointment();
  }, [appointmentId]);

  const fetchInitialQueueStatus = async (doctorId: string, date: string) => {
    try {
      const res = await fetch(`/api/queue/stream?doctorId=${doctorId}&date=${date.split('T')[0]}`);
      // Not fully consuming the stream here, just using it as REST to get initial status if needed,
      // but EventSource is better.
    } catch(e) {}
  };

  useEffect(() => {
    if (!appointment) return;

    const doctorId = appointment.doctorId;
    const date = new Date(appointment.appointmentDate).toISOString().split('T')[0];
    const eventSource = new EventSource(`/api/queue/stream?doctorId=${doctorId}&date=${date}`);

    eventSource.onmessage = (event) => {
      if (event.data === 'heartbeat') return;
      try {
        const data = JSON.parse(event.data);
        setQueueStatus(data);
        setLoading(false);
      } catch (e) {
        console.error('Error parsing queue data:', e);
      }
    };

    eventSource.onerror = () => {
      // Reconnects automatically
    };

    return () => {
      eventSource.close();
    };
  }, [appointment]);

  if (loading) {
    return <div className="flex items-center justify-center min-h-[60vh]"><RefreshCw className="h-8 w-8 animate-spin text-blue-600" /></div>;
  }

  if (error || !appointment) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold">Error Loading Queue</h2>
        <p className="text-slate-500 mt-2">{error}</p>
        <Link href="/patient/dashboard" className="text-blue-600 mt-4 inline-block hover:underline">Return to Dashboard</Link>
      </div>
    );
  }

  const currentlyServing = queueStatus?.currentlyServingToken || queueStatus?.servedCount + 1;
  const myToken = appointment.queueToken;
  const patientsAhead = Math.max(0, myToken - currentlyServing);
  const isMyTurn = currentlyServing === myToken;
  const isServed = appointment.status === 'SERVED' || currentlyServing > myToken;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link href="/patient/dashboard" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
      </Link>

      <div className="flex flex-col items-center justify-center p-8 bg-white rounded-3xl shadow-sm border border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">{appointment.hospital.name}</h1>
        <p className="text-slate-500 mb-8">{appointment.opd.name} • {appointment.doctor.name}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
          {/* Current Serving */}
          <div className="flex flex-col items-center justify-center p-8 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Now Serving</p>
            <div className="text-7xl font-black text-slate-900 queue-number-animate">
              {currentlyServing}
            </div>
          </div>

          {/* My Token */}
          <div className="flex flex-col items-center justify-center p-8 bg-blue-50 rounded-2xl border-2 border-blue-200 shadow-inner">
            <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider mb-2">Your Token</p>
            <div className="text-7xl font-black text-blue-700">
              {myToken}
            </div>
          </div>
        </div>

        <div className="w-full mt-10 p-6 bg-slate-50 rounded-2xl border border-slate-100">
          {isServed ? (
            <div className="text-center text-emerald-600 font-bold text-xl flex items-center justify-center gap-2">
              <AlertCircle className="h-6 w-6" /> You have been served
            </div>
          ) : isMyTurn ? (
            <div className="text-center text-amber-600 font-bold text-xl animate-pulse flex items-center justify-center gap-2">
              <AlertCircle className="h-6 w-6" /> Please proceed to the doctor's cabin now!
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-around gap-6 text-center">
              <div>
                <div className="flex items-center gap-2 text-slate-500 mb-1 justify-center">
                  <Users className="h-4 w-4" /> Patients Ahead
                </div>
                <div className="text-2xl font-bold text-slate-900">{patientsAhead}</div>
              </div>
              <div>
                <div className="flex items-center gap-2 text-slate-500 mb-1 justify-center">
                  <Clock className="h-4 w-4" /> Est. Wait Time
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {patientsAhead * (appointment.opd.avgConsultationTime || 10)} mins
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
