import json
import os
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from datetime import datetime
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from unittest import mock

SERVER = Path(__file__).resolve().parent.parent / "server"
sys.path.insert(0, str(SERVER))

import networks  # noqa: E402
from scheduler import Scheduler, UserError  # noqa: E402

CREDENTIALS = {name: "test" for n in networks.NETWORKS.values() for name in n["env"]}
NOW = datetime.fromisoformat("2026-03-27T12:00:00+01:00").timestamp()  # a Friday


class SchedulerTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.now = NOW
        patcher = mock.patch.dict(os.environ, CREDENTIALS)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.path = Path(folder.name) / "queue.db"
        self.scheduler = Scheduler(self.path, clock=lambda: self.now)
        patcher = mock.patch.object(networks, "publish", return_value=("1", "https://example.com/1"))
        self.publish = patcher.start()
        self.addCleanup(patcher.stop)

    def schedule(self, when="2026-03-27T13:00:00+01:00", channels=("x",)):
        return self.scheduler.create_post(list(channels), "hi", "schedule", when)[0]

    def test_queue_fills_slots_across_dst(self):
        self.scheduler.set_schedule("x", "Europe/Paris", {"fri": ["09:00", "17:00"], "mon": ["09:00"]})
        dues = [self.scheduler.create_post(["x"], "hi", "queue")[0]["due_at"] for _ in range(3)]
        # Paris moves from UTC+1 to UTC+2 on Sunday 29 March 2026.
        self.assertEqual(
            dues,
            ["2026-03-27T16:00:00+00:00", "2026-03-30T07:00:00+00:00", "2026-04-03T07:00:00+00:00"],
        )

    def test_publishes_once_when_due(self):
        post = self.schedule()
        self.assertEqual(self.scheduler.publish_due(), [])
        self.now += 3600
        other = Scheduler(self.path, clock=lambda: self.now)
        threads = [threading.Thread(target=s.publish_due) for s in (self.scheduler, other)]
        [t.start() for t in threads]
        [t.join() for t in threads]
        self.publish.assert_called_once_with("x", "hi", post["id"])
        self.assertEqual(self.scheduler.get_post(post["id"])["status"], "published")
        with self.assertRaises(UserError):
            self.scheduler.delete_post(post["id"])

    def test_failure_is_recorded_not_retried(self):
        self.publish.side_effect = networks.PublishError("timeout", uncertain=True)
        post = self.schedule()
        self.now += 3600
        self.scheduler.publish_due()
        self.scheduler.publish_due()
        self.assertEqual(self.publish.call_count, 1)
        self.assertIn("may be online", self.scheduler.get_post(post["id"])["error"])
        self.publish.side_effect = None
        retried = self.scheduler.update_post(post["id"], mode="now")
        self.assertEqual(retried["status"], "published")
        self.assertNotIn("error", retried)

    def test_very_late_post_is_missed(self):
        post = self.schedule()
        self.now += 3 * 86400
        self.scheduler.publish_due()
        self.publish.assert_not_called()
        self.assertEqual(self.scheduler.get_post(post["id"])["status"], "missed")

    def test_interrupted_publish_is_flagged(self):
        self.publish.side_effect = KeyboardInterrupt
        with self.assertRaises(KeyboardInterrupt):
            self.scheduler.create_post(["x"], "hi", "now")
        self.now += 3600
        self.scheduler.publish_due()
        self.assertEqual(self.scheduler.list_posts()[0]["status"], "failed")

    def test_unconfigured_process_leaves_posts_alone(self):
        post = self.schedule()
        self.now += 3 * 86400
        with mock.patch.dict(os.environ, {"X_API_KEY": ""}):
            self.assertEqual(self.scheduler.publish_due(), [])
            with self.assertRaisesRegex(UserError, "X_API_KEY"):
                self.scheduler.create_post(["x"], "hi", "now")
        self.assertEqual(self.scheduler.get_post(post["id"])["status"], "scheduled")

    def test_invalid_input_creates_nothing(self):
        for args in (
            (["linkedin", "x"], "a" * 281, "now"),
            (["x"], " ", "draft"),
            (["myspace"], "hi", "draft"),
            (["x"], "hi", "queue"),
            (["x"], "hi", "schedule"),
            (["x"], "hi", "schedule", "2030-01-01T09:00:00"),
            (["x"], "hi", "schedule", "2020-01-01T09:00:00Z"),
        ):
            with self.subTest(args=args), self.assertRaises(UserError):
                self.scheduler.create_post(*args)
        self.assertEqual(self.scheduler.list_posts(), [])
        self.publish.assert_not_called()

    def test_edit_keeps_schedule(self):
        post = self.schedule()
        edited = self.scheduler.update_post(post["id"], text="new")
        self.assertEqual((edited["text"], edited["due_at"]), ("new", post["due_at"]))


