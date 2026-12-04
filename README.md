# Trending Paper

Explore daily, weekly, and monthly rankings for AI, machine learning, and robotics papers. Open a paper to read an approximately 500-word summary alongside links to the original arXiv entry and PDF.

## Use the app

1. In **Explore**, select **Daily**, **Weekly**, or **Monthly**, then filter by topic or search by paper title, author, or keyword.
2. Open a paper to read its summary and follow the arXiv or PDF link. Use the bookmark button to keep it in **Saved** on this device.
3. Enter a prompt such as `robotics simulation in Python` and select the star beside **Find papers** to see up to three matching public GitHub repositories.
4. Open **Tutorials** for practical exercises that connect research topics with projects you can try.

## Run locally

Use Python 3.10 or later. Install Poppler's `pdftotext` for papers available only as PDFs. The app can read arXiv HTML without Poppler.

```sh
python app.py
```

Open [localhost:3000](http://localhost:3000). Set `PORT` to change the listening port. The application fetches public Hugging Face and arXiv data on demand, and keeps completed summaries in `.cache/` by default. Set `PAPER_CACHE_DIR` to use another writable directory.

## Rankings and summaries

- The daily view shows the latest available Hugging Face Papers edition. Weekly and monthly views use the current UTC calendar week and month. Each period ranks up to 100 papers by Hugging Face community upvotes. Topic filters use titles, abstracts, and available keywords.
- The default summary selects approximately 500 words of excerpts from the paper. If there is insufficient accessible full text, the reader shows the author's abstract and labels it as such.
- Set `OPENAI_API_KEY` to generate plain-English summaries on the server. The default is `gpt-4.1-mini`, configurable with `OPENAI_MODEL`. The app falls back to selected excerpts if generation fails.
- Theme and saved papers are stored in the browser. Paper detail pages can be opened directly at `/paper/<arXiv ID>`.

## GitHub Pages

Enable GitHub Pages in **Settings → Pages** and choose **GitHub Actions** as the source. The **Publish GitHub Pages** workflow builds and deploys on pushes to `main`, on manual runs, and once a day. Each build fetches the current editions and prepares the summaries before publication. Saved papers from older editions retain their original arXiv links and author abstracts in the browser.

To build locally, run `python build_pages.py`. Serve `dist/` with a static web server to preview the generated site. The hosted edition serves paper data from its own static files and requires no API key. GitHub Pages availability for a private repository depends on the GitHub plan.
