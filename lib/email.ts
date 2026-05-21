import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY || 're_dummy_key_to_prevent_crash_123');
const FROM_EMAIL = process.env.FROM_EMAIL || 'onboarding@resend.dev';
const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Hospital OPD Queue System';

interface BookingConfirmationData {
  patientName: string;
  patientEmail: string;
  hospitalName: string;
  opdName: string;
  doctorName: string;
  appointmentDate: string;
  queueToken: number;
  estimatedTime: string;
}

export async function sendBookingConfirmation(data: BookingConfirmationData) {
  const { patientName, patientEmail, hospitalName, opdName, doctorName, appointmentDate, queueToken, estimatedTime } = data;

  try {
    await resend.emails.send({
      from: `${APP_NAME} <${FROM_EMAIL}>`,
      to: patientEmail,
      subject: `Appointment Confirmed - Token #${queueToken} | ${APP_NAME}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Appointment Confirmation</title>
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f0f9ff; margin: 0; padding: 20px;">
            <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
              
              <!-- Header -->
              <div style="background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); padding: 32px; text-align: center;">
                <div style="width: 60px; height: 60px; background: rgba(255,255,255,0.2); border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;">
                  <span style="font-size: 28px;">🏥</span>
                </div>
                <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 700;">Appointment Confirmed!</h1>
                <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0;">Your queue token has been assigned</p>
              </div>

              <!-- Token Display -->
              <div style="padding: 32px; text-align: center; border-bottom: 1px solid #e2e8f0;">
                <p style="color: #64748b; margin: 0 0 8px; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">YOUR QUEUE TOKEN</p>
                <div style="background: linear-gradient(135deg, #eff6ff, #dbeafe); border: 2px solid #3b82f6; border-radius: 16px; padding: 24px; display: inline-block; min-width: 120px;">
                  <span style="font-size: 48px; font-weight: 900; color: #1e40af;">#${queueToken}</span>
                </div>
                <p style="color: #94a3b8; margin: 12px 0 0; font-size: 13px;">Please keep this token number</p>
              </div>

              <!-- Appointment Details -->
              <div style="padding: 32px;">
                <h2 style="color: #1e293b; font-size: 18px; margin: 0 0 20px;">Appointment Details</h2>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 0; color: #64748b; font-size: 14px; width: 40%;">Patient Name</td>
                    <td style="padding: 12px 0; color: #1e293b; font-weight: 600; font-size: 14px;">${patientName}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 0; color: #64748b; font-size: 14px;">Hospital</td>
                    <td style="padding: 12px 0; color: #1e293b; font-weight: 600; font-size: 14px;">${hospitalName}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 0; color: #64748b; font-size: 14px;">OPD Department</td>
                    <td style="padding: 12px 0; color: #1e293b; font-weight: 600; font-size: 14px;">${opdName}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 0; color: #64748b; font-size: 14px;">Doctor</td>
                    <td style="padding: 12px 0; color: #1e293b; font-weight: 600; font-size: 14px;">${doctorName}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 0; color: #64748b; font-size: 14px;">Date</td>
                    <td style="padding: 12px 0; color: #1e293b; font-weight: 600; font-size: 14px;">${appointmentDate}</td>
                  </tr>
                  <tr>
                    <td style="padding: 12px 0; color: #64748b; font-size: 14px;">Est. Time</td>
                    <td style="padding: 12px 0; color: #10b981; font-weight: 700; font-size: 14px;">${estimatedTime}</td>
                  </tr>
                </table>
              </div>

              <!-- CTA -->
              <div style="padding: 0 32px 32px; text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/patient/appointments" 
                   style="background: linear-gradient(135deg, #1e40af, #3b82f6); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px; display: inline-block;">
                  Track Live Queue →
                </a>
              </div>

              <!-- Footer -->
              <div style="background: #f8fafc; padding: 20px 32px; text-align: center; border-top: 1px solid #e2e8f0;">
                <p style="color: #94a3b8; font-size: 12px; margin: 0;">This is an automated confirmation from ${APP_NAME}.<br>Please do not reply to this email.</p>
              </div>
            </div>
          </body>
        </html>
      `,
    });
  } catch (error) {
    console.error('Failed to send booking confirmation email:', error);
    // Don't throw - email failure shouldn't block booking
  }
}

export async function sendCancellationEmail(data: {
  patientName: string;
  patientEmail: string;
  hospitalName: string;
  doctorName: string;
  appointmentDate: string;
  queueToken: number;
}) {
  try {
    await resend.emails.send({
      from: `${APP_NAME} <${FROM_EMAIL}>`,
      to: data.patientEmail,
      subject: `Appointment Cancelled - Token #${data.queueToken} | ${APP_NAME}`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 32px;">
          <h2 style="color: #dc2626;">Appointment Cancelled</h2>
          <p>Hi ${data.patientName},</p>
          <p>Your appointment (Token #${data.queueToken}) with <strong>${data.doctorName}</strong> at <strong>${data.hospitalName}</strong> on <strong>${data.appointmentDate}</strong> has been cancelled.</p>
          <p>If you did not cancel this, please contact us immediately.</p>
          <a href="${process.env.NEXT_PUBLIC_APP_URL}/patient/book" style="background: #3b82f6; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;">Book New Appointment</a>
        </div>
      `,
    });
  } catch (error) {
    console.error('Failed to send cancellation email:', error);
  }
}
