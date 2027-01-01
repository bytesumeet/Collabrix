import { Resend } from "resend";
import { RESEND_API_KEY, RESEND_EMAIL_FROM } from "../config/env";
import { EMAIL_TEMPLATE_ID } from "../constants";

const resend = new Resend(RESEND_API_KEY);

type EmailType = keyof typeof EMAIL_TEMPLATE_ID;

interface ISendEmail {
  to: string;
  type: EmailType;
  variables: Record<string, string | number>;
}

const sendEmail = async ({ to, type, variables }: ISendEmail) => {
  try {
    const templateId = EMAIL_TEMPLATE_ID[type];
    if (!templateId) {
      throw new Error(`Missing email template ID for ${type}`);
    }

    const { data, error } = await resend.emails.send({
      from: RESEND_EMAIL_FROM,
      to: [to],
      template: {
        id: templateId,
        variables,
      },
    });

    if (error) {
      console.error("Resend email error:", error);
      throw new Error(error.message);
    }

    return {
      success: true,
      emailId: data?.id,
    };
  } catch (error: unknown) {
    console.error("Failed to send email:", error);
    throw error;
  }
};

export default sendEmail;
