import { transporter, EMAIL_APP_NAME, EMAIL_CLIENT_URL, EMAIL_FROM } from "./transporter.js";
import { welcomeEmailHtml, welcomeEmailText } from "../../templates/emails/welcome.template.js";

export const sendWelcomeEmail = async ({ email, name }) => {
    const data = { name, ctaUrl: `${EMAIL_CLIENT_URL}/play` }; 

    const info = await transporter.sendMail({
        from: EMAIL_FROM,
        to: email,
        subject: `Welcome to ${EMAIL_APP_NAME} 🍌`,
        html: welcomeEmailHtml(data),
        text: welcomeEmailText(data),
    });

    console.log("📧 Welcome email sent:", info.messageId);
    return info;
};
