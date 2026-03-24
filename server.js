require("dotenv").config();
const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// --- ตั้งค่า Firebase Admin SDK ---
try {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  console.log("Firebase initialized successfully");
} catch (error) {
  console.error("Error initializing Firebase:", error.message);
  console.warn("Firebase functionality will be disabled.");
}

// 1. รับออเดอร์ใหม่และส่งแจ้งเตือน FCM
app.post("/api/orders", async (req, res) => {
  try {
    const { order_id, customerName, totalAmount } = req.body;

    const message = {
      notification: {
        title: "มีรายการสั่งซื้อใหม่!",
        body: `ออเดอร์ที่ ${order_id} จากคุณ ${customerName} ยอดรวม ${totalAmount}`,
      },
      topic: "admin_orders",
      data: {
        orderId: order_id.toString(),
      },
    };

    try {
      const response = await admin.messaging().send(message);
      console.log("Successfully sent message:", response);
    } catch (notiError) {
      console.error("Error sending notification:", notiError.message);
    }

    res.status(201).json({ success: true });
  } catch (error) {
    console.error("Order notification error:", error);
    res.status(500).json({ success: false, error: "Internal Server Error" });
  }
});

// Subscribe Token เข้า Topic
app.post("/api/subscribe-admin", async (req, res) => {
  const { fcmToken } = req.body;

  if (!fcmToken) {
    return res.status(400).json({ error: "fcmToken is required" });
  }

  try {
    const response = await admin
      .messaging()
      .subscribeToTopic(fcmToken, "admin_orders");
    console.log("Successfully subscribed to topic:", response);
    res.status(200).json({ success: true, response });
  } catch (error) {
    console.error("Subscription error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Unsubscribe Token ออกจาก Topic
app.post("/api/unsubscribe-admin", async (req, res) => {
  const { fcmToken } = req.body;

  if (!fcmToken) {
    return res.status(400).json({ error: "fcmToken is required" });
  }

  try {
    const response = await admin
      .messaging()
      .unsubscribeFromTopic(fcmToken, "admin_orders");
    console.log("Successfully unsubscribed from topic:", response);
    res.status(200).json({ success: true, response });
  } catch (error) {
    console.error("Unsubscription error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/", (req, res) => {
  res.send("POC Notification Backend is running!");
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});