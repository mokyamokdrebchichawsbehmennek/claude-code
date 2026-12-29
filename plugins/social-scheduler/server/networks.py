"""Publishing clients for each social network (standard library only)."""

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
import unicodedata
import urllib.error
import urllib.request
from datetime import datetime, timezone
from urllib.parse import quote, urlsplit

TIMEOUT = 30
URL_RE = re.compile(r"https?://[^\s<>\"]+")
TAG_RE = re.compile(r"(?<!\S)#([^\W\d_]\w*)")


class PublishError(Exception):
    """A failed publish. `uncertain` means the network may have accepted it."""

    def __init__(self, message, uncertain=False):
        super().__init__(message)
        self.uncertain = uncertain


def env(name, default=""):
    return os.environ.get(name, "").strip() or default


# --- HTTP ------------------------------------------------------------------


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """Never replay credentials to a redirect target."""

    def redirect_request(self, *args, **kwargs):
        return None


_opener = urllib.request.build_opener(_NoRedirect)


def _base_url(value):
    parts = urlsplit(value)
    local = parts.hostname in ("localhost", "127.0.0.1", "::1")
    if not parts.hostname or not (
        parts.scheme == "https" or (parts.scheme == "http" and local)
    ):
        raise PublishError(f"Invalid server URL {value!r}: it must start with https://")
    return value.rstrip("/")


def _post_json(url, body, headers):
    """POST JSON and return (response headers, parsed body)."""
    request = urllib.request.Request(
        url,
        data=json.dumps(body).encode(),
        headers={
            "Content-Type": "application/json",
            "User-Agent": "social-scheduler/1.0",
            **headers,
        },
    )
    try:
        with _opener.open(request, timeout=TIMEOUT) as response:
            raw = response.read()
            return response.headers, json.loads(raw) if raw.strip() else {}
    except urllib.error.HTTPError as error:
        detail = error.read(500).decode("utf-8", "replace")
        hint = " (check that the token is valid and not expired)" if error.code == 401 else ""
        raise PublishError(
            f"HTTP {error.code}{hint}: {detail}", uncertain=error.code >= 500
        ) from None
    except ValueError:
        raise PublishError("Unreadable response from the network", uncertain=True) from None
    except Exception as error:  # timeout, connection reset, truncated response...
        raise PublishError(f"Network error: {error}", uncertain=True) from None


# --- Text length -----------------------------------------------------------


def find_urls(text):
    """Yield (start, end, url), without trailing sentence punctuation."""
    for match in URL_RE.finditer(text):
        url = match.group().rstrip(".,;:!?'")
        while url.endswith(")") and url.count(")") > url.count("("):
            url = url[:-1].rstrip(".,;:!?'")
        yield match.start(), match.start() + len(url), url


def graphemes(text):
    """Approximate user-perceived characters (emoji sequences count once)."""
    clusters = []
    for char in text:
        code = ord(char)
        previous = clusters[-1] if clusters else ""
        joins = previous and (
            unicodedata.category(char) in ("Mn", "Me", "Mc")
            or char == "\u200d"
            or previous.endswith("\u200d")
            or 0x1F3FB <= code <= 0x1F3FF
            or 0xE0020 <= code <= 0xE007F
            or (
                0x1F1E6 <= code <= 0x1F1FF
                and len(previous) == 1
                and 0x1F1E6 <= ord(previous) <= 0x1F1FF
            )
        )
        if joins:
            clusters[-1] += char
        else:
            clusters.append(char)
    return clusters


def _shorten_urls(text):
    """X and Mastodon count every link as 23 characters."""
    for start, end, _ in reversed(list(find_urls(text))):
        text = text[:start] + "x" * 23 + text[end:]
    return text


def _x_weight(char):
    code = ord(char)
    light = (
        code <= 4351
        or 8192 <= code <= 8205
        or 8208 <= code <= 8223
        or 8242 <= code <= 8247
    )
    return 1 if light else 2


def x_length(text):
    text = unicodedata.normalize("NFC", _shorten_urls(text))
    return sum(
        2 if _x_weight(cluster[0]) == 2 else sum(map(_x_weight, cluster))
        for cluster in graphemes(text)
    )


# --- X ---------------------------------------------------------------------


def oauth1_header(method, url, key, secret, token, token_secret, nonce=None, timestamp=None):
    """OAuth 1.0a header for a JSON request (the body is not signed)."""

    def escape(value):
        return quote(str(value), safe="~")

    params = {
        "oauth_consumer_key": key,
        "oauth_nonce": nonce or secrets.token_hex(16),
        "oauth_signature_method": "HMAC-SHA1",
        "oauth_timestamp": str(timestamp or int(time.time())),
        "oauth_token": token,
        "oauth_version": "1.0",
    }
    joined = "&".join(f"{escape(k)}={escape(v)}" for k, v in sorted(params.items()))
    base = "&".join([method, escape(url), escape(joined)])
    signing_key = f"{escape(secret)}&{escape(token_secret)}"
    digest = hmac.new(signing_key.encode(), base.encode(), hashlib.sha1).digest()
    params["oauth_signature"] = base64.b64encode(digest).decode()
    return "OAuth " + ", ".join(f'{escape(k)}="{escape(v)}"' for k, v in sorted(params.items()))


def _idempotency_key(key, text):
    """Stable for one version of one post, so a retry cannot duplicate it."""
    return hashlib.sha256(f"{key}:{text}".encode()).hexdigest()


