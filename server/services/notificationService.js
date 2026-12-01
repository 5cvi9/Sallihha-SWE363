import Notification from "../models/Notification.js";
import AppError from "../utils/AppError.js";

export function sanitizeNotification(notification) {
  return {
    id: notification._id.toString(),
    type: notification.type,
    message: notification.message,
    requestId:
      notification.requestId?.toString() ?? null,
    read: notification.read,
    readAt: notification.readAt ?? null,
    createdAt: notification.createdAt,
  };
}

// Create a new notification.
export async function createNotification({
  userId,
  type,
  message,
  requestId = null,
}) {
  const notification = await Notification.create({
    userId,
    type,
    message,
    requestId,
    read: false,
    readAt: null,
  });

  return sanitizeNotification(notification);
}

// Create a notification without interrupting
// a successful business operation if delivery fails.
export async function notifySafely(input) {
  try {
    return await createNotification(input);
  } catch (error) {
    console.error(
      "Notification creation failed:",
      input.type,
      error.name
    );

    return null;
  }
}

// Retrieve notifications belonging to the current user.
export async function getUserNotifications(userId) {
  const notifications = await Notification.find({
    userId,
  })
    .sort({ createdAt: -1 })
    .lean();

  return {
    notifications: notifications.map(
      sanitizeNotification
    ),

    unreadCount: notifications.filter(
      (notification) => !notification.read
    ).length,
  };
}

// Mark a single notification as read.
export async function markNotificationRead(
  userId,
  notificationId
) {
  let notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      userId,
      read: false,
    },
    {
      $set: {
        read: true,
        readAt: new Date(),
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!notification) {
    notification = await Notification.findOne({
      _id: notificationId,
      userId,
    });
  }

  if (!notification) {
    throw new AppError(
      "Notification not found.",
      404,
      "NOTIFICATION_NOT_FOUND"
    );
  }

  return sanitizeNotification(notification);
}

// Mark all unread notifications as read.
export async function markAllNotificationsRead(userId) {
  const result = await Notification.updateMany(
    {
      userId,
      read: false,
    },
    {
      $set: {
        read: true,
        readAt: new Date(),
      },
    }
  );

  return {
    updatedCount: result.modifiedCount,
  };
}
