import nodemailer from "nodemailer";

let transporterPromise;


async function sendBrevoEmail({ to, subject, text }) {
    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.BREVO_SENDER_EMAIL;

    if (!apiKey || !senderEmail) {
        throw new Error("Missing Brevo configuration.");
    }

    const response = await fetch(
        "https://api.brevo.com/v3/smtp/email",
        {
            method: "POST",
            headers: {
                "api-key": apiKey,
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({
                sender: {
                    name:
                        process.env.BREVO_SENDER_NAME ||
                        "Sallihha",
                    email: senderEmail,
                },
                to: [{ email: to }],
                subject,
                textContent: text,
            }),
            signal: AbortSignal.timeout(15000),
        }
    );

    if (!response.ok) {
        throw new Error(
            `Brevo email delivery failed (${response.status}).`
        );
    }

    const result = await response.json();

    return {
        messageId: result.messageId,
        previewUrl: null,
    };
}


async function createTransporter() {
    const mode = process.env.EMAIL_MODE;

    if (mode === "mailpit") {
        if (process.env.NODE_ENV === "production") {
            throw new Error(
                "Mailpit is not allowed in production."
            );
        }

        return nodemailer.createTransport({
            host: "127.0.0.1",
            port: 1025,
            secure: false,
            ignoreTLS: true,
            connectionTimeout: 5000,
            greetingTimeout: 5000,
            socketTimeout: 10000,
        });
    }

    if (mode === "ethereal") {
        if (process.env.NODE_ENV === "production") {
            throw new Error(
                "Ethereal is not allowed in production."
            );
        }

        const account = await nodemailer.createTestAccount();

        return nodemailer.createTransport({
            host: account.smtp.host,
            port: account.smtp.port,
            secure: account.smtp.secure,
            requireTLS: !account.smtp.secure,
            auth: {
                user: account.user,
                pass: account.pass,
            },
        });
    }

    if (mode === "smtp") {
        const port = Number(process.env.SMTP_PORT || 587);

        if (
            !process.env.SMTP_HOST ||
            !process.env.SMTP_USER ||
            !process.env.SMTP_PASSWORD ||
            !process.env.SMTP_FROM
        ) {
            throw new Error("Missing SMTP configuration.");
        }

        return nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port,
            secure: port === 465,
            requireTLS: port !== 465,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASSWORD,
            },
        });
    }

    throw new Error("Invalid email mode.");
}

async function getTransporter() {
    if (!transporterPromise) {
        transporterPromise = createTransporter().catch(
            (error) => {
                transporterPromise = undefined;
                throw error;
            }
        );
    }

    return transporterPromise;
}

export async function verifyEmailConnection() {
    if (process.env.EMAIL_MODE === "brevo") {
        if (
            !process.env.BREVO_API_KEY ||
            !process.env.BREVO_SENDER_EMAIL
        ) {
            throw new Error("Missing Brevo configuration.");
        }

        return;
    }

    const transporter = await getTransporter();
    await transporter.verify();
}

export async function sendEmail({ to, subject, text }) {
    if (process.env.EMAIL_MODE === "brevo") {
        return sendBrevoEmail({ to, subject, text });
    }

    const transporter = await getTransporter();

    const info = await transporter.sendMail({
        from:
            process.env.EMAIL_MODE === "ethereal"
                ? "Sallihha <no-reply@example.com>"
                : process.env.SMTP_FROM,
        to,
        subject,
        text,
    });

    return {
        messageId: info.messageId,
        previewUrl:
            process.env.EMAIL_MODE === "ethereal"
                ? nodemailer.getTestMessageUrl(info)
                : null,
    };
}

export async function sendActivationEmail(user, token) {
    const activationUrl = new URL(
        "/activate",
        process.env.APP_BASE_URL
    );

    activationUrl.searchParams.set("token", token);

    return sendEmail({
        to: user.email,
        subject: "Activate your Sallihha account",
        text: [
            `Hello ${user.name},`,
            "",
            "Welcome to Sallihha!",
            "",
            "Please activate your account using the following link:",
            activationUrl.toString(),
            "",
            "This link expires after 24 hours.",
            "",
            "If you did not create this account, ignore this email.",
            "",
            "Sallihha Team",
        ].join("\n"),
    });
}
