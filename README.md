# pi-lookup

> **Early version.** It works in my tests, but so far only on Windows and with Pi 1.12. If something breaks or is confusing, please [report it](https://github.com/Nobody-302/pi-lookup/issues/new/choose). Ideas are welcome too.

Web search for Pi without an API key or a paid plan. It uses [OpenSERP](https://github.com/karust/openserp), a search server by karust that runs on your own computer.

This is an unofficial extension. It is not made by or connected to the OpenSERP project.

## Install

Start OpenSERP, for example with Docker:

```bash
docker run -d --name openserp --restart unless-stopped -p 127.0.0.1:7000:7000 karust/openserp serve -a 0.0.0.0 -p 7000
```

Then:

```bash
pi install git:github.com/Nobody-302/pi-lookup
```

Tested with Pi 1.12.

## What you get

- **`web_search`**: titles, links and short snippets.
- **`web_read`**: one public web page as plain text, in parts if it is long. Text that the page hides from people is marked, and invisible characters are removed. Both are common places to hide orders for an AI.

`web_read` refuses addresses on your computer and local network. That is a safety net, not a firewall: a DNS server that changes its answer at the right moment can get past it.

For a `/research` command that uses these tools, see [pi-deep-dive](https://github.com/Nobody-302/pi-deep-dive).

## Settings

| Variable | Default |
|---|---|
| `PI_OPENSERP_URL` | `http://127.0.0.1:7000` |
| `PI_OPENSERP_ENGINES` | `duckduckgo,bing` |

## Development

`npm install`, then `npm test` and `npm run typecheck`.

## License

MIT
