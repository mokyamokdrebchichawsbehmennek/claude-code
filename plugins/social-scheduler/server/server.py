#!/usr/bin/env python3
"""MCP stdio server for the social-scheduler plugin.

Run without arguments to serve MCP; run with --publish-due (e.g. from cron) to
publish due posts once and exit.
"""

import json
import sys
import threading
import traceback

import networks
from scheduler import DAYS, MODES, STATUSES, Scheduler, UserError

POLL_SECONDS = 30
PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"]

CHANNEL = {"type": "string", "enum": list(networks.NETWORKS)}
MODE = {
    "type": "string",
    "enum": MODES,
    "description": (
        "draft: save only. queue: next free weekly slot. schedule: at scheduled_at. "
        "now: publish publicly right away."
    ),
}
SCHEDULED_AT = {
    "type": "string",
    "description": "ISO 8601 with UTC offset, e.g. 2030-01-31T09:00:00+01:00. Only for mode 'schedule'.",
}
ID = {"type": "string"}


def tool(name, description, properties, required=(), **annotations):
    return {
        "name": name,
        "description": description,
        "inputSchema": {
            "type": "object",
            "properties": properties,
            "required": list(required),
            "additionalProperties": False,
        },
        "annotations": annotations,
    }


TOOLS = [
    tool(
        "list_channels",
        "List social networks with their configuration state, length limit and weekly slots.",
        {},
        readOnlyHint=True,
    ),
    tool(
        "set_schedule",
        "Replace a channel's weekly posting slots, which mode 'queue' fills in order.",
        {
            "channel": CHANNEL,
            "timezone": {"type": "string", "description": "IANA name, e.g. Europe/Paris"},
            "slots": {
                "type": "object",
                "description": 'Local HH:MM times per day, e.g. {"mon": ["09:00", "17:30"]}',
                "properties": {
                    day: {"type": "array", "items": {"type": "string"}} for day in DAYS
                },
                "additionalProperties": False,
            },
        },
        ["channel", "timezone", "slots"],
        readOnlyHint=False,
        destructiveHint=False,
        idempotentHint=True,
    ),
    tool(
        "create_post",
        "Create the same text post on one or more channels. Every mode except draft leads to "
        "public publication: use it only for text and timing the user has approved. "
        "Call once per channel to adapt the text.",
        {
            "channels": {"type": "array", "items": CHANNEL, "minItems": 1},
            "text": {"type": "string"},
            "mode": {**MODE, "default": "draft"},
            "scheduled_at": SCHEDULED_AT,
        },
        ["channels", "text"],
        readOnlyHint=False,
        destructiveHint=True,
        openWorldHint=True,
    ),
    tool(
        "list_posts",
        "List posts: scheduled ones first in publication order, then the others, newest first.",
        {
            "channel": CHANNEL,
            "status": {"type": "string", "enum": STATUSES},
            "limit": {"type": "integer", "minimum": 1, "maximum": 200, "default": 50},
        },
        readOnlyHint=True,
    ),
    tool(
        "update_post",
        "Edit, reschedule or retry a post that is not published. If its error says it may be "
        "online, have the user check the network before retrying.",
        {"post_id": ID, "text": {"type": "string"}, "mode": MODE, "scheduled_at": SCHEDULED_AT},
        ["post_id"],
        readOnlyHint=False,
        destructiveHint=True,
        openWorldHint=True,
    ),
    tool(
        "delete_post",
        "Delete an unpublished post from the queue. Does not remove anything from a network.",
        {"post_id": ID},
        ["post_id"],
        readOnlyHint=False,
        destructiveHint=True,
    ),
]
TOOL_NAMES = {entry["name"] for entry in TOOLS}


def log(message):
    print(f"[social-scheduler] {message}", file=sys.stderr, flush=True)


def call_tool(scheduler, name, arguments):
    try:
        value = getattr(scheduler, name)(**arguments)
        text, failed = json.dumps(value, ensure_ascii=False, indent=2), False
    except UserError as error:
        text, failed = str(error), True
    except (TypeError, AttributeError, ValueError) as error:
        log(traceback.format_exc())
        text, failed = f"Invalid arguments: {error}", True
    except Exception as error:
        log(traceback.format_exc())
        text, failed = f"Internal error: {error}", True
    return {"content": [{"type": "text", "text": text}], "isError": failed}


def handle(scheduler, message):
    """Return the JSON-RPC response, or None for notifications."""
    if not isinstance(message, dict):
        return {"jsonrpc": "2.0", "id": None, "error": {"code": -32600, "message": "Invalid request"}}
    if "id" not in message or "method" not in message:
        return None
    method, params = message["method"], message.get("params") or {}
    reply = {"jsonrpc": "2.0", "id": message["id"]}
    if method == "initialize":
        wanted = params.get("protocolVersion")
        reply["result"] = {
            "protocolVersion": wanted if wanted in PROTOCOLS else PROTOCOLS[0],
            "capabilities": {"tools": {}},
            "serverInfo": {"name": "social-scheduler", "version": "1.0.0"},
        }
    elif method == "ping":
        reply["result"] = {}
    elif method == "tools/list":
        reply["result"] = {"tools": TOOLS}
    elif method == "tools/call" and params.get("name") in TOOL_NAMES:
        reply["result"] = call_tool(scheduler, params["name"], params.get("arguments") or {})
    elif method == "tools/call":
        reply["error"] = {"code": -32602, "message": f"Unknown tool: {params.get('name')}"}
    else:
        reply["error"] = {"code": -32601, "message": f"Unknown method: {method}"}
    return reply


def worker(scheduler, stop):
    while not stop.is_set():
        try:
            for post in scheduler.publish_due():
                log(f"{post['id']} on {post['channel']}: {post['status']}")
        except Exception:
            log(traceback.format_exc())
        stop.wait(POLL_SECONDS)


def main():
    scheduler = Scheduler()
    if sys.argv[1:] == ["--publish-due"]:
        posts = scheduler.publish_due()
        for post in posts:
            print(json.dumps(post, ensure_ascii=False))
        return 1 if any(post["status"] == "failed" for post in posts) else 0
    if sys.argv[1:]:
        print("usage: server.py [--publish-due]", file=sys.stderr)
        return 2

    sys.stdin.reconfigure(encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    stop = threading.Event()
    thread = threading.Thread(target=worker, args=(scheduler, stop))
    thread.start()
    try:
        for line in sys.stdin:
            if not line.strip():
                continue
            try:
                reply = handle(scheduler, json.loads(line))
            except ValueError:
                reply = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}}
            if reply is not None:
                print(json.dumps(reply, ensure_ascii=False), flush=True)
    finally:
        stop.set()
        thread.join()  # let a publish in progress record its result
    return 0


if __name__ == "__main__":
    sys.exit(main())
