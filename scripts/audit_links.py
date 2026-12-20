"""Read-only weekly source review. Never send a request to a redirect destination."""
import concurrent.futures
from datetime import datetime, timezone
from collections import Counter, defaultdict
import http.client
import ipaddress
import json
import os
from pathlib import Path
import socket
import ssl
import time
from urllib.parse import quote, urljoin, urlsplit
from site_guard import checked_urls, host_for

TLS = ssl.create_default_context()
HEADERS = {'User-Agent': 'PublicReferenceReview/1.0', 'Accept': '*/*', 'Connection': 'close'}


class PublicConnection(http.client.HTTPSConnection):
    def connect(self):
        # Validate and use the very same address, with the original TLS name.
        answers = socket.getaddrinfo(self.host, 443, type=socket.SOCK_STREAM)
        addresses = [ipaddress.ip_address(info[-1][0]) for info in answers]
        if not addresses or any(not ip.is_global or ip.is_multicast or ip.is_reserved or
                                (ip.version == 6 and ip.ipv4_mapped) for ip in addresses):
            raise ValueError('Non-public network address')
        last = None
        for address in sorted(addresses, key=lambda ip: ip.version)[:2]:
            try:
                with socket.create_connection((str(address),443), timeout=self.timeout) as raw:
                    self.sock = self._context.wrap_socket(raw, server_hostname=self.host)
                return
            except ssl.SSLError:
                raise
            except OSError as err:
                last = err
        raise last


def review(url):
    name = host_for(url)
    parsed = urlsplit(url)
    path = quote(parsed.path or '/', safe="/!$%&'()*+,;=:@-._~")
    if parsed.query:
        path += '?' + quote(parsed.query, safe="/?!$%&'()*+,;=:@-._~")
    conn = PublicConnection(name, timeout=8, context=TLS)
    try:
        conn.request('HEAD', path, headers=HEADERS)
        response = conn.getresponse()
        code = response.status
        info = {'http':code}
        if 300 <= code < 400:
            dest = urljoin(url, response.getheader('Location') or '')
            info['target_host'] = host_for(dest)
            info['status'] = 'changed_host' if info['target_host'] != name else 'redirect'
        elif code in (404,410):
            info['status'] = 'missing'
        else:
            info['status'] = 'reachable' if 200 <= code < 300 else 'review_access'
        return info
    except ssl.SSLError:
        return {'status':'tls_review'}
    except ValueError:
        return {'status':'blocked_destination'}
    except (OSError, http.client.HTTPException):
        return {'status':'review_access'}
    finally:
        conn.close()


def review_host(links):
    results = []
    for i, url in enumerate(links):
        if i:
            time.sleep(0.6)
        result = review(url)
        results.append({'url':url,**result})
        if result.get('http') == 429 or result['status'] in ('tls_review','blocked_destination'):
            results.extend({'url':u,'status':'deferred'} for u in links[i+1:])
            break
    return results


def main():
    now = datetime.now(timezone.utc)
    # One fourth of each host's links per week, even across year boundaries.
    batch = int(now.timestamp()//604800) % 4
    groups = defaultdict(list)
    for url in sorted({s.split('#',1)[0] for s in checked_urls()}):
        if url != 'https://flagcdn.com/w40/':
            groups[host_for(url)].append(url)
    # Distribute the many hosts with just one URL across all four batches.
    queues = [urls[(batch+n)%4::4] for n, urls in enumerate(groups.values())]
    queues = sorted(filter(bool,queues), key=len, reverse=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        rows = [item for group in pool.map(review_host, queues) for item in group]
    counts = dict(Counter(row['status'] for row in rows))
    report = dict(checkedAt=now.isoformat(), batch=batch+1, counts=counts, results=rows)
    Path('source-review.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    print(f'Batch {batch+1}/4',counts)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf-8') as f:
            print(f'## 每週來源檢查　第 {batch+1} 批，共 4 批\n',file=f)
            for status, count in sorted(counts.items()):
                print(f'- {status}  {count}',file=f)
            print('\n請查閱 source-review.json。轉址只檢查第一站，拒絕 HEAD 或暫時無回應需人工確認。',file=f)
    if any(counts.get(s) for s in ('tls_review','changed_host','blocked_destination','missing')):
        print('::warning::Review certificate, redirect or missing link entries in source-review.json.')


if __name__ == '__main__':
    main()