def publish_x(text, key):
    url = "https://api.x.com/2/tweets"
    auth = oauth1_header(
        "POST",
        url,
        env("X_API_KEY"),
        env("X_API_SECRET"),
        env("X_ACCESS_TOKEN"),
        env("X_ACCESS_TOKEN_SECRET"),
    )
    _, body = _post_json(
        url,
        {"text": text},
        {"Authorization": auth, "Idempotency-Key": _idempotency_key(key, text)},
    )
    post_id = body["data"]["id"]
    return post_id, f"https://x.com/i/web/status/{post_id}"


# --- LinkedIn --------------------------------------------------------------


def linkedin_escape(text):
    """Escape LinkedIn "little text" syntax, keeping real hashtags live."""
    return re.sub(r"([\\|{}@\[\]()<>*_~]|(?<=\w)#|#(?!\w))", r"\\\1", text)


def publish_linkedin(text, _key):
    headers, _ = _post_json(
        "https://api.linkedin.com/rest/posts",
        {
            "author": env("LINKEDIN_AUTHOR_URN"),
            "commentary": linkedin_escape(text),
            "visibility": "PUBLIC",
            "distribution": {
                "feedDistribution": "MAIN_FEED",
                "targetEntities": [],
                "thirdPartyDistributionChannels": [],
            },
            "lifecycleState": "PUBLISHED",
            "isReshareDisabledByAuthor": False,
        },
        {
            "Authorization": f"Bearer {env('LINKEDIN_ACCESS_TOKEN')}",
            "Linkedin-Version": env("LINKEDIN_VERSION", "202611"),
            "X-Restli-Protocol-Version": "2.0.0",
        },
    )
    urn = headers["x-restli-id"]
    return urn, f"https://www.linkedin.com/feed/update/{urn}/"


# --- Bluesky ---------------------------------------------------------------


def bluesky_facets(text):
    """Links and hashtags, addressed by UTF-8 byte offsets as Bluesky requires."""

    def facet(start, end, feature):
        offset = len(text[:start].encode())
        return {
            "index": {"byteStart": offset, "byteEnd": offset + len(text[start:end].encode())},
            "features": [feature],
        }

    facets = [
        facet(start, end, {"$type": "app.bsky.richtext.facet#link", "uri": url})
        for start, end, url in find_urls(text)
    ]
    facets += [
        facet(m.start(), m.end(), {"$type": "app.bsky.richtext.facet#tag", "tag": m.group(1)})
        for m in TAG_RE.finditer(text)
    ]
    return facets


def publish_bluesky(text, _key):
    base = _base_url(env("BLUESKY_SERVICE", "https://bsky.social"))
    try:
        _, session = _post_json(
            f"{base}/xrpc/com.atproto.server.createSession",
            {
                "identifier": env("BLUESKY_HANDLE").lstrip("@"),
                "password": env("BLUESKY_APP_PASSWORD"),
            },
            {},
        )
    except PublishError as error:
        # Nothing has been posted yet, so this failure is always safe to retry.
        raise PublishError(f"Bluesky sign-in failed: {error}") from None
    _, body = _post_json(
        f"{base}/xrpc/com.atproto.repo.createRecord",
        {
            "repo": session["did"],
            "collection": "app.bsky.feed.post",
            "record": {
                "$type": "app.bsky.feed.post",
                "text": text,
                "facets": bluesky_facets(text),
                "createdAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z"),
            },
        },
        {"Authorization": f"Bearer {session['accessJwt']}"},
    )
    uri = body["uri"]
    return uri, f"https://bsky.app/profile/{session['did']}/post/{uri.rsplit('/', 1)[-1]}"


# --- Mastodon --------------------------------------------------------------


def publish_mastodon(text, key):
    _, body = _post_json(
        f"{_base_url(env('MASTODON_URL'))}/api/v1/statuses",
        {"status": text, "visibility": "public"},
        {
            "Authorization": f"Bearer {env('MASTODON_ACCESS_TOKEN')}",
            "Idempotency-Key": _idempotency_key(key, text),
        },
    )
    return body["id"], body.get("url")


# --- Registry --------------------------------------------------------------

NETWORKS = {
    "x": {
        "env": ["X_API_KEY", "X_API_SECRET", "X_ACCESS_TOKEN", "X_ACCESS_TOKEN_SECRET"],
        "length": x_length,
        "limit": lambda: 280,
        "publish": publish_x,
    },
    "linkedin": {
        "env": ["LINKEDIN_ACCESS_TOKEN", "LINKEDIN_AUTHOR_URN"],
        "length": len,
        "limit": lambda: 3000,
        "publish": publish_linkedin,
    },
    "bluesky": {
        "env": ["BLUESKY_HANDLE", "BLUESKY_APP_PASSWORD"],
        "length": lambda text: len(graphemes(text)),
        "limit": lambda: 300,
        "publish": publish_bluesky,
    },
    "mastodon": {
        "env": ["MASTODON_URL", "MASTODON_ACCESS_TOKEN"],
        "length": lambda text: len(graphemes(_shorten_urls(text))),
        "limit": lambda: int(env("MASTODON_MAX_CHARS", "500")),
        "publish": publish_mastodon,
    },
}


def missing_env(channel):
    return [name for name in NETWORKS[channel]["env"] if not env(name)]


def configured():
    return [channel for channel in NETWORKS if not missing_env(channel)]


def publish(channel, text, key):
    """Publish and return (remote id, public URL). Raises PublishError."""
    try:
        return NETWORKS[channel]["publish"](text, key)
    except PublishError:
        raise
    except Exception as error:
        # The request went through but the answer was not the expected shape.
        raise PublishError(
            f"Unexpected response: {type(error).__name__}: {error}", uncertain=True
        ) from error
