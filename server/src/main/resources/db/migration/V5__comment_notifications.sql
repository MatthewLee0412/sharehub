CREATE TABLE comment_notifications (
    comment_id BIGINT PRIMARY KEY,
    recipient_id BIGINT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT comment_notification_comment_fk FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE,
    CONSTRAINT comment_notification_member_fk FOREIGN KEY (recipient_id) REFERENCES members(id) ON DELETE CASCADE
);
CREATE INDEX comment_notifications_inbox ON comment_notifications(recipient_id, comment_id);
CREATE INDEX comment_notifications_unread ON comment_notifications(recipient_id, is_read);