class NetworkTest(unittest.TestCase):
    def test_lengths(self):
        self.assertEqual(networks.x_length("see https://example.com/" + "a" * 100), 27)
        self.assertEqual(networks.x_length("日本👨‍👩‍👧"), 6)
        self.assertEqual(len(networks.graphemes("👨‍👩‍👧🇫🇷👍🏽é")), 4)

    def test_oauth1_signature(self):
        # HMAC-SHA1 over the RFC 5849 base string, computed independently with openssl.
        header = networks.oauth1_header(
            "POST", "https://api.x.com/2/tweets", "ck", "cs", "tk", "ts", nonce="n", timestamp=1
        )
        self.assertIn('oauth_signature="3hvshsSrh4QFAmPzUhePB1Xobko%3D"', header)

    def test_linkedin_escape(self):
        self.assertEqual(networks.linkedin_escape("a_b (C#) #tag"), "a\\_b \\(C\\#\\) #tag")

    def test_bluesky_facets_use_bytes(self):
        text = "Été 👍 https://example.com/a. #été"
        found = [
            text.encode()[f["index"]["byteStart"] : f["index"]["byteEnd"]].decode()
            for f in networks.bluesky_facets(text)
        ]
        self.assertEqual(found, ["https://example.com/a", "#été"])

    def test_plain_http_is_refused(self):
        with mock.patch.dict(os.environ, {"MASTODON_URL": "http://example.com"}):
            with self.assertRaisesRegex(networks.PublishError, "https"):
                networks.publish("mastodon", "hi", "k")


class FakeNetwork(BaseHTTPRequestHandler):
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.server.requests.append((self.path, dict(self.headers), body))
        code, reply = {
            "/api/v1/statuses": (200, {"id": "42", "url": "https://m.example/42"}),
            "/xrpc/com.atproto.server.createSession": (200, {"did": "did:plc:a", "accessJwt": "jwt"}),
            "/xrpc/com.atproto.repo.createRecord": (200, {"uri": "at://did:plc:a/app.bsky.feed.post/r1"}),
            "/broken/api/v1/statuses": (503, {"error": "down"}),
        }[self.path]
        self.send_response(code)
        self.end_headers()
        self.wfile.write(json.dumps(reply).encode())

    def log_message(self, *args):
        pass


class EndToEndTest(unittest.TestCase):
    """Drive the real server process over stdio against a local fake network."""

    def setUp(self):
        self.http = HTTPServer(("127.0.0.1", 0), FakeNetwork)
        self.http.requests = []
        threading.Thread(target=self.http.serve_forever, daemon=True).start()
        self.addCleanup(self.http.server_close)
        self.addCleanup(self.http.shutdown)
        self.base = f"http://127.0.0.1:{self.http.server_port}"
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.env = {
            "PATH": os.environ["PATH"],
            "SOCIAL_SCHEDULER_DB": str(Path(folder.name) / "queue.db"),
            "MASTODON_URL": self.base,
            "MASTODON_ACCESS_TOKEN": "secret",
            "BLUESKY_SERVICE": self.base,
            "BLUESKY_HANDLE": "me.example",
            "BLUESKY_APP_PASSWORD": "secret",
        }

    def talk(self, *messages):
        run = subprocess.run(
            [sys.executable, str(SERVER / "server.py")],
            input="".join(m if isinstance(m, str) else json.dumps(m) + "\n" for m in messages),
            env=self.env, capture_output=True, encoding="utf-8", timeout=30,
        )
        self.assertEqual(run.returncode, 0, run.stderr)
        return [json.loads(line) for line in run.stdout.splitlines()]

    @staticmethod
    def request(method, **params):
        return {"jsonrpc": "2.0", "id": 1, "method": method, "params": params}

    def test_protocol_and_publish(self):
        replies = self.talk(
            self.request("initialize", protocolVersion="2025-06-18"),
            {"jsonrpc": "2.0", "method": "notifications/initialized"},
            self.request("tools/list"),
            "not json\n",
            self.request("nope"),
            self.request("tools/call", name="publish_due", arguments={}),
            self.request("tools/call", name="create_post", arguments={"bad": 1}),
            self.request(
                "tools/call", name="create_post",
                arguments={"channels": ["mastodon", "bluesky"], "text": "Été #test", "mode": "now"},
            ),
        )
        self.assertEqual(replies[0]["result"]["protocolVersion"], "2025-06-18")
        self.assertEqual(len(replies[1]["result"]["tools"]), 6)
        self.assertEqual([r["error"]["code"] for r in replies[2:5]], [-32700, -32601, -32602])
        self.assertTrue(replies[5]["result"]["isError"])
        posts = json.loads(replies[6]["result"]["content"][0]["text"])
        self.assertEqual([p["status"] for p in posts], ["published", "published"])
        self.assertEqual(posts[1]["url"], "https://bsky.app/profile/did:plc:a/post/r1")
        self.assertEqual(self.http.requests[0][2]["status"], "Été #test")
        self.assertNotIn("secret", json.dumps(replies))

    def test_server_error_is_uncertain(self):
        self.env["MASTODON_URL"] = self.base + "/broken"
        reply = self.talk(
            self.request(
                "tools/call", name="create_post",
                arguments={"channels": ["mastodon"], "text": "hi", "mode": "now"},
            )
        )[0]
        self.assertIn("may be online", reply["result"]["content"][0]["text"])

    def test_cron_mode(self):
        with mock.patch.dict(os.environ, self.env):
            past = Scheduler(self.env["SOCIAL_SCHEDULER_DB"], clock=lambda: time.time() - 7200)
            when = datetime.fromtimestamp(time.time() - 3600).astimezone().isoformat()
            past.create_post(["mastodon"], "hi", "schedule", when)
        run = subprocess.run(
            [sys.executable, str(SERVER / "server.py"), "--publish-due"],
            env=self.env, capture_output=True, encoding="utf-8", timeout=30,
        )
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertEqual(json.loads(run.stdout)["status"], "published")


if __name__ == "__main__":
    unittest.main()
