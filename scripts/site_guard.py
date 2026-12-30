"""Check the static site without network access. Run from any directory."""
import argparse
import html
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
APPROVED = ROOT / '.github' / 'source-hosts.txt'
PAGES = {
    "stories.html": ["source-links.js", "stories.js"],
    "memberships.html": ["source-links.js", "crosslinks.js", "memberships.js"],
    "brands.html": [
        "source-links.js",
        "crosslinks.js",
        "brands.js"
    ],
    "index.html": [
        "legacy-guide.js",
        "source-links.js",
        "crosslinks.js",
        "app.js"
    ]
}
EXTRA_IMAGES = {'brands.html': "'self' https://flagcdn.com/w40/"}
CONNECT = "'self'"


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def host_for(url):
    require(not re.search(r'[\x00-\x20\x7f\\]', url), 'Whitespace or control character in URL')
    parsed = urlsplit(url)
    name = parsed.hostname or ''
    require(parsed.scheme == 'https' and parsed.netloc.lower() == name and len(name) <= 253 and
            re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}', name),
            'Expected HTTPS without user information, IP addresses or custom ports')
    require(not name.endswith(('.local', '.internal', '.localhost', '.invalid', '.test', '.example')),
            'Non-public domain')
    return name


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.valid_policy = self.referrer = False
        self.scripts = []
        self.in_script = False

    def handle_starttag(self, tag, items):
        attrs = dict(items)
        require(len(attrs) == len(items), 'Duplicate HTML attributes')
        require(not any(k.startswith('on') or k in ('style', 'srcdoc') for k in attrs),
                'Inline event, style or srcdoc')
        require(tag not in ('base', 'style', 'object', 'embed', 'iframe', 'form'), 'Disallowed tag '+tag)
        if tag == 'meta':
            http = attrs.get('http-equiv', '').lower()
            require(http in ('', 'content-security-policy'), 'Unexpected http-equiv')
            if http:
                require(not self.valid_policy, 'Duplicate CSP')
                expected = {"default-src": "'none'", "base-uri": "'none'", "object-src": "'none'",
                            "frame-src": "'none'", "form-action": "'none'", "worker-src": "'none'",
                            "script-src": "'self'" if PAGES[self.path] else "'none'",
                            "script-src-attr": "'none'", "style-src": "'self'", "font-src": "'self'",
                            "img-src": EXTRA_IMAGES.get(self.path, "'self'"), "connect-src": CONNECT}
                pieces = [part.strip().split(None, 1) for part in attrs['content'].split(';') if part.strip()]
                require(len(pieces) == len(expected) and dict(pieces) == expected, 'Unexpected CSP')
                self.valid_policy = True
            if attrs.get('name', '').lower() == 'referrer':
                require(attrs.get('content') == 'no-referrer' and not self.referrer, 'Invalid referrer policy')
                self.referrer = True
        if tag in ('script', 'link', 'img', 'body', 'a'):
            require(self.valid_policy and self.referrer, 'Policies must precede all resources and content')
        if tag in ('script', 'link') or (tag == 'img' and 'src' in attrs):
            url = attrs.get('href' if tag == 'link' else 'src', '')
            path = unquote(urlsplit(url).path)
            require(path and not url.startswith('/') and not urlsplit(url).scheme and '\\' not in path,
                    'Expected a local resource')
            target = (ROOT / self.path).parent.joinpath(path).resolve()
            require(target.is_relative_to(ROOT) and target.is_file(), 'Missing or off-site resource '+path)
            if tag == 'script':
                self.scripts.append(target.relative_to(ROOT).as_posix())
                self.in_script = True
        if tag == 'a':
            link = attrs.get('href', '').strip()
            if link.startswith('https://'):
                host_for(link)
            else:
                require(not urlsplit(link).scheme and not link.startswith(('/', '\\')), 'Unsafe anchor')
            if attrs.get('target') == '_blank':
                require({'noopener','noreferrer'} <= set(attrs.get('rel','').split()), 'Unsafe new tab')

    def handle_data(self, data):
        require(not self.in_script or not data.strip(), 'Inline script')

    def handle_endtag(self, tag):
        if tag == 'script':
            self.in_script = False

    def verify(self):
        self.feed((ROOT / self.path).read_text(encoding='utf-8'))
        self.close()
        require(self.valid_policy and self.referrer and not self.in_script, 'Incomplete policies or script')
        require(self.scripts == PAGES[self.path], 'Unexpected script list or order')


def collect():
    urls = set()
    pages = set()
    for file in sorted(ROOT.rglob('*')):
        relative = file.relative_to(ROOT)
        if any(s.startswith('.') or s in ('node_modules','browser-results','tests','scripts') for s in relative.parts):
            continue
        require(not file.is_symlink(), 'Unexpected symbolic link: '+str(relative))
        if file.suffix not in ('.html', '.css', '.js', '.json', '.svg') or not file.is_file():
            continue
        try:
            text = file.read_text(encoding='utf-8')
            if file.suffix == '.html':
                name = relative.as_posix()
                require(name in PAGES, 'Review new page policy')
                Page(name).verify()
                pages.add(name)
            if file.suffix in ('.js','.svg','.json'):
                require(not re.search(r'(?i)\s(?:on\w+|style)\s*=\s*["\x27]|<\s*(?:iframe|script|object|embed)\b',text),
                        'Review generated markup')
            if file.suffix == '.js':
                require(not re.search(r'\b(?:eval|Function)\s*\(|document\.write\s*\(',text),
                        'Dynamic code generation')
            if file.suffix == '.css':
                require(not re.search(r'@import|url\(\s*["\x27]?(?:[a-z]+:|//)',text,re.I),'Remote CSS resource')
            require(not re.search(r'(?i)(?:javascript|vbscript)\s*:',text), 'Unsafe URL scheme')
            for url in re.findall(r"""(?i)https?://[^\s"'<>\\]+""",text):
                if url == 'http://www.w3.org/2000/svg':
                    continue
                if file.suffix == '.html':
                    url = html.unescape(url)
                host_for(url)
                urls.add(url)
        except (ValueError, KeyError, TypeError) as err:
            raise ValueError(f'{relative}: {err}') from err
    require(pages == set(PAGES), 'Missing expected pages')
    return urls


def checked_urls():
    urls = collect()
    approved = set(APPROVED.read_text(encoding='ascii').splitlines())
    added = {host_for(url) for url in urls} - approved
    require(not added, 'Review new source domains before publishing: '+', '.join(sorted(added)))
    return urls


if __name__ == '__main__':
    try:
        parser = argparse.ArgumentParser()
        parser.add_argument('--list-hosts', action='store_true', help='Print a candidate inventory for manual review')
        options = parser.parse_args()
        if options.list_hosts:
            print('\n'.join(sorted({host_for(url) for url in collect()})))
        else:
            urls = checked_urls()
            print(f'Validated {len(PAGES)} pages, {len(urls)} HTTPS references and {len({host_for(url) for url in urls})} source hosts')
    except (ValueError, OSError) as e:
        sys.exit(str(e))
