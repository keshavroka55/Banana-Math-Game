import amqp from "amqplib";

// ─── Queue names and retry rules (shared by the API and the worker) ──────────
export const QUEUE_NAME = "welcome_email";
export const DEAD_QUEUE_NAME = "welcome_email.dead"; // messages that failed every attempt
export const MAX_ATTEMPTS = 3;                       // 1 first try + 2 retries
export const RETRY_DELAY_MS = 2000;                  // wait before a retry (grows each time)
export const RECONNECT_BASE_MS = 2000;               // first wait before reconnecting
export const RECONNECT_MAX_MS = 30000;               // never wait longer than this

let connection = null;
let channel = null;
let reconnectTimer = null;
let reconnectAttempts = 0;
console.log("[rabbit-api] channel ready, queue:", QUEUE_NAME);

// Wait 2s, 4s, 8s ... up to 30s between reconnect attempts.
const nextReconnectDelay = () =>
    Math.min(RECONNECT_BASE_MS * 2 ** reconnectAttempts, RECONNECT_MAX_MS);

const scheduleReconnect = () => {
    if (reconnectTimer) return; // a reconnect is already planned

    const delay = nextReconnectDelay();
    reconnectAttempts += 1;
    console.warn(`RabbitMQ: trying again in ${delay / 1000}s`);

    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connectRabbitMQ();
    }, delay);
};

/**
 * Connect the API to RabbitMQ.
 * It never throws: if RabbitMQ is down the API keeps running and this
 */
export const connectRabbitMQ = async () => {
    try {
        console.log("[rabbit-api] connecting to:", process.env.RABBITMQ_URL?.replace(/\/\/.*@/, "//***@"));
        connection = await amqp.connect(process.env.RABBITMQ_URL);
        channel = await connection.createChannel();

        await channel.assertQueue(QUEUE_NAME, { durable: true });
        await channel.assertQueue(DEAD_QUEUE_NAME, { durable: true });

        // If the broker stops or the network drops, forget the old channel
        // (so publishing fails cleanly) and start reconnecting.
        connection.on("error", (err) => console.error("RabbitMQ connection error:", err.message));
        connection.on("close", () => {
            console.warn("RabbitMQ connection closed");
            connection = null;
            channel = null;
            scheduleReconnect();
        });
        channel.on("error", (err) => console.error("RabbitMQ channel error:", err.message));

        reconnectAttempts = 0;
        console.log("RabbitMQ connected");
    } catch (error) {
        console.error("RabbitMQ connection failed:", error.message);
        connection?.close().catch(() => { }); // do not leave a half-open connection
        connection = null;
        channel = null;
        scheduleReconnect();
    }
};

export const getRabbitChannel = () => {
    if (!channel) {
        throw new Error("RabbitMQ channel not initialized");
    }

    return channel;
};