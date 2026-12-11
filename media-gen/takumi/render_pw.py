import sys, json, os
from playwright.sync_api import sync_playwright
def shot(page, html_str, size, out, scale=1):
    page.set_viewport_size({'width': size[0], 'height': size[1]})
    page.set_content(html_str, wait_until='load')
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(120)
    page.screenshot(path=out, clip={'x':0,'y':0,'width':size[0],'height':size[1]})

import glob
def launch(p):
    """Launch Chromium; the box has a different playwright/chromium revision pair, so fall back to any installed binary."""
    try:
        return p.chromium.launch()
    except Exception:
        for pat in ['~/.cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell','/usr/bin/google-chrome']:
            for f in sorted(glob.glob(os.path.expanduser(pat)), reverse=True):
                return p.chromium.launch(executable_path=f)
        raise
