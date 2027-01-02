async function sendOrderConfirmation(order, user, transactionId = "") {
  const host = (process.env.SMTP_HOST || "").trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const smtpUser = (process.env.SMTP_USER || "").trim();
  const smtpPass = (process.env.SMTP_PASS || "").trim();

  if (!host || !smtpUser || !smtpPass || !user?.email) {
    return false;
  }

  let nodemailer;
  try {
    nodemailer = require("nodemailer");
  } catch {
    return false;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user: smtpUser, pass: smtpPass },
  });

  const itemLines = (order.items || [])
    .map((item) => `- ${item.name}${item.size ? ` (Size: ${item.size})` : ""} x ${item.quantity} = ₹${item.price * item.quantity}`)
    .join("\n");

  const textBody = [
    `Hello ${user.name || "Customer"},`,
    "",
    "Thank you for shopping with AKCollection (https://theakcollections.com)!",
    `Your order #${order._id} has been placed successfully.`,
    "",
    `Payment Method: ${order.paymentMethod || "COD"}`,
    transactionId ? `Transaction ID: ${transactionId}` : null,
    `Total Amount: ₹${order.totalAmount}`,
    "",
    "Items:",
    itemLines,
    "",
    `Shipping To: ${order.shippingAddress?.address || ""}, ${order.shippingAddress?.city || ""} (${order.shippingAddress?.phone || ""})`,
    "",
    "Track or manage your order at: https://theakcollections.com/orders.html",
    "Support: e1940969@gmail.com | anujrajpoot1252@gmail.com | khushboobaghel411@gmail.com",
  ]
    .filter((line) => line !== null)
    .join("\n");

  await transporter.sendMail({
    from: `"AKCollection" <${smtpUser}>`,
    to: user.email,
    subject: `AKCollection Order Confirmed (#${String(order._id).slice(-6).toUpperCase()})`,
    text: textBody,
  });

  return true;
}

module.exports = { sendOrderConfirmation };
