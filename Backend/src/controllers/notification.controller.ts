import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { Notification } from "../models/notification.model";
import { sendSuccess, sendError } from "../utils/response";

export async function getNotifications(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    const notifications = await Notification.find({
      participantId: participant._id,
    }).sort({ createdAt: -1 });

    return sendSuccess(res, notifications);
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    const { id } = req.params;

    const notification = await Notification.findOne({
      _id: id,
      participantId: participant._id,
    });

    if (!notification) {
      return sendError(res, "Notification not found", 404);
    }

    notification.read = true;
    await notification.save();

    return sendSuccess(res, notification, "Marked as read");
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    await Notification.updateMany(
      { participantId: participant._id, read: false },
      { $set: { read: true } }
    );

    return sendSuccess(res, null, "All notifications marked as read");
  } catch (err) {
    next(err);
  }
}
