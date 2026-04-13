import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const FROM = process.env.EMAIL_FROM || "noreply@patentxchange.com";

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(options: EmailOptions): Promise<void> {
  await transporter.sendMail({
    from: FROM,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  });
}

export async function sendVerificationEmail(
  to: string,
  token: string,
): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_APP_URL}/verify-email?token=${token}`;
  await sendEmail({
    to,
    subject: "Verify your PatentXchange email",
    html: `
      <h2>Welcome to PatentXchange</h2>
      <p>Click the link below to verify your email address:</p>
      <p><a href="${url}">Verify Email</a></p>
      <p>This link expires in 24 hours.</p>
    `,
    text: `Verify your email: ${url}`,
  });
}

export async function sendTransactionNotification(
  to: string,
  patentTitle: string,
  status: string,
): Promise<void> {
  await sendEmail({
    to,
    subject: `PatentXchange: Transaction update for "${patentTitle}"`,
    html: `
      <h2>Transaction Update</h2>
      <p>The transaction for <strong>${patentTitle}</strong> has been updated to: <strong>${status}</strong></p>
      <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/transactions">View Transaction</a></p>
    `,
  });
}
