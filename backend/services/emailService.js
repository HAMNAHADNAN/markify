const { env } = require('../config/env');

let nodemailer;
try {
  nodemailer = require('nodemailer');
} catch (_) {
  nodemailer = null;
}

class EmailService {
  constructor() {
    this.transporter = null;
    if (
      nodemailer &&
      env.smtpHost &&
      env.smtpPort &&
      env.smtpUser &&
      env.smtpPass
    ) {
      this.transporter = nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpSecure,
        auth: {
          user: env.smtpUser,
          pass: env.smtpPass,
        },
      });
    }
  }

  get isEnabled() {
    return Boolean(this.transporter && env.smtpFrom);
  }

  async sendMail({ to, subject, text }) {
    if (!this.isEnabled) {
      return false;
    }

    await this.transporter.sendMail({
      from: env.smtpFrom,
      to,
      subject,
      text,
    });
    return true;
  }

  async sendExamPublishedEmails({ teacher, examTitle, recipients, scheduledFor, deadline, isUpdate = false }) {
    if (!this.isEnabled) return;

    await Promise.all(
      recipients
        .filter((recipient) => recipient.email)
        .map((recipient) =>
          this.sendMail({
            to: recipient.email,
            subject: `${isUpdate ? 'Exam updated' : 'New exam available'}: ${examTitle}`,
            text: `Hello ${recipient.name},\n\nThe exam "${examTitle}" has been ${isUpdate ? 'updated' : 'published'} for your class by ${teacher.name}.${scheduledFor ? `\nStart: ${new Date(scheduledFor).toLocaleString()}` : ''}${deadline ? `\nDeadline: ${new Date(deadline).toLocaleString()}` : ''}\n\nPlease open the app to view it.`,
          }),
        ),
    );
  }

  async sendResultEmails({ teacherEmail, teacherName, examTitle, student, percentage }) {
    if (!this.isEnabled) return;

    const jobs = [];

    if (student.email) {
      jobs.push(
        this.sendMail({
          to: student.email,
          subject: `Your result is ready: ${examTitle}`,
          text: `Hello ${student.name},\n\nYour result for "${examTitle}" is now available.\nScore: ${percentage}%\n\nPlease open the app to see full details.`,
        }),
      );
    }

    if (teacherEmail) {
      jobs.push(
        this.sendMail({
          to: teacherEmail,
          subject: `Student submission received: ${examTitle}`,
          text: `Hello ${teacherName || 'Teacher'},\n\n${student.name} has submitted "${examTitle}".\nScore: ${percentage}%\n\nOpen the app to review the submission.`,
        }),
      );
    }

    await Promise.all(jobs);
  }

  async sendExamStartedEmail({ student, examTitle }) {
    if (!this.isEnabled || !student?.email) return;

    await this.sendMail({
      to: student.email,
      subject: `Exam started: ${examTitle}`,
      text: `Hello ${student.name},\n\nYour scheduled exam "${examTitle}" is now live and ready to attempt.\n\nPlease open the app to start it.`,
    });
  }
}

module.exports = { emailService: new EmailService() };
