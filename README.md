# NASA Space Explorer

A small astronomy gallery built with HTML, CSS, and JavaScript. Choose **Get Space Images**, then open a photo or video to see its date, explanation, and credit when available. Use Tab and Enter to browse by keyboard and Escape to close the details.

I extended the [Global Career Accelerator starter](https://github.com/Career-Accelerator-Classroom/09-nasa-space-explorer-v2) with gallery cards, a detail dialog, and a random space fact. The [classroom JSON feed](https://cdn.jsdelivr.net/gh/GCA-Classroom/apod/data.json) is a sample of Astronomy Picture of the Day entries. It doesn't update daily or require an API key.

The feed still points to retired NASA image paths. The gallery uses each original HD filename to build a [NASA Science](https://science.nasa.gov/apod/) preview and full-size link. Video entries keep their own thumbnail and source.

## Run locally

From the project directory, start a static server with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://127.0.0.1:8000/). The feed and media require internet access. If the feed fails, select **Get Space Images** again. A missing preview still leaves the title and details available.

## Browser checks

The optional Playwright test intercepts the feed and remote media, so it works offline after setup.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/gallery.py
```

It checks retries, invalid records, missing previews, keyboard navigation, and video cleanup at 320 px and 1280 px.
