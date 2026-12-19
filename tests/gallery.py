"""Browser smoke test with an intercepted classroom feed. No network required."""

import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

FEED = 'https://cdn.jsdelivr.net/gh/GCA-Classroom/apod/data.json'
PAGE = (Path(__file__).resolve().parents[1] / 'index.html').as_uri()
IMAGE = dict(media_type='image', title='<b>Moon</b>', date='2025-10-01',
             url='https://example.org/moon.jpg', hdurl='javascript:void(0)')
LEGACY = dict(IMAGE, hdurl='https://apod.nasa.gov/apod/image/2509/IMAP-IG2-001.JPG')
VIDEO = dict(media_type='video', title='Earthrise', date='2025-10-02',
             url='https://www.youtube.com/embed/1R5QqhPq1Ik')


def check_gallery(page):
    # Simulate retrying the same action after several different failures.
    responses = iter([(503, []), (200, {}), (200, []),
                      (200, [None, dict(IMAGE, url='file:///moon'), IMAGE, LEGACY, VIDEO])])

    def intercept(route):
        if route.request.url == FEED:
            status, data = next(responses)
            route.fulfill(status=status, json=data)
        elif route.request.resource_type == 'image':
            route.fulfill(status=404)
        else:
            route.fulfill(content_type='text/html', body='Video placeholder')

    page.route('https://**/*', intercept)
    page.goto(PAGE)
    load = page.get_by_role('button', name='Get Space Images')
    for message in ['Could not load', 'Could not load', 'No images', '3 entries']:
        load.click()
        expect(page.get_by_role('status')).to_contain_text(message)
        expect(load).to_be_enabled()

    cards = page.locator('.gallery-card')
    expect(cards).to_have_count(3)
    expect(cards.first).to_contain_text('Preview unavailable')
    expect(cards.first).to_contain_text(IMAGE['title'])
    expect(cards.first.locator('b')).to_have_count(0)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

    cards.first.focus()
    page.keyboard.press('Enter')
    dialog = page.get_by_role('dialog')
    expect(dialog).to_have_accessible_name(IMAGE['title'])
    expect(dialog.get_by_role('link')).to_have_attribute('href', IMAGE['url'])
    page.keyboard.press('Escape')
    expect(cards.first).to_be_focused()

    cards.nth(1).click()
    expect(dialog.get_by_role('link')).to_have_attribute(
        'href', 'https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/2025/september/IMAP-IG2-001.JPG')
    page.keyboard.press('Escape')

    cards.last.click()
    expect(dialog.locator('iframe')).to_have_attribute('src', VIDEO['url'])
    dialog.get_by_role('button', name='Close details').click()
    expect(page.locator('iframe')).to_have_count(0)


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        errors = []
        for width in [320, 1280]:
            page = browser.new_page(viewport={'width': width, 'height': 800})
            page.on('pageerror', lambda error: errors.append(error))
            check_gallery(page)
            page.close()
        browser.close()
        assert not errors, errors
        print('Gallery checks passed at 320px and 1280px.')
