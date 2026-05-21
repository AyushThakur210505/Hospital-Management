import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowRight, Clock, Calendar, CheckCircle } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">H</div>
            <span className="text-xl font-bold text-slate-900">HospitalOPD</span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="#features" className="text-slate-600 hover:text-blue-600 font-medium">Features</Link>
            <Link href="#how-it-works" className="text-slate-600 hover:text-blue-600 font-medium">How it Works</Link>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="outline">Log in</Button>
            </Link>
            <Link href="/signup">
              <Button>Book Appointment</Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="pt-24 pb-16 px-4">
          <div className="container mx-auto max-w-5xl text-center">
            <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight mb-6">
              Skip the Waiting Room.<br />
              <span className="text-blue-600">Track Your Queue Live.</span>
            </h1>
            <p className="text-xl text-slate-600 mb-10 max-w-2xl mx-auto">
              Book hospital OPD appointments from home, get your token number instantly, and arrive exactly when it's your turn.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/signup">
                <Button size="lg" className="w-full sm:w-auto text-lg px-8 py-6 rounded-full">
                  Get Started <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section id="features" className="py-20 bg-white px-4">
          <div className="container mx-auto max-w-5xl">
            <div className="grid md:grid-cols-3 gap-8">
              <Card className="border-none shadow-lg bg-blue-50/50">
                <CardContent className="pt-8 text-center flex flex-col items-center">
                  <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
                    <Calendar className="h-8 w-8" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">Easy Booking</h3>
                  <p className="text-slate-600">Select your hospital, department, and doctor to book an appointment instantly.</p>
                </CardContent>
              </Card>
              <Card className="border-none shadow-lg bg-emerald-50/50">
                <CardContent className="pt-8 text-center flex flex-col items-center">
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mb-6">
                    <CheckCircle className="h-8 w-8" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">Instant Token</h3>
                  <p className="text-slate-600">Receive your queue token number immediately upon booking confirmation.</p>
                </CardContent>
              </Card>
              <Card className="border-none shadow-lg bg-amber-50/50">
                <CardContent className="pt-8 text-center flex flex-col items-center">
                  <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mb-6">
                    <Clock className="h-8 w-8" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">Live Tracking</h3>
                  <p className="text-slate-600">Watch the queue progress in real-time and know exactly when to arrive.</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-slate-900 text-slate-400 py-12 text-center">
        <p>© 2026 HospitalOPD Queue System. All rights reserved.</p>
      </footer>
    </div>
  );
}
