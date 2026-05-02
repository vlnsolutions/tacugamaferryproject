export class NotificationService {
  static async send(payload: {
    recipient: string;
    type: string;
    tenantId: string;
    metadata: any;
  }) {
    console.log(`[NotificationService] Sending ${payload.type} to ${payload.recipient} for tenant ${payload.tenantId}`);
    // In a real system, this would integrate with SMS (e.g., Twilio) or Email (e.g., SendGrid)
    return { success: true, messageId: `msg-${Date.now()}` };
  }
}
