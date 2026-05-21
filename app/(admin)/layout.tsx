import { ReactNode } from 'react';
import Link from 'next/link';
import { auth, signOut } from '@/lib/auth';
import { Button } from '@/components/ui/button';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-blue-900 border-b border-blue-800 sticky top-0 z-40 text-white">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/admin/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white text-blue-900 rounded-lg flex items-center justify-center font-bold">A</div>
            <span className="text-xl font-bold hidden sm:block">Hospital Admin</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/admin/dashboard" className="hover:text-blue-200 font-medium">Dashboard</Link>
            <Link href="/admin/opd" className="hover:text-blue-200 font-medium">OPDs</Link>
            <Link href="/admin/doctors" className="hover:text-blue-200 font-medium">Doctors</Link>
            <Link href="/admin/queue" className="hover:text-blue-200 font-medium text-amber-300">Live Queue</Link>
          </nav>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-blue-200 hidden sm:block">
              {session?.user?.name}
            </span>
            <form action={async () => { "use server"; await signOut({ redirectTo: '/login' }); }}>
              <Button variant="outline" size="sm" className="bg-blue-800 border-blue-700 text-white hover:bg-blue-700 hover:text-white">Log out</Button>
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
