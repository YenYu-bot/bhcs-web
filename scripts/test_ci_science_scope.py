"""Check CI classification using full Git diffs in a temporary repository."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

from ci_science_scope import classify, git, signature


class ScopeTests(unittest.TestCase):
    page = ('<!doctype html><html><body><h1>舊標題</h1>'
            '<!-- science-entry:start --><a href="tools/science/">自然實驗</a><!-- science-entry:end -->'
            '<section id="res-science"><p>自然目錄</p></section>'
            '<script>window.example=1;</script><style>h1 {color:red}</style></body></html>')

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        prior = Path.cwd()
        os.chdir(self.temp.name)
        self.addCleanup(os.chdir, prior)
        self.git("init", "-qb", "main")
        self.git("config", "user.email", "fixture@example.invalid")
        self.git("config", "user.name", "CI fixture")
        Path("ziyuan.html").write_text(self.page, encoding="utf-8")
        self.base = self.commit()

    def git(self, *args):
        return subprocess.check_output(["git", *args], text=True, stderr=subprocess.PIPE).strip()

    def commit(self):
        self.git("add", "-A")
        self.git("commit", "-qm", "fixture")
        return self.git("rev-parse", "HEAD")

    def push(self, before, after):
        return classify("push", {"before": before, "after": after}, after)

    def modify(self, value):
        Path("ziyuan.html").write_text(value, encoding="utf-8")
        return self.commit()

    def test_public_copy_push_eligible(self):
        self.assertEqual(self.push(self.base, self.modify(self.page.replace("舊標題", "新版標題"))), "content-only")

    def test_science_sections_and_code_preserved(self):
        for before, after in (("自然目錄","新自然目錄"), ("自然實驗","新自然實驗"),
                              ("example=1","example=2"), ("red","blue"),
                              ('href="tools/science/"','href="elsewhere"')):
            with self.subTest(before=before):
                current = self.modify(self.page.replace(before, after))
                self.assertEqual(self.push(self.base, current), "full")

    def test_unknown_and_dedicated_paths_full(self):
        for path in ("tools/lab/motion/index.html", "tools/motion-graphs-desk/v2/index.html",
                     "assets/science/diagram.svg", "assets/site.css", ".github/workflows/ci.yml",
                     "scripts/helper.js", "unknown.js"):
            with self.subTest(path=path):
                f=Path(path);f.parent.mkdir(parents=True, exist_ok=True);f.write_text("old")
                old=self.commit();f.write_text("new");new=self.commit()
                self.assertEqual(self.push(old, new),"full")

    def test_pr_multi_commit_old_science_change_not_hidden(self):
        self.git("checkout", "-qb", "topic")
        self.modify(self.page.replace("自然目錄", "新自然目錄"))
        head=self.modify(self.page.replace("自然目錄","新自然目錄").replace("舊標題","新標題"))
        self.git("checkout", "-q", "main")
        self.git("merge", "-q", "--no-ff", "topic", "-m", "merge")
        joined=self.git("rev-parse", "HEAD")
        event={"pull_request":{"base":{"sha":self.base},"head":{"sha":head}}}
        self.assertEqual(classify("pull_request",event,joined),"full")
        self.assertEqual(classify("pull_request",event,head),"full")

    def test_valid_pr_merge_and_stale_event(self):
        self.git("checkout", "-qb", "topic")
        head=self.modify(self.page.replace("舊標題","新標題"))
        self.git("checkout", "-q", "main")
        self.git("merge", "-q", "--no-ff", "topic", "-m", "merge")
        joined=self.git("rev-parse", "HEAD")
        event={"pull_request":{"base":{"sha":self.base},"head":{"sha":head}}}
        self.assertEqual(classify("pull_request",event,joined),"content-only")
        event["pull_request"]["base"]["sha"]=head
        self.assertEqual(classify("pull_request",event,joined),"full")

    def test_failure_defaults_and_rename(self):
        self.assertEqual(self.push("0"*40,self.base),"full")
        self.assertEqual(classify("workflow_dispatch",{},self.base),"full")
        self.assertEqual(classify("push",{},self.base),"full")
        Path("ziyuan.html").rename("index.html")
        self.assertEqual(self.push(self.base,self.commit()),"full")

    def test_metadata_allowance_does_not_hide_script_or_link(self):
        before='<meta name="description" content="舊"><script type="application/ld+json">' \
               '{"@type":"OpeningHoursSpecification","opens":"09:00","closes":"21:30"}</script>'
        expected=before.replace('content="舊"','content="新"').replace("21:30","16:30")
        self.assertEqual(signature("index.html",before),signature("index.html",expected))
        self.assertNotEqual(signature("index.html",before),signature("index.html",expected.replace("OpeningHoursSpecification","Thing")))


class WebsiteHistoryTests(unittest.TestCase):
    def test_pr_337_real_copy_diff_in_push_and_pr(self):
        merge = "93ef3827a38e6899bdbfaf2a4a02845f77b771f3"
        try:
            base, head = git("show", "-s", "--format=%P", merge).decode().split()
        except subprocess.SubprocessError:
            if git("rev-parse", "--is-shallow-repository").strip() == b"true":
                self.skipTest("#337 not present in this shallow checkout")
            raise
        self.assertEqual(classify("push", {"before": base, "after": merge}, merge), "content-only")
        event = {"pull_request": {"base": {"sha": base}, "head": {"sha": head}}}
        self.assertEqual(classify("pull_request", event, merge), "content-only")


if __name__ == "__main__":
    unittest.main()
