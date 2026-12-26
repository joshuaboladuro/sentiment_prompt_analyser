# Example data

Small files to try the app and the command line tool with.

| File | What it holds |
| --- | --- |
| `reviews.csv` | 30 product reviews with a `review`, a `product` and a `date` column |
| `support_messages.txt` | 15 customer support messages, one per line |
| `reviews.report.md` | The report the command line tool writes for `reviews.csv`, so you can see the output before installing anything |

Every message here is made up. I wrote them for this project to cover a spread
of positive, neutral, negative and mixed wording. They are not real reviews of
real products, the dates are made up too, and they are free to reuse under the
same MIT licence as the code.

## Try them

In the web app, open the Batch tab and upload either file. `reviews.csv` has
products and dates, so its results come with a split by product and a chart
over time.

From the command line:

```bash
pip install -e cli
spa examples/reviews.csv
```

That prints a summary and writes `examples/reviews.scored.csv` with the exact
percentages for every review. See [`cli/README.md`](../cli/README.md) for the
options.

[`reviews.report.md`](reviews.report.md) came from:

```bash
spa examples/reviews.csv --by product --themes --report examples/reviews.report.md
```

Run it yourself and a count can come out one different, because 8 bit
arithmetic is not identical on every machine.
[`cli/README.md`](../cli/README.md#how-it-matches-the-web-app) has the
measurements.
