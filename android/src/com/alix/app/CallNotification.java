package com.alix.app;

import android.app.Notification;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/**
 * Builds the incoming-call notification.
 *
 * The notification has exactly three actions: Decline, Mute and Answer.
 * Android 12's CallStyle only lays out its own two buttons correctly; adding a
 * third action next to it left the middle button half-visible, so the actions
 * are added to a plain call notification where all three share the row evenly.
 */
final class CallNotification {

    private CallNotification() {}

    static Notification build(Context context, String channel, String callId,
                              String callerName, boolean voice) {
        return build(context, channel, callId, callerName, "", "", "", voice);
    }

    static Notification build(Context context, String channel, String callId,
                              String callerName, String callerUsername,
                              String callerAvatar, String conversationId, boolean voice) {
        PendingIntent screen = screenIntent(context, callId, callerName, callerUsername,
                callerAvatar, conversationId, voice);
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(context, channel)
                : new Notification.Builder(context);
        android.os.Bundle extras = new android.os.Bundle();
        extras.putString(NotificationActionReceiver.EXTRA_CALL_ID, callId);
        builder
                .addExtras(extras)
                .setOnlyAlertOnce(true)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(voice ? "Incoming voice call" : "Incoming video call")
                .setContentText(callerName == null || callerName.isEmpty() ? "ALIX" : callerName)
                .setColor(0xFF0B8F76)
                .setCategory(Notification.CATEGORY_CALL)
                .setPriority(Notification.PRIORITY_MAX)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setOngoing(true)
                .setContentIntent(screen)
                .setFullScreenIntent(screen, true)
                // Kept in this order on purpose: the three buttons share the
                // row evenly, so none of them is clipped.
                .addAction(action(context, android.R.drawable.ic_menu_close_clear_cancel,
                        "Decline", NotificationActionReceiver.DECLINE, callId, callerName, voice))
                .addAction(action(context, android.R.drawable.ic_lock_silent_mode,
                        "Mute", NotificationActionReceiver.MUTE, callId, callerName, voice))
                .addAction(action(context, android.R.drawable.ic_menu_call,
                        "Answer", NotificationActionReceiver.ANSWER, callId, callerName, voice));
        return builder.build();
    }

    /** Opens the native incoming-call screen. */
    private static PendingIntent screenIntent(Context context, String callId,
                                              String callerName, String callerUsername,
                                              String callerAvatar, String conversationId,
                                              boolean voice) {
        Intent ring = new Intent(context, IncomingCallActivity.class);
        ring.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                .putExtra(IncomingCallActivity.CALL_ID, callId)
                .putExtra(IncomingCallActivity.CALL_TYPE, voice ? "voice" : "video")
                .putExtra(IncomingCallActivity.CALLER_NAME, callerName)
                .putExtra(IncomingCallActivity.CALLER_USERNAME, callerUsername)
                .putExtra(IncomingCallActivity.CALLER_AVATAR, callerAvatar)
                .putExtra(IncomingCallActivity.CONVERSATION_ID, conversationId);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(context, callId == null ? 43 : callId.hashCode() + 43, ring, flags);
    }

    /** Answer opens the app directly; Decline and Mute run in the background. */
    private static Notification.Action action(Context context, int icon, String label,
                                              String action, String callId,
                                              String callerName, boolean voice) {
        Intent intent = new Intent(context, NotificationActionReceiver.class);
        intent.setAction(NotificationActionReceiver.ACTION)
                .putExtra(NotificationActionReceiver.EXTRA_ACTION, action)
                .putExtra(NotificationActionReceiver.EXTRA_CALL_ID, callId)
                .putExtra(NotificationActionReceiver.EXTRA_CALL_TYPE, voice ? "voice" : "video")
                .putExtra(NotificationActionReceiver.EXTRA_CALLER, callerName);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pending = NotificationActionReceiver.ANSWER.equals(action)
                ? PendingIntent.getActivity(context, (action + callId).hashCode(),
                        NotificationActionReceiver.answerIntent(context, callId, voice ? "voice" : "video"), flags)
                : PendingIntent.getBroadcast(context, (action + callId).hashCode(), intent, flags);
        return new Notification.Action.Builder(icon, label, pending).build();
    }
}
