class NotificationObserver {
  update(_event) {}
}

class InAppNotificationStore extends NotificationObserver {
  constructor() {
    super();
    this.notificationsByUser = new Map();
  }

  update(event) {
    const recipients = event.recipients || (event.userIds || []).map((userId) => ({
      userId,
      type: event.type,
      title: event.title,
      message: event.message,
      metadata: event.metadata || {},
    }));

    for (const recipient of recipients) {
      const userId = recipient.userId;
      const bucket = this.notificationsByUser.get(userId) || [];
      bucket.unshift({
        id: recipient.id || event.id,
        type: recipient.type || event.type,
        title: recipient.title || event.title,
        message: recipient.message || event.message,
        read: false,
        createdAt: recipient.createdAt || event.createdAt,
        metadata: recipient.metadata || event.metadata || {},
      });
      this.notificationsByUser.set(userId, bucket.slice(0, 50));
    }
  }

  list(userId) {
    return this.notificationsByUser.get(userId) || [];
  }

  markAllRead(userId) {
    const bucket = this.notificationsByUser.get(userId) || [];
    this.notificationsByUser.set(
      userId,
      bucket.map((notification) => ({ ...notification, read: true })),
    );
    return this.list(userId);
  }
}

class NotificationManager {
  static instance;

  constructor() {
    this.observers = new Set();
    this.store = new InAppNotificationStore();
    this.subscribe(this.store);
  }

  static getInstance() {
    if (!NotificationManager.instance) {
      NotificationManager.instance = new NotificationManager();
    }

    return NotificationManager.instance;
  }

  subscribe(observer) {
    this.observers.add(observer);
  }

  unsubscribe(observer) {
    this.observers.delete(observer);
  }

  notify(event) {
    for (const observer of this.observers) {
      observer.update(event);
    }
  }

  list(userId) {
    return this.store.list(userId);
  }

  markAllRead(userId) {
    return this.store.markAllRead(userId);
  }
}

module.exports = { notificationManager: NotificationManager.getInstance() };
