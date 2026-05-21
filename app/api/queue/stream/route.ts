import { NextRequest } from 'next/server';
import { subscribeToQueue, getQueueStatus } from '@/lib/queue';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const doctorId = searchParams.get('doctorId');
  const date = searchParams.get('date') || new Date().toISOString().split('T')[0];

  if (!doctorId) {
    return new Response('doctorId is required', { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      // Send initial state
      try {
        const initialStatus = await getQueueStatus(doctorId, new Date(date));
        const data = `data: ${JSON.stringify(initialStatus)}\n\n`;
        controller.enqueue(encoder.encode(data));
      } catch (e) {
        console.error('SSE initial state error:', e);
      }

      // Subscribe to live updates
      const unsubscribe = subscribeToQueue(doctorId, (update) => {
        try {
          const data = `data: ${JSON.stringify(update)}\n\n`;
          controller.enqueue(encoder.encode(data));
        } catch (e) {
          // Stream closed
        }
      });

      // Heartbeat every 30 seconds
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': heartbeat\n\n'));
        } catch {
          clearInterval(heartbeat);
          unsubscribe();
        }
      }, 30000);

      // Clean up on close
      req.signal.addEventListener('abort', () => {
        clearInterval(heartbeat);
        unsubscribe();
        try { controller.close(); } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
