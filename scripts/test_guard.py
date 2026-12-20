import unittest
from unittest.mock import patch
from site_guard import ROOT, Page, host_for
from audit_links import PublicConnection, review, TLS


class GuardTests(unittest.TestCase):
    def test_external_urls(self):
        self.assertEqual(host_for('https://www.example.org/news'), 'www.example.org')
        for url in ['http://example.org', 'https://user@example.org', 'https://127.0.0.1/', '//example.org']:
            with self.assertRaises(ValueError):
                host_for(url)

    def test_resource_order_and_inline_content(self):
        page = (ROOT/'index.html').read_text()
        for change in ['<script>0</script>', '<script src="https://example.org/x.js"></script>', '<style></style>']:
            with self.assertRaises(ValueError):
                Page('index.html').feed(page.replace('</head>',change+'</head>'))
        with self.assertRaises(ValueError):
            Page('index.html').feed(page.replace("script-src 'self'", "script-src *"))

    @patch('audit_links.socket.create_connection')
    @patch('audit_links.socket.getaddrinfo',return_value=[(None,None,None,None,('127.0.0.1',443))])
    def test_no_internal_requests(self,resolve,connect):
        with self.assertRaises(ValueError):
            PublicConnection('example.org',context=TLS).connect()
        connect.assert_not_called()

    @patch('audit_links.PublicConnection')
    def test_redirect_is_not_followed(self,client):
        response = client.return_value.getresponse.return_value
        response.status = 302
        for dest, verdict in [('https://second.example.org/', 'changed_host'), ('http://example.org/','blocked_destination')]:
            response.getheader.return_value = dest
            self.assertEqual(review('https://example.org/')['status'],verdict)
        self.assertEqual(client.return_value.request.call_count, 2)


if __name__ == '__main__':
    unittest.main()
