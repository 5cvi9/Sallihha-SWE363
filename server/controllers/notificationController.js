import {
    getUserNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } from "../services/notificationService.js";

  export async function listNotifications(req, res, next) {
    try {
      const result = await getUserNotifications(
        req.user._id
      );

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  export async function markRead(req, res, next) {
    try {
      const notification = await markNotificationRead(
        req.user._id,
        req.params.id
      );

      return res.status(200).json({
        success: true,
        data: { notification },
      });
    } catch (error) {
      next(error);
    }
  }

  export async function markAllRead(req, res, next) {
    try {
      const result = await markAllNotificationsRead(
        req.user._id
      );

      return res.status(200).json({
        success: true,
        message: "All notifications marked as read.",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
