import { ReactNode } from 'react';
import Link from 'next/link';
import { auth, signOut } from '@/lib/auth';
import { Button } from '@/components/ui/button';

export default async function SuperAdminLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  
  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40 text-white">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/superadmin/dashboard" className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-wider">SUPERADMIN</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm sm:text-base mt-2 sm:mt-0">
            <Link href="/superadmin/dashboard" className="hover:text-blue-300 font-medium">Dashboard</Link>
            <Link href="/superadmin/hospitals" className="hover:text-blue-300 font-medium">Hospitals</Link>
            <Link href="/superadmin/admins" className="hover:text-blue-300 font-medium">Admins</Link>
          </nav>
          <div className="flex items-center gap-4">
            <form action={async () => { "use server"; await signOut({ redirectTo: '/login' }); }}>
              <Button variant="outline" size="sm" className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700">Log out</Button>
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
