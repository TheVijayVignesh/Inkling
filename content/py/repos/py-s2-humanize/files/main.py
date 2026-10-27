from datetime import datetime, timedelta

from humanize.duration import clock, naturaltime, precisedelta
from humanize.number import intcomma, naturalsize, ordinal

for size in (0, 999, 1536, 5 * 1024**2, 3 * 1024**4):
    print(f"{intcomma(size):>16} -> {naturalsize(size)}")

print(" ".join(ordinal(n) for n in (1, 2, 3, 4, 11, 12, 13, 21, 101, 111)))

NOW = datetime(2026, 10, 27, 12, 0, 0)
for delta in (timedelta(seconds=2), timedelta(minutes=-5), timedelta(hours=26), timedelta(days=-400)):
    print(naturaltime(NOW + delta, NOW))

print(precisedelta(3725), "|", precisedelta(90061, parts=3), "|", clock(3725))
