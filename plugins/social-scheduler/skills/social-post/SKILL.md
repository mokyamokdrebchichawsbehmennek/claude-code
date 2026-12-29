---
name: social-post
description: Write, queue, schedule or publish social media posts on X, LinkedIn, Bluesky and Mastodon with the social-scheduler tools. Use when the user wants to draft a social post, plan a content calendar, set posting times, or review and fix the publishing queue.
---

# Social posts

1. Call `list_channels` to see which networks are configured, their length limits and their weekly slots.
2. Write one version per network, in the user's language, and call `create_post` once per version. Do not invent facts, figures or quotes.
3. Show the user the exact text, network and timing, and get their approval before using `queue`, `schedule` or `now`: those modes publish publicly. Without approval, save as `draft`.
4. If a channel has no slots, ask for days, times and timezone, then call `set_schedule`.
5. Report what the tool returned: the planned time in the user's timezone, or the link. If a post is `failed` or `missed`, give its error.

Never retry a post whose error says it may be online until the user has checked the network: that could publish it twice.

Never ask for tokens or passwords in the conversation. For a channel that is not configured, name the missing environment variables and point to the plugin's README.
