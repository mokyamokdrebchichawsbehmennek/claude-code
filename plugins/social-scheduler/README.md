# Social Scheduler Plugin

A Buffer-style social media connector for Claude Code. Draft posts, drop them into a queue with weekly time slots, schedule them, or publish them right away on **X, LinkedIn, Bluesky and Mastodon**. It talks to each network directly: no Buffer account and no third-party service.

Requires Python 3.9 or newer available as `python3`; nothing else to install. On Windows, also run `pip install tzdata`.

## Setup

1. Install the plugin with `/plugin`.
2. Set the environment variables of the networks you use, then start Claude Code from that shell.

| Network | Variables | Where to get them |
|---------|-----------|-------------------|
| X | `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_TOKEN_SECRET` | X developer console. Give the app read and write access *before* generating the access token. API usage may be billed by X. |
| LinkedIn | `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_AUTHOR_URN` (`urn:li:person:…` or `urn:li:organization:…`) | LinkedIn developer portal. Scope `w_member_social` for a profile, `w_organization_social` for a page. The token expires and must then be renewed by hand. |
| Bluesky | `BLUESKY_HANDLE`, `BLUESKY_APP_PASSWORD` | Settings, App passwords. Do not use your main password. |
| Mastodon | `MASTODON_URL` (`https://…`), `MASTODON_ACCESS_TOKEN` | Preferences, Development, New application, scope `write:statuses`. |

Optional: `MASTODON_MAX_CHARS` (default 500), `BLUESKY_SERVICE` (default `https://bsky.social`), `LINKEDIN_VERSION` (API version `YYYYMM`; LinkedIn retires old ones, so raise it if requests are rejected for their version), `SOCIAL_SCHEDULER_DB` (default `~/.claude/social-scheduler/queue.db`).

Never commit these values. They are read from the environment and are not stored in the queue database.

## Usage

Ask in plain language:

- "Post on LinkedIn on weekdays at 9:00 and 17:30, Paris time"
- "Write a post about our release for X and Bluesky and add it to the queue"
- "What is scheduled this week?"

| Tool | Purpose |
|------|---------|
| `list_channels` | Networks, configuration state, length limits, weekly slots |
| `set_schedule` | Set a channel's weekly slots |
| `create_post` | Save a draft, queue, schedule, or publish now |
| `list_posts` | Show the queue and history |
| `update_post` | Edit, reschedule or retry an unpublished post |
| `delete_post` | Remove an unpublished post from the queue |

## Publishing while Claude Code is closed

Due posts are published by the MCP server, so **only while Claude Code is running**. To publish at any time, have cron run the same server from a clone of this plugin. Keep the variables in a file only you can read (`chmod 600 ~/.social-scheduler.env`):

```cron
* * * * * set -a; . "$HOME/.social-scheduler.env"; python3 /path/to/social-scheduler/server/server.py --publish-due
```

Cron and Claude Code can run together: each post is claimed by one process only.

## When something goes wrong

- **`failed`**: the error is kept with the post and it is never retried automatically. If the error says the post may be online, check the network before retrying, to avoid a duplicate.
- **`missed`**: the scheduler was off for more than 24 hours after the planned time. The post is not published late; reschedule it if it is still relevant.

## Limitations

- Text and links only: no images, videos, threads, link preview cards or analytics.
- Mentions are published as plain text on LinkedIn and Bluesky.
- One account per network. Instagram, Facebook, Threads and TikTok are not supported.
- X posts are limited to 280 characters, even on Premium accounts.

## Tests

```bash
python3 tests/test_social_scheduler.py
```
