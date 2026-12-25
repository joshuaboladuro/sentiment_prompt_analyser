# Example data

Small files to try the app and the command line tool with.

| File | What it holds |
| --- | --- |
| `reviews.csv` | 30 product reviews with a `review`, a `product` and a `date` column |
| `support_messages.txt` | 15 customer support messages, one per line |

Every message here is made up. I wrote them for this project to cover a spread
of positive, neutral, negative and mixed wording. They are not real reviews of
real products, the dates are made up too, and they are free to reuse under the
same MIT licence as the code.

## Try them

In the web app, open the Batch tab and upload either file. `reviews.csv` has
dates, so its results come with a chart over time.

From the command line:

```bash
pip install -e cli
spa examples/reviews.csv
```

That prints a summary and writes `examples/reviews.scored.csv` with the exact
percentages for every review. See [`cli/README.md`](../cli/README.md) for the
options.
