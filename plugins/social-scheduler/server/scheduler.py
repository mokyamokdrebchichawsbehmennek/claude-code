"""SQLite-backed queue: weekly slots, scheduling and at-most-once publishing."""

import json
import os
import re
import sqlite3
import time
import uuid
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import networks

DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
STATUSES = ["draft", "scheduled", "publishing", "published", "failed", "missed"]
EDITABLE = ("draft", "scheduled", "failed", "missed")
MODES = ["draft", "queue", "schedule", "now"]
MISSED_AFTER = 24 * 3600  # do not publish posts that are more than a day late
STUCK_AFTER = 10 * 60  # a publish interrupted this long ago will never finish

SCHEMA = """
CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY, channel TEXT NOT NULL, text TEXT NOT NULL,
    status TEXT NOT NULL, due_at INTEGER, claimed_at INTEGER,
    created_at INTEGER NOT NULL, published_at INTEGER,
    remote_id TEXT, url TEXT, error TEXT
);
CREATE INDEX IF NOT EXISTS posts_due ON posts (status, due_at);
CREATE TABLE IF NOT EXISTS schedules (
    channel TEXT PRIMARY KEY, timezone TEXT NOT NULL, slots TEXT NOT NULL
);
"""


class UserError(Exception):
    """A problem the caller can fix; its message is shown as is."""


def iso(timestamp, zone=timezone.utc):
    return timestamp and datetime.fromtimestamp(timestamp, zone).isoformat()


