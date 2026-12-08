package com.sharehub;

import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
class Notifications {
    private static final int PAGE_SIZE = 20;
    private final JdbcTemplate jdbc;

    Notifications(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    void create(long commentId, long recipientId) {
        jdbc.update("INSERT INTO comment_notifications (comment_id, recipient_id) VALUES (?, ?)", commentId, recipientId);
    }

    Page list(long recipientId, Long before) {
        List<Notice> results = jdbc.query("""
            SELECT c.id, c.post_id, c.body, c.published_at, c.reply_to_id, n.is_read,
                m.id AS author_id, m.display_name, m.team, m.color, m.admin, p.title
            FROM comment_notifications n
            JOIN comments c ON c.id = n.comment_id
            JOIN posts p ON p.id = c.post_id
            JOIN members m ON m.id = c.author_id
            WHERE n.recipient_id = ? AND n.comment_id < ?
            ORDER BY n.comment_id DESC LIMIT ?
            """, (row, index) -> new Notice(row.getLong("id"), row.getLong("post_id"), row.getString("title"),
                new Member.Profile(row.getLong("author_id"), row.getString("display_name"), row.getString("team"),
                    row.getString("color"), row.getBoolean("admin")),
                row.getString("body"), row.getTimestamp("published_at").toInstant(),
                row.getObject("reply_to_id", Long.class) != null, row.getBoolean("is_read")),
            recipientId, before == null ? Long.MAX_VALUE : before, PAGE_SIZE + 1);
        if (results.size() <= PAGE_SIZE) return new Page(results, null);
        return new Page(results.subList(0, PAGE_SIZE), results.get(PAGE_SIZE - 1).id());
    }

    long unread(long recipientId) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM comment_notifications WHERE recipient_id = ? AND is_read = FALSE",
            Long.class, recipientId);
    }

    void markRead(long recipientId, long commentId) {
        jdbc.update("UPDATE comment_notifications SET is_read = TRUE WHERE recipient_id = ? AND comment_id = ?",
            recipientId, commentId);
    }

    record Notice(long id, long postId, String postTitle, Member.Profile actor, String body,
                  Instant publishedAt, boolean reply, boolean read) {}
    record Page(List<Notice> items, Long next) {}
}
