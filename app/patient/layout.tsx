import { ReactNode } from 'react';
import Link from 'next/link';
import { auth, signOut } from '@/lib/auth';
import { Button } from '@/components/ui/button';

export default async function PatientLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/patient/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">H</div>
            <span className="text-xl font-bold text-slate-900 hidden sm:block">HospitalOPD</span>
          </Link>
          <nav className="hidden md:flex items-center gap-2">
            <Link href="/patient/dashboard" className="nav-link">Dashboard</Link>
            <Link href="/patient/appointments" className="nav-link">My Appointments</Link>
            <Link href="/patient/book" className="nav-link bg-blue-50 text-blue-700 font-semibold">Book Now</Link>
          </nav>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-slate-600 hidden sm:block">
              {session?.user?.name}
            </span>
            <form action={async () => { "use server"; await signOut({ redirectTo: '/login' }); }}>
              <Button variant="outline" size="sm">Log out</Button>
            </form>
          </div>
        </div>
      </header>
      <main className="flex-1 container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
}
