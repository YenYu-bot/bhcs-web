"""Opt out of the two expensive browser jobs only for proven public copy edits."""
import argparse
from html.parser import HTMLParser
import json
import os
import re
import subprocess
from pathlib import Path

PAGES = set("""404 app chengguo gaozhong guoxiao guozhong-lihua guozhong-shuxue
guozhong-yingwen guozhong index lianluo shizi xuexi-xitong ziyuan""".split())
ARTICLE = re.compile(r"wenzhang/[a-z0-9-]+\.html")
OID = re.compile(r"[0-9a-f]{40}")
TIME = re.compile(r"(?:[01]\d|2[0-3]):[0-5]\d")
PROTECTED = re.compile(
    r"<!--\s*science-[\w-]+:start\s*-->[\s\S]*?<!--\s*science-[\w-]+:end\s*-->"
    r"|<section\b[^>]*\bid=[\"']res-(?:elem-)?science[\"'][^>]*>[\s\S]*?</section\s*>",
    re.I,
)
COPY_META = {"description", "og:title", "og:description", "twitter:title", "twitter:description"}


def canonical_hours(value):
    if isinstance(value, list):
        return [canonical_hours(x) for x in value]
    if isinstance(value, dict):
        result = {k: canonical_hours(v) for k, v in value.items()}
        if value.get("@type") == "OpeningHoursSpecification":
            for key in ("opens", "closes"):
                hour = value.get(key)
                if isinstance(hour, str) and TIME.fullmatch(hour):
                    result[key] = "<hour>"
        # The contact page mirrors the published opening hours in FAQ JSON-LD.
        faq = value.get("acceptedAnswer")
        if value.get("@type") == "Question" and value.get("name") == "週日有上課嗎？" and isinstance(faq, dict):
            answer = faq.get("text")
            if isinstance(answer, str):
                result["acceptedAnswer"]["text"] = TIME.sub("<hour>", answer)
        return result
    return value


class Page(HTMLParser):
    """Compare markup, executable content and non-copy attributes; keep protected blocks byte-identical."""

    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.raw = None
        self.raw_data = []
        self.feed(source)
        self.close()
        if self.raw is not None:
            raise ValueError("unterminated raw block")

    def handle_starttag(self, tag, attrs):
        if len(attrs) != len(dict(attrs)):
            raise ValueError("duplicate attribute")
        meta = dict(attrs)
        if tag == "meta" and (meta.get("name") or meta.get("property")) in COPY_META:
            attrs = [(k, "<copy>" if k == "content" else v) for k, v in attrs]
        self.parts.append(("open", tag, attrs))
        if self.raw is None and tag in {"script", "style", "template", "textarea", "noscript", "svg"}:
            self.raw = (tag, meta.get("type"))
            self.raw_data = []

    def handle_startendtag(self, tag, attrs):
        self.parts.append(("self-close", tag, attrs))

    def handle_endtag(self, tag):
        if self.raw and self.raw[0] == tag:
            raw = "".join(self.raw_data)
            if self.raw == ("script", "application/ld+json"):
                raw = canonical_hours(json.loads(raw))
            self.parts.append(("raw", raw))
            self.raw = None
        self.parts.append(("close", tag))

    def handle_data(self, data):
        if self.raw:
            self.raw_data.append(data)

    def handle_comment(self, data):
        self.parts.append(("comment", data))

    def handle_decl(self, data):
        self.parts.append(("declaration", data))

    def handle_pi(self, data):
        self.parts.append(("instruction", data))

    def unknown_decl(self, data):
        raise ValueError("unknown declaration")


def signature(path, body):
    if path == "sitemap.xml":
        return re.sub(r"<lastmod>\d{4}-\d\d-\d\d</lastmod>", "<lastmod/>", body)
    if path == "scripts/site/site.json":
        value = json.loads(body)
        hours = value["hours"]
        for key in ("text", "faqText"):
            if not isinstance(hours[key], str):
                raise ValueError("unexpected hours field")
            hours[key] = TIME.sub("<hour>", hours[key])
        hours["specification"] = canonical_hours(hours["specification"])
        return value
    if (path.endswith(".html") and path[:-5] in PAGES) or ARTICLE.fullmatch(path):
        return Page(body).parts, PROTECTED.findall(body)
    raise ValueError("unclassified file")


def git(*args):
    return subprocess.check_output(["git", *args], stderr=subprocess.DEVNULL, timeout=35)


def blob(oid):
    if int(git("cat-file", "-s", oid)) > 2_000_000:
        raise ValueError("oversized file")
    return git("cat-file", "blob", oid).decode("utf-8")


def content_diff(base, head):
    fields = git("diff", "--raw", "-z", "--no-renames", "--no-abbrev", base, head, "--").split(b"\0")
    if fields[-1] != b"" or (len(fields) - 1) % 2 or len(fields) > 1001:
        raise ValueError("incomplete or large diff")
    for header, rawpath in zip(fields[:-1:2], fields[1:-1:2]):
        oldmode, newmode, old, new, status = header.decode("ascii").split()
        if (oldmode, newmode, status) != (":100644", "100644", "M"):
            return False  # Added, deleted, renamed and changed-mode files run full coverage.
        path = rawpath.decode("utf-8")
        if signature(path, blob(old)) != signature(path, blob(new)):
            return False
    return True


def classify(event, payload, checkout):
    try:
        if event == "pull_request":
            pr = payload["pull_request"]
            base, head = pr["base"]["sha"], pr["head"]["sha"]
            if not all(OID.fullmatch(x) for x in (base, head, checkout)):
                return "full"
            parents = git("show", "-s", "--format=%P", checkout).decode().split()
            if parents != [base, head]:
                return "full"
            ancestor = git("merge-base", base, head).decode().strip()
            if not (content_diff(ancestor, head) and content_diff(base, checkout)):
                return "full"
        elif event == "push":
            before, after = payload["before"], payload["after"]
            if after != checkout or not all(OID.fullmatch(x) for x in (before, after)):
                return "full"
            git("merge-base", "--is-ancestor", before, after)
            if not content_diff(before, after):
                return "full"
        else:
            return "full"
    except (OSError, ValueError, TypeError, KeyError, AttributeError, subprocess.SubprocessError):
        return "full"
    return "content-only"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--event", required=True)
    parser.add_argument("--payload", type=Path, required=True)
    args = parser.parse_args()
    try:
        state = classify(args.event, json.loads(args.payload.read_text()), git("rev-parse", "HEAD").decode().strip())
    except (OSError, ValueError, subprocess.SubprocessError):
        state = "full"
    print(f"Science browser scope: {state}")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
            out.write(f"scope={state}\n")


if __name__ == "__main__":
    main()
