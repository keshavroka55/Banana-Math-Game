import nodemailer from "nodemailer";
import { config } from "../../config/config.js";
import { BRAND } from "../../config/brand.js";

export const transporter = nodemailer.createTransport({
    host: config.EMAIL_HOST,
    port: Number(config.EMAIL_PORT),
    secure: config.EMAIL_SECURE === "true",
    auth: {
        user: config.EMAIL_USER,
        pass: config.EMAIL_PASSWORD,
    },
});

export const EMAIL_APP_NAME = BRAND.name;
export const EMAIL_CLIENT_URL = BRAND.clientUrl;
export const EMAIL_FROM = BRAND.from;
