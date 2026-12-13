# Currency converter

Type an amount, pick the two currencies, and the page shows the converted value at today's rate. One static page, no build step, no backend, no API key.

**Live:** https://currency-converter-tau-silk-71.vercel.app/

## What is in here

```
index.html     the page: amount, from/to selects, result line
css/style.css  the layout (full-screen photo background, white card)
css/all.min.css, webfonts/   Font Awesome, for the exchange arrows
images/        the background photograph
js/script.js   the conversion
```

## How the rate works

The page asks [open.er-api.com](https://www.exchangerate-api.com/docs/free) for the latest rates with the "from" currency as the base, then multiplies by the "to" rate. It needs no key, and the response says when the rates were last updated. The amount is multiplied locally, so the page makes one request per conversion.

The result line reports the real numbers ("100 USD = 5424.22 EGP"). An empty or non-numeric amount says "Enter the correct value", and a failed request says so instead of a blank card. Enter in the amount box converts too, not only the button.

## Running it

Any static server:

```
python3 -m http.server 8000
```

then open http://localhost:8000/.

## Notes

The original script could not work: it read `#result` and `#btn`, which do not exist in the markup (the result box is `#res` and the button has no id), and it called `api.exchangerate.host`, which now returns `401 missing_access_key`. Only `js/script.js` was rewritten onto a keyless source, the background image path was changed from `/images/...` to `../images/...` so it loads on a project subpath, and the page title was set. The markup, styling and design are his.

Demo project by Omar Tarek.
