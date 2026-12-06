# posters

One jpg per film, saved by hand into this folder. Nothing here is fetched, and nothing is hotlinked. The app reads local files only.

## the name

The file name is the film id plus `.jpg`. The id is the slug of the title and the year, the same one [src/util.js](../src/util.js) builds: lowercase, every run of non-letters turned into one hyphen, then the year.

| film | file |
|---|---|
| Heat, 1995 | `heat-1995.jpg` |
| Arrival, 2016 | `arrival-2016.jpg` |

## when a file is missing

No surface draws a poster since the tonight page went (FL-23). A missing jpg shows nowhere, and a saved one waits here for a surface that draws it.