class Scheduler:
    def __init__(self, path=None, clock=time.time):
        self.path = Path(
            path
            or networks.env("SOCIAL_SCHEDULER_DB")
            or Path.home() / ".claude" / "social-scheduler" / "queue.db"
        ).expanduser()
        self.clock = clock
        self.path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        os.close(os.open(self.path, os.O_CREAT | os.O_RDWR, 0o600))
        connection = sqlite3.connect(self.path, timeout=30)
        connection.executescript(SCHEMA)
        connection.close()

    @contextmanager
    def _transaction(self):
        """One write-locked transaction, so parallel processes cannot collide."""
        connection = sqlite3.connect(self.path, timeout=30, isolation_level=None)
        connection.row_factory = sqlite3.Row
        try:
            connection.execute("BEGIN IMMEDIATE")
            yield connection
            connection.execute("COMMIT")
        finally:
            connection.close()  # rolls back if COMMIT was not reached

    def _now(self):
        return int(self.clock())

    # --- Channels and weekly schedules -------------------------------------

    def list_channels(self):
        with self._transaction() as db:
            schedules = {row["channel"]: row for row in db.execute("SELECT * FROM schedules")}
            counts = dict(
                db.execute(
                    "SELECT channel, COUNT(*) FROM posts WHERE status='scheduled' GROUP BY channel"
                ).fetchall()
            )
        channels = []
        for name, network in networks.NETWORKS.items():
            schedule = schedules.get(name)
            missing = networks.missing_env(name)
            channels.append(
                {
                    "channel": name,
                    "configured": not missing,
                    "missing_environment_variables": missing,
                    "max_length": network["limit"](),
                    "scheduled_posts": counts.get(name, 0),
                    "timezone": schedule and schedule["timezone"],
                    "slots": json.loads(schedule["slots"]) if schedule else {},
                }
            )
        return channels

    def set_schedule(self, channel, timezone, slots):
        self._check_channel(channel)
        try:
            ZoneInfo(timezone)
        except Exception:
            raise UserError(
                f"Unknown timezone {timezone!r}; use an IANA name such as Europe/Paris"
            ) from None
        clean = {}
        for day, times in slots.items():
            if day not in DAYS:
                raise UserError(f"Unknown day {day!r}; use {', '.join(DAYS)}")
            for value in times:
                if not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", value):
                    raise UserError(f"Invalid time {value!r}; use 24-hour HH:MM")
            if times:
                clean[day] = sorted(set(times))
        if not clean:
            raise UserError("Give at least one time slot")
        with self._transaction() as db:
            db.execute(
                "INSERT OR REPLACE INTO schedules VALUES (?, ?, ?)",
                (channel, timezone, json.dumps(clean)),
            )
        return {
            "channel": channel,
            "timezone": timezone,
            "slots": clean,
            "note": "Posts already in the queue keep their times.",
        }

    def _next_slot(self, db, channel):
        row = db.execute("SELECT * FROM schedules WHERE channel=?", (channel,)).fetchone()
        if not row:
            raise UserError(f"{channel} has no weekly time slots yet; call set_schedule first")
        zone, slots, now = ZoneInfo(row["timezone"]), json.loads(row["slots"]), self._now()
        taken = {
            r[0]
            for r in db.execute(
                "SELECT due_at FROM posts WHERE channel=? AND status IN ('scheduled','publishing')",
                (channel,),
            )
        }
        today = datetime.fromtimestamp(now, zone).date()
        for offset in range(366):
            day = today + timedelta(days=offset)
            for value in slots.get(DAYS[day.weekday()], []):
                hour, minute = map(int, value.split(":"))
                local = datetime(day.year, day.month, day.day, hour, minute, tzinfo=zone)
                due = int(local.timestamp())
                if due > now and due not in taken:
                    return due
        raise UserError(f"No free slot for {channel} within a year")

    # --- Posts -------------------------------------------------------------

    def _check_channel(self, channel):
        if channel not in networks.NETWORKS:
            raise UserError(f"Unknown channel {channel!r}; use {', '.join(networks.NETWORKS)}")

    def _check_post(self, channel, text, mode):
        self._check_channel(channel)
        if not text.strip():
            raise UserError("The post text is empty")
        network = networks.NETWORKS[channel]
        length, limit = network["length"](text), network["limit"]()
        if length > limit:
            raise UserError(f"Too long for {channel}: {length} characters, maximum {limit}")
        missing = networks.missing_env(channel)
        if missing and mode != "draft":
            raise UserError(f"{channel} is not configured; set {', '.join(missing)}")

    def _placement(self, db, channel, mode, scheduled_at):
        """Return (status, due_at, claimed_at) for a publishing mode."""
        if mode not in MODES:
            raise UserError(f"Unknown mode {mode!r}; use {', '.join(MODES)}")
        if scheduled_at is not None and mode != "schedule":
            raise UserError("scheduled_at only applies to mode 'schedule'")
        now = self._now()
        if mode == "draft":
            return "draft", None, None
        if mode == "now":
            # Claimed from the start, so the background worker leaves it alone.
            return "publishing", now, now
        if mode == "queue":
            return "scheduled", self._next_slot(db, channel), None
        try:
            when = datetime.fromisoformat(scheduled_at or "")
        except ValueError:
            raise UserError(
                "Mode 'schedule' needs scheduled_at in ISO 8601, e.g. 2030-01-31T09:00:00+01:00"
            ) from None
        if when.tzinfo is None:
            raise UserError("scheduled_at needs a UTC offset, e.g. 2030-01-31T09:00:00+01:00")
        if when.timestamp() <= now:
            raise UserError("scheduled_at is in the past")
        return "scheduled", int(when.timestamp()), None

    def create_post(self, channels, text, mode="draft", scheduled_at=None):
        channels = list(dict.fromkeys(channels))
        if not channels:
            raise UserError("Give at least one channel")
        # Validate every channel first: either all posts are created or none.
        for channel in channels:
            self._check_post(channel, text, mode)
        ids = []
        with self._transaction() as db:
            for channel in channels:
                status, due, claimed = self._placement(db, channel, mode, scheduled_at)
                ids.append(uuid.uuid4().hex[:12])
                db.execute(
                    "INSERT INTO posts (id, channel, text, status, due_at, claimed_at, created_at)"
                    " VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (ids[-1], channel, text, status, due, claimed, self._now()),
                )
        if mode == "now":
            for post_id in ids:
                self._send(post_id)
        return [self.get_post(post_id) for post_id in ids]

    def update_post(self, post_id, text=None, mode=None, scheduled_at=None):
        if text is None and mode is None:
            raise UserError("Give a new text, a new mode, or both")
        with self._transaction() as db:
            row = self._editable(db, post_id)
            text = row["text"] if text is None else text
            keeps_schedule = mode is None and row["status"] == "scheduled"
            self._check_post(row["channel"], text, "schedule" if keeps_schedule else mode or "draft")
            if mode is None:
                if scheduled_at is not None:
                    raise UserError("scheduled_at needs mode 'schedule'")
                db.execute("UPDATE posts SET text=? WHERE id=?", (text, post_id))
            else:
                status, due, claimed = self._placement(db, row["channel"], mode, scheduled_at)
                db.execute(
                    "UPDATE posts SET text=?, status=?, due_at=?, claimed_at=?, error=NULL WHERE id=?",
                    (text, status, due, claimed, post_id),
                )
        if mode == "now":
            self._send(post_id)
        return self.get_post(post_id)

    def delete_post(self, post_id):
        with self._transaction() as db:
            self._editable(db, post_id)
            db.execute("DELETE FROM posts WHERE id=?", (post_id,))
        return {"deleted": post_id}

    def _editable(self, db, post_id):
        row = db.execute("SELECT * FROM posts WHERE id=?", (post_id,)).fetchone()
        if not row:
            raise UserError(f"No post with id {post_id!r}")
        if row["status"] not in EDITABLE:
            raise UserError(f"Post {post_id} is {row['status']} and can no longer be changed here")
        return row

    def get_post(self, post_id):
        with self._transaction() as db:
            row = db.execute("SELECT * FROM posts WHERE id=?", (post_id,)).fetchone()
        if not row:
            raise UserError(f"No post with id {post_id!r}")
        return self._describe(row)

    def list_posts(self, channel=None, status=None, limit=50):
        if channel is not None:
            self._check_channel(channel)
        with self._transaction() as db:
            rows = db.execute(
                "SELECT * FROM posts WHERE (?1 IS NULL OR channel=?1) AND (?2 IS NULL OR status=?2)"
                " ORDER BY CASE status WHEN 'scheduled' THEN 0 ELSE 1 END,"
                " CASE status WHEN 'scheduled' THEN due_at ELSE -created_at END LIMIT ?3",
                (channel, status, max(1, min(int(limit), 200))),
            ).fetchall()
        return [self._describe(row) for row in rows]

    @staticmethod
    def _describe(row):
        post = {
            "id": row["id"],
            "channel": row["channel"],
            "status": row["status"],
            "text": row["text"],
            "due_at": iso(row["due_at"]),
            "published_at": iso(row["published_at"]),
            "url": row["url"],
            "error": row["error"],
        }
        return {key: value for key, value in post.items() if value is not None}

    # --- Publishing --------------------------------------------------------

    def publish_due(self):
        """Publish every due post on the channels configured in this process."""
        now, channels = self._now(), networks.configured()
        marks = ",".join("?" * len(channels))
        with self._transaction() as db:
            db.execute(
                "UPDATE posts SET status='failed', error=? WHERE status='publishing' AND claimed_at<?",
                (
                    "Interrupted while publishing. It may be online: check before retrying.",
                    now - STUCK_AFTER,
                ),
            )
            db.execute(
                "UPDATE posts SET status='missed', error=? WHERE status='scheduled' AND due_at<?"
                f" AND channel IN ({marks})",
                (
                    "The scheduler was not running at the planned time. Reschedule it if still relevant.",
                    now - MISSED_AFTER,
                    *channels,
                ),
            )
        sent = []
        while True:
            # Claim one at a time, so a crash never strands more than one post.
            with self._transaction() as db:
                row = db.execute(
                    "SELECT id FROM posts WHERE status='scheduled' AND due_at<=?"
                    f" AND channel IN ({marks}) ORDER BY due_at LIMIT 1",
                    (now, *channels),
                ).fetchone()
                if not row:
                    return sent
                db.execute(
                    "UPDATE posts SET status='publishing', claimed_at=? WHERE id=?",
                    (self._now(), row["id"]),
                )
            self._send(row["id"])
            sent.append(self.get_post(row["id"]))

    def _send(self, post_id):
        """Send a claimed post once. Failures are recorded, never retried."""
        with self._transaction() as db:
            row = db.execute("SELECT * FROM posts WHERE id=?", (post_id,)).fetchone()
        try:
            remote_id, url = networks.publish(row["channel"], row["text"], post_id)
        except networks.PublishError as error:
            message = str(error)
            if error.uncertain:
                message += " | It may be online: check before retrying."
            result = ("failed", None, None, None, message)
        else:
            result = ("published", self._now(), str(remote_id), url, None)
        with self._transaction() as db:
            db.execute(
                "UPDATE posts SET status=?, published_at=?, remote_id=?, url=?, error=? WHERE id=?",
                (*result, post_id),
            )
